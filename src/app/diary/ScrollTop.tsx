'use client';
/** 한참 내려왔을 때만 나타나는 맨 위로 버튼 */
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import s from './diary.module.css';

export default function ScrollTop() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const on = () => setShown(window.scrollY > 900);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <button
      type="button"
      className={clsx(s.toTop, shown && s.toTopShown)}
      onClick={() => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}
      aria-label="맨 위로"
      tabIndex={shown ? 0 : -1}
    >
      ↑
    </button>
  );
}
