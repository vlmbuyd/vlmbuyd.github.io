'use client';

import { lineBreaks } from '@/components/Lines';
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import PostCard from './PostCard';
import Floaters from './Floaters';
import Polaroid from './Polaroid';
import CoffeePair from './CoffeePair';
import Link from 'next/link';
import { CATEGORY_META } from '@/data/site';
import { track } from '@/scripts/analytics';
import type { PostSummary } from '@/lib/content';
import OwnerEdit from './OwnerEdit';
import PostsMore, { AllPostsLink } from './PostsMore';
import Spotlight from './Spotlight';
import copy from '@/data/page-copy.json';
import { groupPosts, PREVIEW_COUNT, spotlightSets, type PostTopic } from '@/lib/postGroups';
import { rng } from '@ds/visuals/hash';
import { vars } from '@/lib/css';
import s from './PostsBrowser.module.css';

const sections = ['article', 'journal'] as const;
type Section = (typeof sections)[number];

/**
 * 목차에서 고르지 않은 분류 앞에 두는 그림. 전체 글의 서랍(PostsMore)과 같은 크기, 같은 선입니다. 고르면 그 자리에 화살표가 들어섭니다.
 * 손을 올리면 개발은 창에 명령이 한 줄 적히고, 회고는 일기장 표지가 열리며 적어 둔 글줄이 보입니다.
 */
const ICONS: Record<Section, ReactNode> = {
  article: (
    <>
      <path d="M3.2 4.4C9.8 3.9 16.4 4 22.9 4.3C23.3 10 23.3 16 22.8 21.7C16.2 22.1 9.8 22.1 3.3 21.8C2.8 16 2.8 10.2 3.2 4.4Z" />
      <path d="M3.1 8.9C9.7 8.6 16.4 8.6 23 8.8" />
      <path className={s.prompt} d="M6.8 12.2C8 13 9 13.9 9.9 14.9C9 15.8 8 16.8 6.9 17.7" />
      <path className={s.typed} pathLength={1} d="M12.4 17.8C14.6 17.6 16.8 17.6 19 17.8" />
    </>
  ),
  journal: (
    <>
      <path d="M5.4 3.6C10.6 3.1 15.8 3.1 21 3.5C21.4 9.8 21.4 16.3 20.9 22.5C15.7 22.9 10.6 22.9 5.5 22.6C5 16.3 5 9.9 5.4 3.6Z" />
      <path d="M12.5 9.2C14.2 9 16 9 17.7 9.2M12.5 13C14.2 12.8 16 12.8 17.7 13M12.5 16.8C13.6 16.7 14.7 16.7 15.8 16.8" />
      <g className={s.cover}>
        <path d="M5.4 3.6C10.6 3.1 15.8 3.1 21 3.5C21.4 9.8 21.4 16.3 20.9 22.5C15.7 22.9 10.6 22.9 5.5 22.6C5 16.3 5 9.9 5.4 3.6Z" />
        <path d="M8.9 3.5C8.6 9.8 8.6 16.4 8.9 22.7M12.6 8.4C14.3 8.2 16 8.2 17.7 8.4" />
      </g>
    </>
  ),
};

/** 하위 묶음 앞에 연필로 그은 가지. 자로 그은 세로 선 대신, 줄기가 조금씩 휘며 내려오다 묶음마다 옆으로 뻗습니다. */
function Branch({ seed, last }: { seed: string; last: boolean }) {
  const r = rng('branch:' + seed);
  const j = (a: number) => ((r() - 0.5) * a).toFixed(1);
  const trunk = last ? `M4 0C${3.4 + +j(2.4)} 5 ${4 + +j(2.4)} 9 4.4 12` : `M4 0C${3 + +j(3.4)} 11 ${5 + +j(3.4)} 23 4 34`;
  return (
    <svg className={s.branch} viewBox="0 0 22 34" aria-hidden="true">
      <path pathLength={1} d={trunk} />
      <path pathLength={1} d={`M4.3 ${10 + +j(2)}C4.6 ${16 + +j(1)} 8 ${18 + +j(1.4)} ${18 + +j(3)} ${17.6 + +j(2)}`} />
    </svg>
  );
}

