'use client';
import clsx from 'clsx';
import { toggleTheme } from '@/scripts/site';
import s from './ThemeToggle.module.css';

/** 해와 달. 누른 자리에서 새 색이 원처럼 퍼집니다. */
export default function ThemeToggle({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={clsx(s.theme, className)}
      aria-label="밝은 화면과 어두운 화면 전환"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <g className={s.sun}>
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M5.2 18.8l1.6-1.6M17.2 6.8l1.6-1.6" />
        </g>
        <path className={s.moon} d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />
      </svg>
    </button>
  );
}
