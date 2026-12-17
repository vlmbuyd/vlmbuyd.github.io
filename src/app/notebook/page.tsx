import type { Metadata } from 'next';
import Link from 'next/link';
import clsx from 'clsx';
import { getNotebook, getPublished } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import { JOURNAL_TOPICS } from '@/data/site';
import { vars } from '@/lib/css';
import NotebookGate from './NotebookGate';
import Fold from './Fold';
import s from './notebook.module.css';

export const metadata: Metadata = {
  title: '공책',
  description: '개발 이야기 밖에서, 공책과 휴대폰 메모장에 적어 둔 말들.',
  robots: { index: false },
};

const FROM = { notebook: '손으로 쓴 공책', memo: '휴대폰 메모', team: '팀 회고에서' } as const;
const fmt = (d: Date) => `${String(d.getUTCFullYear()).slice(2)}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;

export default async function NotebookPage() {
  const entries = await Promise.all(
    getNotebook().map(async (e) => ({ ...e, html: (await renderMarkdown(e.body, { breaks: true })).html, lines: e.body.trim().split('\n').length })),
  );
  const years = [...new Set(entries.map((e) => e.data.date.getUTCFullYear()))];
  const retros = getPublished().filter((p) => p.data.category === 'journal');
  const retroGroups = JOURNAL_TOPICS.map((t) => ({
    ...t,
    items: retros.filter((p) => JOURNAL_TOPICS.find((x) => x.tags.length === 0 || x.tags.some((tag) => p.data.tags.includes(tag)))!.key === t.key),
  }));

  return (
    <div className={s.page}>
      <NotebookGate />
      <header className={clsx('wrap', s.head)}>
        <span className="eyebrow" data-reveal="">
          Notebook
        </span>
        <h1 className="hand" data-reveal="" style={vars({ '--d': 1 })}>
          유월의 공책
        </h1>
        <p className={s.small} data-reveal="" style={vars({ '--d': 2 })}>
          여기는 조금 더 솔직해지는 곳입니다. 잘 다듬은 문장보다 그날의 마음을 그대로 두었고, 띄어쓰기와 사람 이름만 살짝 고쳤어요. 개발 이야기는 한 줄도 없으니 편하게 넘겨 보셔도 됩니다.
        </p>
        <nav className={s.tabs} aria-label="공책 안의 묶음" data-reveal="" style={vars({ '--d': 3 })}>
          <a href="#diary">
            가볍게 쓴 일기 <span className="mono">{entries.length}</span>
          </a>
          <a href="#retro">
            각 잡고 쓴 회고 <span className="mono">{retros.length}</span>
          </a>
        </nav>
      </header>

      <section id="diary" className={clsx('wrap', s.diary)} aria-label="가볍게 쓴 일기">
        <nav className={s.years} aria-label="연도">
          {years.map((y) => (
            <a key={y} href={`#y${y}`} className="hand">
              {y}
            </a>
          ))}
        </nav>
        <div className={s.stack}>
          {years.map((y) => (
            <div key={y} id={`y${y}`} className={s.year}>
              <h2 className={clsx(s.yearHead, 'hand')}>{y}</h2>
              {entries
                .filter((e) => e.data.date.getUTCFullYear() === y)
                .map((e) => (
                  <article key={e.id} id={e.id} className={clsx(s.entry, s[e.data.from])} data-reveal="">
                    <header className={s.entryHead}>
                      <time className="mono" dateTime={e.data.date.toISOString().slice(0, 10)}>
                        {fmt(e.data.date)}
                      </time>
                      {e.data.when && <span className={s.when}>{e.data.when}</span>}
                      <span className={clsx(s.from, 'mono')}>{FROM[e.data.from]}</span>
                    </header>
                    <h3 className={s.title}>{e.data.title}</h3>
                    {e.lines > 12 ? (
                      <Fold>
                        <div className={s.body} dangerouslySetInnerHTML={{ __html: e.html }} />
                      </Fold>
                    ) : (
                      <div className={s.body} dangerouslySetInnerHTML={{ __html: e.html }} />
                    )}
                  </article>
                ))}
            </div>
          ))}
        </div>
      </section>

      <section id="retro" className={clsx('wrap', s.retro)} aria-label="각 잡고 쓴 회고">
        <header className={s.retroHead}>
          <h2>각 잡고 쓴 회고</h2>
          <p className="faint">일기보다 한 번 더 고쳐 쓴 글입니다. 블로그의 떠도는 생각들에도 함께 꽂혀 있어요.</p>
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
    </div>
  );
}
