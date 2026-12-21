'use client';

/**
 * 글 서랍(/posts/all). 글 탭의 더 보기가 여는 넓은 페이지입니다.
 * 위에는 최근에 올린 글과 많이 읽힌 글을 책꽂이처럼 한 장씩 꺼내 보는 자리(Spotlight)를 두고,
 * 그 아래 자주 쓴 태그, 묶음별 글을 놓습니다. 묶음마다 대표 글 한 편을 가로로 긴 카드로, 나머지는 모두 카드로 두되
 * 격자가 늘 빈칸 없이 네모로 끝나게 합니다(layoutFor). 개발과 회고 전환, 묶음 바로 가기는 왼쪽 독에 모읍니다.
 * 묶음 규칙과 대표 글을 고르는 규칙은 글 탭과 함께 쓰는 src/lib/postGroups.ts 에 있습니다.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import Thumbnail from './Thumbnail';
import HashTags from './HashTags';
import { BentoCard, titleOf, type BentoTone } from './WritingBento';
import { lineBreaks } from './Lines';
import { CATEGORY_META } from '@/data/site';
import { formatDate } from '@/lib/format';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import { vars } from '@/lib/css';
import { groupPosts, leadOf, popularRank, type PostSection, type PostTopic } from '@/lib/postGroups';
import type { PostSummary } from '@/lib/content';
import s from './PostsLibrary.module.css';

type Copy = Record<string, string>;
const VIEWS: PostSection[] = ['article', 'journal'];
/** 묶음마다 포인트 카드는 한 장만 둡니다. 묶음 순서대로 빛 번짐(glow)과 옅은 색(tint)을 번갈아 쓰고, 나머지는 바탕 없이 둡니다. */
const ACCENTS: BentoTone[] = ['glow', 'tint'];
const LEAD_LABEL = {
  '인기 글': '많이 읽힌 글',
  '최신 글': '가장 최근 글',
} as const;
/**
 * 모든 글을 카드로 두고, 격자가 빈칸 없이 네모로 떨어지게 큰 카드의 너비를 고릅니다. 목록으로 내리는 글은 없습니다.
 * 3칸 격자에서 n편이면: n을 3으로 나눈 나머지가 2면 대표 글이 2칸, 1이면 대표 글이 한 줄을 다 쓰고,
 * 0이면 대표 글이 한 줄을 다 쓰고 다음 글 한 편도 2칸짜리 가로 카드로 둡니다. 나머지는 모두 1칸 카드입니다.
 * 2칸 격자(태블릿)에서는 대표 글과 가로 카드가 한 줄을 다 쓰고, 1칸 카드가 홀수로 남으면 마지막 카드가 한 줄을 씁니다.
 */
function layoutFor(n: number) {
  const leadWide = n % 3 !== 2;
  const second = n >= 3 && n % 3 === 0;
  const singles = n - 1 - (second ? 1 : 0);
  return { leadWide, second, tailFull: singles % 2 === 1 };
}
/** 자주 쓴 태그를 접어 둘 때 보이는 수 */
const TAG_PREVIEW = 8;

const sectionLabel = (post: PostSummary) => CATEGORY_META[post.category as PostSection]?.label ?? '글';

/** 작은 카드 머리 줄: 연재 글이면 몇 편인지, 아니면 묶음 이름과 겹치지 않는 첫 태그 */
const GENERIC_TAGS = ['회고'];
function kindLabel(post: PostSummary, skip: readonly string[] = []) {
  if (post.episode) return post.episode;
  const tag = post.tags.find((t) => !skip.includes(t) && !GENERIC_TAGS.includes(t)) ?? post.tags[0];
  return tag ? '#' + tag : sectionLabel(post);
}

