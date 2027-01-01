import copy from '@/data/page-copy.json';
import { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import clsx from 'clsx';
import Link from 'next/link';
import { daysOf, getDiaryBooks, getDiaryYears } from '@/lib/diary';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import { PENCILS } from '@ds/tokens';
import { vars } from '@/lib/css';
import Doodle from '@/components/Doodle';
import Sitter from '@/components/Sitter';
import { ShelfFrame } from '../shelf/Shelves';
import BookCover from './BookCover';
import DiaryShelf from './DiaryShelf';
import IntroPeek from '../shelf/IntroPeek';
import s from './diary.module.css';
import b from './books.module.css';
import head from '../shelf/head.module.css';
import lib from '../shelf/library.module.css';

export const metadata: Metadata = {
  title: '생각들',
  description: '오래전부터 휴대폰 메모장과 일기장에 솔직하게 적어 온 그날의 생각.',
  robots: { index: false },
};

/** 머리말 한 문단. 첫 문단은 머리에 두고, 나머지는 접어 둔 쪽지(IntroPeek)에 담습니다. */
const intro = (n: 1 | 2 | 3 | 4 | 5 | 6) => <p data-page-field={`소개 ${n}`}>{lineBreaks(copy['/diary'][`소개 ${n}`])}</p>;

export default function DiaryPage() {
  const years = getDiaryYears();
  const books = getDiaryBooks().filter((q) => q.entries.length);
  const albums = years.map(({ year, entries, cover }) => ({
    id: String(year),
    number: String(year),
    href: `/diary/${year}/`,
    title: cover.title,
    label: `${year}년`,
    meta: [`${daysOf(entries)}장`],
    excerpt: cover.note,
    cover: !cover.photo,
    // 접힌 책등은 사진을 채워 자르고, 펼친 해는 사진 전체를 비율 그대로 보여 줍니다.
    picture: cover.photo ? (
      <span className={s.yearPhoto}>
        <img className={s.fill} src={cover.photo} style={journalPhotoStyle(cover.photo)} decoding="async" alt="" />
        <img className={s.whole} src={cover.photo} decoding="async" alt="" />
      </span>
    ) : (
      <div className={clsx(lib.volume, s.cover)} style={vars({ '--pencil': PENCILS[cover.pencil] })}>
        <span>{year}</span>
        <Doodle name={cover.motif} ink="var(--ink)" paper="var(--paper)" tint="var(--pencil)" />
      </div>
    ),
  }));

  return (
    <ShelfFrame active="diary">
      <section id="panel-diary" className={lib.panel} role="tabpanel" aria-labelledby="tab-diary">
        <IntroPeek
          kind="letter"
          label="생각들 소개"
          what="Days"
          lead={intro(1)}
          art={
            <span className={clsx(head.writing, 'dance-on-hover')} data-draw="" data-reveal="">
              <Doodle name="loopencil" ink="var(--text-2)" paper="var(--surface-2)" tint={PENCILS.blue} accent={PENCILS.blue} draw className="dancer" />
              <Sitter doing="write" />
            </span>
          }
        >
          {/* 한 칸에 담을 문단끼리 묶습니다. 이름 없는 조각(<>)은 서버에서 풀려 칸이 나뉩니다. */}
          <div>{intro(2)}{intro(3)}</div>
          {intro(4)}
          <div>{intro(5)}{intro(6)}</div>
        </IntroPeek>
        <div className={lib.shelfHead}>
          <h2>연도별</h2>
          <p data-page-field="연도별">{lineBreaks(copy['/diary']['연도별'])}</p>
        </div>
        <DiaryShelf albums={albums} />
        <div className={lib.shelfHead}>
          <h2>시기별</h2>
          <p data-page-field="시기별">{lineBreaks(copy['/diary']['시기별'])}</p>
        </div>
        <ul className={b.shelf}>
          {books.map((book) => (
            <li key={book.id}>
              <Link id={book.id} className={b.book} href={`/diary/books/${book.id}/`} data-ph="diary_book_open" data-ph-book={book.id}>
                <BookCover book={book} />
                <span className={b.about}>
                  <h3>{book.title}</h3>
                  <p>{lineBreaks(book.note)}</p>
                  <span className={b.meta}>
                    {daysOf(book.entries)}장{!book.until && <span className={b.now}>, 지금 쓰는 중</span>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </ShelfFrame>
  );
}
