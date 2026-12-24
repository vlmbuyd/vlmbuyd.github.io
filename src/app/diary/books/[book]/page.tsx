import type { Metadata } from 'next';
import clsx from 'clsx';
import { notFound } from 'next/navigation';
import { lineBreaks } from '@/components/Lines';
import { DIARY_BOOKS } from '@/data/diaryBooks';
import { vars } from '@/lib/css';
import { daysOf, getDiaryBooks } from '@/lib/diary';
import { circleImage, underlineImage } from '@/lib/handmark';
import BookCover from '../../BookCover';
import DiaryStory, { StoryButton } from '../../DiaryStory';
import DiaryBrowser, { type Album } from '../../DiaryBrowser';
import ScrollTop from '../../ScrollTop';
import { diaryItems } from '../../items';
import s from '../../diary.module.css';
import b from '../../books.module.css';

type Params = { params: Promise<{ book: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => DIARY_BOOKS.map(({ id }) => ({ book: id }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { book } = await params;
  return { title: DIARY_BOOKS.find((q) => q.id === book)?.name, robots: { index: false } };
}

export default async function DiaryBookPage({ params }: Params) {
  const { book: id } = await params;
  const books = getDiaryBooks();
  const index = books.findIndex((q) => q.id === id);
  const book = books[index];
  if (!book) notFound();
  const albums = books.map((q): Album => ({ id: q.id, href: `/diary/books/${q.id}/`, label: q.name, title: q.title, count: daysOf(q.entries) }));
  const items = await diaryItems(book.entries, 'ochre');

  return (
    <>
      <div className={clsx('wrap', s.page)} style={vars({ '--diary-underline': underlineImage(id), '--diary-circle': circleImage(id) })}>
        <DiaryBrowser key={id} kind="book" items={items} here={albums[index]} albums={albums} prev={albums[index - 1]} next={albums[index + 1]}>
          <header className={s.yearStart}>
            <div>
              <h1 className={clsx(s.yearBig, 'hand')}>{book.name}</h1>
              <span className={clsx(s.count, 'hand')}>{items.length}장의 일기{!book.until && ', 지금 쓰는 중'}</span>
              <p className={s.yearLead} data-page-copy="/diary" data-page-field={book.name + ' 제목'}>{lineBreaks(book.title)}</p>
              <p data-page-copy="/diary" data-page-field={book.name + ' 소개'}>{lineBreaks(book.note)}</p>
              <StoryButton book={book.id} />
            </div>
            <div className={b.first}>
              <BookCover book={book} />
            </div>
          </header>
        </DiaryBrowser>
        <ScrollTop />
      </div>
      <DiaryStory book={book.id} />
    </>
  );
}
