'use client';
/**
 * 글 오른쪽의 읽을거리 카드. 연필로 두른 카드 몇 장을 겹쳐 쌓아 두고, 맨 위 한 장만 보여 줍니다.
 * 시리즈 글이면 그 시리즈를 차례대로, 아니면 이어서 읽기 좋은 글을 놓습니다.
 * 화살표나 방향키로 한 장씩 넘기고, 맨 끝에서 넘기면 처음으로 돌아갑니다.
 * 카드의 그림은 같은 낙서를 색연필 한 색만 칠한 바탕에 올린 단색 썸네일입니다.
 * 보이는 자리와 스크롤할 때 숨는 움직임은 글 페이지(post.module.css)가 정합니다.
 */
import { useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import Thumbnail from './Thumbnail';
import SketchFrame from './sketch/SketchFrame';
import type { ReadingDeck as Deck } from '@/lib/related';
import s from './ReadingDeck.module.css';

const MAX_DOTS = 7;

export default function ReadingDeck({ deck, className }: { deck: Deck; className?: string }) {
  const { items } = deck;
  const [at, setAt] = useState(deck.start);
  const [dir, setDir] = useState<'next' | 'prev' | undefined>();
  const n = items.length;
  const go = (step: 1 | -1) => {
    setDir(step > 0 ? 'next' : 'prev');
    setAt((i) => (i + step + n) % n);
  };
  const onKey = (e: KeyboardEvent) => {
    if (n < 2) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    }
  };
  const cur = items[at];
  const href = `/posts/${cur.id}`;
  const label = deck.kind === 'series' ? `같은 시리즈 ${deck.title}` : '이어서 읽을 글';

  const face = (
    <>
      <Thumbnail art={cur.art} logo={cur.logo} shape="card" solid className={s.thumb} />
      <span className={s.label}>
        {cur.label}
      </span>
      <span className={s.title}>{cur.title}</span>
      {cur.current ? (
        <span className={clsx(s.more, s.reading)}>읽는 중</span>
      ) : (
        <span className={s.more}>
          <SketchFrame seed={`${cur.id}:more`} radius={13} className={s.moreFrame} />
          <span>더 읽기</span>
          <span aria-hidden="true" className={s.moreArrow}>→</span>
        </span>
      )}
    </>
  );

  return (
    <aside className={clsx(s.deck, className)} aria-label={label} onKeyDown={onKey}>
      <div className={s.head}>
        <p className={clsx(s.kicker, 'hand')}>{deck.kind === 'series' ? '같은 시리즈' : '이어서 읽기'}</p>
        {deck.kind === 'series' && (
          <Link href={deck.href} className={s.series}>
            {deck.title}
          </Link>
        )}
      </div>

      <div className={s.stack} aria-live="polite">
        {n > 1 && (
          <span className={clsx(s.sheet, s.back2)} aria-hidden="true">
            <SketchFrame seed={`${items[0].id}:sheet2`} radius={16} fill />
          </span>
        )}
        {n > 1 && (
          <span className={clsx(s.sheet, s.back1)} aria-hidden="true">
            <SketchFrame seed={`${items[0].id}:sheet1`} radius={16} fill />
          </span>
        )}
        <div key={cur.id} className={s.card} data-dir={dir}>
          <SketchFrame seed={`${cur.id}:card`} radius={16} fill className={s.cardFrame} />
          {cur.current ? (
            <div className={s.face}>{face}</div>
          ) : (
            <Link href={href} className={clsx(s.face, s.link)} data-ph="reading_deck" data-ph-post={cur.id}>
              {face}
            </Link>
          )}
        </div>
      </div>

      {n > 1 && (
        <div className={s.controls}>
          <button type="button" className={s.arrow} onClick={() => go(-1)} aria-label="앞 카드">
            <SketchFrame seed={`${items[0].id}:prev`} radius={18} />
            <span aria-hidden="true">←</span>
          </button>
          {n <= MAX_DOTS ? (
            <span className={s.dots} aria-hidden="true">
              {items.map((it, i) => (
                <span key={it.id} className={clsx(s.dot, i === at && s.on, it.current && s.here)} />
              ))}
            </span>
          ) : (
            <span className={clsx(s.count, 'mono')} aria-hidden="true">
              {at + 1} / {n}
            </span>
          )}
          <button type="button" className={s.arrow} onClick={() => go(1)} aria-label="다음 카드">
            <SketchFrame seed={`${items[0].id}:next`} radius={18} />
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </aside>
  );
}
