import type { Metadata } from 'next';
import clsx from 'clsx';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PENCILS } from '@ds/tokens';
import Doodle from '@/components/Doodle';
import { getDiaryYears } from '@/lib/diary';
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
  // 기존 주소로 빈 해에 들어온 경우에도 앞뒤로는 기록이 있는 해만 연결합니다.
  const albums = getDiaryYears().filter((a) => a.entries.length || String(a.year) === year);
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
    };
  }));

  return (
    <div className={clsx('wrap', s.page)}>
      <DiaryBrowser key={year} items={items} year={album.year} years={albums.map((a) => a.year)}>
        <header className={s.yearStart}>
          <div>
            <h1 className={clsx(s.yearBig, 'hand')}>{year}<span className="sr-only">년의 기록</span></h1>
            {items.length > 0 && <span className={s.count}>기록 {items.length}편</span>}
            {cover.title && <p className={s.yearLead}>{cover.title}</p>}
            {cover.note && <p>{cover.note}</p>}
          </div>
          {items.length > 0 && (
            <Doodle name={cover.motif} ink="var(--text)" paper="var(--bg)" tint={PENCILS[cover.pencil]} className={s.drawing} />
          )}
        </header>
      </DiaryBrowser>
      <nav aria-label="다른 해의 기록" className={s.end}>
        {albums.filter((_, i) => Math.abs(i - index) === 1).map((a) => (
          <Link key={a.year} rel={a.year < album.year ? 'prev' : 'next'} href={`/diary/${a.year}/`} prefetch={false}>
            {a.year < album.year ? '← ' : ''}{a.year}년 기록{a.year > album.year ? ' →' : ''}
          </Link>
        ))}
      </nav>
      <ScrollTop />
    </div>
  );
}
