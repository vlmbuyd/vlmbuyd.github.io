import clsx from 'clsx';
import { vars } from '@/lib/css';
import { pencil } from '@/lib/palette';
import { jackets, Notebook } from './BookCoverArt';
import BookCoverSketch from './BookCoverSketch';
import s from './BookCover.module.css';

type Props = {
  id: string;
  title: string;
  author?: string;
  color: string;
  className?: string;
};

export default function BookCover({ id, title, author, color, className }: Props) {
  const jacket = jackets[id];
  const Sketch = jacket?.art ?? Notebook;
  const size = title.length > 15 ? 9.2 : title.length > 11 ? 10 : title.length > 7 ? 12 : title.length > 4 ? 12.6 : 16;
  const colors = vars({
    '--binding': jacket?.base ?? '#202127',
    '--wash': jacket?.wash ?? pencil(color) ?? '#867e79',
    '--lettering': jacket?.ink ?? '#fff7e6',
    '--size': `${jacket?.size ?? size}cqw`,
  });
  return (
    <div className={clsx(s.cover, className)} style={colors}>
      <div className={clsx(s.face, jacket?.below && s.below, jacket?.center && s.center)}>
        <div className={s.text}>
          <span className={s.title}>{title}</span>
          {author && <span className={s.author}>{author}</span>}
        </div>
        <svg className={s.art} viewBox="0 0 240 180" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.8">
            <BookCoverSketch>
              <Sketch />
            </BookCoverSketch>
          </g>
        </svg>
      </div>
    </div>
  );
}
