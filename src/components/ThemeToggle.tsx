'use client';
import { PENCILS, STROKE } from '@ds/tokens';
import Doodle from './Doodle';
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
      <Doodle className={s.sun} name="morninglight" ink="currentColor" tint={PENCILS.ochre} weight={STROKE.themeIcon} />
      <Doodle className={s.moon} name="nightcrescent" ink="currentColor" tint={PENCILS.blue} accent="var(--accent)" weight={STROKE.themeIcon} />
    </button>
  );
}