export default function PostsBrowser({ posts }: { posts: PostSummary[] }) {
  const [value, setValue] = useState<Section>('article');
  const [sub, setSub] = useState<string>('');
  const journal = useRef<HTMLElement>(null);
  const article = useRef<HTMLElement>(null);
  /** 아직 맨 위 책꽂이를 보고 있는지. 개발과 회고가 함께 꽂혀 있으므로, 그동안은 분류 이름 대신 글 탭의 제목을 보여 줍니다. */
  const [opening, setOpening] = useState(true);
  /** 좁은 화면에서 분류 줄이 목록 위에 겹치기 시작했는지. 그때만 바탕을 깝니다. */
  const [stuck, setStuck] = useState(false);
  const sets = useMemo(() => spotlightSets(posts), [posts]);
  const groups = {
    article: posts.filter((post) => post.category === 'article'),
    journal: posts.filter((post) => post.category === 'journal'),
  };

  // 묶음 규칙은 글 전체 페이지와 함께 씁니다. 여기서는 묶음마다 앞의 몇 편만 보여 주고, 나머지는 더 보기로 넘깁니다.
  const { article: topics, journal: journalTopics } = groupPosts(posts);
  /** 묶음 끝의 모두 보기. 숨은 글이 있는 묶음에만 두고, 편 수와 문구는 빌드할 때 글 수로 정해지므로 글을 더하면 저절로 바뀝니다. */
  const more = (section: Section, t: PostTopic) =>
    t.items.length > PREVIEW_COUNT[section] && <PostsMore section={section} topic={t} />;

  useLayoutEffect(() => {
    const target = journal.current;
    let threshold = 0;
    function measure() {
      if (!target) return;
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      threshold = Math.max(window.innerHeight * 0.32, padding + margin + 24);
      sync();
    }
    function sync() {
      const top = target?.getBoundingClientRect().top;
      setValue(top !== undefined && top <= threshold ? 'journal' : 'article');
      setStuck(window.scrollY > 4);
      setOpening((article.current?.getBoundingClientRect().top ?? 0) > threshold);
      // 지금 읽고 있는 하위 묶음: 화면 위쪽 기준선을 지난 마지막 묶음
      let current = '';
      document.querySelectorAll<HTMLElement>('[data-topic]').forEach((el) => {
        if (el.getBoundingClientRect().top <= threshold + 40) current = el.dataset.topic!;
      });
      setSub(current);
    }
    // 예전 분류 주소와 글 상세에서 돌아오는 링크도 같은 위치로 보낸다.
    function restore() {
      const category = location.hash.slice(1) || new URLSearchParams(location.search).get('c');
      if (category === 'journal' && !window.scrollY) journal.current?.scrollIntoView({ behavior: 'instant' });
      sync();
    }
    measure();
    restore();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pageshow', restore);
    };
  }, []);

  // 분류를 바꿀 때는 긴 목록을 미끄러지듯 훑어 내려가지 않고, 한 장을 넘기듯 살짝 흐려졌다가 그 자리에서 다시 떠오릅니다.
  const list = useRef<HTMLDivElement>(null);
  const turning = useRef(0);
  const choose = (category: Section) => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const jumpTo = () => {
      if (category === 'article') article.current?.scrollIntoView({ behavior: 'instant' });
      else journal.current?.scrollIntoView({ behavior: 'instant' });
    };
    setValue(category);
    const el = list.current;
    clearTimeout(turning.current);
    if (reduce || !el) jumpTo();
    else {
      el.dataset.turn = 'out';
      turning.current = window.setTimeout(() => {
        jumpTo();
        el.dataset.turn = 'in';
        turning.current = window.setTimeout(() => delete el.dataset.turn, 520);
      }, 190);
    }
    track('filter_change', { category });
    const url = new URL(location.href);
    url.searchParams.set('c', category);
    url.hash = '';
    history.replaceState(history.state, '', url);
  };

  const heading = opening
    ? { key: 'opening', title: copy['/posts']['제목'], hint: copy['/posts']['소개'], field: '소개' }
    : { key: value, title: CATEGORY_META[value].label, hint: CATEGORY_META[value].hint, field: CATEGORY_META[value].label };

  const subtopics = { article: topics, journal: journalTopics };
  const jump = (key: string) => {
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    document.getElementById('topic-' + key)?.scrollIntoView({ behavior, block: 'start' });
  };

  return (
    <div className={clsx('wrap', s.layout)}>
      {/* 주인에게만: 지금 보고 있는 분류(글 또는 일기)로 새 글을 시작합니다. */}
      <OwnerEdit write={{ category: value, label: `새 ${CATEGORY_META[value].label} 글` }} />
      <aside className={s.intro} data-stuck={stuck || undefined}>
        <div className={s.sticky}>
          <span className="eyebrow">Writing</span>
          {/* 분류가 바뀌면 제목과 한 줄 소개가 살짝 떠오르며 바뀝니다. */}
          <div key={heading.key} className={s.heading} aria-live="polite">
            <h1 className={s.title}>{heading.title}</h1>
            <p className={clsx(s.hint, 'hand')} data-page-field={heading.field}>{lineBreaks(heading.hint)}</p>
          </div>
          {/* 목차의 첫 줄은 전체 글입니다. 아래의 개발과 회고를 합친 편 수를 적어, 두 갈래를 모두 펼친 페이지라는 걸 알려 줍니다. */}
          <AllPostsLink total={groups.article.length + groups.journal.length} className={s.allLink} />
          <nav className={s.index} aria-label="글 분류">
            {sections.map(
              (category) =>
                groups[category].length > 0 && (
                  <button
                    key={category}
                    type="button"
                    aria-controls={category}
                    aria-current={!opening && category === value ? 'location' : undefined}
                    className={s.item}
                    onClick={() => choose(category)}
                  >
                    <span className={s.lead} aria-hidden="true">
                      <svg className={s.arrow} viewBox="0 0 24 14">
                        <path pathLength={1} d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
                      </svg>
                      <svg className={s.icon} viewBox="0 0 26 26">
                        {ICONS[category]}
                      </svg>
                    </span>
                    <span className={s.label}>{CATEGORY_META[category].label}</span>
                    <span className={clsx(s.count, 'mono')}>{groups[category].length}</span>
                  </button>
                ),
            ).flatMap((button, i) => {
              const category = sections[i];
              if (!button) return [];
              if (subtopics[category].length < 2) return [button];
              // 하위 묶음은 지금 분류일 때만 펼치고, 바뀔 때는 높이를 접으며 부드럽게 닫습니다.
              return [
                button,
                <div key={category + '-sub'} className={s.subWrap} data-open={category === value || undefined} inert={category !== value}>
                <ul className={s.subIndex}>
                  {subtopics[category].map((t, i) => (
                    <li key={t.key} style={vars({ '--topic': `var(--pencil-${t.color})`, '--i': i })}>
                      <Branch seed={t.key} last={i === subtopics[category].length - 1} />
                      <button type="button" aria-current={sub === t.key ? 'location' : undefined} onClick={() => jump(t.key)}>
                        <span className={s.subLabel}>{t.title}</span>
                        <span className={clsx(s.count, 'mono')}>{t.items.length}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                </div>,
              ];
            })}
          </nav>
          {/* 개발에서는 노트북과 고양이, 회고에서는 종이비행기와 별 병. 두 장면을 겹쳐 두고 천천히 바꿔 끼웁니다. */}
          <div className={s.scenes}>
            <Floaters scene="posts" className={clsx(s.floaters, value !== 'article' && s.sceneOff)} />
            <Floaters scene="journal" className={clsx(s.floaters, value !== 'journal' && s.sceneOff)} />
          </div>
          <span hidden data-visitors="list" />
        </div>
      </aside>

      <div className={s.main}>
      {/* 책꽂이는 아래 묶음과 같은 칸, 같은 머리 줄로 두어 목록의 첫 묶음처럼 읽히게 합니다. 큰 카드의 그림까지 첫 화면에 함께 보입니다. */}
      <Spotlight sets={sets} hints={copy['/posts/all']} compact />
      <div ref={list} className={s.list}>
        {sections.map(
          (category) =>
            groups[category].length > 0 && (
              <section
                key={category}
                id={category}
                ref={category === 'journal' ? journal : article}
                className={clsx(s.section, category === 'journal' && s.journal)}
                aria-label={CATEGORY_META[category].label}
              >
                {category === 'journal' && <hr className={clsx('pencil-scribble', s.journalRule)} aria-hidden="true" />}
                {category === 'journal' ? (
                  <header className={s.bookHead}>
                    <span className={clsx(s.bookKicker, 'mono')}>Journal / {groups.journal.length}</span>
                    <h2 className="hand">{CATEGORY_META.journal.label}</h2>
                    <p className="faint" data-page-field="회고">{lineBreaks(CATEGORY_META.journal.hint)}</p>
                  </header>
                ) : (
                  <h2 className="sr-only">{CATEGORY_META[category].label}</h2>
                )}
                {category === 'article' ? (
                  topics.map((t) => (
                    <div key={t.key} id={'topic-' + t.key} data-topic={t.key} className={s.topic}>
                      <header className={clsx(s.topicHead, 'pencil-rule')}>
                        <h3>{t.title}</h3>
                        <span className={clsx(s.topicHint, 'hand')} data-page-field={t.title}>{lineBreaks(t.hint)}</span>
                        <span className={clsx(s.count, 'mono')}>{t.items.length}</span>
                      </header>
                      <div className={s.columns}>
                        {t.items.slice(0, PREVIEW_COUNT.article).map((post, i) => (
                          <PostCard key={post.id} post={post} index={i} />
                        ))}
                      </div>
                      {more('article', t)}
                    </div>
                  ))
                ) : (
                  <>
                    {journalTopics.map((t) => (
                      <div key={t.key} id={'topic-' + t.key} data-topic={t.key} className={s.topic}>
                        <header className={clsx(s.topicHead, 'pencil-rule', t.key === 'woowa' && s.withPair)}>
                          <h3>{t.title}</h3>
                          <span className={clsx(s.topicHint, 'hand')} data-page-field={t.title}>{lineBreaks(t.hint)}</span>
                          <span className={clsx(s.count, 'mono')}>{t.items.length}</span>
                          {/* 우아한테크코스 회고 머리 줄 끝에는 행성이 둘이 커피를 들고 앉아 있습니다. 마우스를 올리면 김이 납니다. */}
                          {t.key === 'woowa' && <CoffeePair className={s.headPair} />}
                        </header>
                        <div className={s.board}>
                          {t.items.slice(0, PREVIEW_COUNT.journal).map((post, i) => (
                            <Polaroid key={post.id} post={post} index={i} />
                          ))}
                        </div>
                        {more('journal', t)}
                      </div>
                    ))}
                  </>
                )}
              </section>
            ),
        )}
      </div>
      </div>
    </div>
  );
}
