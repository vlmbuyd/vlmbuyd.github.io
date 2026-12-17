import type { Metadata } from 'next';
import Link from 'next/link';
import clsx from 'clsx';
import { getNotebook, getPublished } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import { JOURNAL_TOPICS } from '@/data/site';
import { vars } from '@/lib/css';
import DiaryBrowser, { type DiaryItem } from './DiaryBrowser';
import ScrollTop from './ScrollTop';
import s from './diary.module.css';

export const metadata: Metadata = {
  title: '일기',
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
  const retros = getPublished().filter((p) => p.data.category === 'journal');
  const retroGroups = JOURNAL_TOPICS.map((t) => ({
    ...t,
    items: retros.filter((p) => JOURNAL_TOPICS.find((x) => x.tags.length === 0 || x.tags.some((tag) => p.data.tags.includes(tag)))!.key === t.key),
  }));
  const first = items.at(-1)!.year;

  return (
    <div className={s.page}>
      <header className={clsx('wrap', s.head)}>
        <span className="eyebrow" data-reveal="">
          Diary
        </span>
        <h1 className="hand" data-reveal="" style={vars({ '--d': 1 })}>
          일기
        </h1>
        <p className={s.small} data-reveal="" style={vars({ '--d': 2 })}>
          {first}년부터 휴대폰 메모장과 일기장에 적어 온 글을 옮겨 두었습니다. 사람 이름은 지우고, 띄어쓰기만 조금 고쳤습니다.
        </p>
        <nav className={s.tabs} aria-label="일기 안의 묶음" data-reveal="" style={vars({ '--d': 3 })}>
          <a href="#diary">
            일기 <span className="mono">{items.length}</span>
          </a>
          <a href="#retro">
            블로그에 올린 회고 <span className="mono">{retros.length}</span>
          </a>
        </nav>
      </header>

      <section id="diary" className={clsx('wrap', s.diary)} aria-label="일기">
        <DiaryBrowser items={items} />
      </section>

      <section id="retro" className={clsx('wrap', s.retro)} aria-label="블로그에 올린 회고">
        <header className={s.retroHead}>
          <h2>블로그에 올린 회고</h2>
          <p className="faint">레벨이나 활동을 하나 마칠 때마다 정리해서 블로그에 올린 글입니다.</p>
        </header>
        {retroGroups.map((g) => (
          <div key={g.key} className={s.retroGroup}>
            <h3>
              {g.title} <span className="mono faint">{g.items.length}</span>
            </h3>
            <ol>
              {g.items.map((p) => (
                <li key={p.id}>
                  <Link href={`/posts/${p.id}`}>
                    <time className="mono">{fmt(p.data.date)}</time>
                    <span>{p.data.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
      <ScrollTop />
    </div>
  );
}
