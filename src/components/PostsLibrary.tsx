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
import Thumbnail from './Thumbnail';
import HashTags from './HashTags';
import { BentoCard, titleOf } from './WritingBento';
import { lineBreaks } from './Lines';
import SketchFrame from './sketch/SketchFrame';
import PaintSwash from './PaintSwash';
import Planet from './Planet';
import ShelfPlay from './ShelfPlay';
import FeedScene from './FeedScene';
import { CATEGORY_META } from '@/data/site';
import { formatDate } from '@/lib/format';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import { vars } from '@/lib/css';
import { GENERIC_TAGS } from '@/lib/cardTags';
import { feedTiles } from '@/lib/feedRhythm';
import { groupPosts, popularRank, type PostSection, type PostTopic } from '@/lib/postGroups';
import type { PostSummary } from '@/lib/content';
import s from './PostsLibrary.module.css';

type Copy = Record<string, string>;
type View = PostSection | 'all';
const VIEWS: View[] = ['all', 'article', 'journal'];
const SECTIONS: PostSection[] = ['article', 'journal'];
const viewLabel = (view: View) => (view === 'all' ? '전체' : CATEGORY_META[view].label);
const sectionLabel = (post: PostSummary) => CATEGORY_META[post.category as PostSection]?.label ?? '글';

/** 묶음을 열었을 때의 카드 머리 줄: 연재 글이면 몇 편인지, 아니면 묶음 이름이나 카드 아래 핵심 태그와 겹치지 않는 첫 태그 */
function kindLabel(post: PostSummary, skip: readonly string[] = []) {
  if (post.episode) return post.episode;
  return post.tags.find((t) => !skip.includes(t) && !GENERIC_TAGS.includes(t) && !post.cardTags.includes(t)) ?? sectionLabel(post);
}

/** 사진이 있는 회고와 감상평은 찢어 낸 인화지처럼, 나머지는 글의 낙서 썸네일을 씁니다. */
function Media({ post, className }: { post: PostSummary; className?: string }) {
  const photo = (post.category === 'journal' || post.category === 'review') && post.photo;
  return (
    <span className={clsx(s.media, photo && s.mediaPhoto, className)} data-card-part="art" aria-hidden="true">
      {photo ? (
        <span className="torn-print" style={journalPhotoStyle(photo)}>
          <img src={photo} alt="" loading="lazy" decoding="async" />
        </span>
      ) : (
        <Thumbnail art={post.art} logo={post.logo} shape="card" />
      )}
    </span>
  );
}

/**
 * 책등 색으로 칠한 그 글의 낙서를 그린 쪽지. 책등에 손을 올렸을 때만 책에서 툭 튀어나옵니다. 펼친 카드의 사진 위에는 올리지 않습니다.
 * 선이 펜으로 그려진 뒤에는 포인트 색 획(화살표, 새싹, 물결처럼 글의 핵심이 되는 획)만 따로 움직입니다.
 */
function Peek({ post }: { post: PostSummary }) {
  const color = { ink: 'var(--graphite)', paper: 'var(--peek-paper)', tint: 'var(--spine)', accent: 'var(--accent)', weight: 4.6 };
  return (
    <span className={clsx(s.peek, 'is-in')} data-draw aria-hidden="true">
      <SketchFrame seed={'peek:' + post.id} radius={26} fill />
      <Doodle name={post.art.motif} draw part="plain" delay={120} {...color} />
      <Doodle name={post.art.motif} draw part="accent" delay={520} className={s.peekAccent} {...color} />
    </span>
  );
}