/** 사진이 있는 회고와 감상평은 찢어 낸 인화지처럼, 나머지는 글의 낙서 썸네일을 씁니다. */
function Media({ post, className }: { post: PostSummary; className?: string }) {
  const photo = (post.category === 'journal' || post.category === 'review') && post.photo;
  return (
    <span className={clsx(s.media, photo && s.mediaPhoto, className)} aria-hidden="true">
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

/** 가로로 긴 카드. 왼쪽에 글, 오른쪽에 그림. 묶음의 대표 글과 위쪽 책꽂이의 꺼낸 글이 함께 씁니다. */
function FeatureCard({ post, label, size = 'lead' }: { post: PostSummary; label: string; size?: 'lead' | 'spot' }) {
  return (
    <Link href={`/posts/${post.id}`} className={clsx(s.feature, size === 'spot' && s.spot, 'boil-on-hover dance-on-hover')}>
      <p className={s.featureTop}>
        <span className={s.featureLabel}>{label}</span>
        <time dateTime={post.date}>{formatDate(new Date(post.date), 'short')}</time>
      </p>
      <div className={s.featureBody}>
        <div className={s.featureText}>
          {post.episode && <p className={s.featureEpisode}>{post.episode}</p>}
          <h3 className={s.featureTitle}>{titleOf(post)}</h3>
          {post.description && <p className={s.featureDesc}>{post.description}</p>}
          <HashTags tags={post.tags.slice(0, 3)} size="sm" className={s.featureTags} />
        </div>
        <Media post={post} className={s.featureMedia} />
      </div>
    </Link>
  );
}

/** 움직임을 줄여 달라고 한 화면에서는 전환 애니메이션을 모두 건너뜁니다. */
const still = () => typeof window === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * 최근에 올린 글과 많이 읽힌 글. 한 편을 카드로 꺼내 두고, 나머지는 옆에 책등처럼 꽂아 둡니다.
 * 책등에는 글 제목을 세로로 적고, 처음 보일 때 한 번 들썩여 눌러 볼 수 있다는 걸 알립니다.
 * 책등을 누르거나 화살표로 넘기면 책등들이 자리를 옮기며 미끄러지고(FLIP), 카드는 넘긴 쪽에서 밀려 들어옵니다.
 */
function Spotlight({ sets, copy }: { sets: { key: string; title: string; items: PostSummary[] }[]; copy: Copy }) {
  const [which, setWhich] = useState(0);
  const [at, setAt] = useState(0);
  const [dir, setDir] = useState(1);
  const [leaving, setLeaving] = useState<{
    post: PostSummary;
    label: string;
  }>();
  const [touched, setTouched] = useState(false);
  const [woke, setWoke] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const before = useRef<Map<string, number>>(undefined);
  const timer = useRef<number>(undefined);
  const items = sets[which].items;
  const post = items[at];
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
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // 바뀌기 전 책등 자리를 기억해 두었다가, 새 자리에서 그만큼 거슬러 올라간 곳부터 미끄러져 오게 합니다.
  useLayoutEffect(() => {
    const prev = before.current;
    before.current = undefined;
    if (!prev || !row.current) return;
    let fresh = 0;
    row.current.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      const old = prev.get(el.dataset.flip!);
      const now = el.getBoundingClientRect().left;
      if (old === undefined) {
        el.animate(
          [
            { opacity: 0, transform: 'translateY(22px)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 560,
            delay: 90 + 35 * fresh++,
            easing: EASE,
            fill: 'backwards',
          },
        );
      } else if (Math.abs(old - now) > 0.5) {
        el.animate([{ transform: `translateX(${old - now}px)` }, { transform: 'none' }], { duration: 620, easing: EASE });
      }
    });
  }, [at, which]);

  const move = (nextSet: number, nextAt: number) => {
    if (nextSet === which && nextAt === at) return;
    setTouched(true);
    if (!still() && row.current) {
      const map = new Map<string, number>();
      // 다른 묶음으로 넘어가면 책등이 모두 새로 꽂히도록 자리를 기억하지 않습니다.
      if (nextSet === which) row.current.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => map.set(el.dataset.flip!, el.getBoundingClientRect().left));
      before.current = map;
      setLeaving({ post, label: label(at) });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setLeaving(undefined), 460);
    }
    setDir(nextSet !== which ? 1 : nextAt > at ? 1 : -1);
    setWhich(nextSet);
    setAt(nextAt);
  };
  const go = (i: number) => move(which, (i + items.length) % items.length);

  // 책등 사이사이에 얇은 줄을 끼워 책꽂이처럼 보이게 합니다.
  const filler = (key: string, n: number) =>
    Array.from({ length: n }, (_, i) => <span key={key + i} data-flip={key + i} className={s.line} style={vars({ '--lean': `${((i * 7) % 5) - 2}deg` })} aria-hidden="true" />);
  // 책등에는 그 글의 일러스트나 사진을 세로로 좁게 잘라 비춥니다. 무엇이 꽂혀 있는지 궁금해서 눌러 보게 하는 넛지입니다.
  const spine = (i: number, order: number) => {
    const item = items[i];
    const photo = (item.category === 'journal' || item.category === 'review') && item.photo;
    return (
      <button
        key={item.id}
        data-flip={item.id}
        type="button"
        className={s.spine}
        style={vars({ '--spine': item.art.bg, '--n': order })}
        aria-label={`${titleOf(item)} 꺼내 보기`}
        title={titleOf(item)}
        onClick={() => go(i)}
      >
        <span className={s.spineArt} aria-hidden="true">
          {photo ? <img src={photo} alt="" loading="lazy" decoding="async" style={journalPhotoStyle(photo)} /> : <Thumbnail art={item.art} logo={item.logo} shape="card" />}
        </span>
        <span className={clsx(s.spineNo, 'mono')} aria-hidden="true">
          {String(i + 1).padStart(2, '0')}
        </span>
      </button>
    );
  };
  return (
    <section className={s.spotlight} aria-label="먼저 읽어 볼 글">
      <div className={s.spotTabs} role="tablist" aria-label="글 고르기">
        {sets.map((set, i) => (
          <button key={set.key} type="button" role="tab" aria-selected={i === which} className={s.spotTab} onClick={() => move(i, 0)}>
            {set.title}
          </button>
        ))}
        <span key={sets[which].key} className={clsx(s.spotHint, 'hand')} data-page-field={sets[which].title}>
          {copy[sets[which].title]}
        </span>
        <span className={clsx(s.spineHint, 'hand')} data-gone={touched || undefined} aria-hidden="true">
          책등을 누르면 꺼내 볼 수 있어요
          <svg viewBox="0 0 40 30">
            <path d="M3 4C14 3 26 7 31 21M24.5 17.5C27 19.6 29.3 21.6 31.4 24.4C32.6 21.3 34 18.6 36.2 16" />
          </svg>
        </span>
      </div>
      <div ref={row} className={s.shelfRow} data-woke={woke || undefined}>
        <div className={s.spinesBefore}>
          {filler('a', 3)}
          {items.slice(0, at).map((_, i) => spine(i, i))}
        </div>
        <div className={s.spotCard}>
          {leaving && (
            <div key={'out' + leaving.post.id} className={s.spotOut} style={vars({ '--dir': dir })} aria-hidden="true" inert>
              <FeatureCard post={leaving.post} label={leaving.label} size="spot" />
            </div>
          )}
          <div key={sets[which].key + post.id} className={s.spotIn} style={vars({ '--dir': dir })}>
            <FeatureCard post={post} label={label(at)} size="spot" />
          </div>
        </div>
        <div className={s.spinesAfter}>
          {items.slice(at + 1).flatMap((_, k) => [spine(at + 1 + k, k), ...filler('b' + k, 2)])}
          {filler('c', 6)}
        </div>
      </div>
      <div className={s.spotNav}>
        <button type="button" className={s.navBtn} onClick={() => go(at - 1)} aria-label="이전 글">
          <svg viewBox="0 0 24 14" aria-hidden="true">
            <path d="M22 7.4C17 6.6 11.5 7.6 3.5 6.9M8.8 2.6C6.6 4.6 4.8 6 2.8 7.1C5 8.4 6.8 9.8 8.4 11.6" />
          </svg>
        </button>
        <div className={s.dots}>
          {items.map((item, i) => (
            <button key={item.id} type="button" aria-label={`${i + 1}번째 글`} aria-current={i === at || undefined} onClick={() => go(i)} />
          ))}
        </div>
        <button type="button" className={s.navBtn} onClick={() => go(at + 1)} aria-label="다음 글">
          <svg viewBox="0 0 24 14" aria-hidden="true">
            <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
          </svg>
        </button>
      </div>
    </section>
  );
}

