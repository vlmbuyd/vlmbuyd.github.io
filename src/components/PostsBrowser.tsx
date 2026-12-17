'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import PostCard from './PostCard';
import Polaroid from './Polaroid';
import Link from 'next/link';
import { ARTICLE_TOPICS, CATEGORY_META, JOURNAL_TOPICS } from '@/data/site';
import { track } from '@/scripts/analytics';
import type { PostSummary } from '@/lib/content';
import s from './PostsBrowser.module.css';

const sections = ['article', 'journal'] as const;
type Section = (typeof sections)[number];

export default function PostsBrowser({ posts }: { posts: PostSummary[] }) {
  const [value, setValue] = useState<Section>('article');
  const [sub, setSub] = useState<string>('');
  const journal = useRef<HTMLElement>(null);
  const groups = {
    article: posts.filter((post) => post.category === 'article'),
    journal: posts.filter((post) => post.category === 'journal'),
  };

  const topicOf = (post: PostSummary) =>
    ARTICLE_TOPICS.find((t) => t.tags.length === 0 || t.tags.some((tag) => post.tags.includes(tag)))!.key;
  /** 모든 묶음을 최근 글부터 놓습니다. 연재 글(knot 연재 4편, 3편 …)도 마지막 편부터 거꾸로 놓고, 편 번호는 제목에 남겨 둡니다. */
  const byEpisode = (a: PostSummary, b: PostSummary) =>
    a.order != null && b.order != null ? b.order - a.order : b.date.localeCompare(a.date);
  const topics = ARTICLE_TOPICS.map((t) => ({ ...t, items: groups.article.filter((post) => topicOf(post) === t.key).sort(byEpisode) })).filter(
    (t) => t.items.length > 0,
  );
  const journalOf = (post: PostSummary) =>
    JOURNAL_TOPICS.find((t) => t.tags.length === 0 || t.tags.some((tag) => post.tags.includes(tag)))!.key;
  const journalTopics = JOURNAL_TOPICS.map((t) => ({ ...t, items: groups.journal.filter((post) => journalOf(post) === t.key).sort(byEpisode) })).filter(
    (t) => t.items.length > 0,
  );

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

  const choose = (category: Section) => {
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (category === 'article') window.scrollTo({ top: 0, behavior });
    else journal.current?.scrollIntoView({ behavior });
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
      <aside className={s.intro}>
        <div className={s.sticky}>
          <span className="eyebrow">Writing</span>
          <div className={s.heading} aria-live="polite">
            <h1 className={s.title}>{CATEGORY_META[value].label}</h1>
            <p className={clsx(s.hint, 'hand')}>{CATEGORY_META[value].hint}</p>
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
                    <span className={s.arrow} aria-hidden="true">
                      →
                    </span>
                    <span className={s.label}>{CATEGORY_META[category].label}</span>
                    <span className={clsx(s.count, 'mono')}>{groups[category].length}</span>
                  </button>
                ),
            ).flatMap((button, i) => {
              const category = sections[i];
              if (!button) return [];
              if (category !== value || subtopics[category].length < 2) return [button];
              return [
                button,
                <ul key={category + '-sub'} className={s.subIndex}>
                  {subtopics[category].map((t) => (
                    <li key={t.key}>
                      <button type="button" aria-current={sub === t.key ? 'location' : undefined} onClick={() => jump(t.key)}>
                        {t.title}
                        <span className={clsx(s.count, 'mono')}>{t.items.length}</span>
                      </button>
                    </li>
                  ))}
                </ul>,
              ];
            })}
          </nav>
        </div>
      </aside>

      <div className={s.list}>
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
                    <p className="faint">{CATEGORY_META.journal.hint}</p>
                  </header>
                ) : (
                  <h2 className="sr-only">{CATEGORY_META[category].label}</h2>
                )}
                {category === 'article' ? (
                  topics.map((t) => (
                    <div key={t.key} id={'topic-' + t.key} data-topic={t.key} className={s.topic}>
                      <header className={s.topicHead}>
                        <h3>{t.title}</h3>
                        <span className={clsx(s.topicHint, 'hand')}>{t.hint}</span>
                        <span className={clsx(s.count, 'mono')}>{t.items.length}</span>
                      </header>
                      <div className={s.columns}>
                        {t.items.map((post, i) => (
                          <PostCard key={post.id} post={post} index={i} />
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <>
                    {journalTopics.map((t) => (
                      <div key={t.key} id={'topic-' + t.key} data-topic={t.key} className={s.topic}>
                        <header className={s.topicHead}>
                          <h3>{t.title}</h3>
                          <span className={clsx(s.topicHint, 'hand')}>{t.hint}</span>
                          <span className={clsx(s.count, 'mono')}>{t.items.length}</span>
                        </header>
                        <div className={s.board}>
                          {t.items.map((post, i) => (
                            <Polaroid key={post.id} post={post} index={i} />
                          ))}
                        </div>
                      </div>
                    ))}
                    <p className={s.tuck}>
                      <span className="hand">여기 담지 못한 이야기가 더 궁금하시다면</span>
                      <Link href="/diary" className={clsx(s.tuckLink, 'hand')} onClick={() => track('notebook_open', { from: 'posts' })}>
                        일기장 펼쳐 보기
                      </Link>
                    </p>
                  </>
                )}
              </section>
            ),
        )}
      </div>
    </div>
  );
}
