'use client';

/**
 * 글 서랍(/posts/all). 글 탭의 더 보기가 여는 넓은 페이지입니다.
 * 왼쪽 목차 없이 화면 전체를 쓰고, 위에는 자주 쓴 태그와 최근 글, 많이 읽힌 글을 두고
 * 아래에는 묶음마다 대표 글 한 편을 크게(PostCard), 나머지를 작은 카드(BentoCard)로 섞어 놓습니다.
 * 묶음 규칙과 대표 글을 고르는 규칙은 글 탭과 함께 쓰는 src/lib/postGroups.ts 에 있습니다.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import PostCard from './PostCard';
import Doodle from './Doodle';
import { BentoCard, titleOf, type BentoTone } from './WritingBento';
import { lineBreaks } from './Lines';
import { CATEGORY_META } from '@/data/site';
import { formatDate } from '@/lib/format';
import { groupPosts, leadOf, popularRank, type PostSection, type PostTopic } from '@/lib/postGroups';
import { PENCILS } from '@ds/tokens';
import type { PostSummary } from '@/lib/content';
import s from './PostsLibrary.module.css';

type Copy = Record<string, string>;
const VIEWS: PostSection[] = ['article', 'journal'];
const TONES: BentoTone[] = ['plain', 'tint', 'glow'];
const LEAD_LABEL = { '인기 글': '많이 읽힌 글', '최신 글': '가장 최근 글' } as const;

type Cell = 'small' | 'wide' | 'block' | 'full';

/**
 * 대표 글이 2칸 x 2줄을 차지하는 4칸 격자에서 빈 칸이 남지 않게 작은 카드의 너비를 정합니다.
 * 대표 글 옆 네 칸을 먼저 채우고, 그 뒤로는 한 줄에 네 장씩 놓되 마지막 줄의 남는 칸은 옆 카드를 넓혀 메웁니다.
 */
function cellsFor(count: number): Cell[] {
  const beside = Math.min(count, 4);
  const first: Cell[] = beside === 4 ? ['small', 'small', 'small', 'small'] : beside === 3 ? ['small', 'small', 'wide'] : beside === 2 ? ['wide', 'wide'] : beside === 1 ? ['block'] : [];
  const rest = count - beside;
  const tail = rest % 4;
  const after: Cell[] = Array.from({ length: rest - tail }, () => 'small' as Cell);
  if (tail === 1) after.push('full');
  if (tail === 2) after.push('wide', 'wide');
  if (tail === 3) after.push('small', 'small', 'wide');
  return [...first, ...after];
}

/** 작은 카드 머리 줄: 연재 글이면 몇 편인지, 아니면 묶음 이름과 겹치지 않는 첫 태그 */
const GENERIC_TAGS = ['회고'];
function kindLabel(post: PostSummary, skip: readonly string[] = []) {
  if (post.episode) return post.episode;
  const tag = post.tags.find((t) => !skip.includes(t) && !GENERIC_TAGS.includes(t)) ?? post.tags[0];
  return tag ? '#' + tag : CATEGORY_META[post.category as PostSection]?.label ?? '글';
}

