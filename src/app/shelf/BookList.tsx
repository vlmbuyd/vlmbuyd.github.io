'use client';

import { useLayoutEffect, useState, type ReactNode } from 'react';
import type { BookStatus } from '@/lib/bookStatus';
import { TurnButton } from './ReadingBook';
import StatusPicks from './StatusPicks';
import s from './library.module.css';

type Props = { lists: { id: BookStatus; count: number; rail: ReactNode }[] };

export default function BookList({ lists }: Props) {
  const first = lists[0]?.id ?? 'finished';
  const [selected, setSelected] = useState<BookStatus>(first);
  useLayoutEffect(() => {
    const sync = () => {
      const asked = new URLSearchParams(location.search).get('books');
      // 예전에는 끝까지 읽지 않은 책을 books=reading 으로 열었습니다.
      const id = asked === 'reading' && !lists.some((x) => x.id === 'reading') ? 'part' : asked;
      setSelected(lists.find((x) => x.id === id)?.id ?? first);
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function choose(status: BookStatus) {
    const url = new URL(location.href);
    if (status === first) url.searchParams.delete('books');
    else url.searchParams.set('books', status);
    history.replaceState(null, '', url);
    setSelected(status);
  }

  return (
    <>
      <div className={s.bookHeading}>
        <h2>독서 기록</h2>
        <TurnButton />
        <StatusPicks small items={lists} picked={selected} onPick={choose} />
      </div>
      {lists.map(({ id, rail }) => (
        <div className={s.bookRail} key={id} hidden={selected !== id}>
          {rail}
        </div>
      ))}
    </>
  );
}
