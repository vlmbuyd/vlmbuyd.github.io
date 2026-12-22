'use client';

import { lineBreaks } from '@/components/Lines';
import { useLayoutEffect, useRef, useState } from 'react';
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
import PostsMore, { PostsDrawerLink } from './PostsMore';
import { groupPosts, PREVIEW_COUNT, type PostTopic } from '@/lib/postGroups';
import { rng } from '@ds/visuals/hash';
import { vars } from '@/lib/css';
import s from './PostsBrowser.module.css';

const sections = ['article', 'journal'] as const;
type Section = (typeof sections)[number];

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
  const groups = {
    article: posts.filter((post) => post.category === 'article'),
    journal: posts.filter((post) => post.category === 'journal'),
  };

  // 묶음 규칙은 글 전체 페이지와 함께 씁니다. 여기서는 묶음마다 앞의 몇 편만 보여 주고, 나머지는 더 보기로 넘깁니다.
  const { article: topics, journal: journalTopics } = groupPosts(posts);
  /** 묶음 끝의 모두 보기. 숨은 글이 있는 묶음에만 두고, 편 수와 문구는 빌드할 때 글 수로 정해지므로 글을 더하면 저절로 바뀝니다. */
  const more = (section: Section, t: PostTopic) =>
    t.items.length > PREVIEW_COUNT[section] && <PostsMore section={section} topic={t} shown={PREVIEW_COUNT[section]} />;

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
      if (category === 'article') window.scrollTo({ top: 0, behavior: 'instant' });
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

  const subtopics = { article: topics, journal: journalTopics };
  const jump = (key: string) => {
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    document.getElementById('topic-' + key)?.scrollIntoView({ behavior, block: 'start' });
  };

  return (
    <div className={clsx('wrap', s.layout)}>
      {/* 주인에게만: 지금 보고 있는 분류(글 또는 일기)로 새 글을 시작합니다. */}
      <OwnerEdit write={{ category: value, label: `새 ${CATEGORY_META[value].label} 글` }} />
      <aside className={s.intro}>
        <div className={s.sticky}>
          <span className="eyebrow">Writing</span>
          {/* 분류가 바뀌면 제목과 한 줄 소개가 살짝 떠오르며 바뀝니다. */}
          <div key={value} className={s.heading} aria-live="polite">
            <h1 className={s.title}>{CATEGORY_META[value].label}</h1>
            <p className={clsx(s.hint, 'hand')} data-page-field={CATEGORY_META[value].label}>{lineBreaks(CATEGORY_META[value].hint)}</p>
          </div>
          <nav className={s.index} aria-label="글 분류">
            {sections.map(
              (category) =>
                groups[category].length > 0 && (
                  <button
                    key={category}
                    type="button"
                    aria-controls={category}
                    aria-current={category === value ? 'location' : undefined}
                    className={s.item}
                    onClick={() => choose(category)}
                  >
                    <svg className={s.arrow} viewBox="0 0 24 14" aria-hidden="true">
                      <path pathLength={1} d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
                    </svg>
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
          {/* 글 서랍 맨 위부터 차례로 보는 입구. 묶음 끝의 더 보기는 그 묶음 자리로 바로 갑니다. */}
          <PostsDrawerLink topics={[...topics, ...journalTopics]} total={groups.article.length + groups.journal.length} className={s.drawerLink} />
          {/* 개발에서는 노트북과 고양이, 회고에서는 종이비행기와 별 병. 두 장면을 겹쳐 두고 천천히 바꿔 끼웁니다. */}
          <div className={s.scenes}>
            <Floaters scene="posts" className={clsx(s.floaters, value !== 'article' && s.sceneOff)} />
            <Floaters scene="journal" className={clsx(s.floaters, value !== 'journal' && s.sceneOff)} />
          </div>
          <span hidden data-visitors="list" />
        </div>
      </aside>

      <div ref={list} className={s.list}>
        {sections.map(
          (category) =>
            groups[category].length > 0 && (
              <section
                key={category}
                id={category}
                ref={category === 'journal' ? journal : undefined}
                className={clsx(s.section, category === 'journal' && s.journal)}
                aria-label={CATEGORY_META[category].label}
              >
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
  );
}
