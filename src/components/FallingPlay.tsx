'use client';
/** FAll:ing 그림에 손을 올리고 누를 때의 반응. 고개는 손끝을 따라가고, 누르면 하냥이가 공중에서 한 바퀴 구르고 병아리가 튀어 오릅니다. */
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 손가락으로 누른 뒤 신나 있는 시간(ms) */
const GLEE = 2600;

export default function FallingPlay({ className, children }: { className: string; children: ReactNode }) {
  const box = useRef<HTMLButtonElement>(null);
  const [glee, setGlee] = useState(false);
  const timer = useRef(0);

  // 화면 밖에 있을 때는 움직임을 멈춥니다.
  useEffect(() => {
    const el = box.current!;
    const seen = new IntersectionObserver(([e]) => el.toggleAttribute('data-away', !e.isIntersecting));
    seen.observe(el);
    return () => {
      seen.disconnect();
      clearTimeout(timer.current);
    };
  }, []);

  const look = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const r = box.current!.getBoundingClientRect();
    box.current!.style.setProperty('--look-x', ((e.clientX - r.left) / r.width - 0.5).toFixed(2));
    box.current!.style.setProperty('--look-y', ((e.clientY - r.top) / r.height - 0.5).toFixed(2));
  };
  const rest = () => {
    box.current!.style.removeProperty('--look-x');
    box.current!.style.removeProperty('--look-y');
  };

  const tumble = () => {
    setGlee(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setGlee(false), GLEE);
    const roll = box.current!.querySelector('[data-roll]')!;
    if (still() || roll.getAnimations().some((a) => a.id === 'roll')) return;
    roll.animate(
      [
        { transform: 'none', easing: 'cubic-bezier(0.4, 0, 0.7, 0.4)' },
        { transform: 'rotate(14deg) translateY(2%)', offset: 0.16, easing: 'cubic-bezier(0.45, 0.05, 0.35, 1)' },
        { transform: 'rotate(-368deg)', offset: 0.84, easing: 'ease-in-out' },
        { transform: 'rotate(-360deg)' },
      ],
      { id: 'roll', duration: 1500 },
    );
    box.current!.querySelector('[data-hop]')!.animate(
      [
        { transform: 'none', easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
        { transform: 'translate(-1%, -9%) rotate(-3deg)', offset: 0.3, easing: 'cubic-bezier(0.5, 0, 0.7, 0.4)' },
        { transform: 'translateY(1%)', offset: 0.62, easing: 'ease-out' },
        { transform: 'translateY(-1.6%)', offset: 0.8, easing: 'ease-in' },
        { transform: 'none' },
      ],
      { duration: 1000, delay: 220 },
    );
  };

  return (
    <button ref={box} type="button" className={className} data-glee={glee || undefined} onPointerMove={look} onPointerLeave={rest} onClick={tumble} aria-label="하늘에서 떨어지는 하냥이와 병아리 그림. 누르면 한 바퀴 구릅니다.">
      {children}
    </button>
  );
}
