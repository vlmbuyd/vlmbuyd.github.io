import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import BookCover from '@/components/BookCover';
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
  const headings = b.blocks.flatMap((x, k) => (x.type === 'heading' ? [{ k, text: x.text }] : []));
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

      {headings.length > 1 && (
        <nav className={clsx('wrap', s.jump)} aria-label="이 책의 차례">
          {headings.map((h) => (
            <a key={h.k} href={`#sec-${h.k}`}>
              {h.text}
            </a>
          ))}
        </nav>
      )}

      <div className={clsx('wrap', s.flow)}>
        {rendered.map(({ block, html }, k) => {
          if (block.type === 'heading') {
            return (
              <h2 key={k} id={`sec-${k}`} className={s.flowHead} data-reveal="">
                {block.text}
              </h2>
            );
          }
          if (block.type === 'quote') {
            return (
              <figure key={k} className={s.pquote} data-reveal="" style={vars({ '--r': `${((k % 3) - 1) * 0.35}deg` })}>
                <blockquote>
                  {html.map((h, n) => (
                    <p key={n} dangerouslySetInnerHTML={{ __html: h }} />
                  ))}
                </blockquote>
                {block.page && <figcaption className="mono">p.{block.page.replace(/p$/, '').replace(/~$/, '~')}</figcaption>}
              </figure>
            );
          }
          if (html.length === 0) return null;
          return (
            <section key={k} className={s.mine} data-reveal="" aria-label="내가 적은 글">
              <span className={clsx(s.mineTag, 'mono')}>내가 적은 글{block.date ? ` / ${block.date}` : ''}</span>
              {html.map((h, n) => (
                <p key={n} dangerouslySetInnerHTML={{ __html: h }} />
              ))}
            </section>
          );
        })}
      </div>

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
