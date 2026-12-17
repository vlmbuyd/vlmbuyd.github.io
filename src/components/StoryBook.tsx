'use client';

import { useEffect, useRef, useState } from 'react';
import { STORY_PAGES } from '@/data/resume';
import { track } from '@/scripts/analytics';
import HeroSketch from './HeroSketch';
import s from './StoryBook.module.css';

export default function StoryBook({ index, onIndex }: { index: number; onIndex: (n: number) => void }) {
  const [previous, setPrevious] = useState<number | null>(null);
  const timer = useRef<number>(undefined);
  const start = useRef<number | null>(null);
  const count = STORY_PAGES.length;
  const last = index === count - 1;
  const go = (n: number, how: string) => {
    if (n === index || n < 0 || n >= count) return;
    setPrevious(index);
    onIndex(n);
    track('story_page', { page: n + 1, how });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPrevious(null), 600);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <section
      className={s.book}
      aria-roledescription="그림책"
      aria-label="소개 그림책"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        go(index + (e.key === 'ArrowRight' ? 1 : -1), 'key');
      }}
    >
      <div
        className={s.stack}
        data-reverse={previous !== null && previous > index}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = e.clientX;
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerUp={(e) => {
          if (!e.isPrimary || start.current === null) return;
          const dx = e.clientX - start.current;
          start.current = null;
          if (Math.abs(dx) > 42) go(index + (dx < 0 ? 1 : -1), 'swipe');
          else if (Math.abs(dx) < 8) {
            const rect = e.currentTarget.getBoundingClientRect();
            const back = e.clientX - rect.left < rect.width * 0.27 && index > 0;
            go(back ? index - 1 : last ? 0 : index + 1, 'turn');
          }
        }}
        aria-hidden="true"
      >
        {previous !== null && (
          <div key={'old' + previous} className={s.leaf}>
            <HeroSketch art={STORY_PAGES[previous].art} />
          </div>
        )}
        <div key={index} className={s.page}>
          <HeroSketch art={STORY_PAGES[index].art} />
        </div>
      </div>
      <div className={s.nav}>
        <button type="button" onClick={() => go(index - 1, 'prev')} disabled={!index} aria-label="이전 장">
          <svg width="32" height="24" viewBox="0 0 32 24" aria-hidden="true">
            <path d="M29 12Q16 11 3 13m8-8-8 8 9 6" />
          </svg>
        </button>
        <span className={s.count} aria-live="polite">
          {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>
        <button type="button" onClick={() => go(last ? 0 : index + 1, 'next')}>
          {last ? '첫 장' : '다음 장'}
          <svg width="40" height="24" viewBox="0 0 40 24" aria-hidden="true">
            <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
          </svg>
        </button>
      </div>
    </section>
  );
}
