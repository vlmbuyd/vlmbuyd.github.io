import clsx from 'clsx';
import s from './Mascot.module.css';

/** 유월의 y에서 날아오르는 종이비행기. */
export default function Mascot({ size = 44, mood = 'idle', className }: { size?: number; mood?: 'idle' | 'still'; className?: string }) {
  return (
    <svg className={clsx(s.mascot, mood === 'idle' && s.idle, className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g filter="url(#pencil)">
        <g fill="none" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 14Q6 47 29 15C24 31 19 60 7 55C-3 49 23 38 36 33" />
          <path d="M25 25L60 7 48 41 39 31Z" fill="var(--accent)" stroke="var(--accent)" />
          <path d="M29 25L56 11 40 29Z" fill="currentColor" strokeWidth="2.4" />
          <path d="m39 31 18-20" stroke="var(--bg)" strokeWidth="3.1" />
        </g>
        <path className={s.spark} fill="var(--accent)" d="M33 41Q34 50 43 51Q35 52 33 61Q31 52 23 51Q32 49 33 41Z" />
      </g>
    </svg>
  );
}
