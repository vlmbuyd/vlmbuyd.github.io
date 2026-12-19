'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { vars } from '@/lib/css';
import s from './JournalRail.module.css';

export type RailEntry = {
  id: string;
  href: string;
  title: string;
  label?: string;
  excerpt?: string;
  date?: string;
  dateLabel?: string;
  /** 날짜 옆에 덧붙일 짧은 정보 (저자, 밑줄 수 등) */
  meta?: string[];
  /** 시리즈 안에서의 차례 번호 (예: 04). 주면 놓인 순서 대신 이 번호를 책등과 펼친 사진에 씁니다. */
  number?: string;
  picture: ReactNode;
  /** 연도별 기록은 사진을 받기 전까지 일기장 표지를 펼칩니다. */
  cover?: boolean;
};

const number = (n: number) => String(n).padStart(2, '0');

/** 포인터가 책등 위를 빠르게 지나갈 때마다 펼치지 않도록 잠깐 머문 책만 엽니다. */
const HOVER_DELAY = 90;

type Props = {
  entries: RailEntry[];
  /** journal: 사진을 흑백으로 접어 두는 회고, book: 표지를 흑백 사진처럼 접어 두고 펼치면 책을 세워 보여 주는 기록 */
  kind?: 'journal' | 'book' | 'year';
  initialIndex?: number;
  onVisit?: (id: string) => void;
  noun?: string;
  track?: string;
};

export default function JournalRail({ entries, kind = 'journal', noun = '글', track = 'journal_open', initialIndex = 0, onVisit }: Props) {
  const [active, setActive] = useState(initialIndex);
  const years = kind === 'year';
  const strip = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const last = entries.length - 1;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useLayoutEffect(() => {
    const rail = strip.current;
    if (!rail) return;
    const reveal = () => {
      if (rail.scrollWidth <= rail.clientWidth) return;
      const book = rail.children[active] as HTMLElement | undefined;
      if (!book) return;
      const start = book.offsetLeft;
      const end = start + book.offsetWidth;
      // 책등을 펼쳐도 위아래로 읽던 위치는 그대로 둡니다.
      if (start < rail.scrollLeft) rail.scrollTo({ left: start, behavior: 'smooth' });
      else if (end > rail.scrollLeft + rail.clientWidth) rail.scrollTo({ left: end - rail.clientWidth, behavior: 'smooth' });
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [active]);

  if (!entries.length) return null;
  const current = entries[Math.min(active, last)];
  const open = (i: number) => {
    window.clearTimeout(timer.current);
    setActive(i);
  };
  return (
    <div className={s.shelf} data-kind={kind}>
      {years && (
        <div className={s.yearTabs} role="group" aria-label="연도별 미리보기">
          {entries.map((entry, i) => (
            <button key={entry.id} type="button" aria-pressed={active === i} onClick={() => open(i)}>
              {entry.number}
            </button>
          ))}
        </div>
      )}
      <div className={s.foot}>
        <div className={s.headlines} aria-live="polite" aria-atomic="true">
          {/* 가장 긴 제목의 높이만큼 자리를 잡아 사진이 위아래로 움직이지 않게 한다. */}
          {entries.map((entry) => (
            <span key={entry.id} aria-hidden="true">
              {entry.title} ↗
            </span>
          ))}
          <h3 key={current.id}>
            <Link href={current.href} prefetch={years ? false : undefined} onNavigate={() => onVisit?.(current.id)} data-ph={track} data-ph-index={active}>
              {current.title} <span aria-hidden="true">↗</span>
            </Link>
          </h3>
        </div>
        {entries.length > 1 && (
          <div className={s.controls}>
            <button type="button" aria-label={`이전 ${noun} 미리보기`} disabled={active === 0} onClick={() => open(active - 1)}>
              <svg viewBox="0 0 40 20" aria-hidden="true">
                <path d="M12 2 2 10l11 8M3 10q18-1 34 0" />
              </svg>
            </button>
            <span>
              {years ? current.label : `${current.number ?? number(active + 1)} / ${number(entries.length)}`}
            </span>
            <button type="button" aria-label={`다음 ${noun} 미리보기`} disabled={active === last} onClick={() => open(active + 1)}>
              <svg viewBox="0 0 40 20" aria-hidden="true">
                <path d="M27 2 38 10 27 18M37 10q-16 1-34 0" />
              </svg>
            </button>
          </div>
        )}
      </div>
      <div className={s.strip} ref={strip} style={vars({ '--count': entries.length })} onPointerLeave={() => window.clearTimeout(timer.current)}>
        {entries.map(({ id, href, title, label, excerpt, picture, cover, number: no }, i) => (
          <Link
            key={id}
            href={href}
            prefetch={years ? false : undefined}
            onNavigate={() => onVisit?.(id)}
            data-ph={track}
            data-ph-index={i}
            className={s.book}
            data-open={active === i}
            aria-label={[label, title].filter(Boolean).join(' ')}
            aria-describedby={active === i && excerpt ? 'intro-' + id : undefined}
            onPointerEnter={(e) => {
              // 키보드로 책을 펼칠 때 정지한 포인터 아래의 책이 다시 열리지 않게 합니다.
              window.clearTimeout(timer.current);
              if (e.pointerType !== 'mouse' || i === active) return;
              timer.current = window.setTimeout(() => setActive(i), HOVER_DELAY);
            }}
            onFocus={(e) => {
              if (e.currentTarget.matches(':focus-visible')) open(i);
            }}
            onKeyDown={(e) => {
              const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: last }[e.key];
              if (next === undefined || next < 0 || next > last || e.altKey || e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              const link = strip.current?.querySelectorAll('a')[next];
              if (years && !link?.offsetWidth) {
                open(next);
                requestAnimationFrame(() => link?.focus({ preventScroll: true }));
              } else {
                link?.focus({ preventScroll: true });
              }
            }}
          >
            <div className={s.picture} data-cover={cover || undefined} aria-hidden="true">
              {kind === 'book' || cover ? (
                <>
                  <div className={s.backdrop}>{picture}</div>
                  <div className={s.front}>{picture}</div>
                </>
              ) : (
                picture
              )}
            </div>
            {no && !cover && (
              <span className={s.openNumber} aria-hidden="true">
                {no}
              </span>
            )}
            <span className={s.spine} aria-hidden="true">
              <span>{no ?? number(i + 1)}</span>
              <strong>{title.replace(/^[\d-]+주차:\s*/, '')}</strong>
            </span>
          </Link>
        ))}
      </div>
      <div className={s.preview} key={current.id}>
        <div className={s.caption}>
          {current.label && <span>{current.label}</span>}
          {current.date && <time dateTime={current.date}>{current.dateLabel}</time>}
          {years && current.meta?.length ? (
            <Link href={current.href} prefetch={false} onNavigate={() => onVisit?.(current.id)} data-ph={track} data-ph-index={active}>
              {current.meta[0]} 읽기 <span aria-hidden="true">↗</span>
            </Link>
          ) : (
            current.meta?.map((m) => <span className={s.meta} key={m}>{m}</span>)
          )}
        </div>
        {current.excerpt && <p id={'intro-' + current.id}>{current.excerpt}</p>}
      </div>
    </div>
  );
}