/** 한 묶음: 대표 글(가로 카드) + 필요하면 2칸짜리 가로 카드 한 장 + 1칸 카드. 격자는 늘 빈칸 없이 끝납니다. */
function Shelf({ items, label, skip, flip, accent = 'glow' }: { items: PostSummary[]; label: string; skip?: readonly string[]; flip?: boolean; accent?: BentoTone }) {
  if (!items.length) return null;
  const lead = leadOf(items);
  const rest = items.filter((post) => post !== lead.post);
  const plan = layoutFor(items.length);
  const second = plan.second ? rest[0] : undefined;
  const cards = second ? rest.slice(1) : rest;
  return (
    <ul className={clsx(s.grid, flip && s.flip)} aria-label={label}>
      <li className={clsx(s.lead, plan.leadWide && s.leadWide)} style={vars({ '--i': 0 })}>
        <FeatureCard post={lead.post} label={LEAD_LABEL[lead.reason]} />
      </li>
      {second && (
        <li className={s.wide} style={vars({ '--i': 1 })}>
          <FeatureCard post={second} label={kindLabel(second, skip)} />
        </li>
      )}
      {cards.map((post, i) => (
        <li key={post.id} className={clsx(s.cell, plan.tailFull && i === cards.length - 1 && s.tailFull)} style={vars({ '--i': i + (second ? 2 : 1) })}>
          <BentoCard
            href={`/posts/${post.id}`}
            title={titleOf(post)}
            desc={post.description}
            kind={kindLabel(post, skip)}
            date={post.date}
            art={post.art}
            photo={post.category === 'journal' ? post.photo : undefined}
            size="small"
            tone={i === Math.min(1, cards.length - 1) ? accent : 'plain'}
          />
        </li>
      ))}
    </ul>
  );
}

