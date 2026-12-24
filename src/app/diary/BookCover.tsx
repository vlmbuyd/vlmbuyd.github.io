import type { ReactNode } from 'react';
import clsx from 'clsx';
import BookCoverSketch from '@/components/BookCoverSketch';
import type { DiaryBook } from '@/data/diaryBooks';
import { vars } from '@/lib/css';
import lib from '../shelf/library.module.css';
import s from './books.module.css';

/**
 * 시기별 일기의 표지. 서재의 학습 노트와 같은 종이와 연필 그림이고,
 * 우테코와 취준 일기의 그림은 색종이를 손으로 찢어 붙인 것입니다(scripts/paint/covers.py 가 만듭니다).
 * 손때 묻은 일기장처럼 모서리를 천으로 감싸고, 이름표에 손글씨로 제목을 적고, 책갈피 끈을 늘어뜨립니다.
 */
export default function BookCover({ book }: { book: DiaryBook }) {
  const day = (d: string) => d.slice(2, 7).replace('-', '.');
  return (
    <div className={s.cover} style={vars({ '--paper-tone': book.paper, '--accent-tone': book.accent })}>
      <i className={s.ribbon} aria-hidden="true" />
      <div className={clsx(lib.volume, s.volume)}>
        <div className={lib.volumeArt} aria-hidden="true">
          {book.id === 'military' ? (
            <svg viewBox="0 0 300 400">
              <rect width="300" height="400" fill={book.paper} />
              <path d="M0 0h34v400H0z" fill={book.accent} opacity="0.62" />
              <path d="M300 0v52L248 0zM300 400v-52l-52 52z" fill={book.accent} opacity="0.62" />
              <g stroke="#26231f" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
                <BookCoverSketch>
                  <path d="M42 6v388" strokeWidth="2" strokeDasharray="9 8" opacity="0.7" />
                  <Helmet accent={book.accent} />
                </BookCoverSketch>
              </g>
            </svg>
          ) : (
            <img src={`/diary/cover-${book.id}.webp`} alt="" width={600} height={800} loading="lazy" decoding="async" />
          )}
        </div>
        <span className={s.when}>{day(book.from) + ' ~ ' + (book.until ? day(book.until) : '')}</span>
        <span className={clsx(s.tag, 'hand')} style={{ backgroundImage: `url(/diary/label-${book.id}.webp)` }}>{book.name}</span>
      </div>
    </div>
  );
}

/** 방탄모와 그 위에 내려앉은 벚꽃, 가슴에 넣고 다니던 노트 */
function Helmet({ accent }: { accent: string }): ReactNode {
  const petals = [0, 72, 144, 216, 288];
  return (
    <>
      <path d="M92 236c-2-56 30-92 78-92s82 36 80 92c-52 13-106 13-158 0z" fill={accent} />
      <path d="M84 238c56 17 118 17 174 0" />
      <path d="M118 178c14-14 30-20 48-21M112 206c4-7 8-12 13-17M196 164c14 6 25 16 33 30M142 226l4-24M196 226l-3-26" strokeWidth="3.6" />
      <path d="M112 246c2 22 12 36 26 42M230 246c-2 22-12 36-26 42M138 288h66" strokeWidth="4.5" />
      <g transform="translate(206 138)">
        {petals.map((a) => <path key={a} d="M0 0c-13-9-12-25-3-28l3 5 3-5c9 3 10 19-3 28z" transform={`rotate(${a})`} fill="#edc6c4" strokeWidth="3.4" />)}
        <circle r="3.4" fill="#26231f" stroke="none" />
      </g>
      <path d="M92 128c-9-5-9-15-3-18 7 2 10 10 3 18zM248 104c-8-4-8-13-3-16 6 2 9 9 3 16z" fill="#edc6c4" strokeWidth="3" />
    </>
  );
}
