import type { Metadata } from 'next';
import { ShelfHeader } from '../shelf/Shelves';
import clsx from 'clsx';
import { getNotebook } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import DiaryBrowser, { type DiaryItem } from './DiaryBrowser';
import ScrollTop from './ScrollTop';
import s from './diary.module.css';

export const metadata: Metadata = {
  title: '일기장',
  description: '2021년부터 휴대폰 메모장과 일기장에 적어 온 글.',
  robots: { index: false },
};

const fmt = (d: Date) => `${String(d.getUTCFullYear()).slice(2)}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;

/** 목록에 보일 첫 문장. 손으로 그은 표시와 굵게 쓴 기호는 걷어 냅니다. */
const firstLine = (md: string) =>
  (md.trim().split('\n').find((l) => l.trim()) ?? '')
    .replace(/==|\(\(|\)\)|\*\*|^#+\s*|^>\s*|^[-*]\s+/g, '')
    .trim();

export default async function DiaryPage() {
  const entries = getNotebook();
  const items: DiaryItem[] = await Promise.all(
    entries.map(async (e) => ({
      id: e.id,
      year: e.data.date.getUTCFullYear(),
      date: fmt(e.data.date),
      iso: e.data.date.toISOString().slice(0, 10),
      when: e.data.when,
      title: e.data.title,
      preview: firstLine(e.body),
      html: (await renderMarkdown(e.body, { breaks: true })).html,
    })),
  );
  const first = items.at(-1)!.year;

  return (
    <div className={clsx('wrap', s.page)}>
      <ShelfHeader active="diary" />
      <section id="panel-diary" role="tabpanel" aria-labelledby="tab-diary">
        <p className={s.small}>{first}년부터 휴대폰 메모장과 일기장에 적어 온 글을 옮겨 두었습니다.</p>
        <DiaryBrowser items={items} />
      </section>
      <ScrollTop />
    </div>
  );
}
