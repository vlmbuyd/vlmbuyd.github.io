import Link from 'next/link';
import clsx from 'clsx';
import JournalRail, { type RailEntry } from './JournalRail';
import s from './library.module.css';

/** 서재 첫 화면의 묶음을 모두 모아, 독서 기록처럼 큰 표지와 책등으로 넘겨 봅니다. */
export default function ShelfAll({ title, intro, count, entries }: { title: string; intro: string; count: string; entries: RailEntry[] }) {
  return (
    <div className="wrap">
      <header className={s.allTop}>
        <Link href="/shelf/#dev" className={clsx('eyebrow', s.allBack)}>
          ← 서재
        </Link>
        <h1>
          {title} <small>{count}</small>
        </h1>
        <p>{intro}</p>
      </header>
      <div className={s.bookRail}>
        <JournalRail kind="book" noun="권" track="shelf_all_open" entries={entries} />
      </div>
    </div>
  );
}
