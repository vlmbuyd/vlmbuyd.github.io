'use client';
/**
 * 글 왼쪽 정보 칸의 시리즈 이름. 누르면 다른 페이지로 옮겨 가지 않고, 그 자리에서 시리즈 카드가 펼쳐집니다.
 * - 카드는 이름 아래에서 종이가 펴지듯 열리고, 화살표나 손가락으로 넘겨 봅니다. 다음 편부터 보여 줍니다.
 * - 스스로 누른 카드라서 "오늘은 그만 보기"는 두지 않습니다. 그 자리에는 서재로 가는 길을 둡니다.
 * - 여닫기와 자리는 usePeek.ts 가 맡습니다.
 */
import { useState } from 'react';
import Link from 'next/link';
import PencilUnderline from './PencilUnderline';
import ReadDeck from './ReadDeck';
import { usePeek } from './usePeek';
import { track } from '@/scripts/analytics';
import type { NextItem } from '@/lib/related';
import s from './SeriesPeek.module.css';

export default function SeriesPeek({ id, title, place, reading, items }: { id: string; title: string; place: string; reading: string; items: NextItem[] }) {
  const now = Math.max(0, items.findIndex((x) => x.id === reading));
  const first = now + 1 < items.length ? now + 1 : Math.max(0, now - 1);
  const { state, open, shut, root, trigger, card, panel, ...peek } = usePeek();
  const [at, setAt] = useState(first);
  const [dir, setDir] = useState(0);

  const show = () => {
    setAt(first);
    setDir(0);
    peek.show();
    track('series_peek', { series: id });
  };
  const go = (next: number, step: number) => {
    setDir(step);
    setAt((next + items.length) % items.length);
  };

  return (
    <span
      ref={root}
      className={s.root}
      data-peek={state === 'shut' ? undefined : ''}
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === 'Escape') shut(true);
        if (items.length > 1 && e.key === 'ArrowRight') go(at + 1, 1);
        if (items.length > 1 && e.key === 'ArrowLeft') go(at - 1, -1);
      }}
    >
      <button ref={trigger} type="button" className={s.trigger} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? panel : undefined} onClick={() => (open ? shut() : show())}>
        <PencilUnderline seed={`series:${title}`} className={s.name}>
          {title}
        </PencilUnderline> <span className="faint">{place}</span>
        {/* 나란히 꽂힌 책 세 권. 손을 올리면 한 권이 기울어 나옵니다. */}
        <svg className={s.books} viewBox="0 0 20 18" aria-hidden="true">
          <path d="M4 3.2C4.2 7 3.8 11 4.1 15.4" />
          <path d="M9 2.4C8.8 7 9.2 11 9 15.5" />
          <path className={s.pull} d="M14 4C13.8 8 14.2 11.6 14 15.4" />
        </svg>
      </button>
      {state !== 'shut' && (
        <div ref={card} id={panel} className={s.card} role="dialog" aria-label={`${title} 시리즈`} tabIndex={-1} data-state={state}>
          <ReadDeck items={items} at={at} dir={dir} onFlip={(step) => go(at + step, step)} onClose={() => shut(true)} lead={`${title} 시리즈`} noun="시리즈 글" ph="series_peek_read" reading={reading}>
            <Link href={`/shelf/${id}`} className={s.toShelf} data-ph="series_peek_shelf">
              서재에서 시리즈 보기 <span aria-hidden="true">→</span>
            </Link>
          </ReadDeck>
        </div>
      )}
    </span>
  );
}
