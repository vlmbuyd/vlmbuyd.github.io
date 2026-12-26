'use client';

import { useLayoutEffect, useState, type ReactNode } from 'react';
import { underlinePath } from '@/lib/handmark';
import type { Book } from '@/lib/books';
import { TurnButton } from './ReadingBook';
import s from './library.module.css';

const filters = [
  { status: 'finished', label: '완독' },
  { status: 'reading', label: '읽는 중' },
] as const;

type Props = Record<Book['status'], ReactNode[]> & { counts?: Record<Book['status'], number> };

export default function BookList({ counts, ...books }: Props) {
  const [selected, setSelected] = useState<Book['status']>('finished');
  useLayoutEffect(() => {
    const sync = () => setSelected(new URLSearchParams(location.search).get('books') === 'reading' ? 'reading' : 'finished');
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  function choose(status: Book['status']) {
    const url = new URL(location.href);
    if (status === 'reading') url.searchParams.set('books', status);
    else url.searchParams.delete('books');
    history.replaceState(null, '', url);
    setSelected(status);
  }

  return (
    <>
      <div className={s.bookHeading}>
        <h2>독서 기록</h2>
        <TurnButton />
        <div role="group" aria-label="독서 상태" className={s.tabs}>
          {filters.map(({ status, label }) => (
            <button type="button" key={status} data-ph="book_filter" data-ph-status={status} aria-pressed={selected === status} onClick={() => choose(status)}>
              {label} <small>{counts?.[status] ?? books[status].length}권</small>
              <svg className={s.stroke} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                <path d={underlinePath(status)} pathLength={1} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      {filters.map(({ status }) => (
        <div className={counts ? s.bookRail : s.books} key={status} hidden={selected !== status}>
          {books[status]}
        </div>
      ))}
    </>
  );
}
