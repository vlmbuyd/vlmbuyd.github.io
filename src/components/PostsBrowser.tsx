'use client';
/**
 * 글 목록. 왼쪽 목차에서 분류를 고르면 오른쪽이 바뀝니다.
 * 개발 글은 연필 그림 카드로, 회고와 일기는 사진을 붙인 폴라로이드로 나눠 보여 줍니다.
 * 두 무드가 섞이지 않도록 섹션을 나눴습니다.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import PostCard from './PostCard';
import Polaroid from './Polaroid';
import { CATEGORY_META } from '@/data/site';
import { track } from '@/scripts/analytics';
import { bootPage } from '@/scripts/site';
import type { PostSummary } from '@/lib/content';
import s from './PostsBrowser.module.css';

type Cat = keyof typeof CATEGORY_META;

export default function PostsBrowser({ posts }: { posts: PostSummary[] }) {
  const cats = (Object.keys(CATEGORY_META) as Cat[]).filter((c) => posts.some((p) => p.category === c));
  const items = [{ value: 'all', label: '전부', count: posts.length }, ...cats.map((c) => ({ value: c, label: CATEGORY_META[c].label, count: posts.filter((p) => p.category === c).length }))];
  const [value, setValue] = useState('all');
  const listRef = useRef<HTMLUListElement>(null);
  const [mark, setMark] = useState({ y: 0, w: 0, h: 0 });

  useEffect(() => {
    const c = new URL(location.href).searchParams.get('c');
    if (c && items.some((i) => i.value === c)) setValue(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 고른 칸 아래로 형광펜 자국이 미끄러져 갑니다.
  useLayoutEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-value="${value}"] .${s.label}`);
    if (el) setMark({ y: el.offsetTop + el.offsetHeight - 9, w: el.offsetWidth + 8, h: 10 });
  }, [value]);

  useEffect(() => {
    bootPage();
  }, [value]);

  const choose = (v: string) => {
    setValue(v);
    track('filter_change', { category: v });
    const url = new URL(location.href);
    if (v === 'all') url.searchParams.delete('c');
    else url.searchParams.set('c', v);
    history.replaceState(history.state, '', url);
  };

  const show = (c: Cat) => value === 'all' || value === c;
  const drawn = posts.filter((p) => p.category !== 'journal');
  const journals = posts.filter((p) => p.category === 'journal');
  const left = drawn.filter((_, i) => i % 2 === 0);
  const right = drawn.filter((_, i) => i % 2 === 1);

  return (
    <div className={clsx('wrap', s.layout)}>
      <aside className={s.intro}>
        <div className={s.sticky}>
          <span className="eyebrow" data-reveal="">
            Notes
          </span>
          <h1 className={s.title} data-reveal="">
            <span>만들고, 파고들고,</span>
            <span>
              <em>떠돌던</em> 생각들.
            </span>
          </h1>
          <p className={clsx(s.lead, 'muted')} data-reveal="">
            일하며 부딪히고 끝까지 파고든 이야기와, 그 시간을 지나며 오래 남은 마음을 함께 적어 둡니다.
          </p>
          <ul className={s.index} ref={listRef} role="tablist" aria-label="글 분류">
            <span className={s.mark} style={{ transform: `translateY(${mark.y}px)`, width: mark.w }} aria-hidden="true" />
            {items.map((item) => (
              <li key={item.value} data-value={item.value}>
                <button type="button" role="tab" aria-selected={value === item.value} className={s.item} onClick={() => choose(item.value)}>
                  <span className={s.arrow} aria-hidden="true">
                    →
                  </span>
                  <span className={s.label}>{item.label}</span>
                  <span className={clsx(s.count, 'mono')}>{item.count}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className={clsx(s.hint, 'hand')}>{value in CATEGORY_META ? CATEGORY_META[value as Cat].hint : '\u00a0'}</p>
        </div>
      </aside>

      <div className={s.list} aria-live="polite">
        {drawn.length > 0 && (value === 'all' || (value !== 'journal' && drawn.some((p) => show(p.category)))) && (
          <section className={s.section}>
            {value === 'all' && <h2 className={s.sectionTitle}>{CATEGORY_META.article.label}</h2>}
            <div className={s.columns}>
              <div className={s.col}>
                {left.filter((p) => show(p.category)).map((p, i) => (
                  <PostCard key={p.id} post={p} index={i} />
                ))}
              </div>
              <div className={clsx(s.col, s.offset)}>
                {right.filter((p) => show(p.category)).map((p, i) => (
                  <PostCard key={p.id} post={p} index={i} />
                ))}
              </div>
            </div>
          </section>
        )}
        {journals.length > 0 && show('journal') && (
          <section className={s.section}>
            {value === 'all' && (
              <h2 className={s.sectionTitle}>
                {CATEGORY_META.journal.label}
                <span className="hand">{CATEGORY_META.journal.hint}</span>
              </h2>
            )}
            <div className={s.board}>
              {journals.map((p, i) => (
                <Polaroid key={p.id} post={p} index={i} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