/** 책꽂이에서 꺼낸 글. 가로로 긴 카드로, 왼쪽에 글, 오른쪽에 그림을 둡니다. */
function FeatureCard({ post, label }: { post: PostSummary; label: string }) {
  return (
    <Link href={`/posts/${post.id}`} data-card="" className={clsx(s.feature, s.spot, 'boil-on-hover dance-on-hover')}>
      <p className={s.featureTop}>
        <span className={s.featureLabel}>{label}</span>
        <time dateTime={post.date}>{formatDate(new Date(post.date), 'short')}</time>
      </p>
      <div className={s.featureBody}>
        <div className={s.featureText} data-card-part="text">
          {post.episode && <p className={s.featureEpisode}>{post.episode}</p>}
          <h3 className={s.featureTitle}>{titleOf(post)}</h3>
          {post.description && <p className={s.featureDesc}>{post.description}</p>}
          <HashTags tags={post.cardTags} size="sm" className={s.featureTags} />
        </div>
        <Media post={post} className={s.featureMedia} />
      </div>
    </Link>
  );
}

/** 책등 색. 나란히 꽂힌 책이 같은 색으로 뭉치지 않게 색연필 색을 차례대로 돌려 씁니다. */
const SPINE_COLORS = ['clay', 'lavender', 'sage', 'ochre', 'sky', 'rose'] as const;
const spineColor = (i: number) => `var(--pencil-${SPINE_COLORS[i % SPINE_COLORS.length]})`;

/** 움직임을 줄여 달라고 한 화면에서는 전환 애니메이션을 모두 건너뜁니다. */
const still = () => typeof window === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 최근에 올린 글과 많이 읽힌 글. 글마다 책등 한 칸을 차례대로 꽂아 두고, 고른 칸 하나만 카드로 펼칩니다.
 * 책등은 색연필로 칠한 얇은 막대이고, 손을 올리면 조금 두꺼워지며 그 글의 낙서가 책에서 툭 튀어나와 그려집니다(Peek).
 * 가만히 두면 한 권씩 저절로 넘어갑니다. 손을 올리거나, 글쇠로 고르거나, 화면 밖이거나, 멈춤을 누르면 쉽니다.
 * 처음 보일 때 한 번 들썩여 눌러 볼 수 있다는 걸 알립니다.
 * 넘길 때는 고른 책등이 제자리에서 넓어지며 카드가 되고, 보던 카드는 같은 박자로 접혀 책등으로 돌아갑니다.
 * 두 칸이 같은 곡선으로 함께 움직여 줄 전체 길이는 그대로입니다. 카드 너비는 늘 펼친 크기로 두고 칸이 가려 주므로
 * 펼치는 동안 글자가 다시 흐르지 않습니다(--card-w).
 */