function Shelf({ items, flip, label, skip }: { items: PostSummary[]; flip?: boolean; label: string; skip?: readonly string[] }) {
  const lead = items.length > 2 ? leadOf(items) : undefined;
  const rest = lead ? items.filter((post) => post !== lead.post) : items;
  const cells = lead ? cellsFor(rest.length) : rest.map((): Cell => (rest.length === 1 ? 'full' : 'wide'));
  return (
    <ul className={clsx(s.grid, flip && s.flip)} aria-label={label}>
      {lead && (
        <li className={s.lead}>
          <span className={clsx(s.leadMark, 'hand')}>{LEAD_LABEL[lead.reason]}</span>
          <PostCard post={lead.post} />
        </li>
      )}
      {rest.map((post, i) => (
        <li key={post.id} className={clsx(s.cell, s[cells[i]])}>
          <BentoCard
            href={`/posts/${post.id}`}
            title={titleOf(post)}
            desc={post.description}
            kind={kindLabel(post, skip)}
            date={post.date}
            art={post.art}
            size="small"
            tone={TONES[(i + (flip ? 1 : 0)) % TONES.length]}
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
  const [current, setCurrent] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const pending = useRef<string>(undefined);

  const mine = posts.filter((post) => post.category === view);
  const topics: PostTopic[] = groups[view];
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const post of mine) for (const t of post.tags) count.set(t, (count.get(t) ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')).slice(0, 18);
  }, [mine]);
  const top = tags[0]?.[1] ?? 1;
  const recent = [...mine].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const popular = posts.filter((post) => popularRank(post) !== Infinity).sort((a, b) => popularRank(a) - popularRank(b));
  const tagged = tag ? mine.filter((post) => post.tags.includes(tag)).sort((a, b) => b.date.localeCompare(a.date)) : [];

  // 글 탭의 더 보기가 보낸 주소(?v=journal#woowa)대로 보기를 고르고, 그린 뒤에 그 묶음으로 내려갑니다.
  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    const asked = new URLSearchParams(location.search).get('v');
    const owner = VIEWS.find((v) => groups[v].some((t) => t.key === hash));
    const next = owner ?? (asked === 'journal' ? 'journal' : 'article');
    pending.current = hash || undefined;
    setView(next);
  }, [groups]);

  useEffect(() => {
    // 보기를 바꾸면 새로 그린 카드는 등장 애니메이션을 기다리지 않고 바로 보이게 합니다.
    requestAnimationFrame(() => root.current?.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => el.classList.add('is-in')));
    const key = pending.current;
    if (!key) return;
    pending.current = undefined;
    requestAnimationFrame(() => document.getElementById(key)?.scrollIntoView({ behavior: 'instant', block: 'start' }));
  }, [view, tag]);

  // 지금 읽고 있는 묶음을 위쪽 막대에 표시합니다.
  useEffect(() => {
    function sync() {
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 140;
      let at = '';
      root.current?.querySelectorAll<HTMLElement>('[data-shelf]').forEach((el) => {
        if (el.getBoundingClientRect().top <= line) at = el.dataset.shelf!;
      });
      setCurrent(at);
    }
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, [view, tag]);

  const motion = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
  const toTop = () => {
    const el = bar.current;
    if (el && el.getBoundingClientRect().top < 0) window.scrollTo({ top: el.offsetTop - 8, behavior: 'instant' });
  };
  const choose = (next: PostSection) => {
    if (next === view && !tag) return;
    setView(next);
    setTag(undefined);
    toTop();
    const url = new URL(location.href);
    url.searchParams.set('v', next);
    url.hash = '';
    history.replaceState(history.state, '', url);
  };
  const pick = (next: string) => {
    setTag(next === tag ? undefined : next);
    requestAnimationFrame(() => document.getElementById('picked')?.scrollIntoView({ behavior: motion(), block: 'start' }));
  };
  const jump = (key: string) => {
    if (tag) {
      pending.current = key;
      setTag(undefined);
      return;
    }
    document.getElementById(key)?.scrollIntoView({ behavior: motion(), block: 'start' });
    history.replaceState(history.state, '', `?v=${view}#${key}`);
  };

  const counts = { article: groups.article.reduce((n, t) => n + t.items.length, 0), journal: groups.journal.reduce((n, t) => n + t.items.length, 0) };
  const allTags = new Set(posts.flatMap((post) => post.tags)).size;

  return (
    <div ref={root} className={s.page}>
      <header className={s.hero}>
        <div className={s.heroText}>
          <Link href="/posts/" className={s.back}>
            <svg viewBox="0 0 24 14" aria-hidden="true">
              <path d="M22 7.4C17 6.6 11.5 7.6 3.5 6.9M8.8 2.6C6.6 4.6 4.8 6 2.8 7.1C5 8.4 6.8 9.8 8.4 11.6" />
            </svg>
            글 탭으로 돌아가기
          </Link>
          <span className="eyebrow">Archive</span>
          <h1 className={s.title} data-page-field="제목">{copy['제목']}</h1>
          <p className={clsx(s.intro, 'hand')} data-page-field="소개">{lineBreaks(copy['소개'])}</p>
          <dl className={s.stats}>
            <div>
              <dt>개발 글</dt>
              <dd className="mono">{counts.article}</dd>
            </div>
            <div>
              <dt>회고</dt>
              <dd className="mono">{counts.journal}</dd>
            </div>
            <div>
              <dt>태그</dt>
              <dd className="mono">{allTags}</dd>
            </div>
          </dl>
        </div>
        <span className={clsx(s.heroArt, 'boil-on-hover dance-on-hover')} aria-hidden="true">
          <svg viewBox="-8 -8 216 216">
            <g className="dancer">
              <Doodle name="spreaddeck" asGroup tint={view === 'article' ? PENCILS.lavender : PENCILS.ochre} accent={view === 'article' ? PENCILS.lavender : PENCILS.ochre} weight={3.4} offset={3} boil="hover" />
            </g>
          </svg>
        </span>
      </header>

      <div ref={bar} className={s.bar}>
        <div className={s.barInner}>
          <div className={s.switch} role="tablist" aria-label="글 종류">
            {VIEWS.map((v) => (
              <button key={v} type="button" role="tab" aria-selected={v === view} className={s.switchItem} onClick={() => choose(v)}>
                {CATEGORY_META[v].label}
                <span className="mono">{counts[v]}</span>
              </button>
            ))}
          </div>
          <nav className={s.chips} aria-label="묶음 바로 가기">
            {topics.map((t) => (
              <button key={t.key} type="button" className={s.chip} aria-current={!tag && current === t.key ? 'location' : undefined} onClick={() => jump(t.key)}>
                {t.title}
                <span className="mono">{t.items.length}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      <section className={s.band} aria-label="한눈에 보기">
        <div className={clsx(s.panel, s.tagPanel)}>
          <h2 className={s.panelHead}>
            자주 쓴 태그
            <span className={clsx(s.panelHint, 'hand')} data-page-field="자주 쓴 태그">{copy['자주 쓴 태그']}</span>
          </h2>
          <ul className={s.cloud}>
            {tags.map(([name, n]) => (
              <li key={name}>
                <button
                  type="button"
                  className={s.tag}
                  aria-pressed={tag === name}
                  data-weight={n / top > 0.66 ? 3 : n / top > 0.33 || n > 1 ? 2 : 1}
                  onClick={() => pick(name)}
                >
                  <span className={s.hash} aria-hidden="true">#</span>
                  {name}
                  <span className={clsx(s.tagCount, 'mono')}>{n}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className={s.panel}>
          <h2 className={s.panelHead}>
            최근에 올린 글
            <span className={clsx(s.panelHint, 'hand')} data-page-field="최근에 올린 글">{copy['최근에 올린 글']}</span>
          </h2>
          <ol className={s.list}>
            {recent.map((post) => (
              <li key={post.id}>
                <Link href={`/posts/${post.id}`} className={s.row}>
                  <time className="mono" dateTime={post.date}>{formatDate(new Date(post.date), 'short')}</time>
                  <span className={s.rowTitle}>{titleOf(post)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className={s.panel}>
          <h2 className={s.panelHead}>
            많이 읽힌 글
            <span className={clsx(s.panelHint, 'hand')} data-page-field="많이 읽힌 글">{copy['많이 읽힌 글']}</span>
          </h2>
          <ol className={clsx(s.list, s.ranked)}>
            {popular.map((post, i) => (
              <li key={post.id}>
                <Link href={`/posts/${post.id}`} className={s.row}>
                  <span className={clsx(s.rank, 'hand')}>{i + 1}</span>
                  <span className={s.rowTitle}>
                    {titleOf(post)}
                    <small>{CATEGORY_META[post.category as PostSection]?.label}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {tag ? (
        <section id="picked" data-shelf="picked" className={s.shelf} aria-live="polite">
          <header className={s.shelfHead}>
            <span className={clsx(s.shelfNo, 'mono')}>#</span>
            <h2>{tag}</h2>
            <span className={clsx(s.shelfHint, 'hand')}>이 태그를 단 {CATEGORY_META[view].label} 글 {tagged.length}편</span>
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
            <Shelf items={t.items} flip={i % 2 === 1} label={`${t.title} 글`} skip={t.tags} />
          </section>
        ))
      )}

      <footer className={s.end}>
        <span className="hand">{view === 'article' ? '회고도 한 서랍에 모아 두었어요' : '개발 글도 한 서랍에 모아 두었어요'}</span>
        <button type="button" className={s.clear} onClick={() => choose(view === 'article' ? 'journal' : 'article')}>
          {view === 'article' ? '회고 펼쳐 보기' : '개발 글 펼쳐 보기'}
        </button>
      </footer>
    </div>
  );
}
