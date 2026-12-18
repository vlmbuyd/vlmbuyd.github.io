'use client';
import clsx from 'clsx';
import s from './ToTop.module.css';

/** 맨 위로. 점선 궤적 끝에 별 하나가 걸려 있고, 손을 올리면 궤적이 그어지며 별이 위로 떠오릅니다. */
export default function ToTop({ className }: { className?: string }) {
  return (
    <button type="button" className={clsx(s.top, className)} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
      맨 위로
      <svg className={s.trail} viewBox="0 0 20 20" aria-hidden="true">
        <path className={s.path} d="M3 18 C4 11 8 7 13 5" />
        <path className={s.star} d="M15.5 1.5 V7.5 M12.5 4.5 H18.5" />
      </svg>
    </button>
  );
}
