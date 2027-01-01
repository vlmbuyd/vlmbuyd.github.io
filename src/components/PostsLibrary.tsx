'use client';

/**
 * 전체 글(/posts/all). 개발 글과 회고를 한꺼번에 펼쳐 보는 넓은 페이지입니다. 글 탭 목차의 전체 글과 묶음 끝의 모두 보기가 엽니다.
 * 위에는 최근에 올린 글과 많이 읽힌 글을 책꽂이처럼 한 장씩 꺼내 보는 자리(Spotlight)를 두고,
 * 그 아래에는 모든 글을 같은 크기의 카드로 최근 글부터 계속 이어 놓습니다(Feed). 묶음은 왼쪽 독에서 골라 거르는 이름표입니다.
 * 글 탭에서 묶음의 더 보기를 눌러 오면(?s=묶음) 책꽂이와 태그를 걷고 그 묶음의 표지(TopicCover)와 글만 화면 맨 위부터 펼칩니다.
 * 묶음을 나누는 규칙은 글 탭과 함께 쓰는 src/lib/postGroups.ts 에 있습니다.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from './Doodle';
import { BentoCard, titleOf } from './WritingBento';
import { lineBreaks } from './Lines';
import SketchFrame from './sketch/SketchFrame';
import PaintSwash from './PaintSwash';
import Planet from './Planet';
import Spotlight from './Spotlight';
import FeedScene from './FeedScene';
import { CATEGORY_META } from '@/data/site';
import { vars } from '@/lib/css';
import { feedTiles } from '@/lib/feedRhythm';
import { groupPosts, spotlightSets, type PostSection, type PostTopic } from '@/lib/postGroups';
import type { PostSummary } from '@/lib/content';
import s from './PostsLibrary.module.css';

type Copy = Record<string, string>;
type View = PostSection | 'all';
const VIEWS: View[] = ['all', 'article', 'journal'];
const SECTIONS: PostSection[] = ['article', 'journal'];
const viewLabel = (view: View) => (view === 'all' ? '전체' : CATEGORY_META[view].label);
const sectionLabel = (post: PostSummary) => CATEGORY_META[post.category as PostSection]?.label ?? '글';

/** 움직임을 줄여 달라고 한 화면에서는 전환 애니메이션을 모두 건너뜁니다. */
const still = () => typeof window === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 처음에 펼치는 칸 수와 한 번에 더 꺼내는 칸 수. 넓은 카드는 두 칸으로 셉니다. 6은 3칸, 2칸 격자 모두에서 줄이 꽉 찹니다. */
const BATCH = 6;
/** 독을 눌러 목록을 바꿀 때 한 번에 그리는 카드 수. 나머지는 빈자리만 잡아 두고 이어서 채워, 누른 순간 화면이 멈칫하지 않게 합니다. */
const STEP = 3;
/** 다음 글을 꺼내기 전에 연필이 선을 긋는 시간(ms). CSS 의 --t-scribble 로도 넘깁니다. */
const SCRIBBLE = 820;
/** 글을 읽고 돌아왔을 때 보던 자리까지 다시 펼쳐 두도록, 꺼내 둔 칸 수를 페이지를 떠나도 기억합니다. */
const opened = new Map<string, number>();

/**
 * 카드를 최근 글부터 이어 놓습니다. 긴 목록에는 가끔 두 칸짜리 카드와 그림 칸을 끼웁니다(src/lib/feedRhythm.ts). 끝까지 내려오면 연필이 포인트 색으로 선을 긋고, 다 그으면 다음 글이 떠오릅니다.
 * 글을 모두 꺼내면 카드 대신 작은 낙서와 한 줄(End)로 끝을 알립니다.
 */
