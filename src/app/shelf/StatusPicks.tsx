'use client';
/**
 * 책을 어디까지 읽었는지 알려 주는 그림과, 그 그림으로 책을 고르는 단추.
 * - 전체      : 선반에 꽂힌 책 세 권
 * - 완독      : 다 읽고 덮은 책. 표지에 색연필로 체크를 긋고, 위로 색종이가 터집니다. 색은 이 그림에만 넣습니다.
 * - 일부 읽음 : 읽던 자리에 책갈피를 드리운 펼친 책. 연필 선만 씁니다.
 * - 읽는 중   : 책장 하나가 넘어가고 있는 펼친 책. 연필 선만 씁니다.
 * 고르는 단추와 책 아래에 같은 그림을 써서, 책마다 상태를 글로 되풀이하지 않습니다.
 * 전체도 다른 상태와 같은 모양의 단추입니다. 지금 보이는 책의 그림은 밝고, 빠진 그림은 흐려집니다.
 */
import clsx from 'clsx';
import type { ReactNode } from 'react';
import { statusLabel, type BookStatus } from '@/lib/bookStatus';
import s from './status.module.css';

export type Pick = 'all' | BookStatus;

const COVER = 'M9.6 7.4Q20 5.6 33.4 6.8Q34.4 18 33.8 30Q22 29.4 10 30.9Q8.8 19 9.6 7.4Z';
const OPEN = 'M22 10Q14 5 4 7.6V29.4Q14 27 22 31.6Q30 27 40 29.4V7.6Q30 5 22 10ZM22 10V31.6M8.4 13.4Q13 12.4 17.4 14.4M8.4 18.6Q13 17.6 17.4 19.6';
const ART: Record<Pick, { box: string; art: ReactNode }> = {
  all: {
    box: '2 0 38 36',
    art: (
      <path d="M3.4 8.6Q7 8 10.6 8.4Q11 21 10.6 33.8Q7 34.2 3.4 33.9Q3 21 3.4 8.6ZM3.4 14Q7 13.6 10.8 14M13.4 4.4Q17.4 3.8 21.4 4.3Q21.9 19 21.5 33.8Q17.6 34.2 13.5 33.9Q13 19 13.4 4.4ZM13.4 27.4Q17.4 27 21.6 27.4M24.4 10.4Q27.6 8.8 31 8.4Q35.4 20 38.6 31.6Q35.4 33.4 31.9 33.9Q27.4 22 24.4 10.4ZM26 15.8Q29.2 14.2 32.8 13.6" />
    ),
  },
  finished: {
    box: '7 0 30 36',
    art: (
      <>
        <path className={s.cover} d={COVER} />
        <path d={`${COVER}M10 30.9Q8.6 33 10.6 34.4Q22 33.2 33.4 33.9L33.8 30M14.2 6.6Q13.6 18 14.4 30.3`} />
        <path className={s.check} d="M16.9 18.3Q18.3 17.3 19.7 18.8Q21 20.3 22 22.4Q25.4 15.6 30.3 11Q31.7 10 32 11.2Q27.2 17.2 24 25.2Q22.8 27.4 21.3 25.4Q19.4 21.9 16.9 20Q16 19 16.9 18.3Z" />
        <g className={s.confetti}>
          <path d="M8.4 3.6L5.6.8" />
          <path d="M14.4 1.4L13.4-.9" />
          <path d="M21.4 2.4L21.2-1.8" />
          <path d="M28.4 1.2L29.6-1.2" />
          <path d="M34.6 3L37.6 0" />
        </g>
      </>
    ),
  },
  part: { box: '2 -2.8 40 36', art: <path d={`${OPEN}M28.4 7.4L34 6.6V22.6L31.2 19.4L28.4 23Z`} /> },
  reading: { box: '2 -2.8 40 36', art: <path d={`${OPEN}M22 10Q25 1.6 33.6 1.4Q30.4 12 31 21.6Q24.6 23.4 22 31.6`} /> },
};

export function StatusArt({ status }: { status: Pick }) {
  return (
    <svg className={s.art} viewBox={ART[status].box} aria-hidden="true">
      {ART[status].art}
    </svg>
  );
}

type Props<T extends Pick> = { items: { id: T; count: number }[]; picked: T; onPick: (id: T) => void; small?: boolean };

export default function StatusPicks<T extends Pick>({ items, picked, onPick, small }: Props<T>) {
  return (
    <div role="group" aria-label="독서 상태" className={clsx(s.picks, small && s.small)} data-picked={picked}>
      {items.map(({ id, count }) => (
        <button type="button" key={id} aria-pressed={picked === id} onClick={() => onPick(id)} data-ph="book_filter" data-ph-status={id}>
          <StatusArt status={id} />
          <span>
            {id === 'all' ? '전체' : statusLabel(id)} <small>{count}권</small>
          </span>
        </button>
      ))}
    </div>
  );
}
