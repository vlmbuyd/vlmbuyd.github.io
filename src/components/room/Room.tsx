'use client';
/**
 * 침대 위의 나와 고양이. 소개 페이지의 쉬어 갈 때(Rest.tsx)에서 쓰고, 화면 가까이 왔을 때 비로소 그림을 받아 움직입니다.
 * 뒤의 캔버스에는 상황마다 그려지는 배경(scenery.ts)이, 앞의 캔버스에는 나와 고양이(home.ts)가 있습니다.
 * - 마우스를 옮기면 내가 눈으로 좇고, 배경이 조금 움직여 깊이가 생깁니다.
 * - 나를 누르면 손을 흔들고, 고양이를 누르면 다가와 쓰다듬을 받고, 뒤의 배경을 누르면 다음 상황으로 넘어갑니다.
 * 처음에는 멈춘 그림이 보이고, 첫 장이 그려지면 같은 자리에서 이어 움직입니다. 움직임 줄이기 설정이면 멈춘 그림으로 둡니다.
 */
import { useEffect, useRef, useState } from 'react';
import ink from '@/app/about/puppet/atlas.json';
import { DUSK, Springs, type Box, type Kit } from '@/app/about/puppet/painter';
import { play } from '@/app/about/puppet/run';
import { sheetUrl, versionOf } from '@/app/about/puppet/sheets';
import { track } from '@/scripts/analytics';
import props from './atlas.json';
import { Home, REST } from './home';
import { Scenery } from './scenery';
import s from './room.module.css';

const KIT: Kit = { atlas: { ...ink, ...props } as unknown as Kit['atlas'], sheets: [sheetUrl('people'), `/home/room-props.webp?v=${versionOf(props)}`] };
/** 그림 칸(.stage)이 담는 낙서 칸. 왼쪽 위가 (X, Y)이고 너비가 W 입니다. */
const [X, Y, W, H] = [-70, -228, 310, 274];

export default function Room() {
  const room = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [rear, front] = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)];
  const [hi, spot] = [useRef<HTMLButtonElement>(null), useRef<HTMLButtonElement>(null)];
  const home = useRef<Home | null>(null);
  const [live, setLive] = useState(false);
  const [close, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setNear(true), io.disconnect()), { rootMargin: '700px' });
    if (room.current) io.observe(room.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const [box, far, near] = [stage.current, rear.current, front.current];
    if (!close || !box || !far || !near || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const scenery = new Scenery();
    const show = (home.current = new Home(scenery, REST));
    // /about/?room=guitar 처럼 열면 그 몸짓부터 봅니다. 개발할 때와 멈춘 그림을 뽑을 때(scripts/ink/stills.mjs) 씁니다.
    const act = new URLSearchParams(location.search).get('room');
    if (act) show.cue(act);
    let dead = false;
    let ready = false;
    const color = () => scenery.paint(getComputedStyle(far).color);
    color();
    const theme = new MutationObserver(color);
    theme.observe(document.documentElement, { attributes: true });
    scenery.open(far).then((ok) => {
      ready = ok && !dead;
    });
    const view = new Springs({ x: 0, y: 0 });
    // 그림 칸의 자리는 크기가 바뀔 때만 다시 잽니다.
    let at: Box | null = null;
    const measure = () => {
      const [a, b] = [box.getBoundingClientRect(), near.getBoundingClientRect()];
      const k = a.width / W;
      at = a.width ? { x: a.left - b.left - X * k, y: a.top - b.top - Y * k, k } : null;
    };
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    ro.observe(near);
    const { stop } = play({
      canvas: near,
      kit: KIT,
      ring: 1.5,
      paper: DUSK,
      frame: () => (ready ? at : null),
      show: () => ({
        step(dt) {
          scenery.step(dt);
          show.step(dt);
          view.step(dt);
        },
        draw(p) {
          scenery.scale = p.scale;
          scenery.draw({ x: at!.x + view.v.x, y: at!.y + view.v.y, k: at!.k });
          // 나와 고양이가 어디에 있든 누를 수 있게 단추가 따라다닙니다.
          for (const [button, [u, v]] of [[hi, show.where.me], [spot, show.where.cat]] as const)
            if (button.current) button.current.style.translate = `${((u - X) * at!.k).toFixed(1)}px ${((v - Y) * at!.k).toFixed(1)}px`;
          show.draw(p);
        },
      }),
      ready: () => setLive(true),
      lost: () => setLive(false),
    });
    const lost = () => setLive(false);
    far.addEventListener('webglcontextlost', lost);
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = box.getBoundingClientRect();
      if (r.bottom < 0 || e.clientX < r.left - 40) return; // 글을 읽는 동안에는 하던 일을 계속합니다
      const k = r.width / W;
      const [dx, dy] = [(e.clientX - r.left) / k + X - 58, (e.clientY - r.top) / k + Y + 108];
      const d = Math.hypot(dx, dy) || 1;
      show.gaze(Math.max(-19, Math.min(9, ((Math.atan2(dy, Math.abs(dx) + 70) * 180) / Math.PI) * 0.42 - 3)), dx / d, dy / d);
      view.to({ x: -(e.clientX / innerWidth - 0.5) * 9, y: -(e.clientY / innerHeight - 0.5) * 6 }, 1.6);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      dead = true;
      stop();
      theme.disconnect();
      ro.disconnect();
      far.removeEventListener('webglcontextlost', lost);
      window.removeEventListener('pointermove', move);
    };
  }, [close, front, rear, hi, spot]);

  const touch = (what: string, run: () => void) => () => {
    run();
    track('room_touch', { what });
  };
  return (
    <div ref={room} className={s.room} data-live={live || undefined}>
      <canvas ref={rear} className={s.sheet} aria-hidden="true" data-rear="" />
      <canvas ref={front} className={s.sheet} aria-hidden="true" data-front="" />
      <div ref={stage} className={s.stage} data-stage="">
        {!live && (
          <img
            src="/home/home-still.webp"
            data-img="done"
            width={W * 4}
            height={H * 4}
            loading="lazy"
            decoding="async"
            alt="침대에 앉아 무릎에 책을 펼친 사람과 곁의 검은 고양이 그림. 노란 목도리를 둘렀고, 뒤에는 연필로 그린 책장이 있습니다."
          />
        )}
        <button type="button" className={s.scene} aria-label="다음 장면 보기" onClick={touch('scene', () => home.current?.skip())} />
        <button ref={hi} type="button" className={s.me} aria-label="인사 건네기" onClick={touch('me', () => home.current?.call('me'))} />
        <button ref={spot} type="button" className={s.cat} aria-label="고양이 부르기" onClick={touch('cat', () => home.current?.call('cat'))} />
      </div>
    </div>
  );
}
