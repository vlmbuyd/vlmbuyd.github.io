'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import { underlinePath } from '@/lib/handmark';
import s from './diary.module.css';

type DiaryItem = {
  id: string;
  date: string;
  iso: string;
  when?: string;
  title?: string;
  preview: string;
  html: string;
  /** 이 장에만 곁들이는 작은 그림 */
  margin?: ReactNode;
};

const monthOf = (item: DiaryItem) => Number(item.iso.slice(5, 7));

type Props = {
  year: number;
  years: number[];
  items: DiaryItem[];
  children: ReactNode;
};

export default function DiaryBrowser({ year, years, items, children }: Props) {
  const [current, setCurrent] = useState(items[0]?.id);
  const listRef = useRef<HTMLUListElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const index = items.findIndex((item) => item.id === current);
  // 본문은 달마다 묶어 두고, 목차에도 달이 바뀌는 자리에 표시를 둡니다.
  const months = useMemo(() => {
    const groups: { month: number; start: number; items: DiaryItem[] }[] = [];
    items.forEach((item, i) => {
      const month = monthOf(item);
      if (groups.at(-1)?.month !== month) groups.push({ month, start: i, items: [] });
      groups.at(-1)!.items.push(item);
    });
    return groups;
  }, [items]);

  const go = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setCurrent(id);
    history.replaceState(history.state, '', '#' + encodeURIComponent(id));
    const smooth = Math.abs(el.getBoundingClientRect().top) < innerHeight && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' });
  }, []);

  // 본문을 움직이지 않고 목차 안에서만 읽고 있는 날짜를 따라갑니다.
  useEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>('[aria-current]');
    if (!list || !row || list.scrollHeight <= list.clientHeight) return;
    const top = row.offsetTop;
    if (top < list.scrollTop || top + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top - list.clientHeight / 3;
    }
  }, [current]);

  useEffect(() => {
    const pages = Array.from(feedRef.current?.querySelectorAll<HTMLElement>('[data-entry]') ?? []);
    if (!pages.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = Math.min(192, Math.max(innerHeight * 0.24, 158));
      const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const page = bottom ? pages.at(-1) : pages.findLast((p) => p.getBoundingClientRect().top <= line);
      setCurrent((page ?? pages[0]).id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const target = pages.find((page) => page.id === location.hash.slice(1));
    let active = true;
    if (target) {
      document.fonts.ready.then(() => {
        if (active) target.scrollIntoView({ behavior: 'instant' });
      });
    }
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [items]);

  // 스크롤해 내려가며 장이 하나씩 떠오르게 합니다. 움직임을 줄이는 설정에서는 그대로 둡니다.
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pages = Array.from(feed.querySelectorAll<HTMLElement>('[data-entry]'));
    const show = (el: Element) => el.setAttribute('data-shown', '');
    const target = pages.find((page) => page.id === decodeURIComponent(location.hash.slice(1)));
    if (target) show(target);
    feed.setAttribute('data-reveal', '');
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          if (!record.isIntersecting) continue;
          show(record.target);
          observer.unobserve(record.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    pages.forEach((page) => observer.observe(page));
    return () => observer.disconnect();
  }, [items]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      const target = items[index + step];
      if (target) {
        e.preventDefault();
        go(target.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, go, items]);

  return (
    <div className={s.browser}>
      <aside className={s.side}>
        <Link className={s.back} href={`/diary/#${year}`}>← 연도별 기록</Link>
        <nav className={s.years} aria-label="연도별 기록">
          {years.map((y) => (
            <Link key={y} className="hand" href={`/diary/${y}/`} prefetch={false} aria-current={y === year ? 'page' : undefined}>
              {y}
              <svg className={s.yearStroke} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                <path d={underlinePath('diary' + y)} pathLength={1} />
              </svg>
            </Link>
          ))}
        </nav>
        <select className={s.picker} aria-label="연도 선택" value={year} onChange={(e) => router.push(`/diary/${e.target.value}/`)}>
          {years.map((y) => <option key={y} value={y}>{y}년</option>)}
        </select>
        {items.length > 0 && (
          <>
            <div className={s.progress} aria-hidden="true">
              <span className={s.progressBar} style={{ '--p': (index + 1) / items.length } as CSSProperties} />
              <span className="mono">{index + 1} / {items.length}</span>
            </div>
            <label className={s.dates}>
              <span aria-hidden="true">{items[index].date.slice(3)}</span>
              <select aria-label="날짜 선택" value={current} onChange={(e) => go(e.target.value)}>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>{item.date.slice(3)} {item.title ?? item.preview}</option>
                ))}
              </select>
            </label>
            <ul ref={listRef} className={s.list} aria-label={`${year}년 기록 목차`}>
              {items.map((item, i) => (
                <Fragment key={item.id}>
                  {(i === 0 || monthOf(items[i - 1]) !== monthOf(item)) && (
                    <li className={s.listMonth} aria-hidden="true">{monthOf(item)}월</li>
                  )}
                  <li>
                    <a
                      href={`#${item.id}`}
                      className={clsx(s.row, item.id === current && s.rowOn)}
                      aria-current={item.id === current ? 'location' : undefined}
                      onClick={(event) => {
                        if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
                        event.preventDefault();
                        go(item.id);
                      }}
                    >
                      <time dateTime={item.iso} className="mono">{item.date.slice(3)}</time>
                      <span className={clsx(s.rowText, item.title && s.rowTitled)}>{item.title ?? item.preview}</span>
                    </a>
                  </li>
                </Fragment>
              ))}
            </ul>
          </>
        )}
      </aside>
      <div className={s.main}>
        {children}
        <div ref={feedRef} className={s.feed}>
          {months.map((group) => (
            <section key={group.start} className={s.month} aria-labelledby={`month-${group.start}`}>
              <h2 id={`month-${group.start}`} className={s.monthMark}>
                <span className="hand">{group.month}월</span>
                <span className={s.monthCount}>{group.items.length}편</span>
              </h2>
              {group.items.map((item, j) => {
                const i = group.start + j;
                return (
                  <Sheet
                    key={item.id}
                    item={item}
                    current={item.id === current}
                    newer={items[i - 1]}
                    older={items[i + 1]}
                    onTurn={(step) => go(items[i + step].id)}
                  />
                );
              })}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/** 한 장. 양쪽 가장자리가 넘기는 자리입니다. */
function Sheet({
  item,
  current,
  newer,
  older,
  onTurn,
}: {
  item: DiaryItem;
  current: boolean;
  newer?: DiaryItem;
  older?: DiaryItem;
  onTurn: (step: 1 | -1) => void;
}) {
  return (
    <article className={s.sheet} data-entry={item.id} data-current={current || undefined} id={item.id} aria-labelledby={`h-${item.id}`}>
      <header className={s.sheetHead}>
        <time className="mono" dateTime={item.iso}>
          {item.date}
        </time>
        {item.when && <span>{item.when}</span>}
      </header>
      <h3 id={`h-${item.id}`} className={clsx(s.sheetTitle, !item.title && 'sr-only')}>
        {item.title ?? item.preview}
      </h3>
      {item.margin && (
        <div className={s.margin} aria-hidden="true">
          {item.margin}
        </div>
      )}
      <div className={s.body} dangerouslySetInnerHTML={{ __html: item.html }} />
      {newer && (
        <button
          type="button"
          className={clsx(s.edge, s.edgePrev)}
          onClick={() => onTurn(-1)}
          aria-label={`이전 기록 ${newer.date}`}
          tabIndex={-1}
        >
          <span className={s.edgeHint} aria-hidden="true">←</span>
        </button>
      )}
      {older && (
        <button
          type="button"
          className={clsx(s.edge, s.edgeNext)}
          onClick={() => onTurn(1)}
          aria-label={`다음 기록 ${older.date}`}
          tabIndex={-1}
        >
          <span className={s.edgeHint} aria-hidden="true">→</span>
        </button>
      )}
    </article>
  );
}
