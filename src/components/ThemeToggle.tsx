'use client';
import { PENCILS, STROKE } from '@ds/tokens';
import Doodle from './Doodle';
import clsx from 'clsx';
import { toggleTheme } from '@/scripts/site';
import s from './ThemeToggle.module.css';

/**
 * 고리 두른 행성과 궤도 위 초승달. 누른 자리에서 새 색이 원처럼 퍼지고,
 * 두 그림은 버튼 아래를 축으로 한 호를 따라 뜨고 집니다. 마우스를 올리면 작은 위성 하나가 궤도를 한 바퀴 돕니다.
 */
export default function ThemeToggle({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={clsx(s.theme, className)}
      aria-label="화면 색 바꾸기: 먹빛 밤과 남색 밤"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
    >
      <Doodle className={s.planet} name="ringplanet" ink="currentColor" tint={PENCILS.ochre} weight={STROKE.themeIcon} />
      <Doodle className={s.moon} name="orbitmoon" ink="currentColor" tint={PENCILS.blue} accent="var(--accent)" weight={STROKE.themeIcon} />
      <span className={s.satellite} aria-hidden="true" />
    </button>
  );
}
