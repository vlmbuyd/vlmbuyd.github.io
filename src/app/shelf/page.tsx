import type { Metadata } from 'next';
import Link from 'next/link';
import { Lexer, Parser, TextRenderer } from 'marked';
import BookCover from '@/components/BookCover';
import Thumbnail from '@/components/Thumbnail';
import { getBooks, type Book } from '@/lib/books';
import { getPosts, getSeries, postArt, type Post } from '@/lib/content';
import { personalSeries, seriesStatus } from '@/lib/shelf';
import { vars } from '@/lib/css';
import { formatDate } from '@/lib/format';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import Shelves from './Shelves';
import BookList from './BookList';
import JournalRail from './JournalRail';
import Volume from './Volume';
import s from './library.module.css';

export const metadata: Metadata = {
  title: '서재',
  description: '개발 서가에는 학습 노트와 한 주제로 이어 쓴 글을, 기록 서가에는 독서 기록과 회고를 모았습니다.',
};

function excerpt({ body, data }: Post) {
  if (data.spoiler) return data.description;
  const parser = new Parser();
  const renderer = new TextRenderer();
  for (const block of Lexer.lex(body)) {
    if (block.type !== 'paragraph' || !block.tokens) continue;
    const line = parser
      .parseInline(block.tokens, renderer)
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (line.length >= 18) return line.length > 90 ? line.slice(0, 90) + '…' : line;
  }
  return data.description;
}

function journalEntry(post: Post) {
  const { title, date, photo } = post.data;
  const [, label, headline] = title.match(/^\[([^\]]+)\]\s*(.*)$/) ?? [];
  const art = postArt(post);
  return {
    id: post.id,
    title: (headline || title).trim(),
    label,
    excerpt: post.data.motif === 'boostcamp' ? post.data.description : excerpt(post),
    date: date.toISOString(),
    dateLabel: formatDate(date, 'short'),
    picture: photo ? (
      <img src={photo} style={journalPhotoStyle(photo)} loading="lazy" decoding="async" alt="" />
    ) : (
      <Thumbnail art={{ ...art, look: 'paper' }} shape="square" />
    ),
  };
}

export default function ShelfPage() {
  const series = getSeries();
  const study = series.filter((v) => v.data.kind === 'study');
  const writing = series.filter((v) => v.data.kind === 'writing' && v.posts.length && !personalSeries(v));
  const books = getBooks();
  const posts = getPosts();
  const journals = posts.filter((p) => p.data.category === 'journal');
  const reviews = posts.filter((p) => p.data.category === 'review' && p.data.review);

  const dev = (
    <>
      <h2>
        학습 노트 <small>{study.length}가지 주제</small>
      </h2>
      <div className={s.volumes}>
        {study.map((v, i) => (
          <Link className={s.item} key={v.id} href={`/shelf/${v.id}`} style={vars({ '--order': i })}>
            <Volume series={v} number={i + 1} />
            <div className={s.detail}>
              <span>{seriesStatus(v)}</span>
              {v.posts.length ? v.posts.length + '편' : null}
            </div>
          </Link>
        ))}
      </div>
      {writing.length > 0 && (
        <h2>
          한 주제로 이어 쓴 글 <small>{writing.length}묶음</small>
        </h2>
      )}
      <div className={s.series}>
        {writing.map((v) => (
          <article key={v.id}>
            <Link className={s.item} href={`/shelf/${v.id}`} aria-label={v.data.title + ' 이어 쓴 글 전체 보기'}>
              <Volume series={v} />
            </Link>
            <div>
              <h3>
                <Link href={`/shelf/${v.id}`}>
                  {v.data.title}{' '}
                  <small>
                    {v.posts.length}편 <span aria-hidden="true">↗</span>
                  </small>
                </Link>
              </h3>
              <ol>
                {v.posts
                  .filter((p) => p.data.category !== 'journal')
                  .slice(0, 3)
                  .map((p) => (
                    <li key={p.id}>
                      <Link href={`/posts/${p.id}`}>{p.data.title}</Link>
                    </li>
                  ))}
              </ol>
            </div>
          </article>
        ))}
      </div>
    </>
  );

  const bookCards = (status: Book['status']) =>
    books
      .filter((b) => b.status === status)
      .map((b, i) => (
        <Link className={s.item} key={b.id} href={`/shelf/books/${b.id}`} data-ph="book_open" data-ph-status={b.status} style={vars({ '--order': i })}>
          <BookCover id={b.id} title={b.coverTitle} author={b.author} color={b.color} />
          <div className={s.detail}>
            {b.status === 'reading' && b.started ? (
              <time className={s.inProgress} dateTime={b.started}>
                {b.started.slice(0, 7).replace('-', '.')}부터
              </time>
            ) : (
              <span>{b.when || b.author}</span>
            )}
            {b.quoteCount ? '밑줄 ' + b.quoteCount + '곳' : '독서 기록'}
          </div>
        </Link>
      ));

  const records = (
    <>
      <BookList finished={bookCards('finished')} reading={bookCards('reading')} />
      <div className={s.heading}>
        <h2>
          회고와 떠도는 생각들 <small>{journals.length}편</small>
        </h2>
        {series.filter(personalSeries).map((v) => (
          <Link className={s.collection} key={v.id} href={`/shelf/${v.id}`}>
            {v.data.title} {v.posts.length}편 모아 보기 <span aria-hidden="true">↗</span>
          </Link>
        ))}
      </div>
      <JournalRail entries={journals.map(journalEntry)} />
      {reviews.length > 0 && (
        <>
          <h2>
            보고 난 뒤 <small>{reviews.length}편</small>
          </h2>
          <JournalRail entries={reviews.map(journalEntry)} />
        </>
      )}
    </>
  );

  return (
    <div className="wrap">
      <Shelves dev={dev} records={records} />
    </div>
  );
}
