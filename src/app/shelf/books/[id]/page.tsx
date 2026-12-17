import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import BookCover from '@/components/BookCover';
import TocRail from '@/components/TocRail';
import { getBook, getBooks, paraHtml, type BookBlock } from '@/lib/books';
import { vars } from '@/lib/css';
import s from '../../shelf.module.css';

type Params = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return getBooks().map((b) => ({ id: b.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const b = getBook((await params).id);
  return b ? { title: `${b.title} | 서재`, description: b.line } : {};
}

const dateLabel = (d?: string) => (d ? d.replace(/-/g, '.') : '');

type Rendered = { block: BookBlock; html: string[] };
/** 밑줄 친 구절 몇 개와, 그 구절을 읽고 바로 이어 적은 내 글 하나를 한 묶음으로 봅니다. */
type Entry = { id: string; quotes: Rendered[]; note?: Rendered };
type Section = { id?: string; title?: string; entries: Entry[] };

const pageOf = (q: Rendered) => (q.block.type === 'quote' && q.block.page ? q.block.page.replace(/p$/, '') : '');
const plain = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

export default async function BookPage({ params }: Params) {
  const { id } = await params;
  const books = getBooks();
  const i = books.findIndex((b) => b.id === id);
  if (i < 0) notFound();
  const b = books[i];
  const prev = books[i - 1];
  const next = books[i + 1];

  const rendered: Rendered[] = await Promise.all(
    b.blocks.map(async (block) => ({
      block,
      html: block.type === 'heading' ? [] : await Promise.all(block.paras.map((p) => paraHtml(p))),
    })),
  );
  // 차례대로 읽으며 구절은 모아 두고, 내 글이 나오면 앞의 구절들과 한 묶음으로 닫습니다.
  const sections: Section[] = [{ entries: [] }];
  let pending: Rendered[] = [];
  let n = 0;
  const flush = (note?: Rendered) => {
    if (pending.length === 0 && !note) return;
    sections[sections.length - 1].entries.push({ id: `e-${++n}`, quotes: pending, note });
    pending = [];
  };
  rendered.forEach((r, k) => {
    if (r.block.type === 'heading') {
      flush();
      sections.push({ id: `sec-${k}`, title: r.block.text, entries: [] });
    } else if (r.block.type === 'quote') pending.push(r);
    else if (r.html.length > 0) flush(r);
  });
  flush();
  const visible = sections.filter((x) => x.entries.length > 0 || x.title);
  const toc = visible.flatMap((sec) => [
    ...(sec.title && sec.id ? [{ depth: 2, slug: sec.id, text: sec.title }] : []),
    ...sec.entries
      .filter((e) => e.note)
      .map((e) => {
        const pg = e.quotes.map(pageOf).filter(Boolean);
        const head = plain(e.note!.html[0] ?? '').slice(0, 22);
        return { depth: sec.title ? 3 : 2, slug: e.id, text: `${pg.length ? `p.${pg[0]} ` : ''}${head}…` };
      }),
  ]);
  const mineCount = b.blocks.filter((x) => x.type === 'mine' && x.paras.length > 0).length;
  const period = b.started && b.finished && b.started !== b.finished ? `${dateLabel(b.started)} ~ ${dateLabel(b.finished)}` : dateLabel(b.finished) || b.when;

  return (
    <article>
      <header className={clsx('wrap', s.book)}>
        <div className={clsx(s.bigCover)} data-reveal="">
          <BookCover id={b.id} title={b.title} author={b.author} color={b.color} boil="always" />
        </div>
        <div className={s.info}>
          <Link href="/shelf" className={clsx('eyebrow', s.back)} data-reveal="">
            ← Library / 읽은 책
          </Link>
          <h1 className={s.title} data-reveal="" style={vars({ '--d': 1 })}>
            {b.title}
          </h1>
          <p className={s.meta} data-reveal="" style={vars({ '--d': 2 })}>
            <span>{b.author}</span>
            <span className="mono">{period} 완독</span>
            {b.stars > 0 && (
              <span className={s.stars} aria-label={`별 ${b.stars}개`}>
                {'★'.repeat(b.stars)}
                {'☆'.repeat(5 - b.stars)}
              </span>
            )}
          </p>
          <p className={s.line} data-reveal="" style={vars({ '--d': 3 })}>
            {b.line}
          </p>
          <div className={s.actions} data-reveal="" style={vars({ '--d': 4 })}>
            <a className={s.buyBtn} href={b.buy} target="_blank" rel="noopener" data-ph="book_buy" data-ph-title={b.title}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 6.5C10.2 5.2 7.8 4.6 4.5 4.8v12.6c3.3-.2 5.7.4 7.5 1.7 1.8-1.3 4.2-1.9 7.5-1.7V4.8c-3.3-.2-5.7.4-7.5 1.7Z" />
                <path d="M12 6.5v12.6" />
              </svg>
              교보문고에서 찾아보기
            </a>
            <span className={clsx(s.tags, 'mono')}>
              {[...b.categories, b.format].filter(Boolean).join(' / ')}
            </span>
          </div>
          <p className={clsx(s.count, 'mono')} data-reveal="" style={vars({ '--d': 5 })}>
            밑줄 {b.quoteCount}곳{mineCount > 0 ? ` / 내가 적은 글 ${mineCount}편` : ''}
          </p>
        </div>
      </header>

      {visible.some((x) => x.title) && (
        <nav className={clsx('wrap', s.jump)} aria-label="이 책의 차례">
          {visible
            .filter((x) => x.title)
            .map((x) => (
              <a key={x.id} href={`#${x.id}`}>
                {x.title}
              </a>
            ))}
        </nav>
      )}

      <div className={clsx('wrap', s.flow)}>
        {visible.map((sec, si) => (
          <div key={sec.id ?? `top-${si}`} className={s.flowSec}>
            {sec.title && (
              <h2 id={sec.id} className={s.flowHead} data-reveal="">
                {sec.title}
              </h2>
            )}
            {sec.entries.map((e) => {
              const pages = e.quotes.map(pageOf).filter(Boolean);
              return (
                <div key={e.id} id={e.id} className={clsx(s.entry, e.note && e.quotes.length > 0 && s.entryLinked)}>
                  {e.quotes.map(({ block, html }, qi) => (
                    <figure key={qi} className={s.pquote} data-reveal="" style={vars({ '--r': `${((qi % 3) - 1) * 0.35}deg` })}>
                      <blockquote>
                        {html.map((h, k) => (
                          <p key={k} dangerouslySetInnerHTML={{ __html: h }} />
                        ))}
                      </blockquote>
                      {block.type === 'quote' && block.page && <figcaption className="mono">p.{block.page.replace(/p$/, '')}</figcaption>}
                    </figure>
                  ))}
                  {e.note && (
                    <section className={s.mine} data-reveal="" aria-label="내가 적은 글">
                      <span className={clsx(s.mineTag, 'mono')}>
                        {e.quotes.length > 0 ? (
                          <>
                            <span className={s.mineArrow} aria-hidden="true">
                              ↳
                            </span>
                            {pages.length > 0 ? `p.${pages.join(', p.')} 구절을 읽고 적은 글` : '위 구절을 읽고 적은 글'}
                          </>
                        ) : (
                          '내가 적은 글'
                        )}
                        {e.note.block.type === 'mine' && e.note.block.date ? ` / ${e.note.block.date}` : ''}
                      </span>
                      {e.note.html.map((h, k) => (
                        <p key={k} dangerouslySetInnerHTML={{ __html: h }} />
                      ))}
                    </section>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <TocRail headings={toc} />

      <nav className={clsx('wrap', s.bookNav)} aria-label="다른 책">
        {prev ? (
          <Link href={`/shelf/books/${prev.id}`}>
            <small>이전 책</small>
            <span>{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/shelf/books/${next.id}`} className={s.bookNavNext}>
            <small>다음 책</small>
            <span>{next.title}</span>
          </Link>
        ) : (
          <Link href="/shelf" className={s.bookNavNext}>
            <small>서재로</small>
            <span>다른 기록 보기</span>
          </Link>
        )}
      </nav>
    </article>
  );
}
