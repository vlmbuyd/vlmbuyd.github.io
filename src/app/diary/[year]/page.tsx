import type { Metadata } from 'next';
import clsx from 'clsx';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PENCILS } from '@ds/tokens';
import Doodle from '@/components/Doodle';
import CoverArt from '../CoverArt';
import { getDiaryYears } from '@/lib/diary';
import { DIARY_MARGIN } from '@/data/diary';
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
    <div className={clsx('wrap', s.page)}>
      <DiaryBrowser
        key={year}
        items={items}
        year={album.year}
        years={albums.map((a) => ({ year: a.year, title: a.cover.title, count: a.entries.length }))}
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
      {/* 한 해를 다 읽으면 앞뒤 해로 넘어갈 수 있게, 그 해를 부르는 말과 함께 둡니다. */}
      <nav aria-label="다른 해의 기록" className={s.end}>
        {albums.filter((_, i) => Math.abs(i - index) === 1).map((a) => (
          <Link key={a.year} className={s.endCard} rel={a.year < album.year ? 'prev' : 'next'} href={`/diary/${a.year}/`} prefetch={false}>
            <span className={s.endHint}>{a.year < album.year ? '← 이전 해' : '다음 해 →'}</span>
            <span className={clsx(s.endYear, 'hand')}>{a.year}</span>
            {a.cover.title && <span className={s.endTitle}>{a.cover.title}</span>}
            <span className={s.endCount}>{a.entries.length}장의 일기</span>
          </Link>
        ))}
      </nav>
      <ScrollTop />
    </div>
  );
}
