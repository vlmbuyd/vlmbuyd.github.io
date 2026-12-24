'use client';
/**
 * 한 해의 기록이나 한 시기의 일기만 모은 책(kind)을 일기장처럼 넘겨 읽는 화면.
 * - 왼쪽: 그해의 목차 하나만 늘 떠 있습니다. 달 이름 아래 그 달의 장을 적고, 지금 읽는 장만 조금 진하게 짚어 줍니다.
 *   눈은 가운데 일기에 머물도록 목차는 옅은 색으로 둡니다.
 * - 가운데: 줄 공책 같은 장을 달마다 묶어 이어 붙입니다. 스크롤하면 장이 한 장씩 내려앉습니다.
 * - 다른 해로는 맨 위의 앞뒤 해 버튼이나 맨 아래 카드로 넘어갑니다. 누르면 필름이 한 칸 감기며 다음 해의 대표 사진을 보여 준 뒤 열립니다.
 *   읽다가 맨 위로 올라가지 않아도 넘길 수 있게, 두 곳이 모두 화면 밖에 있을 때는 넓은 화면에서는 양옆 여백에 옅은 손잡이를,
 *   그보다 좁은 화면에서는 아래 가운데에 작은 넘김 막대를 띄웁니다.
 * - 방향키 ← → 로 한 장씩 오갑니다.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import SketchFrame from '@/components/sketch/SketchFrame';
import { underlinePath } from '@/lib/handmark';
import DiaryProgress from './DiaryProgress';
import { openFilm } from './filmCut';
import s from './diary.module.css';

/** 같은 날 이어 적은 두 번째 일기부터. 날짜는 앞 일기와 같아서 적지 않습니다. */
type DiaryPart = { id: string; when?: string; title?: string; preview: string; html: string };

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
  /** 같은 날 이어 적은 일기 */
  more?: DiaryPart[];
};

/** 넘겨 볼 일기장 하나. 한 해이거나 한 시기의 책입니다. */
export type Album = { id: string; href: string; label: string; title: string; count: number; photo?: string };
type Turn = 'next' | 'prev';
const WORDS = {
  year: { one: '연도', prev: '이전 해', next: '다음 해', other: '다른 해' },
  book: { one: '시기', prev: '앞 책', next: '다음 책', other: '다른 시기' },
};
/** 이 일기장을 부르는 말. 해는 '2021년의 일기', 책은 '군대 일기' */
const nameOf = (a: Album, kind: keyof typeof WORDS) => (kind === 'year' ? a.label + '년의 일기' : a.label);

