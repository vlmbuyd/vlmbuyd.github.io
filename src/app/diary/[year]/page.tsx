import { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import clsx from 'clsx';
import { notFound } from 'next/navigation';
import CoverArt from '../CoverArt';
import { vars } from '@/lib/css';
import { sharePreview } from '@/data/site';
import { daysOf, getDiaryYears } from '@/lib/diary';
import { circleImage, underlineImage } from '@/lib/handmark';
import DiaryBrowser, { type Album } from '../DiaryBrowser';
import { diaryItems } from '../items';
import ScrollTop from '../ScrollTop';
import s from '../diary.module.css';

type Params = { params: Promise<{ year: string }> };

export function generateStaticParams() {
  return getDiaryYears().map(({ year }) => ({ year: String(year) }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { year } = await params;
  const title = `${year}년의 기록`;
  return { title, robots: { index: false }, ...sharePreview(title) };
}

export default async function DiaryYearPage({ params }: Params) {
  const { year } = await params;
  const albums = getDiaryYears();
  const index = albums.findIndex((a) => String(a.year) === year);
  const album = albums[index];
  if (!album) notFound();
  const { cover, entries } = album;
  const years = albums.map((a): Album => ({ id: String(a.year), href: `/diary/${a.year}/`, label: String(a.year), title: a.cover.title, count: daysOf(a.entries), photo: a.cover.photo }));
  const items = await diaryItems(entries, cover.pencil);

  return (
    <div className={clsx('wrap', s.page)} style={vars({
      '--diary-underline': underlineImage(year),
      '--diary-circle': circleImage(year),
    })}>
      <DiaryBrowser
        key={year}
        kind="year"
        items={items}
        here={years[index]}
        albums={years}
        prev={years[index - 1]}
        next={years[index + 1]}
      >
        <header className={s.yearStart}>
          <div>
            <h1 className={clsx(s.yearBig, 'hand')}>{year}<span className="sr-only">년의 기록</span></h1>
            {items.length > 0 && <span className={clsx(s.count, 'hand')}>{items.length}장</span>}
            {cover.title && <p className={s.yearLead} data-page-copy="/diary" data-page-field={year + '년 제목'}>{lineBreaks(cover.title)}</p>}
            {cover.note && <p data-page-copy="/diary" data-page-field={year + '년 소개'}>{lineBreaks(cover.note)}</p>}
          </div>
          {items.length > 0 && (
            <CoverArt cover={cover} ink="var(--text)" paper="var(--bg)" className={s.drawing} />
          )}
        </header>
      </DiaryBrowser>
      <ScrollTop />
    </div>
  );
}
