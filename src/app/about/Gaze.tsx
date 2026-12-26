'use client';
/** 손이 놓인 자리(--gx, --gy, -1~1)를 부드럽게 따라가는 칸. 손이 멈추면 셈도 멈춥니다. */
import { useEffect, useRef, type ReactNode } from 'react';

export default function Gaze({ className, label, children }: { className: string; label: string; children: ReactNode }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = box.current!;
    if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    const [now, to] = [[0, 0], [0, 0]];
    let frame = 0;
    const tick = () => {
      frame = 0;
      for (const a of [0, 1]) now[a] += (to[a] - now[a]) * 0.075;
      el.style.setProperty('--gx', now[0].toFixed(4));
      el.style.setProperty('--gy', now[1].toFixed(4));
      if (Math.abs(to[0] - now[0]) + Math.abs(to[1] - now[1]) > 0.002) frame = requestAnimationFrame(tick);
    };
    const aim = (x: number, y: number) => { to[0] = x; to[1] = y; frame ||= requestAnimationFrame(tick); };
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      aim(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1);
    };
    const leave = () => aim(0, 0);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(frame); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, []);
  return <section ref={box} className={className} aria-labelledby={label} data-draw="">{children}</section>;
}