function Spotlight({ sets, copy }: { sets: { key: string; title: string; items: PostSummary[] }[]; copy: Copy }) {
  const [which, setWhich] = useState(0);
  const [at, setAt] = useState(0);
  const [dir, setDir] = useState(1);
  const [moved, setMoved] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [touched, setTouched] = useState(false);
  const [woke, setWoke] = useState(false);
  const [seen, setSeen] = useState(false);
  const [held, setHeld] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [visited, setVisited] = useState(false);
  const [peek, setPeek] = useState<{ i: number; x: number }>();
  const row = useRef<HTMLDivElement>(null);
  const items = sets[which].items;
  const label = (i: number, set = which) => (sets[set].key === 'popular' ? `많이 읽힌 글 ${i + 1}위` : i === 0 ? '가장 최근에 올린 글' : sectionLabel(sets[set].items[i]) + ' 글');

  // 처음 화면에 들어올 때 책등을 한 번 들썩여, 눌러서 꺼낼 수 있다는 걸 넌지시 알립니다.
  useEffect(() => {
    const el = row.current;
    if (!el || still()) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        window.setTimeout(() => setWoke(true), 500);
        io.disconnect();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // 화면에 보일 때만 넘기고, 다른 탭을 보는 동안에는 쉽니다.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    let near = false;
    const sync = () => setSeen(near && !document.hidden);
    const io = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        sync();
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [which]);

  /** 낙서를 띄울 자리. 책등이 두꺼워지면서 옮겨 갈 만큼을 미리 더하고, 줄 양 끝을 넘지 않게 합니다. */
  const lookAt = (i: number, spine: HTMLElement) => {
    const box = row.current!.getBoundingClientRect();
    const r = spine.getBoundingClientRect();
    const open = parseFloat(getComputedStyle(row.current!).getPropertyValue('--spine-open')) || 42;
    const grow = Math.max(0, open - r.width) / 2;
    const x = r.left + r.width / 2 - box.left + (i < at ? grow : -grow);
    setPeek({ i, x: Math.min(box.width - 58, Math.max(58, x)) });
  };

  const move = (nextSet: number, nextAt: number, auto = false) => {
    if (nextSet === which && nextAt === at) return;
    setPeek(undefined);
    if (!auto) setTouched(true);
    setMoved(true);
    // 다른 묶음으로 넘어가면 줄을 새로 꽂고, 칸마다 조금씩 늦게 떠오르게 합니다.
    setFresh(nextSet !== which);
    setDir(nextSet !== which ? 1 : nextAt > at ? 1 : -1);
    setWhich(nextSet);
    setAt(nextAt);
  };
  const go = (i: number) => move(which, (i + items.length) % items.length);

  // 책등 사이사이와 양 끝에 연필로 그은 얇은 책을 석 줄씩 끼웁니다. 가운데 한 권은 옆 책에 살짝 기대어 있습니다.
  const lines = (key: string, n: number) => (
    <span key={key} className={s.lines} data-lines="" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={s.line} style={vars({ '--lean': key === 'end' || /[13]$/.test(key) ? '-1.6deg' : '1.6deg' })} />
      ))}
    </span>
  );
  const slot = (i: number) => {
    const item = items[i];
    const on = i === at;
    return (
      <div key={item.id} className={s.slot} data-slot="" data-active={on || undefined} style={vars({ '--spine': spineColor(i), '--n': i })}>
        <div className={s.slotCard} inert={!on} aria-hidden={!on || undefined}>
          <SketchFrame seed={'spot:' + item.id} radius={16} fill className={s.slotFrame} />
          <FeatureCard post={item} label={label(i)} />
        </div>
        <button
          type="button"
          className={s.spine}
          tabIndex={on ? -1 : undefined}
          aria-hidden={on || undefined}
          aria-label={`${titleOf(item)} 꺼내 보기`}
          onClick={() => go(i)}
          onPointerEnter={(e) => e.pointerType !== 'touch' && lookAt(i, e.currentTarget)}
          onPointerLeave={() => setPeek(undefined)}
          onFocus={(e) => e.currentTarget.matches(':focus-visible') && lookAt(i, e.currentTarget)}
          onBlur={() => setPeek(undefined)}
        />
      </div>
    );
  };
  return (
    <section
      className={s.spotlight}
      aria-label="먼저 읽어 볼 글"
      onPointerOver={(e) => e.pointerType !== 'touch' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className={s.spotTabs} role="tablist" aria-label="글 고르기">
        {sets.map((set, i) => (
          <button key={set.key} type="button" role="tab" aria-selected={i === which} className={s.spotTab} onClick={() => move(i, 0)}>
            {set.title}
          </button>
        ))}
        <span key={sets[which].key} className={clsx(s.spotHint, 'hand')} data-page-field={sets[which].title}>
          {copy[sets[which].title]}
        </span>
        <span className={clsx(s.spineHint, 'hand')} data-gone={touched || visited || undefined} aria-hidden="true">
          책등을 누르면 꺼내 볼 수 있어요
          <svg viewBox="0 0 40 30">
            <path d="M3 4C14 3 26 7 31 21M24.5 17.5C27 19.6 29.3 21.6 31.4 24.4C32.6 21.3 34 18.6 36.2 16" />
          </svg>
        </span>
      </div>
      <div
        ref={row}
        key={sets[which].key}
        className={s.shelfRow}
        data-woke={(woke && !moved) || undefined}
        data-moved={moved || undefined}
        data-fresh={fresh || undefined}
        style={vars({ '--slots': items.length, '--dir': dir })}
      >
        {lines('start', 3)}
        {items.flatMap((_, i) => (i === 0 ? [slot(i)] : [lines('b' + i, 3), slot(i)]))}
        {lines('end', 3)}
        <ShelfPlay row={row} turn={`${which}:${at}`} seen={seen} onVisit={() => setVisited(true)} />
        {peek && peek.i !== at && (
          <span key={peek.i} className={s.peekSpot} style={vars({ '--x': peek.x + 'px', '--spine': spineColor(peek.i), '--turn': peek.i % 2 ? '3deg' : '-4deg', '--from': peek.i % 2 ? '58%' : '42%' })}>
            <Peek post={items[peek.i]} />
          </span>
        )}
      </div>
      <div className={s.spotNav}>
        <button type="button" className={s.navBtn} onClick={() => go(at - 1)} aria-label="이전 글">
          <SketchFrame seed="spot:prev" radius={14} />
          <svg viewBox="0 0 24 14" aria-hidden="true">
            <path d="M22 7.4C17 6.6 11.5 7.6 3.5 6.9M8.8 2.6C6.6 4.6 4.8 6 2.8 7.1C5 8.4 6.8 9.8 8.4 11.6" />
          </svg>
        </button>
        <div className={s.dots} data-paused={stopped || held || !seen || undefined}>
          {items.map((item, i) => (
            <button key={item.id} type="button" aria-label={`${i + 1}번째 글`} aria-current={i === at || undefined} onClick={() => go(i)}>
              {/* 지금 글의 점이 다 채워지면 다음 책으로 넘어갑니다. 쉬는 동안에는 채워지던 자리에서 멈춥니다. */}
              {i === at && items.length > 1 && <span className={s.tick} onAnimationEnd={() => move(which, (at + 1) % items.length, true)} />}
            </button>
          ))}
          <button type="button" className={s.hold} aria-label={stopped ? '자동으로 넘기기' : '자동 넘김 멈추기'} aria-pressed={stopped} onClick={() => setStopped(!stopped)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d={stopped ? 'M5 3.2C8 4.8 10.6 6.4 12.6 8.1C10.4 9.8 7.8 11.4 5.1 12.9C4.8 9.6 4.8 6.4 5 3.2Z' : 'M5.4 3.4C5.2 6.4 5.3 9.6 5.5 12.6M10.6 3.3C10.8 6.4 10.7 9.6 10.5 12.7'} />
            </svg>
          </button>
        </div>
        <button type="button" className={s.navBtn} onClick={() => go(at + 1)} aria-label="다음 글">
          <SketchFrame seed="spot:next" radius={14} />
          <svg viewBox="0 0 24 14" aria-hidden="true">
            <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
          </svg>
        </button>
      </div>
      <p className="sr-only" aria-live={touched ? 'polite' : 'off'}>
        {`${sets[which].title} ${items.length}편 가운데 ${at + 1}번째: ${titleOf(items[at])}`}
      </p>
    </section>
  );
}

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
                  photo={post.category === 'journal' ? post.photo : undefined}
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

  const sets = useMemo(() => {
    const recent = [...posts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    const popular = posts.filter((post) => popularRank(post) !== Infinity).sort((a, b) => popularRank(a) - popularRank(b));
    return [
      { key: 'recent', title: '최근에 올린 글', items: recent },
      { key: 'popular', title: '많이 읽힌 글', items: popular },
    ].filter((set) => set.items.length > 0);
  }, [posts]);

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

      {!direct && sets.length > 0 && <Spotlight sets={sets} copy={copy} />}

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
              kindOf={(post) => (open ? kindLabel(post, open.tags) : (post.episode ?? topicTitle(post)))}
              end={`${open?.title ?? (tag ? '#' + tag : viewLabel(view))} 글은 여기까지예요`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
