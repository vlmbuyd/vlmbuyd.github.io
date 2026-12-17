import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import Doodle from '@/components/Doodle';
import HandMark from '@/components/HandMark';
import { BOOKS, bookById } from '@/data/books';
import { bookItems } from '@/lib/shelf';
import { vars } from '@/lib/css';
import s from '../../shelf.module.css';

type Params = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return BOOKS.map((b) => ({ id: b.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const b = bookById((await params).id);
  return b ? { title: `${b.title} | 서재`, description: b.line } : {};
}

/** 문장의 앞 구절에 밑줄을 긋습니다. 쉼표나 마침표가 적당한 자리에 있으면 거기까지, 아니면 열여섯 글자 근처에서 끊습니다. */
function split(text: string) {
  const cut = text.search(/[,.!?]/);
  if (cut >= 6 && cut <= 26) return [text.slice(0, cut), text.slice(cut)] as const;
  const sp = text.indexOf(' ', 14);
  const n = sp > 0 && sp < 28 ? sp : Math.min(16, text.length);
  return [text.slice(0, n), text.slice(n)] as const;
}

export default async function BookPage({ params }: Params) {
  const { id } = await params;
  const i = BOOKS.findIndex((b) => b.id === id);
  if (i < 0) notFound();
  const b = BOOKS[i];
  const item = bookItems()[i];
  const prev = BOOKS[i - 1];
  const next = BOOKS[i + 1];
  return (
    <article>
      <header className={clsx('wrap', s.book)}>
        <div className={clsx(s.cover, 'dance-on-hover')} style={vars({ '--tint': item.color })} data-reveal="" data-draw="">
          <Doodle name={item.motif} ink="#1C1B19" paper="#F3EEE3" tint="#F3EEE3" weight={4.2} boil="always" draw className="dancer" />
          <span className={s.coverTitle}>{b.title}</span>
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
            <span className="mono">{b.when} {b.status === 'reading' ? '부터 읽는 중' : '읽음'}</span>
            {b.stars && (
              <span className={s.stars} aria-label={`별 ${b.stars}개`}>
                {'★'.repeat(b.stars)}
                {'☆'.repeat(5 - b.stars)}
              </span>
            )}
          </p>
          <p className={s.line} data-reveal="" style={vars({ '--d': 3 })}>
            {b.line}
          </p>
        </div>
      </header>

      {b.quotes.length > 0 && (
        <section className={clsx('wrap', s.section)} aria-labelledby="quotes">
          <h2 id="quotes" className={s.sectionTitle} data-reveal="">
            밑줄 그은 문장
          </h2>
          <ul className={s.quotes}>
            {b.quotes.map((q, k) => {
              const [lead, rest] = split(q.text);
              return (
                <li key={q.page + q.text.slice(0, 8)} className={s.quote} data-reveal="" style={vars({ '--d': k % 2, '--r': `${(k % 2 ? 0.8 : -0.8) + (k % 3) * 0.2}deg` })}>
                  <p className={s.quoteText}>
                    <HandMark seed={`${b.id}-${q.page}`}>{lead}</HandMark>
                    {rest}
                  </p>
                  <span className={clsx(s.page, 'mono')}>p.{q.page}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {b.notes && b.notes.length > 0 && (
        <section className={clsx('wrap', s.section)} aria-labelledby="notes">
          <h2 id="notes" className={s.sectionTitle} data-reveal="">
            읽고 나서 끄적인 것
          </h2>
          <div className={s.notes} data-reveal="">
            {b.notes.map((n) => (
              <p key={n.slice(0, 12)}>{n}</p>
            ))}
          </div>
        </section>
      )}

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
            <span>다른 선반 보기</span>
          </Link>
        )}
      </nav>
    </article>
  );
}
