import clsx from 'clsx';
import s from './Mascot.module.css';

/** 초승달과 고양이가 같은 선을 씁니다. 작은 탭 아이콘에도 실루엣을 남깁니다. */
export default function Mascot({ size = 44, mood = 'idle', className }: { size?: number; mood?: 'idle' | 'still'; className?: string }) {
  return (
    <svg className={clsx(s.mascot, mood === 'idle' && s.idle, className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path
        fill="currentColor"
        d="M29 6C10 10 1 27 7 44c6 16 25 21 40 11 6-4 10-11 11-20-5 6-10 8-15 8 3-4 4-9 2-13l-1-8-7 6q-4-1-8 1l-8-4 3 9q-1 3 1 6C14 34 15 15 29 6Z"
      />
      <path d="M31 35v2m8-3v2" stroke="var(--bg)" strokeWidth="3" strokeLinecap="round" />
      <path className={s.spark} fill="var(--accent)" d="M44 1c1 8 4 10 12 12-8 1-10 3-12 11-1-7-4-10-12-11 8-2 11-5 12-12Z" />
    </svg>
  );
}
