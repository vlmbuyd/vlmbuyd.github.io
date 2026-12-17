'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { vars } from '@/lib/css';
import s from './JournalRail.module.css';

type Entry = {
  id: string;
  title: string;
  label?: string;
  excerpt?: string;
  date: string;
  dateLabel: string;
  picture: ReactNode;
};

const number = (n: number) => String(n).padStart(2, '0');

export default function JournalRail({ entries }: { entries: Entry[] }) {
  const [active, setActive] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const last = entries.length - 1;

  useLayoutEffect(() => {
    const rail = strip.current;
    if (!rail) return;
    const reveal = () => {
      if (rail.scrollWidth <= rail.clientWidth) return;
      const book = rail.children[active] as HTMLElement;
      const start = book.offsetLeft;
      const end = start + book.offsetWidth;
      // 책등을 펼쳐도 위아래로 읽던 위치는 그대로 둡니다.
      if (start < rail.scrollLeft) rail.scrollLeft = start;
      else if (end > rail.scrollLeft + rail.clientWidth) rail.scrollLeft = end - rail.clientWidth;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [active]);

  if (!entries.length) return null;
  const current = entries[active];
  return (
    <div className={s.shelf}>
      <div className={s.foot}>
        <div className={s.headlines} aria-live="polite" aria-atomic="true">
          {/* 가장 긴 제목의 높이만큼 자리를 잡아 사진이 위아래로 움직이지 않게 한다. */}
          {entries.map((entry) => (
            <span key={entry.id} aria-hidden="true">
              {entry.title} ↗
            </span>
          ))}
          <h3>
            <Link href={`/posts/${current.id}`} data-ph="journal_open" data-ph-index={active}>
              {current.title} <span aria-hidden="true">↗</span>
            </Link>
          </h3>
        </div>
        {entries.length > 1 && (
          <div className={s.controls}>
            <button type="button" aria-label="이전 글 미리보기" disabled={active === 0} onClick={() => setActive(active - 1)}>
              <svg viewBox="0 0 40 20" aria-hidden="true">
                <path d="M12 2 2 10l11 8M3 10q18-1 34 0" />
              </svg>
            </button>
            <span>
              {number(active + 1)} / {number(entries.length)}
            </span>
            <button type="button" aria-label="다음 글 미리보기" disabled={active === last} onClick={() => setActive(active + 1)}>
              <svg viewBox="0 0 40 20" aria-hidden="true">
                <path d="M27 2 38 10 27 18M37 10q-16 1-34 0" />
              </svg>
            </button>
          </div>
        )}
      </div>
      <div className={s.strip} ref={strip} style={vars({ '--count': entries.length })}>
        {entries.map(({ id, title, label, excerpt, picture }, i) => (
          <Link
            key={id}
            href={`/posts/${id}`}
            data-ph="journal_open"
            data-ph-index={i}
            className={s.book}
            data-open={active === i}
            aria-label={[label, title].filter(Boolean).join(' ')}
            aria-describedby={active === i && excerpt ? 'intro-' + id : undefined}
            onPointerMove={(e) => {
              // 키보드로 책을 펼칠 때 정지한 포인터 아래의 책이 다시 열리지 않게 합니다.
              if (e.pointerType === 'mouse' && i !== active) setActive(i);
            }}
            onFocus={(e) => {
              if (e.currentTarget.matches(':focus-visible')) setActive(i);
            }}
            onKeyDown={(e) => {
              const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: last }[e.key];
              if (next === undefined || next < 0 || next > last || e.altKey || e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              strip.current?.querySelectorAll('a')[next]?.focus({ preventScroll: true });
            }}
          >
            <div className={s.picture} aria-hidden="true">
              {picture}
            </div>
            <span className={s.spine} aria-hidden="true">
              <span>{number(i + 1)}</span>
              <strong>{title.replace(/^[\d-]+주차:\s*/, '')}</strong>
            </span>
          </Link>
        ))}
      </div>
      <div className={s.preview}>
        <div className={s.caption}>
          {current.label && <span>{current.label}</span>}
          <time dateTime={current.date}>{current.dateLabel}</time>
        </div>
        {current.excerpt && <p id={'intro-' + current.id}>{current.excerpt}</p>}
      </div>
    </div>
  );
}
