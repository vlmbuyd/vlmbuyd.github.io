'use client';
/**
 * 글 오른쪽의 읽을거리 카드. 연필로 두른 카드 서너 장을 실제로 겹쳐 쌓고, 맨 위 한 장만 읽히게 둡니다.
 * 시리즈 글이면 그 시리즈를 차례대로, 아니면 이어서 읽기 좋은 글을 놓습니다.
 *
 * 넘길 때는 덱 전체가 함께 움직입니다.
 * - 다음: 맨 위 카드가 왼쪽으로 빠져나갔다가 덱 맨 아래로 들어가고, 뒤에 있던 카드들이 한 칸씩 차례로 올라옵니다.
 * - 앞: 맨 아래 카드가 왼쪽으로 빠져나와 맨 위에 얹히고, 나머지 카드들이 한 칸씩 뒤로 물러납니다.
 * 카드마다 같은 요소를 그대로 두고 자리(깊이)만 바꾸므로, 뒤 카드들은 전환으로 미끄러지듯 따라옵니다.
 * 화살표나 방향키로 한 장씩 넘기고, 맨 끝에서 넘기면 처음으로 돌아갑니다.
 * 보이는 자리와 스크롤할 때 숨는 움직임은 글 페이지(post.module.css)가 정합니다.
 */
import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import Thumbnail from './Thumbnail';
import SketchFrame from './sketch/SketchFrame';
import type { DeckItem, ReadingDeck as Deck } from '@/lib/related';
import s from './ReadingDeck.module.css';

const MAX_DOTS = 7;
/** 그려 두는 깊이. 0 이 맨 위, 마지막 칸은 다음에 올라올 카드가 투명하게 기다리는 자리입니다. */
const DEPTHS = 4;

type Toss = { id: string; dir: 'next' | 'prev'; tick: number };

function Face({ item }: { item: DeckItem }) {
  return (
    <>
      <Thumbnail art={item.art} logo={item.logo} shape="card" solid className={s.thumb} />
      <span className={s.label}>{item.label}</span>
      <span className={s.title}>{item.title}</span>
      {item.current ? (
        <span className={clsx(s.more, s.reading)}>읽는 중</span>
      ) : (
        <span className={s.more}>
          <SketchFrame seed={`${item.id}:more`} radius={13} className={s.moreFrame} />
          <span>더 읽기</span>
          <span aria-hidden="true" className={s.moreArrow}>→</span>
        </span>
      )}
    </>
  );
}

export default function ReadingDeck({ deck, className }: { deck: Deck; className?: string }) {
  const { items } = deck;
  const n = items.length;
  const [at, setAt] = useState(deck.start);
  const [toss, setToss] = useState<Toss | null>(null);

  const go = (step: 1 | -1) => {
    if (n < 2) return;
    // 다음이면 지금 맨 위 카드가, 앞이면 새로 맨 위에 올 카드가 덱 밖으로 한 번 크게 움직입니다.
    const moving = step > 0 ? items[at] : items[(at - 1 + n) % n];
    setToss((t) => ({ id: moving.id, dir: step > 0 ? 'next' : 'prev', tick: (t?.tick ?? 0) + 1 }));
    setAt((i) => (i + step + n) % n);
  };
  // 마우스나 손가락으로 누른 단추에는 초점을 남기지 않습니다. 그래야 스크롤할 때 왼쪽 칸과 함께 숨습니다.
  const press = (e: MouseEvent<HTMLButtonElement>, step: 1 | -1) => {
    if (e.detail > 0) e.currentTarget.blur();
    go(step);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    }
  };

  // 깊이마다 놓을 카드. 덱이 짧으면 있는 만큼만 쌓습니다.
  const layers = Array.from({ length: Math.min(n, DEPTHS) }, (_, d) => ({ item: items[(at + d) % n], depth: d }));
  // 맨 아래로 들어간 카드가 그려 두는 깊이 밖으로 밀려나면, 빠져나가는 움직임이 끝날 때까지만 맨 뒤에 남겨 둡니다.
  if (toss && !layers.some((l) => l.item.id === toss.id)) {
    const item = items.find((x) => x.id === toss.id);
    if (item) layers.push({ item, depth: DEPTHS - 1 });
  }
  // 요소 순서는 목록 순서로 고정해 두고, 겹치는 순서는 깊이로 정합니다. 그래야 카드가 바뀌지 않고 자리만 옮깁니다.
  layers.sort((a, b) => items.indexOf(a.item) - items.indexOf(b.item));
  const cur = items[at];
  const label = deck.kind === 'series' ? `같은 시리즈 ${deck.title}` : '이어서 읽을 글';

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

      <div className={s.stack} data-moving={toss?.dir}>
        {layers.map(({ item, depth }) => {
          const tossed = toss && toss.id === item.id ? toss : undefined;
          const top = depth === 0;
          return (
            <div
              key={item.id}
              className={clsx(s.card, tossed && (tossed.dir === 'next' ? s.tossNext : s.tossPrev), tossed && tossed.tick % 2 === 1 && s.again)}
              data-depth={depth}
              aria-hidden={top ? undefined : true}
              inert={!top}
              onAnimationEnd={tossed ? (e) => e.target === e.currentTarget && setToss((t) => (t?.id === item.id ? null : t)) : undefined}
            >
              <SketchFrame seed={`${item.id}:card`} radius={16} fill className={s.cardFrame} />
              {item.current ? (
                <div className={s.face}>
                  <Face item={item} />
                </div>
              ) : (
                <Link href={`/posts/${item.id}`} className={clsx(s.face, s.link)} data-ph="reading_deck" data-ph-post={item.id}>
                  <Face item={item} />
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {n > 1 && (
        <div className={s.controls}>
          <button type="button" className={s.arrow} onClick={(e) => press(e, -1)} aria-label="앞 카드">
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
          <button type="button" className={s.arrow} onClick={(e) => press(e, 1)} aria-label="다음 카드">
            <SketchFrame seed={`${items[0].id}:next`} radius={18} />
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {n > 1 ? `${at + 1}번째 카드, ${cur.title}` : ''}
      </span>
    </aside>
  );
}
