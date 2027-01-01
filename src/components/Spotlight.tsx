'use client';

/**
 * 최근에 올린 글과 많이 읽힌 글을 한 권씩 꺼내 보는 책꽂이. 글 탭(/posts)과 전체 글(/posts/all)의 맨 위에서 함께 씁니다.
 * 글 탭에서는 낮은 모양(compact)으로 두어, 첫 화면에 책꽂이와 글마다 큰 카드가 같이 들어오게 합니다.
 * 꽂을 글은 src/lib/postGroups.ts 의 spotlightSets 에서 고릅니다.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from './Doodle';
import Thumbnail from './Thumbnail';
import HashTags from './HashTags';
import { titleOf } from './WritingBento';
import SketchFrame from './sketch/SketchFrame';
import ShelfPlay from './ShelfPlay';
import { CATEGORY_META } from '@/data/site';
import { formatDate } from '@/lib/format';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import { vars } from '@/lib/css';
import { mainTags } from '@/lib/cardTags';
import type { PostSection, SpotlightSet } from '@/lib/postGroups';
import type { PostSummary } from '@/lib/content';
import s from './Spotlight.module.css';

const sectionLabel = (post: PostSummary) => CATEGORY_META[post.category as PostSection]?.label ?? '글';

/** 사진을 올린 글은 찢어 낸 인화지처럼, 나머지는 글의 낙서 썸네일을 씁니다. */
function Media({ post, className }: { post: PostSummary; className?: string }) {
  const { photo } = post;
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
function FeatureCard({ post, label, set, at }: { post: PostSummary; label: string; set: string; at: number }) {
  return (
    <Link href={`/posts/${post.id}`} data-card="" data-ph="shelf_open" data-ph-set={set} data-ph-at={at} className={clsx(s.feature, s.spot, 'boil-on-hover dance-on-hover')}>
      <p className={s.featureTop}>
        <span className={s.featureLabel}>{label}</span>
        <time dateTime={post.date}>{formatDate(new Date(post.date), 'short')}</time>
      </p>
      <div className={s.featureBody}>
        <div className={s.featureText} data-card-part="text">
          {post.episode && <p className={s.featureEpisode}>{post.episode}</p>}
          <h3 className={s.featureTitle}>{titleOf(post)}</h3>
          {post.description && <p className={s.featureDesc}>{post.description}</p>}
          <HashTags tags={mainTags(post.tags)} size="sm" className={s.featureTags} />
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
export default function Spotlight({ sets, hints, compact, editable }: {
  sets: SpotlightSet[];
  /** 묶음 이름 옆의 손글씨 한 줄. 문구는 page-copy.json 의 /posts/all 한 곳에만 적습니다. */
  hints: Record<string, string>;
  compact?: boolean;
  /** 이 페이지의 문구로 고칠 수 있는지. 문구를 빌려 쓰는 글 탭에서는 켜지 않습니다. */
  editable?: boolean;
}) {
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
          <FeatureCard post={item} label={label(i)} set={sets[which].key} at={i + 1} />
        </div>
        <button
          type="button"
          className={s.spine}
          data-ph="shelf_turn"
          data-ph-by="spine"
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
  const tabs = (
    <div className={s.spotTabs} role="tablist" aria-label="글 고르기">
      {sets.map((set, i) => (
        <button key={set.key} type="button" role="tab" aria-selected={i === which} className={s.spotTab} data-ph="shelf_tab" data-ph-set={set.key} onClick={() => move(i, 0)}>
          {set.title}
        </button>
      ))}
      <span key={sets[which].key} className={clsx(s.spotHint, 'hand')} data-page-field={editable ? sets[which].title : undefined}>
        {hints[sets[which].title]}
      </span>
      <span className={clsx(s.spineHint, 'hand')} data-gone={touched || visited || undefined} aria-hidden="true">
        책등을 누르면 꺼내 볼 수 있어요
        <svg viewBox="0 0 40 30">
          <path d="M3 4C14 3 26 7 31 21M24.5 17.5C27 19.6 29.3 21.6 31.4 24.4C32.6 21.3 34 18.6 36.2 16" />
        </svg>
      </span>
    </div>
  );
  const nav = (
    <div className={s.spotNav}>
      <button type="button" className={s.navBtn} data-ph="shelf_turn" data-ph-by="arrow" onClick={() => go(at - 1)} aria-label="이전 글">
        <SketchFrame seed="spot:prev" radius={14} />
        <svg viewBox="0 0 24 14" aria-hidden="true">
          <path d="M22 7.4C17 6.6 11.5 7.6 3.5 6.9M8.8 2.6C6.6 4.6 4.8 6 2.8 7.1C5 8.4 6.8 9.8 8.4 11.6" />
        </svg>
      </button>
      {!compact && (
        <div className={s.dots} data-paused={stopped || held || !seen || undefined}>
          {items.map((item, i) => (
            <button key={item.id} type="button" aria-label={`${i + 1}번째 글`} aria-current={i === at || undefined} data-ph="shelf_turn" data-ph-by="dot" onClick={() => go(i)}>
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
      )}
      <button type="button" className={s.navBtn} data-ph="shelf_turn" data-ph-by="arrow" onClick={() => go(at + 1)} aria-label="다음 글">
        <SketchFrame seed="spot:next" radius={14} />
        <svg viewBox="0 0 24 14" aria-hidden="true">
          <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
        </svg>
      </button>
    </div>
  );
  return (
    <section
      className={clsx(s.spotlight, compact && s.compact)}
      aria-label="먼저 읽어 볼 글"
      onPointerOver={(e) => e.pointerType !== 'touch' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {/* 글 탭에서는 이름과 넘김 화살표만 작게 한 줄에 둡니다. 저절로 넘어가지 않으므로 점과 멈춤 단추, 놀러 오는 손님도 두지 않습니다. */}
      {compact ? (
        <header className={s.head}>
          {tabs}
          {nav}
        </header>
      ) : (
        tabs
      )}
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
        {!compact && <ShelfPlay row={row} turn={`${which}:${at}`} seen={seen} onVisit={() => setVisited(true)} />}
        {peek && peek.i !== at && (
          <span key={peek.i} className={s.peekSpot} style={vars({ '--x': peek.x + 'px', '--spine': spineColor(peek.i), '--turn': peek.i % 2 ? '3deg' : '-4deg', '--from': peek.i % 2 ? '58%' : '42%' })}>
            <Peek post={items[peek.i]} />
          </span>
        )}
      </div>
      {!compact && nav}
      <p className="sr-only" aria-live={touched ? 'polite' : 'off'}>
        {`${sets[which].title} ${items.length}편 가운데 ${at + 1}번째: ${titleOf(items[at])}`}
      </p>
    </section>
  );
}
