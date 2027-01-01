import { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import BookCover from '@/components/BookCover';
import PageTurner from './PageTurner';
import ReadingFlow from './ReadingFlow';
import TocRail from '@/components/TocRail';
import { getBook, getBooks, paraHtml, type BookBlock } from '@/lib/books';
import { sharePreview } from '@/data/site';
import { statusLabel } from '@/lib/bookStatus';
import { vars } from '@/lib/css';
import { underlineImage } from '@/lib/handmark';
import { shadeAnchors } from '@/lib/passages';
import s from '../../shelf.module.css';

type Params = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return getBooks().map((b) => ({ id: b.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const b = getBook((await params).id);
  const title = b ? `${b.title} | 서재` : undefined;
  return b && title ? { title, description: b.line || `${b.author}의 《${b.title}》에서 밑줄 친 구절을 모았습니다.`, ...sharePreview(title) } : {};
}

const dateLabel = (d?: string) => (d ? d.replace(/-/g, '.') : '');

type Rendered = { block: BookBlock; html: string[] };
/** 한 구절 바로 뒤에 쓴 메모만 그 구절의 여백에 둔다. */
type Entry = { id: string; quotes: Rendered[]; note?: Rendered };
type Section = { id?: string; title?: string; entries: Entry[] };


export default async function BookPage({ params }: Params) {
  const { id } = await params;
  const books = getBooks();
  const i = books.findIndex((b) => b.id === id);
  if (i < 0) notFound();
  const b = books[i];
  const unfinished = b.status !== 'finished';
  const prev = books[i - 1];
  const next = books[i + 1];

  const rendered: Rendered[] = await Promise.all(
    b.blocks.map(async (block, k) => ({
      block,
      html: block.type === 'heading' ? [] : (await Promise.all(block.paras.map((p) => paraHtml(p)))).map(shadeAnchors(`shade-${k}`)),
    })),
  );
  // 기존 목차 주소를 유지한 채 메모가 달린 마지막 구절만 따로 꺼낸다.
  const sections: Section[] = [{ entries: [] }];
  let pending: Rendered[] = [];
  let n = 0;
  const flush = (note?: Rendered) => {
    if (pending.length === 0 && !note) return;
    const entries = sections[sections.length - 1].entries;
    const key = `e-${++n}`;
    if (note && pending.length > 1) entries.push({ id: `${key}-quotes`, quotes: pending.splice(0, pending.length - 1) });
    entries.push({ id: key, quotes: pending, note });
    pending = [];
  };
  rendered.forEach((r, k) => {
    if (r.block.type === 'heading') {
      flush();
      sections.push({ id: `sec-${k}`, title: r.block.text, entries: [] });
    } else if (r.block.type === 'quote') {
      // 끝까지 읽지 않은 책은 이전에 발급한 구절 주소를 유지한다.
      if (unfinished && rendered[k + 1]?.block.type === 'mine') flush();
      pending.push(r);
    } else if (r.html.length > 0) flush(r);
  });
  flush();
  const visible = sections.filter((x) => x.entries.length > 0 || x.title);
  const review = visible.findIndex((section) => /^(읽고 나서|서평|총평|전체 평가)$/.test(section.title ?? ''));
  if (review > 0) visible.unshift(...visible.splice(review, 1));
  // 차례에는 글쓴이가 적은 소제목만 올립니다. 이어서 적어 둔 구절과 메모는 올리지 않고, 소제목이 둘은 있어야 차례를 둡니다.
  const titled = visible.filter((x): x is Section & { id: string; title: string } => !!x.id && !!x.title);
  const toc = titled.length > 1 ? titled.map((x) => ({ depth: 2, slug: x.id, text: x.title })) : [];
  const mineCount = b.blocks.filter((x) => x.type === 'mine' && x.paras.length > 0).length;
  const period =
    b.started && b.finished
      ? b.started === b.finished
        ? dateLabel(b.started) + ' (하루)'
        : dateLabel(b.started) + ' ~ ' + dateLabel(b.finished)
      : dateLabel(b.finished) || b.when;

  return (
    <article>
      <header className={clsx('wrap', s.reading)}>
        <div className={s.bigCover} data-reveal="">
          <BookCover id={b.id} title={b.coverTitle} author={b.author} color={b.color} />
        </div>
        <div className={s.info} data-reveal="">
          <Link href={'/shelf/#records'} className={clsx('eyebrow', s.back)}>
            ← 서평
          </Link>
          <div className={s.bookTitle}>
            <h1 className={s.title} data-page-field="title">{b.title}</h1>
            <a
              className={s.buyBtn}
              href={b.buy}
              target="_blank"
              rel="noopener"
              data-ph="book_buy"
              data-ph-title={b.title}
              aria-label="교보문고에서 찾기 (새 창)"
              title="교보문고에서 찾기"
            >
              <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 8Q8 5 2 6v13q6-1 10 2 4-3 10-2v-7M12 8v13M15 10l7-7m-6 0h6v6" />
              </svg>
            </a>
          </div>
          <p className={s.meta}>
            {unfinished && <span className="accent">{statusLabel(b.status)}</span>}
            <span data-page-field="author">{b.author}</span>
            <span>{[...b.categories, b.format].filter(Boolean).join(' / ')}</span>
            {b.stars > 0 && (
              <span className={s.stars} aria-label={`별 ${b.stars}개`}>
                {'★'.repeat(b.stars)}
                {'☆'.repeat(5 - b.stars)}
              </span>
            )}
          </p>
          {b.line && <p className={s.line} data-page-field="line">{lineBreaks(b.line)}</p>}
          <dl className={s.stats}>
            <div>
              <dt>{!b.started && !b.finished ? '읽은 때' : unfinished ? '펼친 날' : b.started && b.finished ? '읽은 기간' : '완독일'}</dt>
              <dd data-page-field={!b.started && !b.finished && b.when ? 'when' : undefined}>{unfinished ? dateLabel(b.started) || b.when : period}</dd>
            </div>
            {unfinished && b.lastMarkedPage > 0 && (
              <div>
                <dt>마지막 밑줄</dt>
                <dd>{b.lastMarkedPage}쪽</dd>
              </div>
            )}
            <div>
              <dt>밑줄</dt>
              <dd>{b.quoteCount}곳</dd>
            </div>
            {(!unfinished || mineCount > 0) && (
              <div>
                <dt>메모</dt>
                <dd>{mineCount}편</dd>
              </div>
            )}
          </dl>
          {visible.length > 0 && <PageTurner title={b.title} />}
        </div>
      </header>

      {toc.length > 0 && (
        <nav className={clsx('wrap', s.jump)} aria-label="이 책의 차례">
          {toc.map((x) => (
            <a key={x.slug} href={`#${x.slug}`}>
              {x.text}
            </a>
          ))}
        </nav>
      )}

      <ReadingFlow>
        {toc.length > 0 && (
          <div className={s.sideToc}>
            <TocRail headings={toc} side title="이 책의 차례" />
          </div>
        )}
        {visible.map((sec, si) => (
          <div key={sec.id ?? si} className={s.flowSec} data-page-body="" data-part={sec.title ?? ''} data-toc-span={toc.length > 0 ? (sec.id ?? '') : undefined}>
            {sec.title && (
              <h2 id={sec.id} className={s.flowHead} data-reveal="">
                {sec.title}
              </h2>
            )}
            {sec.entries.map((e) => {
              const paired = e.note && e.quotes.length > 0;
              return (
                <div key={e.id} id={e.id} data-entry="" data-pair={paired || undefined} className={clsx(s.entry, 'pencil-emphasis', paired && s.paired)} style={vars({ '--underline': underlineImage(e.id) })}>
                  {e.quotes.length > 0 && (
                    <div className={s.clippings}>
                      {e.quotes.map(({ block, html }, qi) => (
                        <figure key={qi} className={s.pquote} data-leaf="quote">
                          <blockquote>
                            {html.map((h, k) => (
                              <p key={k} dangerouslySetInnerHTML={{ __html: h }} />
                            ))}
                          </blockquote>
                          {block.type === 'quote' && <figcaption className="mono">p.<span data-page-mark="">{block.page.replace(/p$/, '')}</span></figcaption>}
                        </figure>
                      ))}
                    </div>
                  )}
                  {e.note && (
                    <section className={s.mine} aria-label="내가 적은 글" data-leaf="mine" data-date={e.note.block.type === 'mine' ? e.note.block.date : undefined}>
                      {paired && (
                        <svg
                          className={s.thread}
                          viewBox="0 0 80 42"
                          aria-hidden="true"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.3"
                          strokeLinecap="round"
                          filter="url(#pencil)"
                        >
                          <path d="M3 32Q20 37 36 17C47 2 29 5 34 18Q41 34 75 15M63 13L76 15 71 27" />
                        </svg>
                      )}
                      <div className={s.pen}>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 28 28"
                          width="24"
                          height="24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          filter="url(#pencil)"
                        >
                          <path d="m3 23 2-7L19 2q4-1 6 5L11 21l-8 2zm2-7 6 5m5-16 6 5M3 26q4-3 11-1t12-1" />
                        </svg>
                        {e.note.block.type === 'mine' && e.note.block.date}
                      </div>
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
      </ReadingFlow>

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
          <Link href="/shelf/#records" className={s.bookNavNext}>
            <small>서평으로</small>
            <span>다른 기록 보기</span>
          </Link>
        )}
      </nav>
    </article>
  );
}
