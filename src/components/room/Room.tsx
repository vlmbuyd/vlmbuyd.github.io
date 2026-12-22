'use client';
/**
 * 첫 화면의 밤 작업실. 붓으로 칠한 방(scripts/paint/room.py) 위에 살아 있는 것을 겹칩니다.
 * 아래부터 방 그림, 모니터 속 화면(screens.ts), 사람과 고양이(coder.ts, roomCat.ts)입니다.
 * - 마우스를 옮기면 고양이가 눈으로 좇고 방이 아주 조금 기웁니다.
 * - 고양이를 누르면 하던 일을 멈추고 쓰다듬고, 스탠드를 누르면 방의 빛이 바뀌고, 오른쪽 모니터를 누르면 공룡이 뜁니다.
 * 처음에는 멈춘 그림이 보이고, 첫 장이 그려지면 같은 자리에서 이어 움직입니다. 움직임 줄이기 설정이면 멈춘 그림으로 둡니다.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { play } from '@/app/about/puppet/run';
import { Springs, clamp, type Kit, type Painter } from '@/app/about/puppet/painter';
import { track } from '@/scripts/analytics';
import atlas from './atlas.json';
import { makeCoder } from './coder';
import { makeCat } from './roomCat';
import { makeScreens } from './screens';
import s from './room.module.css';

const KIT: Kit = { atlas, sheets: ['/home/room-parts.webp'] };
/** 움직이는 것이 놓이는 자리. 방 그림(2400 x 1350) 좌표이고 room.module.css 의 .live 와 같습니다. */
const AREA = { x: 850, y: 120, w: 1420 };
const MOODS = ['', 'amber', 'rose', 'violet'] as const;

export default function Room({ children }: { children?: ReactNode }) {
  const world = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLCanvasElement>(null);
  const actors = useRef<HTMLCanvasElement>(null);
  const cue = useRef<{ pet: () => void; jump: () => void }>({ pet() {}, jump() {} });
  const [live, setLive] = useState(false);
  const [mood, setMood] = useState(0);

  useEffect(() => {
    const [box, cv, gl] = [world.current, glass.current, actors.current];
    const ctx = cv?.getContext('2d');
    if (!box || !cv || !gl || !ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const screens = makeScreens();
    const cat = makeCat();
    const coder = makeCoder({ key: screens.type, line: screens.line, click: screens.click, pet: cat.pet });
    const view = new Springs({ x: 0, y: 0 });
    let wait = 0;
    cue.current = {
      pet() {
        cat.poke();
        coder.cue('pet');
      },
      jump: screens.jump,
    };
    const glassy = () => {
      const w = Math.min(AREA.w, Math.round(cv.clientWidth * Math.min(devicePixelRatio, 2)));
      if (cv.width !== w) [cv.width, cv.height] = [w, Math.round((w * cv.clientHeight) / cv.clientWidth)];
      const k = w / AREA.w;
      ctx.setTransform(k, 0, 0, k, -AREA.x * k, -AREA.y * k);
      ctx.clearRect(AREA.x, AREA.y, AREA.w, 1230);
      screens.draw(ctx);
    };
    // 개발할 때 /?act=sip 처럼 열면 그 몸짓부터 봅니다.
    const act = process.env.NODE_ENV === 'development' && new URLSearchParams(location.search).get('act');
    if (act) coder.cue(act as 'pet');
    const { stop } = play({
      canvas: gl,
      kit: KIT,
      ring: 0,
      frame: () => ({ x: (-AREA.x * gl.clientWidth) / AREA.w, y: (-AREA.y * gl.clientWidth) / AREA.w, k: gl.clientWidth / AREA.w }),
      show: () => ({
        step(dt: number) {
          screens.step(dt);
          cat.step(dt);
          coder.step(dt);
          view.step(dt);
          wait -= dt;
        },
        draw(p: Painter) {
          if (wait <= 0) {
            glassy(); // 모니터 속은 초당 30장이면 넉넉합니다
            wait = 1 / 31;
          }
          box.style.transform = `translate3d(${view.v.x.toFixed(2)}px, ${(view.v.y + scrollY * 0.16).toFixed(2)}px, 0)`;
          cat.draw(p);
          const [mx, my] = coder.mouse;
          p.sprite('dark', mx, my + 12, 0, 0.66, 0.4, { alpha: 0.6 });
          p.sprite('mouse', mx, my);
          const mug = coder.mug;
          if (mug) {
            p.sprite('dark', mug[0] + 4, mug[1] - 4, 0, 1.05, 0.3, { alpha: 0.6 });
            p.sprite('mug', mug[0], mug[1]);
            steam(p, mug[0], mug[1] - 92);
          }
          coder.draw(p);
        },
      }),
      ready: () => setLive(true),
      lost: () => setLive(false),
    });
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && e.type !== 'pointerdown') return;
      const r = box.getBoundingClientRect();
      if (r.bottom < 0) return;
      cat.watch([((e.clientX - r.left) / r.width) * 2400, ((e.clientY - r.top) / r.height) * 1350]);
      if (e.pointerType !== 'touch') view.to({ x: -(e.clientX / innerWidth - 0.5) * 14, y: -(clamp(e.clientY / innerHeight) - 0.5) * 8 }, 1.1);
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    return () => {
      stop();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
    };
  }, []);

  return (
    <div className={s.room} data-live={live || undefined}>
      <div ref={world} className={s.world} data-mood={MOODS[mood] || undefined}>
        <img src="/home/room.webp" data-img="done" width={2400} height={1350} alt="불 꺼진 방에서 헤드셋을 쓰고 노란 목도리를 두른 사람이 모니터 세 대 앞에 앉아 코딩하는 뒷모습. 모니터 위에는 검은 고양이가 엎드려 이쪽을 봅니다." fetchPriority="high" />
        <canvas ref={glass} className={s.live} aria-hidden="true" />
        {children}
        <canvas ref={actors} className={s.live} aria-hidden="true" />
        {!live && <img src="/home/room-still.webp" data-img="done" width={1420} height={1230} alt="" className={s.live} fetchPriority="high" />}
        <span className={s.mood} aria-hidden="true" />
        <button type="button" className={s.cat} aria-label="고양이 쓰다듬기" onClick={() => (cue.current.pet(), track('room_touch', { what: 'cat' }))} />
        <button type="button" className={s.game} aria-label="화면 속 공룡 뛰게 하기" onClick={() => (cue.current.jump(), track('room_touch', { what: 'dino' }))} />
        <button type="button" className={s.lamp} aria-label="방 조명 바꾸기" onClick={() => (setMood((m) => (m + 1) % MOODS.length), track('room_touch', { what: 'lamp' }))} />
      </div>
    </div>
  );
}

/** 잔에서 오르는 김. 옅은 덩이가 흔들리며 올라가 풀립니다. */
function steam(p: Painter, x: number, y: number) {
  const now = performance.now() / 1000;
  for (let i = 0; i < 6; i++) {
    const u = (now * 0.24 + i / 6) % 1;
    p.sprite('light', x - 6 + Math.sin(u * 5 + i * 2.1) * 9 * u, y - u * 74, 0, 0.16 + u * 0.3, 0.24 + u * 0.36, { alpha: 0.2 * Math.sin(u * Math.PI) });
  }
}