function Feed({ id, items, label, kindOf, end, staged }: { staged: boolean; id: string; items: PostSummary[]; label: string; kindOf: (post: PostSummary) => string; end: string }) {
  const [shown, setShown] = useState(() => opened.get(id) ?? BATCH);
  const [fresh, setFresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const loader = useRef<HTMLButtonElement>(null);
  const all = useMemo(() => feedTiles(items, id), [items, id]);
  const tiles = all.filter((t) => t.cell < shown);
  const rest = all.filter((t) => t.cell >= shown && t.kind !== 'scene').length;
  /** 지금 목록에서 그려도 되는 카드 수. 처음 열린 화면은 모두 그립니다. */
  const [drawn, setDrawn] = useState({ id, count: staged ? STEP : Infinity });
  const ready = drawn.id === id ? drawn.count : STEP;
  const total = tiles.length;
  useEffect(() => {
    if (ready >= total) return;
    let timer = 0;
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => setDrawn({ id, count: ready + STEP }));
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [id, ready, total]);

  // 꺼낸 뒤에도 끝이 화면 안에 있으면 이어서 꺼내도록, 글이 늘 때마다 다시 지켜봅니다.
  useEffect(() => {
    const el = loader.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setBusy(true), { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);
  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(
      () => {
        setFresh(shown);
        setShown(shown + BATCH);
        opened.set(id, shown + BATCH);
        setBusy(false);
      },
      still() ? 0 : SCRIBBLE,
    );
    return () => window.clearTimeout(timer);
  }, [busy, shown, id]);

  return (
    <>
      <ul className={s.grid} aria-label={label} aria-busy={busy}>
        {tiles.map((tile, i) => {
          const style = vars({ '--i': tile.cell - fresh });
          if (tile.kind === 'scene')
            return (
              <li key={'scene' + tile.cell} className={clsx(s.cell, s.cellScene)} style={style} aria-hidden="true">
                {i < ready && <FeedScene look={tile.look} />}
              </li>
            );
          const post = tile.item;
          const wide = tile.kind === 'wide';
          return (
            <li key={post.id} className={clsx(s.cell, wide && s.cellWide)} style={style}>
              {i < ready && (
                <BentoCard
                  href={`/posts/${post.id}`}
                  title={titleOf(post)}
                  desc={post.description}
                  kind={kindOf(post)}
                  date={post.date}
                  art={post.art}
                  photo={post.photo}
                  tags={post.cardTags}
                  size={wide ? 'wide' : 'small'}
                  tone="plain"
                />
              )}
            </li>
          );
        })}
      </ul>
      {rest <= 0 && <End>{end}</End>}
      {rest > 0 && (
        <button ref={loader} type="button" className={s.loader} data-busy={busy || undefined} style={vars({ '--t-scribble': SCRIBBLE + 'ms' })} onClick={() => setBusy(true)}>
          <svg viewBox="0 0 200 44" aria-hidden="true">
            <path className={s.loaderTrack} d={SCRIBBLE_PATH} />
            <path className={s.loaderInk} d={SCRIBBLE_PATH} pathLength={1} />
          </svg>
          <span className="hand">{busy ? '글을 꺼내는 중이에요' : `아직 ${rest}편이 더 있어요`}</span>
        </button>
      )}
    </>
  );
}
/** 글이 끝났다는 표시. 화면에 들어오면 연필이 마지막 줄을 긋고 멈춥니다. */
function End({ children }: { children: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: 0.4 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return (
    <p ref={ref} className={clsx(s.end, seen && 'is-in')} data-draw>
      <Doodle name="restpencil" draw className={s.endArt} tint="var(--topic)" accent="var(--topic)" paper="var(--paper-raised)" ink="var(--text-2)" />
      <span className="hand">{children}</span>
    </p>
  );
}

/**
 * 묶음을 열었을 때 맨 위에 펼치는 표지. 테두리 없이 묶음 색을 붓으로 쓱 칠하고 그 위에 낙서를 그려,
 * 지금 무엇을 모아 보고 있는지 한눈에 알게 합니다. 색과 낙서는 src/data/site.ts 의 묶음 목록에서 고릅니다.
 */
function TopicCover({ topic, section, phase, top }: { topic: PostTopic; section: PostSection; phase: 'in' | 'out'; top: boolean }) {
  // 책꽂이 없이 이 표지로 시작하는 화면에서만 페이지의 큰 제목이 됩니다.
  const Title = top ? 'h1' : 'h2';
  return (
    <section id="cover" className={s.cover} data-phase={phase} aria-labelledby="cover-title">
      <PaintSwash seed={topic.key} className={s.coverPaint} />
      <div className={s.coverText}>
        <p className={s.coverKind}>
          {CATEGORY_META[section].label} 글 {topic.items.length}편
        </p>
        <Title id="cover-title" className={s.coverTitle}>
          {topic.title}
        </Title>
        <p className={clsx(s.coverHint, 'hand')}>{lineBreaks(topic.hint)}</p>
      </div>
      <div className={clsx(s.coverArt, 'is-in')} data-draw aria-hidden="true">
        {topic.planet ? (
          <Planet id={topic.planet} width="100%" ink="var(--text)" sketch paint className={s.coverPlanet} />
        ) : (
          <Doodle name={topic.motif} draw delay={620} weight={3.6} ink="var(--text)" paper="var(--paper-raised)" tint="color-mix(in oklab, var(--topic) 72%, var(--ink))" accent="var(--topic)" />
        )}
      </div>
    </section>
  );
}

/**
 * 자주 쓴 태그. 접어 두면 한 줄만 보이고, 오른쪽 끝의 연필 더하기를 누르면 아래로 펼쳐집니다.
 * 더하기는 그대로 돌아 곱하기(접기)가 됩니다. 몇 개가 더 있는지 글로 적지 않습니다.
 */
function TagCloud({ tags, chosen, open, onOpen, onPick, hint }: { tags: [string, number][]; chosen?: string; open: boolean; onOpen: (open: boolean) => void; onPick: (tag: string) => void; hint: string }) {
  const list = useRef<HTMLUListElement>(null);
  const [size, setSize] = useState<{ row: number; all: number }>();
  /** 방금 눌러서 펼친 것인지. 다른 묶음을 골라 새로 그릴 때는 태그가 다시 쏟아지지 않게 합니다. */
  const [unfold, setUnfold] = useState(false);
  useEffect(() => {
    const el = list.current!;
    const ro = new ResizeObserver(() => setSize({ row: (el.firstElementChild as HTMLElement)?.offsetHeight ?? 0, all: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [tags]);
  const toggle = (next: boolean) => {
    setUnfold(next);
    onOpen(next);
  };
  const more = !size || size.all > size.row * 1.5;
  return (
    <div className={s.tags}>
      <div className={s.tagsHead}>
        <h3>자주 쓴 태그</h3>
        <span className={clsx(s.tagsHint, 'hand')} data-page-field="자주 쓴 태그">
          {hint}
        </span>
        {more && (
          <button type="button" className={s.tagsMore} aria-expanded={open} aria-controls="tag-cloud" aria-label={open ? '태그 접기' : '태그 모두 펼치기'} onClick={() => toggle(!open)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12.3 3.6C11.6 9 12.5 15 11.9 20.5M3.5 12.4C9 11.6 15 12.5 20.6 11.8" />
            </svg>
          </button>
        )}
      </div>
      {/* 접힌 줄 아래에 숨은 태그로 글쇠를 옮기면 저절로 펼칩니다. */}
      <div
        className={s.tagsFold}
        data-open={open || undefined}
        data-unfold={unfold || undefined}
        style={vars({ '--fold': size && (open ? size.all : size.row) + 'px' })}
        onFocus={(e) => !open && (e.target.closest('li')?.offsetTop ?? 0) > (size?.row ?? 0) / 2 && toggle(true)}
      >
        <ul ref={list} id="tag-cloud" className={s.cloud}>
          {tags.map(([name, n], i) => (
            <li key={name} style={vars({ '--i': Math.min(i, 40) })}>
              <button type="button" className={s.tag} aria-pressed={chosen === name} onClick={() => onPick(name)}>
                <span className={s.hash} aria-hidden="true">
                  #
                </span>
                {name}
                <span className={clsx(s.tagCount, 'mono')}>{n}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** 연필을 떼지 않고 고리를 다섯 번 감으며 지나가는 낙서 선 */
const SCRIBBLE_PATH =
  'M4 30C16 33 30 28 37 18C43 9 35 4 31 12C27 21 38 33 52 29C65 25 72 14 66 8C60 4 55 12 59 21C64 31 80 32 90 24C99 16 98 6 91 7C84 9 85 21 93 27C103 33 117 29 124 20C130 11 124 4 119 10C114 18 122 31 136 29C149 27 157 15 151 8C145 4 140 13 145 22C151 32 172 32 196 25';

export default function PostsLibrary({ posts, copy }: { posts: PostSummary[]; copy: Copy }) {
  const groups = useMemo(() => groupPosts(posts), [posts]);
  const [view, setView] = useState<View>('all');
  const [topic, setTopic] = useState<string>();
  const [tag, setTag] = useState<string>();
  const [allTags, setAllTags] = useState(false);
  const [docked, setDocked] = useState(false);
  /** 글 탭의 모두 보기로 묶음을 바로 열고 들어온 화면. 머리말과 책꽂이 없이 표지부터 보여 줍니다. */
  const [direct, setDirect] = useState(false);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  /** 독을 한 번이라도 눌러 목록을 바꿨는지. 처음 열린 화면은 카드를 나눠 그리지 않습니다. */
  const [swapped, setSwapped] = useState(false);
  const chipsRef = useRef<HTMLDivElement>(null);
  const swapTimer = useRef<number>(undefined);
  const drawer = useRef<HTMLDivElement>(null);
  /** 보기를 바꾸기 직전 독이 놓여 있던 화면 높이. 바꾼 뒤에도 같은 높이에 둡니다. */
  const hold = useRef<number>(undefined);

  const topics: PostTopic[] = useMemo(() => (view === 'all' ? SECTIONS.flatMap((v) => groups[v]) : groups[view]), [groups, view]);
  const open = topics.find((t) => t.key === topic);
  const mine = useMemo(() => posts.filter((post) => view === 'all' || post.category === view).sort((a, b) => b.date.localeCompare(a.date)), [posts, view]);
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const post of mine) for (const t of post.tags) count.set(t, (count.get(t) ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
  }, [mine]);
  const items = open ? open.items : tag ? mine.filter((post) => post.tags.includes(tag)) : mine;
  const topicTitle = (post: PostSummary) => topics.find((t) => t.items.some((p) => p.id === post.id))?.title ?? sectionLabel(post);

  const sets = useMemo(() => spotlightSets(posts), [posts]);

  // 주소(?v=journal&s=woowa)대로 엽니다. 뒤로 가기도 같은 길을 타고, 예전 주소(#woowa)도 그 묶음으로 엽니다.
  useLayoutEffect(() => {
    const read = (e?: Event) => {
      const query = new URLSearchParams(location.search);
      const key = query.get('s') ?? decodeURIComponent(location.hash.slice(1));
      const owner = SECTIONS.find((v) => groups[v].some((t) => t.key === key));
      setView(owner ?? SECTIONS.find((v) => v === query.get('v')) ?? 'all');
      setTopic(owner && key);
      setTag(undefined);
      if (!e || !owner) setDirect(!!owner);
    };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, [groups]);

  // 좁은 화면에서 아래에 뜨는 독은 글 목록이 화면에 들어온 뒤에만 띄워, 위쪽 책꽂이의 넘김 단추를 가리지 않게 합니다.
  useEffect(() => {
    const sync = () => setDocked((document.getElementById('shelves')?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.7);
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, [view, topic, tag]);

  // 책꽂이가 생기거나 글 수가 달라져도 누른 자리(독)가 화면에서 움직이지 않게, 그려지기 전에 스크롤을 맞춥니다.
  useLayoutEffect(() => {
    if (hold.current === undefined || !drawer.current) return;
    const off = drawer.current.getBoundingClientRect().top - hold.current;
    hold.current = undefined;
    if (Math.abs(off) > 1) window.scrollBy({ top: off, behavior: 'instant' });
  }, [view, topic, tag]);

  // 독에서 고른 묶음을 가리키는 형광펜이 이름 사이를 미끄러져 옮겨 가도록 자리와 크기를 재어 둡니다.
  useLayoutEffect(() => {
    const box = chipsRef.current;
    if (!box) return;
    const place = () => {
      const on = box.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!on) {
        delete box.dataset.pill;
        box.style.setProperty('--pill-o', '0');
        return;
      }
      const word = on.querySelector<HTMLElement>('[data-word]') ?? on;
      // 재는 일을 모두 마친 뒤에 적습니다. 번갈아 하면 그때마다 화면 배치를 다시 계산해 버벅입니다.
      const x = on.offsetLeft + (word === on ? 0 : word.offsetLeft);
      const y = on.offsetTop + (word === on ? 0 : word.offsetTop);
      const [w, h] = [word.offsetWidth, word.offsetHeight];
      const over = box.scrollWidth > box.clientWidth;
      const left = on.offsetLeft - box.clientWidth / 2 + on.offsetWidth / 2;
      const now = `1 ${x} ${y} ${w} ${h}`;
      if (box.dataset.pill !== now) {
        box.dataset.pill = now;
        box.style.setProperty('--pill-o', '1');
        box.style.setProperty('--pill-x', x + 'px');
        box.style.setProperty('--pill-y', y + 'px');
        box.style.setProperty('--pill-w', w + 'px');
        box.style.setProperty('--pill-h', h + 'px');
      }
      if (over) box.scrollTo({ left, behavior: still() ? 'instant' : 'smooth' });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  }, [view, topic, tag]);

  useEffect(() => () => window.clearTimeout(swapTimer.current), []);

  /** 보기를 바꿀 때는 지금 화면을 살짝 흐리며 내려 보낸 뒤, 새 글을 카드마다 조금씩 늦게 떠오르게 그립니다. */
  const swap = (change: () => void) => {
    window.clearTimeout(swapTimer.current);
    const done = () => {
      // 목록을 읽어 내려간 뒤라면 새 목록의 첫 줄로, 아직 위쪽이라면 지금 높이 그대로 둡니다.
      const box = drawer.current;
      if (box) hold.current = Math.max(box.getBoundingClientRect().top, parseFloat(getComputedStyle(box).scrollMarginTop) || 0);
      setSwapped(true);
      change();
      setPhase('in');
    };
    if (still()) return done();
    setPhase('out');
    swapTimer.current = window.setTimeout(done, 190);
  };
  /** 전체, 개발, 회고와 묶음 고르기. 묶음을 고르지 않으면 그 갈래의 글을 모두 봅니다. */
  const choose = (nextView: View, nextTopic?: string) => {
    if (nextView === view && nextTopic === topic && !tag) return;
    swap(() => {
      if (!nextTopic) setDirect(false);
      setView(nextView);
      setTopic(nextTopic);
      setTag(undefined);
      if (nextView !== view) setAllTags(false);
    });
    const url = new URL(location.href);
    url.hash = '';
    if (nextView === 'all') url.searchParams.delete('v');
    else url.searchParams.set('v', nextView);
    if (nextTopic) url.searchParams.set('s', nextTopic);
    else url.searchParams.delete('s');
    history.pushState(null, '', url);
  };
  const pick = (next?: string) => swap(() => setTag(next === tag ? undefined : next));

  return (
    <div className={s.page} data-direct={direct || undefined} style={vars({ '--topic': open ? `var(--pencil-${open.color})` : undefined })}>
      <header className={s.hero}>
        <Link href="/posts/" className={s.back}>
          <svg viewBox="0 0 24 14" aria-hidden="true">
            <path d="M22 7.4C17 6.6 11.5 7.6 3.5 6.9M8.8 2.6C6.6 4.6 4.8 6 2.8 7.1C5 8.4 6.8 9.8 8.4 11.6" />
          </svg>
          글 탭으로 돌아가기
        </Link>
        {!direct && (
          <>
            <span className="eyebrow">Archive</span>
            <h1 className={s.title} data-page-field="제목">
              {copy['제목']}
            </h1>
            <p className={clsx(s.intro, 'hand')} data-page-field="소개">
              {lineBreaks(copy['소개'])}
            </p>
          </>
        )}
      </header>

      {!direct && sets.length > 0 && <Spotlight sets={sets} hints={copy} editable />}

      <div ref={drawer} className={s.drawer}>
        {/* 독: 넓은 화면에서는 글 왼쪽에 붙어 따라 내려오고, 좁은 화면에서는 아래 가운데에 뜹니다.
          전체, 개발, 회고를 누르면 그 갈래의 글을 모두, 묶음을 누르면 그 묶음만 봅니다. 연필로 두른 쪽지에 담고, 고른 자리는 형광펜 밑줄이 미끄러져 가리킵니다. */}
        <nav className={s.dock} data-shown={docked || undefined} aria-label="글 고르기">
          <SketchFrame seed="posts-dock" radius={20} fill className={clsx(s.dockFrame, s.dockFrameWide)} />
          <SketchFrame seed="posts-dock:pill" radius={999} fill className={clsx(s.dockFrame, s.dockFrameNarrow)} />
          <div className={s.switch} role="tablist" aria-label="글 종류">
            {VIEWS.map((v) => (
              <button key={v} type="button" role="tab" aria-selected={v === view} className={clsx(s.switchItem, v === 'all' && s.switchAll)} onClick={() => choose(v)}>
                <span className={s.switchWord}>{viewLabel(v)}</span>
                {v === 'all' && <span className={clsx(s.chipNo, 'mono')}>{posts.length}</span>}
              </button>
            ))}
          </div>
          <div ref={chipsRef} className={s.chips} data-phase={phase}>
            <span className={s.chipPill} aria-hidden="true" />
            {topics.map((t, i) => (
              <button key={view + t.key} type="button" className={s.chip} style={vars({ '--i': i })} aria-pressed={!tag && topic === t.key} onClick={() => choose(SECTIONS.find((v) => groups[v].includes(t)) ?? view, t.key)}>
                <span className={s.chipLabel} data-word>
                  {t.title}
                </span>
                <span className={clsx(s.chipNo, 'mono')}>{t.items.length}</span>
              </button>
            ))}
          </div>
        </nav>

        <div className={s.main}>
          {open && <TopicCover key={open.key} topic={open} section={SECTIONS.find((v) => groups[v].includes(open))!} phase={phase} top={direct} />}
          <div id="shelves" key={view + (topic ?? '') + (tag ?? '')} className={s.shelves} data-phase={phase}>
            {!open && (
              <div className={s.viewHead}>
                <h2 className={s.viewTitle}>
                  {tag ? `#${tag}` : `${viewLabel(view)} 글`} <span className="mono">{items.length}</span>
                </h2>
                <p className={clsx(s.viewHint, 'faint')}>{view === 'all' ? '개발 글과 회고를 최근에 쓴 순서대로 이어 두었어요.' : lineBreaks(CATEGORY_META[view].hint)}</p>
              </div>
            )}

            {!open && (
              <TagCloud tags={tags} chosen={tag} open={allTags} onOpen={setAllTags} onPick={pick} hint={copy['자주 쓴 태그']} />
            )}

            <Feed
              staged={swapped}
              id={`${view}:${topic ?? ''}:${tag ?? ''}`}
              items={items}
              label={`${open?.title ?? (tag ? '#' + tag : viewLabel(view))} 글`}
              kindOf={(post) => post.episode ?? topicTitle(post)}
              end={`${open?.title ?? (tag ? '#' + tag : viewLabel(view))} 글은 여기까지예요`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
