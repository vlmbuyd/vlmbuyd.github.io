import clsx from 'clsx';
import s from './Mascot.module.css';

/** 첫 장의 게임판을 그리던 아이. 작은 크기에서는 앞머리와 눈웃음만 남긴다. */
export default function Mascot({ size = 44, mood = 'idle', className }: { size?: number; mood?: 'idle' | 'still'; className?: string }) {
  return (
    <svg className={clsx(s.mascot, mood === 'idle' && s.idle, className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g filter="url(#pencil-mark)" stroke="currentColor" strokeWidth="3.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path className={s.tuft} d="M29 16Q30 6 20 5M29 15Q32 5 39 6" />
        <path d="M10 34C0 33 4 47 13 46Q20 61 40 57C53 55 58 45 55 32" />
        <path fill="var(--accent)" d="M9 35C2 18 21 10 36 14Q55 15 60 35Q50 35 44 30L46 35Q37 35 28 27Q23 36 15 37Z" />
        <path strokeWidth="4.7" d="M26 40v1.8M45 39v1.8" />
        <path strokeWidth="3.3" d="M32 48q4 5 9-1" />
      </g>
    </svg>
  );
}
