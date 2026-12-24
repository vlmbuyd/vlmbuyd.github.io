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
import { ShelfTabs } from '../shelf/Shelves';
import ShelfIntro from '../shelf/ShelfIntro';
import BookCover from './BookCover';
import DiaryShelf from './DiaryShelf';
import IntroNote from '../shelf/IntroNote';
import s from './diary.module.css';
import b from './books.module.css';
import lib from '../shelf/library.module.css';

export const metadata: Metadata = {
  title: '생각들',
  description: '오래전부터 휴대폰 메모장과 일기장에 솔직하게 적어 온 그날의 생각.',
  robots: { index: false },
};

export default function DiaryPage() {
  const years = getDiaryYears();
  const books = getDiaryBooks().filter((q) => q.entries.length);
  const albums = years.map(({ year, entries, cover }) => ({
    id: String(year),
    number: String(year),
    href: `/diary/${year}/`,
    title: cover.title,
    label: `${year}년`,
    meta: [`기록 ${entries.length}편`],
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
    <div className={clsx('wrap', s.archive)}>
      <ShelfIntro />
      <ShelfTabs active="diary" />
      <section id="panel-diary" className={lib.panel} role="tabpanel" aria-labelledby="tab-diary">
        {years.length > 0 && (
          <IntroNote label="생각들 소개" seed="diary" doing="write" art={<Doodle name="loopencil" ink="var(--text-2)" paper="var(--surface-2)" tint={PENCILS.blue} accent={PENCILS.blue} draw className="dancer" />}>
            <p data-page-field="소개 1">{lineBreaks(copy['/diary']['소개 1'])}</p>
            <p data-page-field="소개 2">{lineBreaks(copy['/diary']['소개 2'])}</p>
            <p data-page-field="소개 3">{lineBreaks(copy['/diary']['소개 3'])}</p>
            <p data-page-field="소개 4">{lineBreaks(copy['/diary']['소개 4'])}</p>
            <p data-page-field="소개 5">{lineBreaks(copy['/diary']['소개 5'])}</p>
            <p data-page-field="소개 6">{lineBreaks(copy['/diary']['소개 6'])}</p>
          </IntroNote>
        )}
        <div className={lib.shelfHead}>
          <h2>시기별 일기</h2>
          <p data-page-field="시기별 일기">{lineBreaks(copy['/diary']['시기별 일기'])}</p>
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
                    {daysOf(book.entries)}장의 일기{!book.until && <span className={b.now}>, 지금 쓰는 중</span>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className={lib.shelfHead}>
          <h2>연도별 일기</h2>
          <p data-page-field="연도별 일기">{lineBreaks(copy['/diary']['연도별 일기'])}</p>
        </div>
        <DiaryShelf albums={albums} />
      </section>
    </div>
  );
}