const monthOf = (item: DiaryItem) => Number(item.iso.slice(5, 7));
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
/** 손글씨로 적는 날짜. 23.04.28 대신 4월 28일 금요일처럼 일기장에 적던 모양으로. */
const handDate = (iso: string) => {
  const d = new Date(iso + 'T00:00:00Z');
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WEEK[d.getUTCDay()]}요일`;
};
const short = (text: string, n = 18) => (text.length > n ? text.slice(0, n).trimEnd() + '…' : text);
/** 목차와 날짜 고르기에 적는 그날의 이름. 같은 날 여러 편을 적었으면 제목을 이어 적습니다. */
const dayLabel = (item: DiaryItem, n = 22) =>
  [item, ...(item.more ?? [])].map((p) => p.title ?? short(p.preview, n)).join(', ');
declare global {
  interface Window {
    /** 다른 해로 넘기는 필름이 새 해가 자리 잡기를 기다리는 동안 둡니다. */
    __diaryArrived?: () => void;
  }
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type Props = {
  kind: keyof typeof WORDS;
  /** 지금 펼친 일기장 */
  here: Album;
  /** 앞(더 이른) 일기장과 뒤(더 늦은) 일기장 */
  prev?: Album;
  next?: Album;
  /** 이른 것부터 */
  albums: Album[];
  items: DiaryItem[];
  children: ReactNode;
};

export default function DiaryBrowser({ kind, here, prev, next, albums, items, children }: Props) {
  const words = WORDS[kind];
  const name = nameOf(here, kind);
  const [current, setCurrent] = useState(items[0]?.id);
  const feedRef = useRef<HTMLDivElement>(null);
  const tocRef = useRef<HTMLOListElement>(null);
  const router = useRouter();
  const index = Math.max(0, items.findIndex((item) => item.id === current));
  const now = items[index];
  const months = useMemo(() => {
    const groups: { key: string; label: string; start: number; items: DiaryItem[] }[] = [];
    const wide = items[0]?.iso.slice(0, 4) !== items.at(-1)?.iso.slice(0, 4); // 여러 해에 걸친 책은 해가 바뀌는 달에 연도를 함께 적습니다
    items.forEach((item, i) => {
      const key = item.iso.slice(0, 7);
      const was = groups.at(-1);
      if (was?.key !== key) groups.push({ key, label: (wide && was?.key.slice(0, 4) !== key.slice(0, 4) ? key.slice(0, 4) + '년 ' : '') + monthOf(item) + '월', start: i, items: [] });
      groups.at(-1)!.items.push(item);
    });
    return groups;
  }, [items]);
  const nowMonth = now?.iso.slice(0, 7);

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
    // 주소의 # 가 같은 날 이어 적은 일기를 가리키면 그 일기가 든 장을 찾아 그 자리로 갑니다.
    const anchor = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const target = anchor?.closest<HTMLElement>('[data-entry]');
    let active = true;
    if (anchor && target) {
      document.fonts.ready.then(() => {
        if (active) anchor.scrollIntoView({ behavior: 'instant' });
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
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)))?.closest<HTMLElement>('[data-entry]') ?? undefined;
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
      if (el && (el.isContentEditable || el.closest('dialog') || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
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
  // 필름 한 줄이 화면 앞을 지나가며 다음 해의 대표 사진에서 잠깐 멈추고, 그 사이에 다음 해를 엽니다. (filmCut.ts)
  // 앞뒤 해의 화면과 대표 사진은 미리 받아 두어 필름이 머무는 시간 안에 대개 준비가 끝납니다.
  useEffect(() => {
    for (const y of [prev, next]) {
      if (!y) continue;
      router.prefetch(y.href);
      if (y.photo) new Image().src = y.photo;
    }
    if (here.photo) new Image().src = here.photo;
  }, [prev, next, router, here.photo]);
  // 새 해가 자리를 잡고 한 번 그려지면, 기다리던 필름에 걷혀도 된다고 알립니다.
  useEffect(() => {
    const arrived = window.__diaryArrived;
    if (!arrived) return;
    window.__diaryArrived = undefined;
    requestAnimationFrame(() => requestAnimationFrame(() => arrived()));
  }, []);
  const turningRef = useRef(false);
  const turnTo = (to: Album) => async (e?: MouseEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) return;
    e?.preventDefault();
    if (turningRef.current || to.id === here.id) return;
    const url = to.href;
    // 필름은 해마다의 대표 사진이 있을 때만 감습니다. 책은 바로 펼칩니다.
    if (reduced() || kind === 'book') {
      router.push(url);
      return;
    }
    turningRef.current = true;
    const [at, from] = [to, here].map((a) => albums.findIndex((b) => b.id === a.id));
    const frame = (a?: Album) => a && { year: Number(a.id), title: a.title, photo: a.photo };
    const film = openFilm(frame(here)!, frame(to)!, frame(albums[at + (at > from ? 1 : -1)]));
    const arrived = new Promise<void>((resolve) => {
      window.__diaryArrived = resolve;
    });
    await film.covered;
    router.push(url);
    // 오래 걸리면 기다리지 않고 걷습니다. 그때는 불러오는 화면이 대신 보입니다.
    await Promise.race([arrived, new Promise((resolve) => setTimeout(resolve, 4000))]);
    film.close();
    turningRef.current = false;
  };

  const yearButton = (y: Album | undefined, dir: Turn) =>
    y ? (
      <a
        href={y.href}
        className={clsx(s.turnBtn, dir === 'next' && s.turnNext)}
        rel={dir}
        onClick={turnTo(y)}
        aria-label={`${words[dir]} ${nameOf(y, kind)}로 넘기기`}
      >
        <span className={s.turnArrow} aria-hidden="true">{dir === 'prev' ? '←' : '→'}</span>
        <span className={s.turnText}>
          <span className={clsx(s.turnYear, 'hand')}>{y.label}</span>
          {y.title && <span className={s.turnTitle}>{y.title}</span>}
        </span>
      </a>
    ) : (
      <span />
    );

  // 맨 위 버튼과 맨 아래 카드가 모두 화면 밖에 있을 때만 떠 있는 넘김 손잡이를 꺼냅니다.
  const turnBarRef = useRef<HTMLElement>(null);
  const endRef = useRef<HTMLElement>(null);
  const [away, setAway] = useState(false);
  useEffect(() => {
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target, e.isIntersecting);
      setAway(seen.size > 0 && ![...seen.values()].some(Boolean));
    });
    for (const el of [turnBarRef.current, endRef.current]) if (el) io.observe(el);
    return () => io.disconnect();
  }, []);

  const floating = (y: Album | undefined, dir: Turn, cls: string) =>
    y ? (
      <a
        href={y.href}
        className={clsx(cls, dir === 'next' ? s.isNext : s.isPrev)}
        rel={dir}
        onClick={turnTo(y)}
        aria-label={`${words[dir]} ${nameOf(y, kind)}로 넘기기`}
      >
        <span className={s.floatArrow} aria-hidden="true">{dir === 'prev' ? '←' : '→'}</span>
        <span className={clsx(s.floatYear, 'hand')}>{y.label}</span>
      </a>
    ) : null;

  return (
    <div className={s.browser}>
      <aside className={s.side}>
        <Link className={s.back} href={`/diary/#${here.id}`}>← 서재로</Link>
        {items.length > 0 && (
          <nav className={s.toc} aria-label={`${name} 목차`}>
            <p className={s.tocHead}>
              <span className="hand">{name}</span>
              <span className="mono">{index + 1} / {items.length}</span>
            </p>
            <ol ref={tocRef} className={s.tocList}>
              {months.map((g) => (
                <li key={g.key} className={s.tocGroup} data-on={g.key === nowMonth || undefined}>
                  <a
                    href={`#${g.items[0].id}`}
                    className={clsx(s.tocMonth, 'hand')}
                    onClick={(e) => {
                      e.preventDefault();
                      go(g.items[0].id);
                    }}
                  >
                    {g.label}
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
                            <span className={s.tocTitle}>{dayLabel(item)}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                </li>
              ))}
            </ol>
            <DiaryProgress
              seed={here.id}
              index={index}
              total={items.length}
              marks={months.slice(1).map((g) => g.start)}
              label={`${name} 중 읽고 있는 자리`}
              valueText={`${items.length}장 중 ${index + 1}번째 장, ${now ? monthOf(now) : ''}월`}
            />
          </nav>
        )}
        <select
          className={s.picker}
          aria-label={`${words.one} 선택`}
          value={here.id}
          onChange={(e) => turnTo(albums.find((a) => a.id === e.target.value)!)()}
        >
          {albums.map((a) => <option key={a.id} value={a.id}>{a.label + (kind === 'year' ? '년' : '')}</option>)}
        </select>
        {items.length > 0 && (
          <label className={s.dates}>
            <span aria-hidden="true">{items[index].date.slice(3)}</span>
            <select aria-label="날짜 선택" value={current} onChange={(e) => go(e.target.value)}>
              {items.map((item) => (
                <option key={item.id} value={item.id}>{item.date.slice(3)} {dayLabel(item, 40)}</option>
              ))}
            </select>
          </label>
        )}
      </aside>
      <div className={s.main}>
        <nav ref={turnBarRef} className={s.turnBar} aria-label={`${words.other}의 일기장`}>
          {yearButton(prev, 'prev')}
          {yearButton(next, 'next')}
        </nav>
        {children}
        <div ref={feedRef} className={s.feed}>
          {months.map((group) => (
            <section key={group.start} className={s.month} aria-labelledby={`m-${group.key}`}>
              <h2 id={`m-${group.key}`} className={s.monthMark}>
                <span className="hand">{group.label}</span>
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
        <nav ref={endRef} aria-label={`${words.other}의 기록`} className={s.end}>
          {[prev, next].map((a) =>
            a ? (
              <a
                key={a.id}
                className={s.endCard}
                rel={a === prev ? 'prev' : 'next'}
                href={a.href}
                onClick={turnTo(a)}
              >
                <span className={s.endHint}>{a === prev ? `← ${words.prev}` : `${words.next} →`}</span>
                <span className={clsx(s.endYear, 'hand')}>{a.label}</span>
                {a.title && <span className={s.endTitle}>{a.title}</span>}
                <span className={s.endCount}>{a.count}장의 일기</span>
              </a>
            ) : null,
          )}
        </nav>
      </div>
      {(prev || next) && (
        <>
          {/* 넓은 화면: 양옆 여백에 옅게 둔 손잡이. 마우스를 올리면 진해지고, 누르면 그 해로 넘어갑니다. */}
          <nav className={s.edges} data-away={away || undefined} inert={!away} aria-label={`옆으로 ${words.other} 넘기기`}>
            {floating(prev, 'prev', s.edge)}
            {floating(next, 'next', s.edge)}
          </nav>
          {/* 좁은 화면: 아래 가운데에 작은 넘김 막대. */}
          <nav className={s.pill} data-away={away || undefined} inert={!away} aria-label={`아래에서 ${words.other} 넘기기`}>
            {floating(prev, 'prev', s.pillBtn)}
            {prev && next && <span className={s.pillRule} aria-hidden="true" />}
            {floating(next, 'next', s.pillBtn)}
          </nav>
        </>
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
      data-page-entry={item.id}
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
        {item.when && <span className={s.when} data-page-field="when">{item.when}</span>}
      </header>
      <h3 id={`h-${item.id}`} className={clsx(s.sheetTitle, 'hand', !item.title && 'sr-only')} data-page-field={item.title ? 'title' : undefined}>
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
      <div className={s.body} data-page-body="" dangerouslySetInnerHTML={{ __html: item.html }} />
      {item.more?.map((part) => (
        <section key={part.id} id={part.id} data-page-entry={part.id} className={s.part} aria-labelledby={`h-${part.id}`}>
          <svg className={s.partRule} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
            <path d={underlinePath('part' + part.id)} pathLength={1} />
          </svg>
          {part.when && <span className={s.when} data-page-field="when">{part.when}</span>}
          <h3 id={`h-${part.id}`} className={clsx(s.sheetTitle, 'hand', !part.title && 'sr-only')} data-page-field={part.title ? 'title' : undefined}>
            {part.title ?? part.preview}
            {part.title && (
              <svg className={s.titleStroke} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                <path d={underlinePath('t' + part.id)} pathLength={1} />
              </svg>
            )}
          </h3>
          <div className={s.body} data-page-body="" dangerouslySetInnerHTML={{ __html: part.html }} />
        </section>
      ))}
      <svg className={s.endMark} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
        <path d={underlinePath('end' + item.id)} pathLength={1} />
      </svg>
    </article>
  );
}