export default function PostsLibrary({ posts, copy }: { posts: PostSummary[]; copy: Copy }) {
  const groups = useMemo(() => groupPosts(posts), [posts]);
  const [view, setView] = useState<PostSection>('article');
  const [tag, setTag] = useState<string>();
  const [allTags, setAllTags] = useState(false);
  const [current, setCurrent] = useState('');
  const [docked, setDocked] = useState(false);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const root = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const pending = useRef<string>(undefined);
  const swapTimer = useRef<number>(undefined);

  const mine = posts.filter((post) => post.category === view);
  const topics: PostTopic[] = groups[view];
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const post of mine) for (const t of post.tags) count.set(t, (count.get(t) ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
  }, [mine]);
  const shownTags = allTags ? tags : tags.slice(0, TAG_PREVIEW);
  const tagged = tag ? mine.filter((post) => post.tags.includes(tag)).sort((a, b) => b.date.localeCompare(a.date)) : [];

  const sets = useMemo(() => {
    const recent = [...posts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    const popular = posts.filter((post) => popularRank(post) !== Infinity).sort((a, b) => popularRank(a) - popularRank(b));
    return [
      { key: 'recent', title: '최근에 올린 글', items: recent },
      { key: 'popular', title: '많이 읽힌 글', items: popular },
    ].filter((set) => set.items.length > 0);
  }, [posts]);

  // 글 탭의 더 보기가 보낸 주소(?v=journal#woowa)대로 보기를 고르고, 그린 뒤에 그 묶음으로 내려갑니다.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    const asked = new URLSearchParams(location.search).get('v');
    const owner = VIEWS.find((v) => groups[v].some((t) => t.key === hash));
    pending.current = hash || undefined;
    setView(owner ?? (asked === 'journal' ? 'journal' : 'article'));
  }, [groups]);

  useEffect(() => {
    const key = pending.current;
    if (!key) return;
    pending.current = undefined;
    requestAnimationFrame(() => document.getElementById(key)?.scrollIntoView({ behavior: 'instant', block: 'start' }));
  }, [view, tag]);

  // 지금 읽고 있는 묶음을 독에 표시합니다.
  useEffect(() => {
    function sync() {
      const line = window.innerHeight * 0.35;
      let at = '';
      root.current?.querySelectorAll<HTMLElement>('[data-shelf]').forEach((el) => {
        if (el.getBoundingClientRect().top <= line) at = el.dataset.shelf!;
      });
      setCurrent(at);
      // 좁은 화면에서 아래에 뜨는 독은 묶음이 화면에 들어온 뒤에만 띄워, 위쪽 책꽂이의 넘김 단추를 가리지 않게 합니다.
      setDocked((document.getElementById('shelves')?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.7);
    }
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, [view, tag]);

  // 독에서 지금 자리를 가리키는 둥근 바탕이 버튼 사이를 미끄러져 옮겨 가도록 자리와 크기를 재어 둡니다.
  useLayoutEffect(() => {
    const box = chipsRef.current;
    if (!box) return;
    const place = () => {
      const on = box.querySelector<HTMLElement>('[aria-current]');
      box.style.setProperty('--pill-o', on ? '1' : '0');
      if (!on) return;
      box.style.setProperty('--pill-x', on.offsetLeft + 'px');
      box.style.setProperty('--pill-y', on.offsetTop + 'px');
      box.style.setProperty('--pill-w', on.offsetWidth + 'px');
      box.style.setProperty('--pill-h', on.offsetHeight + 'px');
      if (box.scrollWidth > box.clientWidth)
        box.scrollTo({
          left: on.offsetLeft - box.clientWidth / 2 + on.offsetWidth / 2,
          behavior: still() ? 'instant' : 'smooth',
        });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  }, [current, view, tag]);

  useEffect(() => () => window.clearTimeout(swapTimer.current), []);

  /** 보기를 바꿀 때는 지금 화면을 살짝 흐리며 내려 보낸 뒤, 새 묶음을 카드마다 조금씩 늦게 떠오르게 그립니다. */
  const swap = (change: () => void, after?: () => void) => {
    window.clearTimeout(swapTimer.current);
    if (still()) {
      change();
      after?.();
      return;
    }
    setPhase('out');
    swapTimer.current = window.setTimeout(() => {
      change();
      setPhase('in');
      if (after) requestAnimationFrame(after);
    }, 190);
  };
  const motion = () => (still() ? 'instant' : 'smooth');
  const toShelves = (behavior: ScrollBehavior) => {
    const el = document.getElementById('shelves');
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior, block: 'start' });
  };
  const choose = (next: PostSection) => {
    if (next === view && !tag) return;
    swap(
      () => {
        setView(next);
        setTag(undefined);
        setAllTags(false);
      },
      () => toShelves('instant'),
    );
    const url = new URL(location.href);
    url.searchParams.set('v', next);
    url.hash = '';
    history.replaceState(history.state, '', url);
  };
  const pick = (next: string) => {
    swap(
      () => setTag(next === tag ? undefined : next),
      () => toShelves(motion()),
    );
  };
  const jump = (key: string) => {
    if (tag) {
      pending.current = key;
      swap(() => setTag(undefined));
      return;
    }
    document.getElementById(key)?.scrollIntoView({ behavior: motion(), block: 'start' });
    history.replaceState(history.state, '', `?v=${view}#${key}`);
  };

  const counts = {
    article: groups.article.reduce((n, t) => n + t.items.length, 0),
    journal: groups.journal.reduce((n, t) => n + t.items.length, 0),
  };

  return (
    <div ref={root} className={s.page}>
      <header className={s.hero}>
        <Link href="/posts/" className={s.back}>
          <svg viewBox="0 0 24 14" aria-hidden="true">
            <path d="M22 7.4C17 6.6 11.5 7.6 3.5 6.9M8.8 2.6C6.6 4.6 4.8 6 2.8 7.1C5 8.4 6.8 9.8 8.4 11.6" />
          </svg>
          글 탭으로 돌아가기
        </Link>
        <span className="eyebrow">Archive</span>
        <h1 className={s.title} data-page-field="제목">
          {copy['제목']}
        </h1>
        <p className={clsx(s.intro, 'hand')} data-page-field="소개">
          {lineBreaks(copy['소개'])}
        </p>
      </header>

      {sets.length > 0 && <Spotlight sets={sets} copy={copy} />}

      <div className={s.drawer}>
        {/* 독: 넓은 화면에서는 묶음 왼쪽에 붙어 따라 내려오고, 좁은 화면에서는 아래 가운데에 뜹니다.
          개발과 회고를 바꾸고, 묶음으로 바로 갑니다. 지금 자리는 둥근 바탕이 미끄러져 가리킵니다. */}
        <nav className={s.dock} data-shown={docked || undefined} aria-label="글 서랍 바로 가기">
          <div className={s.switch} role="tablist" aria-label="글 종류" data-at={VIEWS.indexOf(view)}>
            <span className={s.switchPill} aria-hidden="true" />
            {VIEWS.map((v) => (
              <button key={v} type="button" role="tab" aria-selected={v === view} className={s.switchItem} onClick={() => choose(v)}>
                {CATEGORY_META[v].label}
              </button>
            ))}
          </div>
          <div ref={chipsRef} className={s.chips} data-phase={phase}>
            <span className={s.chipPill} aria-hidden="true" />
            {topics.map((t, i) => (
              <button
                key={view + t.key}
                type="button"
                className={s.chip}
                style={vars({ '--i': i })}
                aria-current={!tag && current === t.key ? 'location' : undefined}
                onClick={() => jump(t.key)}
              >
                <span className={clsx(s.chipNo, 'mono')} aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {t.title}
              </button>
            ))}
          </div>
        </nav>

        <div className={s.main}>
          <div id="shelves" key={view + (tag ?? '')} className={s.shelves} data-phase={phase}>
            <div className={s.viewHead}>
              <h2 className={s.viewTitle}>
                {CATEGORY_META[view].label} 글 <span className="mono">{counts[view]}</span>
              </h2>
              <p className={clsx(s.viewHint, 'faint')}>{lineBreaks(CATEGORY_META[view].hint)}</p>
            </div>

            <div className={s.tags}>
              <h3 className={s.tagsHead}>
                자주 쓴 태그
                <span className={clsx(s.tagsHint, 'hand')} data-page-field="자주 쓴 태그">
                  {copy['자주 쓴 태그']}
                </span>
              </h3>
              <ul className={s.cloud}>
                {shownTags.map(([name, n]) => (
                  <li key={name}>
                    <button type="button" className={s.tag} aria-pressed={tag === name} onClick={() => pick(name)}>
                      <span className={s.hash} aria-hidden="true">
                        #
                      </span>
                      {name}
                      <span className={clsx(s.tagCount, 'mono')}>{n}</span>
                    </button>
                  </li>
                ))}
                {tags.length > TAG_PREVIEW && (
                  <li>
                    <button type="button" className={s.tagMore} aria-expanded={allTags} onClick={() => setAllTags(!allTags)}>
                      {allTags ? '접기' : `태그 ${tags.length - TAG_PREVIEW}개 더 보기`}
                    </button>
                  </li>
                )}
              </ul>
            </div>

            {tag ? (
              <section id="picked" data-shelf="picked" className={s.shelf} aria-live="polite">
                <header className={s.shelfHead}>
                  <span className={clsx(s.shelfNo, 'mono')}>#</span>
                  <h2>{tag}</h2>
                  <span className={clsx(s.shelfHint, 'hand')}>
                    이 태그를 단 {CATEGORY_META[view].label} 글 {tagged.length}편
                  </span>
                  <button type="button" className={s.clear} onClick={() => setTag(undefined)}>
                    태그 풀고 모든 묶음 보기
                  </button>
                </header>
                <Shelf items={tagged} label={`#${tag} 글`} skip={[tag]} />
              </section>
            ) : (
              topics.map((t, i) => (
                <section key={view + t.key} id={t.key} data-shelf={t.key} className={s.shelf} aria-labelledby={t.key + '-title'}>
                  <header className={s.shelfHead}>
                    <span className={clsx(s.shelfNo, 'mono')}>{String(i + 1).padStart(2, '0')}</span>
                    <h2 id={t.key + '-title'}>{t.title}</h2>
                    <span className={clsx(s.shelfHint, 'hand')}>{lineBreaks(t.hint)}</span>
                    <span className={clsx(s.shelfCount, 'mono')}>{t.items.length}편</span>
                  </header>
                  <Shelf items={t.items} label={`${t.title} 글`} skip={t.tags} flip={i % 2 === 1} accent={ACCENTS[i % ACCENTS.length]} />
                </section>
              ))
            )}
          </div>

          <footer className={s.end}>
            <span className="hand">{view === 'article' ? '회고도 한 서랍에 모아 두었어요' : '개발 글도 한 서랍에 모아 두었어요'}</span>
            <button type="button" className={s.clear} onClick={() => choose(view === 'article' ? 'journal' : 'article')}>
              {view === 'article' ? '회고 펼쳐 보기' : '개발 글 펼쳐 보기'}
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
