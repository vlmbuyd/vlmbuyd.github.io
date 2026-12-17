import type { Metadata } from 'next';
import clsx from 'clsx';
import ShelfAccordion from '@/components/ShelfAccordion';
import { bookItems, reviewItems, studyItems } from '@/lib/shelf';
import { vars } from '@/lib/css';
import s from './shelf.module.css';

export const metadata: Metadata = {
  title: '서재',
  description: '공부하며 엮은 노트와 읽으며 밑줄 그은 책, 보고 난 뒤의 감상을 꽂아 둔 서재입니다.',
};

export default function ShelfPage() {
  const study = studyItems();
  const books = bookItems();
  const reviews = reviewItems();
  return (
    <div>
      <header className={clsx('wrap', s.head)}>
        <span className="eyebrow" data-reveal="">
          Library
        </span>
        <h1 className={s.h1} data-reveal="" style={vars({ '--d': 1 })}>
          <span className={s.serif}>Shelves,</span>
          <span className={s.ko}>공부하며 엮고, 읽으며 밑줄 그은 것들</span>
        </h1>
        <p className={clsx('muted', s.lead)} data-reveal="" style={vars({ '--d': 2 })}>
          책등을 누르면 그 책이 펼쳐집니다. 한 번 더 누르면 기록으로 들어갑니다. 공부 노트, 읽은 책, 보고 난 뒤의 감상을 서로 다른 선반에 꽂아 두었습니다.
        </p>
      </header>

      <section className={clsx('wrap', s.group)} aria-labelledby="shelf-study">
        <div className={s.groupHead} data-reveal="">
          <h2 id="shelf-study">개발 공부 선반</h2>
          <span className="mono faint">{String(study.length).padStart(2, '0')}</span>
        </div>
        <p className={clsx('muted', s.groupNote)}>스터디를 이끌며 파고든 것들을 한 권씩 엮고 있습니다.</p>
        <ShelfAccordion items={study} label="공부 노트" />
      </section>

      <section className={clsx('wrap', s.group)} aria-labelledby="shelf-books">
        <div className={s.groupHead} data-reveal="">
          <h2 id="shelf-books">읽은 책 선반</h2>
          <span className="mono faint">{String(books.length).padStart(2, '0')}</span>
        </div>
        <p className={clsx('muted', s.groupNote)}>밑줄 그은 문장과 읽고 나서 끄적인 생각을 남겼습니다.</p>
        <ShelfAccordion items={books} label="읽은 책" initial={1} />
      </section>

      <section className={clsx('wrap', s.group)} aria-labelledby="shelf-reviews">
        <div className={s.groupHead} data-reveal="">
          <h2 id="shelf-reviews">보고 난 뒤 선반</h2>
          <span className="mono faint">{String(reviews.length).padStart(2, '0')}</span>
        </div>
        <p className={clsx('muted', s.groupNote)}>영화와 애니메이션을 보고 난 뒤의 마음입니다. 줄거리는 밝히지 않습니다.</p>
        <ShelfAccordion items={reviews} label="영화와 애니메이션" empty="이곳에는 곧 영화와 애니메이션 감상을 꽂아 두겠습니다." />
      </section>
    </div>
  );
}
