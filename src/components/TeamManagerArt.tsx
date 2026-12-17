import clsx from 'clsx';
import { useId } from 'react';
import s from './ProjectCard.module.css';

export default function TeamManagerArt({ shape = 'wide' }: { shape?: 'card' | 'wide' }) {
  const id = useId();
  return (
    <div className={clsx(s.stage, s.teamArt, shape === 'wide' && s.wideArt)} aria-hidden="true">
      <svg viewBox="-36 -28 392 260" fill="none">
        <defs>
          <linearGradient id={id} x1="0" y1="0.2" x2="1" y2="0.8">
            <stop stopColor="#555aff" />
            <stop offset=".6" stopColor="#6093ff" />
            <stop offset="1" stopColor="#79acff" />
          </linearGradient>
        </defs>
        <g filter="url(#pencil-mark)">
          {/* 연필 필터가 로고의 둥근 획 끝까지 덮도록 여백을 둡니다. */}
          <rect x="-4" y="-4" width="328" height="212" />
          <path d="M28 88L92 32 92 176 176 28 196 168 272 28 292 168" stroke={`url(#${id})`} strokeWidth="60" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
}
