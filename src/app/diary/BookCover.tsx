import clsx from 'clsx';
import type { DiaryBook } from '@/data/diaryBooks';
import { vars } from '@/lib/css';
import lib from '../shelf/library.module.css';
import s from './books.module.css';

/**
 * 시기별 일기의 표지. 세 권 모두 색종이를 손으로 찢어 붙인 그림입니다(scripts/paint/covers.py 가 만듭니다).
 * 손때 묻은 일기장처럼 모서리를 천으로 감싸고, 이름표에 손글씨로 제목을 적고, 책갈피 끈을 늘어뜨립니다.
 */
export default function BookCover({ book }: { book: DiaryBook }) {
  const day = (d: string) => d.slice(2, 7).replace('-', '.');
  return (
    <div className={s.cover} style={vars({ '--paper-tone': book.paper, '--accent-tone': book.accent })}>
      <i className={s.ribbon} aria-hidden="true" />
      <div className={clsx(lib.volume, s.volume)}>
        <div className={lib.volumeArt} aria-hidden="true">
          <img src={`/diary/cover-${book.id}.webp`} alt="" width={600} height={800} loading="lazy" decoding="async" />
        </div>
        <span className={s.when}>{day(book.from) + ' ~ ' + (book.until ? day(book.until) : '')}</span>
        <span className={clsx(s.tag, 'hand')} data-long={book.name.length > 6 || undefined} style={vars({ '--label': `url(/diary/label-${book.id}.webp)` })}>{book.name}</span>
      </div>
    </div>
  );
}
