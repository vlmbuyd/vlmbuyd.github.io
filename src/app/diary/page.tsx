import type { Metadata } from 'next';
import { ShelfHeader } from '../shelf/Shelves';
import clsx from 'clsx';
import { getNotebook } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import DiaryBrowser, { type DiaryItem } from './DiaryBrowser';
import ScrollTop from './ScrollTop';
import s from './diary.module.css';
import lib from '../shelf/library.module.css';

export const metadata: Metadata = {
  title: '기록',
  description: '2021년부터 휴대폰 메모장과 일기장에 솔직하게 적어 온 그날의 생각.',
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
        <div className={lib.recordsIntro}>
          <p>{first}년부터 휴대폰 메모장과 일기장에 그날의 생각을 적어 왔습니다.</p>
          <p>기쁜 날도 있었지만, 마음이 복잡하거나 스스로가 서툴게 느껴지던 날에 적은 글이 더 많습니다.<br />누구에게 보여 주려고 쓴 글이 아니어서, 다듬지 않은 솔직한 문장을 그대로 옮겨 두었습니다.</p>
          <p>사람 사이에서 배운 것과 느린 나를 받아들이던 시간,<br />우아한테크코스에서 하루하루 부딪히며 남긴 생각이 날짜 순서대로 담겨 있습니다.<br />연도마다 그 해를 짧게 돌아본 머리말을 붙여 두었으니, 궁금한 해부터 펼쳐 보셔도 좋습니다.</p>
        </div>
        <DiaryBrowser items={items} />
      </section>
      <ScrollTop />
    </div>
  );
}
