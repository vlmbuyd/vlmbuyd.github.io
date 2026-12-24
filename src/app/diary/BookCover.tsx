import type { ReactNode } from 'react';
import clsx from 'clsx';
import BookCoverSketch from '@/components/BookCoverSketch';
import type { DiaryBook } from '@/data/diaryBooks';
import { vars } from '@/lib/css';
import lib from '../shelf/library.module.css';
import s from './books.module.css';

/**
 * 시기별 일기의 표지. 서재의 학습 노트와 같은 종이와 연필 그림이고,
 * 손때 묻은 일기장처럼 모서리를 천으로 감싸고, 이름표에 손글씨로 제목을 적고, 책갈피 끈을 늘어뜨립니다.
 */
export default function BookCover({ book }: { book: DiaryBook }) {
  const Art = ART[book.id];
  const day = (d: string) => d.slice(2, 7).replace('-', '.');
  return (
    <div className={s.cover} style={vars({ '--paper-tone': book.paper, '--accent-tone': book.accent })}>
      <i className={s.ribbon} aria-hidden="true" />
      <div className={clsx(lib.volume, s.volume)}>
        <div className={lib.volumeArt} aria-hidden="true">
          <svg viewBox="0 0 300 400">
            <rect width="300" height="400" fill={book.paper} />
            <path d="M0 0h34v400H0z" fill={book.accent} opacity="0.62" />
            <path d="M300 0v52L248 0zM300 400v-52l-52 52z" fill={book.accent} opacity="0.62" />
            <g stroke="#26231f" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <BookCoverSketch>
                <path d="M42 6v388" strokeWidth="2" strokeDasharray="9 8" opacity="0.7" />
                <Art accent={book.accent} />
              </BookCoverSketch>
            </g>
          </svg>
        </div>
        <span className={s.when}>{day(book.from) + ' ~ ' + (book.until ? day(book.until) : '')}</span>
        <span className={clsx(s.tag, 'hand')}>{book.name}</span>
      </div>
    </div>
  );
}

const CREAM = '#f3ecdc';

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

/** 붉은 줄과 초록 줄 사이를 도는 행성. 실패하는 테스트에서 시작해 통과로 돌아옵니다. */
function Orbit({ accent }: { accent: string }): ReactNode {
  return (
    <>
      <circle cx="172" cy="196" r="55" fill={accent} />
      <path d="M130 176c20-10 42-13 66-8M126 206c30 8 64 8 96-4" strokeWidth="3.8" stroke={CREAM} />
      <path d="M121 222c-38 24-55 42-49 50 9 13 66-10 118-48s80-76 69-90c-7-9-31-3-62 13" strokeWidth="5.5" />
      <path d="M90 128l16 16M106 128l-16 16" stroke="#b8503f" strokeWidth="6.5" />
      <path d="M226 262l10 11 20-25" stroke="#3f7a55" strokeWidth="6.5" />
      <path d="M150 180l-15 15 15 15M194 180l15 15-15 15M179 172l-13 46" stroke={CREAM} strokeWidth="6" />
      <path d="M78 178v12M72 184h12M232 104v14M225 111h14" strokeWidth="3.6" />
    </>
  );
}

/** 어디로 갈지 짚어 보는 나침반 */
function Compass({ accent }: { accent: string }): ReactNode {
  return (
    <>
      <circle cx="172" cy="206" r="72" fill={CREAM} />
      <circle cx="172" cy="206" r="58" strokeWidth="3" />
      <path d="M160 134v-14h24v14M172 120c-13 0-15-18 0-18s13 18 0 18" strokeWidth="5" />
      <path d="M172 154v9M172 249v9M120 206h9M215 206h9" strokeWidth="4.5" />
      <path d="M205 168l-22 48-22-20z" fill={accent} strokeWidth="4.5" />
      <path d="M139 244l22-48 22 20z" fill={CREAM} strokeWidth="4.5" />
      <circle cx="172" cy="206" r="5" fill="#26231f" stroke="none" />
      <path d="M78 300c40-16 74-14 108-4 26 8 50 6 72-6" strokeWidth="3.6" strokeDasharray="12 11" />
    </>
  );
}

const ART = { military: Helmet, woowacourse: Orbit, jobhunt: Compass };
