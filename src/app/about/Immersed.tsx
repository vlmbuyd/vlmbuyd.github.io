'use client';
/**
 * 하루 종일 제품 생각을 하는 나. 표지의 내가 헤드폰을 쓰고 두드리는 동안(puppet/focus.ts) 떠올리고, 그리고, 짜고, 살피는 일이 머리 둘레를 천천히 돕니다.
 * 이름표는 달지 않고 그림만으로 알아보게 합니다. 손을 올려도 멈추지 않습니다. 움직임은 scenes.module.css 에 있습니다.
 * 화면 가까이 왔을 때 그림을 받아 움직이고, 움직임 줄이기 설정이나 WebGL 이 없는 기기에서는 멈춘 그림을 보여 줍니다.
 */
import { useEffect, useRef, useState } from 'react';
import { vars } from '@/lib/css';
import { Focus } from './puppet/focus';
import { DUSK, type Box } from './puppet/painter';
import { play } from './puppet/run';
import s from './scenes.module.css';

/** 그림 칸이 담는 낙서 칸. 왼쪽 위가 (X, Y)이고 너비가 W, 높이가 H 입니다. scripts/ink/stills.mjs 의 focus 와 같습니다. */
const [X, Y, W, H] = [-36, -192, 236, 200];

const ring = (x: number, y: number, r: number) => `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}`;
/** 머리 둘레를 도는 것. 떠올린 전구, 곡선을 긋는 펜 도구, 코드 창, 버그를 비춘 돋보기입니다. d 는 색을 칠하는 면, line 은 그 위의 선입니다. */
const WORK = [
  { tint: 'ochre', d: 'M30 4C17 4 10 13 10 23C10 32 17 35 20 42L40 41C43 35 50 31 50 22C50 12 42 4 30 4Z', line: 'M21 47L39 46M24 53L36 52M22 25L27 21L30 27L33 21L38 24M30 27L30 41' },
  { tint: 'rose', d: 'M25 38L30 18L43 5L57 18L45 32Z', line: `M25 38L39 23${ring(41, 21, 2.6)}M25 38C17 47 11 33 4 51M25 38L7 21M1 48L7 48L7 54L1 54Z${ring(6, 20, 2.6)}` },
  { tint: 'blue', d: 'M3 9L57 7L58 50L4 52Z', line: 'M3 19L57 17M10 14L11 14M17 14L18 14M20 27L13 35L20 42M40 26L47 33L40 41M33 25L27 43' },
  { tint: 'sage', d: ring(25, 25, 21), line: 'M41 41L55 55M25 17C17 17 16 36 25 36C34 36 33 17 25 17ZM25 18L25 36M17 21L12 18M16 27L10 27M17 32L12 36M33 21L38 18M34 27L40 27M33 32L38 36M22 17L19 12M28 17L31 12' },
] as const;

export default function Immersed() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const [el, cv] = [box.current, canvas.current];
    if (!el || !cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let at: Box | null = null;
    const ro = new ResizeObserver(() => {
      const k = el.clientWidth / W;
      at = k ? { x: -X * k, y: -Y * k, k } : null;
    });
    ro.observe(el);
    const show = new Focus();
    const { stop } = play({ canvas: cv, paper: DUSK, ring: 1.8, frame: () => at, show: () => show, ready: () => setLive(true), lost: () => setLive(false) });
    return () => {
      stop();
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={box} className={s.immersed} data-live={live || undefined} role="img" aria-label="헤드폰을 쓰고 노트북에 빠져 있는 내 머리 둘레를 전구, 펜 도구, 코드 창, 버그를 비춘 돋보기가 돌고, 곁에는 검은 고양이가 앉아 있는 그림">
      <div className={s.orbit} aria-hidden="true">
        <div className={s.turn}>
          {WORK.map(({ tint, d, line }, i) => (
            <span key={tint} className={s.item} style={vars({ '--x': Math.cos(((i + 0.5) * Math.PI) / 2).toFixed(4), '--y': Math.sin(((i + 0.5) * Math.PI) / 2).toFixed(4), '--tint': `var(--pencil-${tint})`, '--i': i })}>
              <svg className={s.level} viewBox="0 0 60 58">
                <g filter="url(#pencil)">
                  <path className={s.tinted} d={d} />
                  <path d={line} />
                </g>
              </svg>
            </span>
          ))}
        </div>
      </div>
      <img className={s.still} src="/about/still-focus.webp" data-img="done" width={W * 4} height={H * 4} loading="lazy" decoding="async" alt="" />
      <canvas ref={canvas} className={s.moving} />
    </div>
  );
}
