import type { Metadata } from 'next';
import clsx from 'clsx';
import { notFound } from 'next/navigation';
import { PENCILS } from '@ds/tokens';
import Doodle from '@/components/Doodle';
import CoverArt from '../CoverArt';
import { DIARY_MARGIN } from '@/data/diary';
import { vars } from '@/lib/css';
import { getDiaryYears } from '@/lib/diary';
import { circleImage, underlineImage } from '@/lib/handmark';
import { renderMarkdown } from '@/lib/markdown';
import DiaryBrowser from '../DiaryBrowser';
import ScrollTop from '../ScrollTop';
import s from '../diary.module.css';

type Params = { params: Promise<{ year: string }> };

export function generateStaticParams() {
  return getDiaryYears().map(({ year }) => ({ year: String(year) }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { year } = await params;
  return { title: `${year}년의 기록`, robots: { index: false } };
}

/** 목차에 보일 첫 문장에서 마크다운과 손글씨 기호를 걷어 냅니다. */
const firstLine = (md: string) =>
  (md.trim().split('\n').find((l) => l.trim()) ?? '')
    .replace(/==|\(\(|\)\)|\*\*|^#+\s*|^>\s*|^[-*]\s+/g, '')
    .trim();

export default async function DiaryYearPage({ params }: Params) {
  const { year } = await params;
  const albums = getDiaryYears();
  const index = albums.findIndex((a) => String(a.year) === year);
  const album = albums[index];
  if (!album) notFound();
  const { cover, entries } = album;
  const years = albums.map((a) => ({ year: a.year, title: a.cover.title, count: a.entries.length, photo: a.cover.photo }));
  const items = await Promise.all(entries.map(async (e) => {
    const iso = e.data.date.toISOString().slice(0, 10);
    return {
      id: e.id,
      date: iso.slice(2).replaceAll('-', '.'),
      iso,
      when: e.data.when,
      title: e.data.title,
      preview: firstLine(e.body),
      html: (await renderMarkdown(e.body, { breaks: true })).html,
      margin: DIARY_MARGIN[e.id] && (
        <Doodle name={DIARY_MARGIN[e.id]} ink="var(--text-2)" paper="var(--bg)" tint={PENCILS[cover.pencil]} />
      ),
    };
  }));

  return (
    <div className={clsx('wrap', s.page)} style={vars({
      '--diary-underline': underlineImage(year),
      '--diary-circle': circleImage(year),
    })}>
      <DiaryBrowser
        key={year}
        items={items}
        year={album.year}
        years={years}
        prev={years.find((y, i) => Math.abs(i - index) === 1 && y.year < album.year)}
        next={years.find((y, i) => Math.abs(i - index) === 1 && y.year > album.year)}
      >
        <header className={s.yearStart}>
          <div>
            <h1 className={clsx(s.yearBig, 'hand')}>{year}<span className="sr-only">년의 기록</span></h1>
            {items.length > 0 && <span className={clsx(s.count, 'hand')}>{items.length}장의 일기</span>}
            {cover.title && <p className={s.yearLead}>{cover.title}</p>}
            {cover.note && <p>{cover.note}</p>}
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
