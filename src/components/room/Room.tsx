'use client';
/**
 * 첫 화면의 새벽 작업실. 아래부터 창밖 도시(night-city.webp), 도시의 불빛(city.ts), 창이 뚫린 방(night-room.webp), 움직이는 사람과 화면(desk.ts), 상황에 따라 번지는 빛깔입니다.
 * 그림은 scripts/paint 가 칠합니다. 왼쪽과 아래쪽은 가림막(room.module.css 의 mask)으로 페이지 바탕에 스며듭니다.
 * - 마우스를 옮기면 방이 조금, 창밖은 덜 움직여 깊이가 생기고, 고양이가 눈으로 좇습니다.
 * - 나를 누르면 손을 흔들고(일어나 있을 때는 눈짓을 하고), 고양이를 누르면 자판까지 내려오고, 낡은 화면을 누르면 공룡이 뛰고, 등을 누르면 빛깔이 바뀝니다.
 * 처음에는 멈춘 그림이 보이고, 첫 장이 그려지면 같은 자리에서 이어 움직입니다. 움직임 줄이기 설정이면 멈춘 그림으로 둡니다.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import ink from '@/app/about/puppet/atlas.json';
import { play } from '@/app/about/puppet/run';
import { DUSK, Springs, clamp, type Kit } from '@/app/about/puppet/painter';
import { sheetUrl, versionOf } from '@/app/about/puppet/sheets';
import { track } from '@/scripts/analytics';
import props from './atlas.json';
import { lights } from './city';
import { Desk, type Act, type Mood } from './desk';
import { OX, OY, UNIT } from './screens';
import s from './room.module.css';

const KIT: Kit = { atlas: { ...ink, ...props } as unknown as Kit['atlas'], sheets: [sheetUrl('people'), `/home/night-props.webp?v=${versionOf(props)}`] };
/** 움직이는 것이 놓이는 자리. 방 그림(1800 x 1600) 좌표이고 room.module.css 의 .live 와 같습니다. */
const [W, H] = [1800, 1600];
const AREA = { x: 220, y: 60, w: 1440, h: 1380 };
const LAMPS: (Mood | null)[] = [null, 'win', 'bug', 'music'];

export default function Room({ children }: { children?: ReactNode }) {
  const world = useRef<HTMLDivElement>(null);
  const town = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  const [hi, spot] = [useRef<HTMLButtonElement>(null), useRef<HTMLButtonElement>(null)];
  const actors = useRef<HTMLCanvasElement>(null);
  const desk = useRef<Desk | null>(null);
  const [live, setLive] = useState(false);
  const [mood, setMood] = useState<Mood>('calm');
  const [lamp, setLamp] = useState(0);

  useEffect(() => {
    const [box, far, sky, gl] = [world.current, town.current, glow.current, actors.current];
    if (!box || !far || !sky || !gl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const show = (desk.current = new Desk({ mood: setMood }));
    // 개발할 때 /?act=sip 처럼 열면 그 몸짓부터 봅니다.
    const act = process.env.NODE_ENV === 'development' && new URLSearchParams(location.search).get('act');
    if (act) show.cue(act as Act);
    const view = new Springs({ x: 0, y: 0 });
    const shine = lights(sky);
    let [now, last] = [0, -1];
    const { stop } = play({
      canvas: gl,
      kit: KIT,
      ring: 0,
      paper: DUSK,
      frame: () => {
        const k = gl.clientWidth / AREA.w;
        return { x: (OX - AREA.x) * k, y: (OY - AREA.y) * k, k: UNIT * k };
      },
      show: () => ({
        step(dt) {
          now += dt;
          show.step(dt);
          view.step(dt);
        },
        draw(p) {
          const { x, y } = view.v;
          box.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
          far.style.transform = `translate3d(${(-x * 0.62).toFixed(2)}px, ${(-y * 0.62).toFixed(2)}px, 0)`;
          if (now - last > 0.08 || now < last) {
            last = now;
            shine(now);
          }
          // 나와 고양이가 어디에 있든 누를 수 있게 단추가 따라다닙니다.
          const { me, cat } = show.where;
          for (const [button, [u, v]] of [[hi, me], [spot, cat]] as const)
            if (button.current) button.current.style.translate = `${(((u * UNIT + OX) / W) * box.clientWidth).toFixed(1)}px ${(((v * UNIT + OY) / H) * box.clientHeight).toFixed(1)}px`;
          show.draw(p);
        },
      }),
      ready: () => setLive(true),
      lost: () => setLive(false),
    });
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = box.getBoundingClientRect();
      if (r.bottom < 0) return;
      const k = W / r.width;
      show.watch(((e.clientX - r.left) * k - OX) / UNIT, ((e.clientY - r.top) * k - OY) / UNIT);
      view.to({ x: -(e.clientX / innerWidth - 0.5) * 13, y: -(clamp(e.clientY / innerHeight) - 0.5) * 8 }, 1.5);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      stop();
      window.removeEventListener('pointermove', move);
    };
  }, []);

  const touch = (what: string, run: () => void) => () => {
    run();
    track('room_touch', { what });
  };
  return (
    <div className={s.room} data-live={live || undefined} data-mood={(mood === 'calm' && LAMPS[lamp]) || mood}>
      <div ref={world} className={s.world}>
        <div className={s.window} aria-hidden="true">
          <div ref={town} className={s.town}>
            <img src="/home/night-city.webp" data-img="done" width={1375} height={1025} alt="" fetchPriority="high" />
            <canvas ref={glow} />
          </div>
        </div>
        <img
          src="/home/night-room.webp"
          data-img="done"
          width={W}
          height={H}
          fetchPriority="high"
          alt="새벽의 작업실 그림. 벽에 크고 작은 모니터가 가득 걸려 있고, 가운데 창 너머로 네온이 켜진 도시와 별이 보입니다. 헤드폰을 쓴 사람이 등을 보이고 앉아 코딩하고 있고, 모니터 위에는 검은 고양이가 이쪽을 보며 앉아 있습니다."
        />
        {children}
        {!live && <img src="/home/night-still.webp" data-img="done" width={AREA.w} height={AREA.h} className={s.live} fetchPriority="high" alt="" />}
        <canvas ref={actors} className={s.live} aria-hidden="true" />
        <span className={s.tone} aria-hidden="true" />
        <button ref={hi} type="button" className={s.me} aria-label="인사 건네기" onClick={touch('me', () => desk.current?.cue('hello'))} />
        <button ref={spot} type="button" className={s.cat} aria-label="고양이 부르기" onClick={touch('cat', () => desk.current?.cue('cat'))} />
        <button type="button" className={s.game} aria-label="화면 속 공룡 뛰게 하기" onClick={touch('dino', () => desk.current?.screens.jump())} />
        <button type="button" className={s.lamp} aria-label="방 조명 바꾸기" onClick={touch('lamp', () => setLamp((m) => (m + 1) % LAMPS.length))} />
      </div>
    </div>
  );
}
