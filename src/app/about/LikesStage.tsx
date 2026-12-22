'use client';
/**
 * 개인적인 이야기의 그림(puppet/likes.ts). 글 옆의 빈 칸([data-cell])마다 작은 토막극을 하나씩 돌립니다.
 * WebGL 이 없거나 움직임 줄이기 설정이면 칸마다 멈춘 그림이 보입니다.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CELL, Likes } from './puppet/likes';
import { DUSK } from './puppet/painter';
import { play } from './puppet/run';
import s from './about.module.css';

export default function LikesStage({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const [el, cv] = [box.current, canvas.current];
    if (!el || !cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cells = [...el.querySelectorAll('[data-cell]')];
    const show = new Likes(() => {
      const at = cv.getBoundingClientRect();
      return cells.map((c) => {
        const r = c.getBoundingClientRect();
        return { x: r.left - at.left, y: r.top - at.top, k: r.width / CELL.w, on: r.bottom > -40 && r.top < innerHeight + 40 };
      });
    });
    const { stop } = play({ canvas: cv, frame: () => ({ x: 0, y: 0, k: 1 }), show: () => show, ready: () => setLive(true), lost: () => setLive(false), paper: DUSK });
    /* scripts/ink/stills.mjs 가 칸마다 보기 좋은 순간을 고릅니다. */
    const pose = (e: Event) => show.pose(...(e as CustomEvent<[number, number]>).detail);
    cv.addEventListener('ink-pose', pose);
    return () => {
      stop();
      cv.removeEventListener('ink-pose', pose);
    };
  }, []);
  return (
    <div ref={box} className={s.likes} data-live={live || undefined}>
      {children}
      <canvas ref={canvas} className={s.likesInk} aria-hidden="true" />
    </div>
  );
}
