'use client';
/**
 * 한 해의 기록을 일기장처럼 넘겨 읽는 화면.
 * - 왼쪽: 그해의 목차 하나만 늘 떠 있습니다. 달 이름 아래 그 달의 장을 적고, 지금 읽는 장만 조금 진하게 짚어 줍니다.
 *   눈은 가운데 일기에 머물도록 목차는 옅은 색으로 둡니다.
 * - 가운데: 줄 공책 같은 장을 달마다 묶어 이어 붙입니다. 스크롤하면 장이 한 장씩 내려앉습니다.
 * - 다른 해로는 맨 위의 앞뒤 해 버튼이나 맨 아래 카드로 넘어갑니다. 누르면 지금 해가 책장처럼 넘어가고 다음 해가 펼쳐집니다.
 * - 방향키 ← → 로 한 장씩 오갑니다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import PlanetLoader from '@/components/PlanetLoader';
import SketchFrame from '@/components/sketch/SketchFrame';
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

type YearLink = { year: number; title: string; count: number };
type Turn = 'next' | 'prev';

const monthOf = (item: DiaryItem) => Number(item.iso.slice(5, 7));
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
/** 손글씨로 적는 날짜. 23.04.28 대신 4월 28일 금요일처럼 일기장에 적던 모양으로. */
const handDate = (iso: string) => {
  const d = new Date(iso + 'T00:00:00Z');
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WEEK[d.getUTCDay()]}요일`;
};
const short = (text: string, n = 18) => (text.length > n ? text.slice(0, n).trimEnd() + '…' : text);
/** 다른 해로 넘어갈 때 어느 쪽으로 넘겼는지 다음 화면에 알려 줍니다. */
const TURN_KEY = 'diary:turn';
/** 책장이 넘어가는 시간. 이만큼 넘긴 뒤 다음 해를 엽니다. */
const TURN_MS = 460;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type Props = {
  year: number;
  /** 앞(더 이른) 해와 뒤(더 늦은) 해 */
  prev?: YearLink;
  next?: YearLink;
  years: YearLink[];
  items: DiaryItem[];
  children: ReactNode;
};

export default function DiaryBrowser({ year, prev, next, years, items, children }: Props) {
  const [current, setCurrent] = useState(items[0]?.id);
  const feedRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const tocRef = useRef<HTMLOListElement>(null);
  const router = useRouter();
  const index = Math.max(0, items.findIndex((item) => item.id === current));
  const now = items[index];
  const months = useMemo(() => {
    const groups: { month: number; start: number; items: DiaryItem[] }[] = [];
    items.forEach((item, i) => {
      const month = monthOf(item);
      if (groups.at(-1)?.month !== month) groups.push({ month, start: i, items: [] });
      groups.at(-1)!.items.push(item);
    });
    return groups;
  }, [items]);
  const nowMonth = now ? monthOf(now) : undefined;

  // 목차가 길면 지금 장이 목차 가운데쯤 오도록 목차 안에서만 옮깁니다. 페이지는 움직이지 않습니다.
  // 목차를 부드럽게 굴리면 브라우저가 페이지의 부드러운 스크롤을 도중에 멈춰 버려서, 목차는 바로 옮깁니다.
  useEffect(() => {
    const list = tocRef.current;
    const row = list?.querySelector<HTMLElement>('[aria-current]');
    if (!list || !row) return;
    const top = row.offsetTop - list.clientHeight / 2 + row.offsetHeight / 2;
    list.scrollTo({ top, behavior: 'instant' });
  }, [current]);

  // 목차나 방향키로 장을 고르면, 스크롤이 그 장에 닿을 때까지 스크롤 위치로 지금 장을 다시 고르지 않습니다.
  // (예전에는 부드럽게 내려가는 도중에 앞 장으로 되돌아가 방향키를 두 번 눌러야 넘어갔습니다.)
  const lockRef = useRef<string | null>(null);
  const go = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setCurrent(id);
    lockRef.current = id;
    history.replaceState(history.state, '', '#' + encodeURIComponent(id));
    const smooth = Math.abs(el.getBoundingClientRect().top) < innerHeight * 1.5 && !reduced();
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' });
    const release = () => {
      if (lockRef.current === id) lockRef.current = null;
    };
    window.addEventListener('scrollend', release, { once: true });
    setTimeout(release, smooth ? 1200 : 80);
  }, []);

  useEffect(() => {
    const pages = Array.from(feedRef.current?.querySelectorAll<HTMLElement>('[data-entry]') ?? []);
    if (!pages.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (lockRef.current) return;
      // 장을 골라 넘기면 그 장 머리가 (페이지 scroll-padding + 장의 scroll-margin) 자리에 섭니다.
      // 그 자리보다 조금 아래까지를 지금 장으로 보아, 넘긴 장이 곧바로 지금 장이 되게 합니다.
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const margin = parseFloat(getComputedStyle(pages[0]).scrollMarginTop) || 0;
      const line = Math.max(pad + margin + 40, Math.min(innerHeight * 0.3, 240));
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
    if (!feed || reduced()) return;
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

  // 방향키로 한 장씩. 지금 장은 ref 로 읽어 눌린 그 순간의 장에서 한 칸만 움직입니다.
  const indexRef = useRef(index);
  indexRef.current = index;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      const target = items[indexRef.current + step];
      if (target) {
        e.preventDefault();
        go(target.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, items]);

  // ───── 다른 해로 넘기기 ─────
  // 지금 해가 책장처럼 넘어가는 동안 다음 해를 미리 받아 두고, 다 넘어가면 엽니다.
  // 다음 해가 늦게 오면 그때만 행성이 화면으로 덮습니다.
  const [turning, setTurning] = useState<Turn | null>(null);
  const [waiting, setWaiting] = useState<number | null>(null);
  const [entering, setEntering] = useState<Turn | null>(null);
  useEffect(() => {
    if (prev) router.prefetch(`/diary/${prev.year}/`);
    if (next) router.prefetch(`/diary/${next.year}/`);
  }, [prev, next, router]);
  useEffect(() => {
    const dir = sessionStorage.getItem(TURN_KEY) as Turn | null;
    sessionStorage.removeItem(TURN_KEY);
    if (dir !== 'next' && dir !== 'prev') return;
    setEntering(dir);
    const t = setTimeout(() => setEntering(null), 700);
    return () => clearTimeout(t);
  }, [year]);
  const turnTo = (to: number) => (e?: MouseEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) return;
    e?.preventDefault();
    if (turning || to === year) return;
    const dir: Turn = to > year ? 'next' : 'prev';
    sessionStorage.setItem(TURN_KEY, dir);
    const main = mainRef.current;
    if (main) {
      // 책장은 지금 보이는 화면 한가운데를 기준으로 넘어가게 합니다.
      main.style.setProperty('--turn-y', `${innerHeight / 2 - main.getBoundingClientRect().top}px`);
    }
    const open = () => {
      router.push(`/diary/${to}/`);
      setWaiting(to);
    };
    if (reduced()) return open();
    setTurning(dir);
    setTimeout(open, TURN_MS);
  };
  useEffect(() => {
    if (waiting === null) return;
    const t = setTimeout(() => setTurning(null), 8000);
    return () => clearTimeout(t);
  }, [waiting]);

  const yearButton = (y: YearLink | undefined, dir: Turn) =>
    y ? (
      <a
        href={`/diary/${y.year}/`}
        className={clsx(s.turnBtn, dir === 'next' && s.turnNext)}
        rel={dir}
        onClick={turnTo(y.year)}
        aria-label={`${dir === 'prev' ? '이전 해' : '다음 해'} ${y.year}년 일기장으로 넘기기`}
      >
        {dir === 'prev' && <span className={s.turnArrow} aria-hidden="true">←</span>}
        <span className={clsx(s.turnYear, 'hand')}>{y.year}</span>
        {dir === 'next' && <span className={s.turnArrow} aria-hidden="true">→</span>}
      </a>
    ) : (
      <span />
    );

  return (
    <div className={s.browser}>
      <aside className={s.side}>
        <Link className={s.back} href={`/diary/#${year}`}>← 서재로</Link>
        {items.length > 0 && (
          <nav className={s.toc} aria-label={`${year}년의 일기 목차`}>
            <p className={s.tocHead}>
              <span className="hand">{year}년의 일기</span>
              <span className="mono">{index + 1} / {items.length}</span>
            </p>
            <ol ref={tocRef} className={s.tocList}>
              {months.map((g) => (
                <li key={g.month} className={s.tocGroup} data-on={g.month === nowMonth || undefined}>
                  <a
                    href={`#${g.items[0].id}`}
                    className={clsx(s.tocMonth, 'hand')}
                    onClick={(e) => {
                      e.preventDefault();
                      go(g.items[0].id);
                    }}
                  >
                    {g.month}월
                  </a>
                  <ol>
                    {g.items.map((item) => {
                      const on = item.id === current;
                      return (
                        <li key={item.id}>
                          <a
                            href={`#${item.id}`}
                            aria-current={on ? 'true' : undefined}
                            className={s.tocItem}
                            onClick={(e) => {
                              e.preventDefault();
                              go(item.id);
                            }}
                          >
                            <span className={s.tocDay}>{Number(item.iso.slice(8))}일</span>
                            <span className={s.tocTitle}>{item.title ?? short(item.preview, 22)}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                </li>
              ))}
            </ol>
            <span className={s.progress} aria-hidden="true">
              <span className={s.progressBar} style={{ '--p': (index + 1) / items.length } as CSSProperties} />
            </span>
          </nav>
        )}
        <select
          className={s.picker}
          aria-label="연도 선택"
          value={year}
          onChange={(e) => turnTo(Number(e.target.value))()}
        >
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
      <div ref={mainRef} className={s.main} data-turn={turning ?? undefined} data-enter={entering ?? undefined}>
        <nav className={s.turnBar} aria-label="다른 해의 일기장">
          {yearButton(prev, 'prev')}
          {yearButton(next, 'next')}
        </nav>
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
                return <Sheet key={item.id} item={item} tilt={i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0} current={item.id === current} />;
              })}
            </section>
          ))}
        </div>
        {/* 한 해를 다 읽으면 앞뒤 해로 넘어갈 수 있게, 그 해를 부르는 말과 함께 둡니다. */}
        <nav aria-label="다른 해의 기록" className={s.end}>
          {[prev, next].map((a) =>
            a ? (
              <a
                key={a.year}
                className={s.endCard}
                rel={a.year < year ? 'prev' : 'next'}
                href={`/diary/${a.year}/`}
                onClick={turnTo(a.year)}
              >
                <span className={s.endHint}>{a.year < year ? '← 이전 해' : '다음 해 →'}</span>
                <span className={clsx(s.endYear, 'hand')}>{a.year}</span>
                {a.title && <span className={s.endTitle}>{a.title}</span>}
                <span className={s.endCount}>{a.count}장의 일기</span>
              </a>
            ) : null,
          )}
        </nav>
      </div>
      {waiting !== null && (
        <div className={s.leaving}>
          <PlanetLoader label={`${waiting}년 일기장을 펼치는 중`} />
        </div>
      )}
    </div>
  );
}

/** 한 장. 줄 공책 위에 적은 하루. */
function Sheet({ item, tilt, current }: { item: DiaryItem; tilt: -1 | 0 | 1; current: boolean }) {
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
    </article>
  );
}
