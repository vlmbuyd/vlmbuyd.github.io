'use client';
/**
 * 한 해의 기록을 일기장처럼 넘겨 읽는 화면.
 * - 왼쪽: 연도 책갈피. 손글씨 연도에 마우스를 올리면 그해의 이름이 펼쳐지고, 지금 펼친 해에는 연필 동그라미가 그려집니다.
 *   아래에는 지금 읽는 달의 장을 늘 펼쳐 두고, 스크롤을 따라 지금 장에 연필 밑줄이 옮겨 갑니다.
 * - 가운데: 줄 공책 같은 장을 달마다 묶어 이어 붙입니다. 장이 화면에 들어올 때 한 장씩 내려앉습니다.
 * - 오른쪽: 글 목차처럼 연필 획을 두고, 마우스를 올리면 그해의 모든 장이 손글씨 목록으로 펼쳐집니다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import TocRail from '@/components/TocRail';
import PlanetLoader from '@/components/PlanetLoader';
import SketchFrame from '@/components/sketch/SketchFrame';
import { circlePath, underlinePath } from '@/lib/handmark';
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

type YearLink = { year: number; title: string; count: number };

const monthOf = (item: DiaryItem) => Number(item.iso.slice(5, 7));
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
/** 손글씨로 적는 날짜. 23.04.28 대신 4월 28일 금요일처럼 일기장에 적던 모양으로. */
const handDate = (iso: string) => {
  const d = new Date(iso + 'T00:00:00Z');
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WEEK[d.getUTCDay()]}요일`;
};
const short = (text: string, n = 18) => (text.length > n ? text.slice(0, n).trimEnd() + '…' : text);
const FROM_KEY = 'diary:from';

type Props = {
  year: number;
  years: YearLink[];
  items: DiaryItem[];
  children: ReactNode;
};

export default function DiaryBrowser({ year, years, items, children }: Props) {
  const [current, setCurrent] = useState(items[0]?.id);
  const [from, setFrom] = useState<number | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const index = items.findIndex((item) => item.id === current);
  const now = items[index];
  // 본문은 달마다 묶습니다.
  const months = useMemo(() => {
    const groups: { month: number; start: number; items: DiaryItem[] }[] = [];
    items.forEach((item, i) => {
      const month = monthOf(item);
      if (groups.at(-1)?.month !== month) groups.push({ month, start: i, items: [] });
      groups.at(-1)!.items.push(item);
    });
    return groups;
  }, [items]);
  // 왼쪽에는 지금 읽는 달의 장들을 늘 펼쳐 둡니다. 목차에 마우스를 올리지 않아도 어디쯤인지 보이게.
  const nowMonth = now ? months.find((g) => g.month === monthOf(now)) : undefined;
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>('[aria-current]');
    if (!list || !row) return;
    // 목록이 길면 지금 장이 목록 가운데쯤 오도록 목록 안에서만 굴립니다. 페이지는 움직이지 않습니다.
    const top = row.offsetTop - list.clientHeight / 2 + row.offsetHeight / 2;
    list.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [current]);
  // 오른쪽 목차: 달을 큰 제목으로, 그 달의 장을 작은 제목으로.
  const toc = useMemo(
    () =>
      months.flatMap((g) => [
        { slug: `m-${year}-${g.month}`, text: `${g.month}월`, depth: 2 },
        ...g.items.map((item) => ({ slug: item.id, text: `${Number(item.iso.slice(8))}일  ${short(item.title ?? item.preview)}`, depth: 3 })),
      ]),
    [months, year],
  );

  // 다른 해에서 건너왔으면 그 해를 기억해 두었다가, 책갈피에서 어디서 왔는지 잠깐 보여 줍니다.
  useEffect(() => {
    const prev = Number(sessionStorage.getItem(FROM_KEY));
    sessionStorage.removeItem(FROM_KEY);
    if (prev && prev !== year) {
      setFrom(prev);
      const t = setTimeout(() => setFrom(null), 900);
      return () => clearTimeout(t);
    }
  }, [year]);

  const go = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setCurrent(id);
    history.replaceState(history.state, '', '#' + encodeURIComponent(id));
    const smooth = Math.abs(el.getBoundingClientRect().top) < innerHeight && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' });
  }, []);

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
    const target = pages.find((page) => page.id === decodeURIComponent(location.hash.slice(1)));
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

  // 스크롤해 내려가며 장이 한 장씩 내려앉게 합니다. 움직임을 줄이는 설정에서는 그대로 둡니다.
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pages = Array.from(feed.querySelectorAll<HTMLElement>('[data-entry]'));
    const show = (el: Element) => el.setAttribute('data-shown', '');
    const target = pages.find((page) => page.id === decodeURIComponent(location.hash.slice(1)));
    if (target) show(target);
    feed.setAttribute('data-unfold', '');
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          if (!record.isIntersecting) continue;
          show(record.target);
          observer.unobserve(record.target);
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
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

  // 다른 해를 고르면 다음 장면이 준비될 때까지 행성이가 날아가는 화면으로 바로 덮습니다. 멈춘 듯한 틈이 없게.
  const [leaving, setLeaving] = useState<number | null>(null);
  const leave = (to: number) => {
    sessionStorage.setItem(FROM_KEY, String(year));
    router.prefetch(`/diary/${to}/`);
    setLeaving(to);
  };
  useEffect(() => {
    if (leaving === null) return;
    // 같은 해를 다시 고르거나 이동이 취소되면 덮개를 걷습니다.
    const t = setTimeout(() => setLeaving(null), 8000);
    return () => clearTimeout(t);
  }, [leaving]);

  return (
    <div className={s.browser}>
      <aside className={s.side}>
        <Link className={s.back} href={`/diary/#${year}`}>← 서재로</Link>
        <p className={clsx(s.sideLabel, 'hand')}>연도별 일기장</p>
        <ol className={s.years} aria-label="연도별 기록">
          {years.map((y) => {
            const on = y.year === year;
            return (
              <li key={y.year}>
                <Link
                  href={`/diary/${y.year}/`}
                  prefetch={false}
                  aria-current={on ? 'page' : undefined}
                  data-from={from === y.year || undefined}
                  className={s.yearLink}
                  onPointerEnter={() => !on && router.prefetch(`/diary/${y.year}/`)}
                  onFocus={() => !on && router.prefetch(`/diary/${y.year}/`)}
                  onClick={(e) => {
                    if (on || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    leave(y.year);
                  }}
                >
                  <span className={clsx(s.yearNum, 'hand')}>
                    {y.year}
                    <svg className={s.yearCircle} viewBox="0 0 120 60" preserveAspectRatio="none" aria-hidden="true">
                      <path d={circlePath('diary-year' + y.year)} pathLength={1} />
                    </svg>
                    <svg className={s.yearStroke} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                      <path d={underlinePath('diary' + y.year)} pathLength={1} />
                    </svg>
                  </span>
                  <span className={s.yearMore}>
                    <span>
                      <span className={clsx(s.yearTitle, 'hand')}>{y.title}</span>
                      <span className={s.yearCount}>{y.count}장</span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        {now && nowMonth && (
          <nav className={s.now} aria-label={`${nowMonth.month}월의 일기`}>
            <span className={s.nowLabel}>
              <span key={nowMonth.month} className={clsx(s.nowMonth, 'hand')}>{nowMonth.month}월의 일기</span>
              <span className={s.nowCount}>{nowMonth.items.length}장</span>
            </span>
            <ol key={nowMonth.month} ref={listRef} className={s.monthList}>
              {nowMonth.items.map((item) => {
                const on = item.id === current;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={on ? 'true' : undefined}
                      className={s.monthItem}
                      onClick={(e) => {
                        e.preventDefault();
                        go(item.id);
                      }}
                    >
                      <span className={clsx(s.monthDay, 'hand')}>{Number(item.iso.slice(8))}일</span>
                      <span className={s.monthTitle}>
                        {item.title ?? short(item.preview, 22)}
                        <svg className={s.monthMarkSvg} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                          <path d={underlinePath('now' + item.id)} pathLength={1} />
                        </svg>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
            <span className={s.progress} aria-hidden="true">
              <span className={s.progressBar} style={{ '--p': (index + 1) / items.length } as CSSProperties} />
              <span className="mono">{index + 1} / {items.length}</span>
            </span>
            <span className={s.keys} aria-hidden="true">← → 키로 한 장씩 넘겨요</span>
          </nav>
        )}
        <select className={s.picker} aria-label="연도 선택" value={year} onChange={(e) => { leave(Number(e.target.value)); router.push(`/diary/${e.target.value}/`); }}>
          {years.map((y) => <option key={y.year} value={y.year}>{y.year}년</option>)}
        </select>
        {items.length > 0 && (
          <label className={s.dates}>
            <span aria-hidden="true">{items[index].date.slice(3)}</span>
            <select aria-label="날짜 선택" value={current} onChange={(e) => go(e.target.value)}>
              {items.map((item) => (
                <option key={item.id} value={item.id}>{item.date.slice(3)} {item.title ?? item.preview}</option>
              ))}
            </select>
          </label>
        )}
      </aside>
      <div className={s.main}>
        {children}
        <div ref={feedRef} className={s.feed}>
          {months.map((group) => (
            <section key={group.start} className={s.month} aria-labelledby={`m-${year}-${group.month}`}>
              <h2 id={`m-${year}-${group.month}`} className={s.monthMark}>
                <span className="hand">{group.month}월</span>
                <span className={s.monthCount}>{group.items.length}장</span>
              </h2>
              {group.items.map((item, j) => {
                const i = group.start + j;
                return (
                  <Sheet
                    key={item.id}
                    item={item}
                    tilt={i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0}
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
      {leaving !== null && (
        <div className={s.leaving}>
          <PlanetLoader label={`${leaving}년 일기장을 펼치는 중`} />
        </div>
      )}
      {items.length > 1 && (
        <div className={s.toc}>
          <TocRail headings={toc} title={`${year}년의 일기`} hand ticks="top" />
        </div>
      )}
    </div>
  );
}

/** 한 장. 줄 공책 위에 적은 하루이고, 양쪽 가장자리가 넘기는 자리입니다. */
function Sheet({
  item,
  tilt,
  current,
  newer,
  older,
  onTurn,
}: {
  item: DiaryItem;
  tilt: -1 | 0 | 1;
  current: boolean;
  newer?: DiaryItem;
  older?: DiaryItem;
  onTurn: (step: 1 | -1) => void;
}) {
  return (
    <article
      className={s.sheet}
      data-entry={item.id}
      data-current={current || undefined}
      data-tilt={tilt}
      id={item.id}
      aria-labelledby={`h-${item.id}`}
    >
      <SketchFrame seed={`sheet:${item.id}`} radius={12} className={s.sheetFrame} />
      <span className={s.tape} aria-hidden="true" />
      <header className={s.sheetHead}>
        <time className="hand" dateTime={item.iso}>
          {handDate(item.iso)}
        </time>
        {item.when && <span className={s.when}>{item.when}</span>}
      </header>
      <h3 id={`h-${item.id}`} className={clsx(s.sheetTitle, 'hand', !item.title && 'sr-only')}>
        {item.title ?? item.preview}
        {item.title && (
          <svg className={s.titleStroke} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
            <path d={underlinePath('t' + item.id)} pathLength={1} />
          </svg>
        )}
      </h3>
      {item.margin && (
        <div className={s.margin} aria-hidden="true">
          {item.margin}
        </div>
      )}
      <div className={s.body} dangerouslySetInnerHTML={{ __html: item.html }} />
      <svg className={s.endMark} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
        <path d={underlinePath('end' + item.id)} pathLength={1} />
      </svg>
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
