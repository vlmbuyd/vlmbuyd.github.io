'use client';

import { lineBreaks } from '@/components/Lines';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { vars } from '@/lib/css';
import { underlinePath } from '@/lib/handmark';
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
  /** 기록이 없는 해는 책등의 연도만 표시합니다. */
  empty?: boolean;
};

const number = (n: number) => String(n).padStart(2, '0');

/** 포인터가 책등 위를 빠르게 지나갈 때마다 펼치지 않도록 잠깐 머문 책만 엽니다. */
const HOVER_DELAY = 90;
/** 연도는 사진이 크게 바뀌므로 조금 더 머문 뒤에 펼칩니다. */
const YEAR_HOVER_DELAY = 130;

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
  const [selected, setSelected] = useState(initialIndex);
  const years = kind === 'year';
  const strip = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const order = entries.flatMap((entry, i) => entry.empty ? [] : [i]);
  const active = order.includes(selected) ? selected : order[order.length - 1];
  const position = order.indexOf(active);
  const previous = order[position - 1];
  const next = order[position + 1];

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

  if (!order.length) return null;
  const current = entries[active];
  const open = (i: number) => {
    window.clearTimeout(timer.current);
    setSelected(i);
  };
  return (
    <div className={s.shelf} data-kind={kind}>
      {years && (
        <div className={s.yearTabs} role="group" aria-label="연도별 미리보기">
          {entries.map((entry, i) => (
            <button key={entry.id} type="button" className="hand" disabled={entry.empty} aria-pressed={active === i} onClick={() => open(i)}>
              {entry.number}
              <svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                <path d={underlinePath('diary' + entry.number)} pathLength={1} />
              </svg>
            </button>
          ))}
        </div>
      )}
      <div className={s.foot}>
        {years ? (
          <h3 className={s.yearHeading} aria-live="polite" aria-atomic="true">
            <Link href={current.href} prefetch={false} onNavigate={() => onVisit?.(current.id)} data-ph={track} data-ph-index={active}>
              <span className="hand">{current.number}<span className="sr-only">년</span></span>
              <span>{current.meta?.[0]} 읽기 <span aria-hidden="true">↗</span></span>
            </Link>
          </h3>
        ) : (
          <div className={s.headlines} aria-live="polite" aria-atomic="true">
            {/* 가장 긴 제목의 높이만큼 자리를 잡아 사진이 위아래로 움직이지 않게 한다. */}
            {entries.map((entry) => (
              <span key={entry.id} aria-hidden="true">
                {entry.title} ↗
              </span>
            ))}
            <h3 key={current.id}>
              <Link href={current.href} onNavigate={() => onVisit?.(current.id)} data-ph={track} data-ph-index={active}>
                {lineBreaks(current.title)} <span aria-hidden="true">↗</span>
              </Link>
            </h3>
          </div>
        )}
        {order.length > 1 && (
          <div className={s.controls}>
            <button type="button" aria-label={`이전 ${noun} 미리보기`} disabled={previous === undefined} onClick={() => open(previous)}>
              <svg viewBox="0 0 40 20" aria-hidden="true">
                <path d="M12 2 2 10l11 8M3 10q18-1 34 0" />
              </svg>
            </button>
            {!years && <span>{current.number ?? number(active + 1)} / {number(entries.length)}</span>}
            <button type="button" aria-label={`다음 ${noun} 미리보기`} disabled={next === undefined} onClick={() => open(next)}>
              <svg viewBox="0 0 40 20" aria-hidden="true">
                <path d="M27 2 38 10 27 18M37 10q-16 1-34 0" />
              </svg>
            </button>
          </div>
        )}
      </div>
      {years && (
        // 연도 바로 아래에 그 해를 한 줄로 부르는 말과 짧은 소개를 둡니다.
        <div className={s.preview} key={current.id}>
          {current.title && <p className={s.yearLead} data-page-field={current.id + '년 제목'}>{lineBreaks(current.title)}</p>}
          {current.excerpt && <p id={'intro-' + current.id} data-page-field={current.id + '년 소개'}>{lineBreaks(current.excerpt)}</p>}
        </div>
      )}
      <div className={s.strip} ref={strip} style={vars({ '--count': entries.length })} onPointerLeave={() => window.clearTimeout(timer.current)}>
        {entries.map(({ id, href, title, label, excerpt, picture, cover, number: no, empty }, i) => empty ? (
          <span key={id} className={s.book} data-empty onPointerEnter={() => window.clearTimeout(timer.current)}>
            <span className={s.spine}><span>{no}<span className="sr-only">년 기록 없음</span></span></span>
          </span>
        ) : (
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
              timer.current = window.setTimeout(() => setSelected(i), years ? YEAR_HOVER_DELAY : HOVER_DELAY);
            }}
            onFocus={(e) => {
              if (e.currentTarget.matches(':focus-visible')) open(i);
            }}
            onKeyDown={(e) => {
              const pos = order.indexOf(i);
              const target = { ArrowLeft: order[pos - 1], ArrowRight: order[pos + 1], Home: order[0], End: order.at(-1) }[e.key];
              if (target === undefined || e.altKey || e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              const link = strip.current?.children[target] as HTMLElement | undefined;
              if (years && !link?.offsetWidth) {
                open(target);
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
            {no && !cover && !years && (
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
      {!years && (
        <div className={s.preview} key={current.id}>
          <div className={s.caption}>
            {current.label && <span>{current.label}</span>}
            {current.date && <time dateTime={current.date}>{current.dateLabel}</time>}
            {current.meta?.map((m) => <span className={s.meta} key={m}>{m}</span>)}
          </div>
          {current.excerpt && <p id={'intro-' + current.id}>{lineBreaks(current.excerpt)}</p>}
        </div>
      )}
    </div>
  );
}
