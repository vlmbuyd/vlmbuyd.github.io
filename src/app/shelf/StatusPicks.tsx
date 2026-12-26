'use client';
/**
 * 책을 어디까지 읽었는지 알려 주는 그림과, 그 그림으로 책을 고르는 단추.
 * - 완독      : 다 읽고 덮은 책. 표지에 표시 하나를 그어 둡니다.
 * - 일부 읽음 : 읽던 자리에 책갈피를 드리운 펼친 책
 * - 읽는 중   : 책장 하나가 넘어가고 있는 펼친 책
 * 고르는 단추와 책 아래에 같은 그림을 써서, 책마다 상태를 글로 되풀이하지 않습니다.
 * 서재 분류 탭(글자와 밑줄)과 겹쳐 보이지 않게, 고른 것은 밑줄 대신 색으로 나타냅니다.
 */
import clsx from 'clsx';
import type { ReactNode } from 'react';
import { statusLabel, type BookStatus } from '@/lib/bookStatus';
import s from './status.module.css';

const PAGES = 'M22 10Q14 5 4 7.6V29.4Q14 27 22 31.6Q30 27 40 29.4V7.6Q30 5 22 10Z';
const ART: Record<BookStatus, ReactNode> = {
  finished: (
    <>
      <path className={s.fill} d="M10.6 5.4Q21 3.6 33.6 4.8Q34.4 17 33.8 29.4Q22 28.8 11 30.4Q9.8 18 10.6 5.4Z" />
      <path d="M10.6 5.4Q21 3.6 33.6 4.8Q34.4 17 33.8 29.4Q22 28.8 11 30.4Q9.8 18 10.6 5.4ZM15.4 4.8Q14.8 17 15.6 29.8M11 30.4Q9.6 32.6 11.6 34Q22 32.8 33.4 33.4L33.8 29.4" />
      <path className={s.mark} d="M19.6 16.4L23.4 21Q26 15 30 11.4" />
    </>
  ),
  part: (
    <>
      <path className={s.fill} d={PAGES} />
      <path d={`${PAGES}M22 10V31.6M8.4 13.4Q13 12.4 17.4 14.4M8.4 18.6Q13 17.6 17.4 19.6`} />
      <path className={s.ribbon} d="M28.4 7.4L34 6.6V22.6L31.2 19.4L28.4 23Z" />
    </>
  ),
  reading: (
    <>
      <path className={s.fill} d={PAGES} />
      <path d={`${PAGES}M22 10V31.6M8.4 13.4Q13 12.4 17.4 14.4M8.4 18.6Q13 17.6 17.4 19.6`} />
      <path className={s.leaf} d="M22 10Q25 1.6 33.6 1.4Q30.4 12 31 21.6Q24.6 23.4 22 31.6" />
    </>
  ),
};

export function StatusArt({ status, className }: { status: BookStatus; className?: string }) {
  return (
    <svg className={clsx(s.art, s[status], className)} viewBox={status === 'finished' ? '8 0 28 36' : '2 0 40 36'} aria-hidden="true">
      {ART[status]}
    </svg>
  );
}

type Props = { items: { id: BookStatus; count: number }[]; picked: BookStatus | null; onPick: (id: BookStatus) => void; small?: boolean };

/** picked 가 없으면 모두 보는 중이라 그림마다 색이 있고, 하나를 고르면 나머지는 연필 선만 남습니다. */
export default function StatusPicks({ items, picked, onPick, small }: Props) {
  return (
    <div role="group" aria-label="독서 상태" className={clsx(s.picks, small && s.small)} data-picked={picked ?? undefined}>
      {items.map(({ id, count }) => (
        <button type="button" key={id} aria-pressed={picked === id} onClick={() => onPick(id)} data-ph="book_filter" data-ph-status={id}>
          <StatusArt status={id} />
          <span>
            {statusLabel(id)} <small>{count}권</small>
          </span>
        </button>
      ))}
    </div>
  );
}
