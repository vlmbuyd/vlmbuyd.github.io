'use client';

/**
 * 글 서랍(/posts/all). 글 탭의 더 보기가 여는 넓은 페이지입니다.
 * 위에는 최근에 올린 글과 많이 읽힌 글을 책꽂이처럼 한 장씩 꺼내 보는 자리(Spotlight)를 두고,
 * 그 아래 자주 쓴 태그, 묶음별 글을 놓습니다. 묶음마다 대표 글 한 편을 가로로 긴 카드로, 다음 글 몇 편을 작은 카드로,
 * 나머지는 조용한 목록으로 둡니다. 개발과 회고 전환, 묶음 바로 가기는 화면 아래 가운데의 독에 모읍니다.
 * 묶음 규칙과 대표 글을 고르는 규칙은 글 탭과 함께 쓰는 src/lib/postGroups.ts 에 있습니다.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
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
const LEAD_LABEL = { '인기 글': '많이 읽힌 글', '최신 글': '가장 최근 글' } as const;
/** 대표 글 옆과 그 아래 줄에 작은 카드로 놓는 글 수. 나머지는 목록으로 둡니다. */
const CARD_COUNT = 6;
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

/** 사진이 있는 회고와 감상평은 사진을, 나머지는 글의 낙서 썸네일을 씁니다. */
function Media({ post, className }: { post: PostSummary; className?: string }) {
  const photo = (post.category === 'journal' || post.category === 'review') && post.photo;
  return (
    <span className={clsx(s.media, className)} aria-hidden="true">
      {photo ? <img src={photo} style={journalPhotoStyle(photo)} alt="" loading="lazy" decoding="async" /> : <Thumbnail art={post.art} logo={post.logo} shape="card" />}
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

/**
 * 최근에 올린 글과 많이 읽힌 글. 한 편을 카드로 꺼내 두고, 나머지는 옆에 책등처럼 꽂아 둡니다.
 * 책등을 누르거나 화살표로 넘기면 그 글을 꺼냅니다.
 */
function Spotlight({ sets, copy }: { sets: { key: string; title: string; items: PostSummary[] }[]; copy: Copy }) {
  const [which, setWhich] = useState(0);
  const [at, setAt] = useState(0);
  const items = sets[which].items;
  const post = items[at];
  const go = (i: number) => setAt((i + items.length) % items.length);
  const label = (i: number) => (sets[which].key === 'popular' ? `많이 읽힌 글 ${i + 1}위` : i === 0 ? '가장 최근에 올린 글' : sectionLabel(items[i]) + ' 글');
  // 책등 사이사이에 얇은 줄을 끼워 책꽂이처럼 보이게 합니다.
  const filler = (key: string, n: number) =>
    Array.from({ length: n }, (_, i) => <span key={key + i} className={s.line} style={vars({ '--lean': `${((i * 7) % 5) - 2}deg` })} aria-hidden="true" />);
  const spine = (i: number) => (
    <button
      key={items[i].id}
      type="button"
      className={s.spine}
      style={vars({ '--spine': items[i].art.bg })}
      aria-label={`${titleOf(items[i])} 꺼내 보기`}
      title={titleOf(items[i])}
      onClick={() => go(i)}
    />
  );
  return (
    <section className={s.spotlight} aria-label="먼저 읽어 볼 글">
      <div className={s.spotTabs} role="tablist" aria-label="글 고르기">
        {sets.map((set, i) => (
          <button
            key={set.key}
            type="button"
            role="tab"
            aria-selected={i === which}
            className={s.spotTab}
            onClick={() => {
              setWhich(i);
              setAt(0);
            }}
          >
            {set.title}
          </button>
        ))}
        <span className={clsx(s.spotHint, 'hand')} data-page-field={sets[which].title}>
          {copy[sets[which].title]}
        </span>
      </div>
      <div className={s.shelfRow}>
        <div className={s.spinesBefore}>
          {filler('a', 3)}
          {items.slice(0, at).map((_, i) => spine(i))}
        </div>
        <div key={sets[which].key + post.id} className={s.spotCard}>
          <FeatureCard post={post} label={label(at)} size="spot" />
        </div>
        <div className={s.spinesAfter}>
          {items.slice(at + 1).flatMap((_, k) => [spine(at + 1 + k), ...filler('b' + k, 2)])}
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

/** 한 묶음: 대표 글(가로 카드) + 작은 카드 몇 장 + 나머지 목록 */
function Shelf({ items, label, skip, flip, accent = 'glow' }: { items: PostSummary[]; label: string; skip?: readonly string[]; flip?: boolean; accent?: BentoTone }) {
  const lead = items.length > 1 ? leadOf(items) : undefined;
  const rest = lead ? items.filter((post) => post !== lead.post) : items;
  const cards = rest.slice(0, CARD_COUNT);
  const listed = rest.slice(CARD_COUNT);
  return (
    <>
      <ul className={clsx(s.grid, flip && s.flip)} aria-label={label}>
        {lead && (
          <li className={s.lead}>
            <FeatureCard post={lead.post} label={LEAD_LABEL[lead.reason]} />
          </li>
        )}
        {cards.map((post, i) => (
          <li key={post.id} className={s.cell}>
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
      {listed.length > 0 && (
        <ol className={s.more} aria-label={`${label} 더`}>
          {listed.map((post) => (
            <li key={post.id}>
              <Link href={`/posts/${post.id}`} className={s.moreRow}>
                <span className={s.moreKind}>{kindLabel(post, skip)}</span>
                <span className={s.moreTitle}>{titleOf(post)}</span>
                {post.description && <span className={s.moreDesc}>{post.description}</span>}
                <time className="mono" dateTime={post.date}>
                  {formatDate(new Date(post.date), 'short')}
                </time>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

export default function PostsLibrary({ posts, copy }: { posts: PostSummary[]; copy: Copy }) {
  const groups = useMemo(() => groupPosts(posts), [posts]);
  const [view, setView] = useState<PostSection>('article');
  const [tag, setTag] = useState<string>();
  const [allTags, setAllTags] = useState(false);
  const [current, setCurrent] = useState('');
  const [docked, setDocked] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef<string>(undefined);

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
    // 보기를 바꾸면 새로 그린 카드는 등장 애니메이션을 기다리지 않고 바로 보이게 합니다.
    requestAnimationFrame(() => root.current?.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => el.classList.add('is-in')));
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
      // 독은 묶음이 화면에 들어온 뒤에만 띄워, 위쪽 책꽂이의 넘김 단추를 가리지 않게 합니다.
      setDocked((document.getElementById('shelves')?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.7);
    }
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, [view, tag]);

  const motion = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
  const choose = (next: PostSection) => {
    if (next === view && !tag) return;
    setView(next);
    setTag(undefined);
    setAllTags(false);
    if ((document.getElementById('shelves')?.getBoundingClientRect().top ?? 0) < 0)
      requestAnimationFrame(() => document.getElementById('shelves')?.scrollIntoView({ behavior: 'instant', block: 'start' }));
    const url = new URL(location.href);
    url.searchParams.set('v', next);
    url.hash = '';
    history.replaceState(history.state, '', url);
  };
  const pick = (next: string) => {
    setTag(next === tag ? undefined : next);
    requestAnimationFrame(() => document.getElementById('shelves')?.scrollIntoView({ behavior: motion(), block: 'start' }));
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
        <h1 className={s.title} data-page-field="제목">{copy['제목']}</h1>
        <p className={clsx(s.intro, 'hand')} data-page-field="소개">{lineBreaks(copy['소개'])}</p>
      </header>

      {sets.length > 0 && <Spotlight sets={sets} copy={copy} />}

      <div id="shelves" className={s.shelves}>
        <div className={s.viewHead}>
          <h2 className={s.viewTitle}>
            {CATEGORY_META[view].label} 글 <span className="mono">{counts[view]}</span>
          </h2>
          <p className={clsx(s.viewHint, 'faint')}>{lineBreaks(CATEGORY_META[view].hint)}</p>
        </div>

        <div className={s.tags}>
          <h3 className={s.tagsHead}>
            자주 쓴 태그
            <span className={clsx(s.tagsHint, 'hand')} data-page-field="자주 쓴 태그">{copy['자주 쓴 태그']}</span>
          </h3>
          <ul className={s.cloud}>
            {shownTags.map(([name, n]) => (
              <li key={name}>
                <button type="button" className={s.tag} aria-pressed={tag === name} onClick={() => pick(name)}>
                  <span className={s.hash} aria-hidden="true">#</span>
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

      {/* 화면 아래 가운데에 떠 있는 독: 개발과 회고를 바꾸고, 묶음으로 바로 갑니다. */}
      <nav className={s.dock} data-shown={docked || undefined} aria-label="글 서랍 바로 가기">
        <div className={s.switch} role="tablist" aria-label="글 종류">
          {VIEWS.map((v) => (
            <button key={v} type="button" role="tab" aria-selected={v === view} className={s.switchItem} onClick={() => choose(v)}>
              {CATEGORY_META[v].label}
            </button>
          ))}
        </div>
        <div className={s.chips}>
          {topics.map((t) => (
            <button key={t.key} type="button" className={s.chip} aria-current={!tag && current === t.key ? 'location' : undefined} onClick={() => jump(t.key)}>
              {t.title}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
