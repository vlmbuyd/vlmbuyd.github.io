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
import JournalRail, { type RailEntry } from './JournalRail';
import Volume from './Volume';
import s from './library.module.css';

export const metadata: Metadata = {
  title: '서재',
  description: '함께 공부한 스터디의 노트와 주제별로 이어 쓴 개발 글, 읽은 책과 본 작품의 기록을 모았습니다.',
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

function bookEntry(b: Book): RailEntry {
  const period = b.status === 'reading' && b.started ? b.started.slice(0, 7).replace('-', '.') + '부터' : b.when;
  return {
    id: b.id,
    href: `/shelf/books/${b.id}`,
    title: b.title,
    excerpt: b.line,
    meta: [b.author, period, b.quoteCount ? '밑줄 ' + b.quoteCount + '곳' : ''].filter(Boolean),
    picture: <BookCover id={b.id} title={b.coverTitle} author={b.author} color={b.color} />,
  };
}

function journalEntry(post: Post): RailEntry {
  const { title, date, photo } = post.data;
  const [, label, headline] = title.match(/^\[([^\]]+)\]\s*(.*)$/) ?? [];
  const art = postArt(post);
  return {
    id: post.id,
    href: `/posts/${post.id}`,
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
  const reviews = posts.filter((p) => p.data.category === 'review' && p.data.review);

  const dev = (
    <>
      <h2>
        스터디 노트 <small>스터디 {study.length}개</small>
      </h2>
      <div className={s.volumes}>
        {study.map((v, i) => (
          <Link className={s.item} key={v.id} href={`/shelf/${v.id}`} style={vars({ '--order': i })}>
            <Volume series={v} number={i + 1} />
            <div className={s.detail}>
              <strong>{v.posts.length ? `노트 ${v.posts.length}편` : '아직 노트가 없습니다'}</strong>
              <span>{seriesStatus(v)}</span>
            </div>
          </Link>
        ))}
      </div>
      {writing.length > 0 && (
        <h2>
          연재 글 <small>{writing.length}개</small>
        </h2>
      )}
      <div className={s.series}>
        {writing.map((v) => (
          <article key={v.id}>
            <Link className={s.item} href={`/shelf/${v.id}`} aria-label={v.data.title + ' 연재 글 전체 보기'}>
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

  const bookRail = (status: Book['status']) => [
    <JournalRail key={status} kind="book" noun="책" track="book_open" entries={books.filter((b) => b.status === status).map(bookEntry)} />,
  ];

  const records = (
    <>
      <div className={s.recordsIntro}>
        <p>평소에 책과 영화, 애니메이션과 드라마를 즐겨 봅니다.</p>
        <p>보는 데서 그치지 않고 작품이 건네는 이야기를 한동안 곱씹어 보는 편입니다. 그렇게 오래 남은 생각들을 이곳에 하나씩 적어 두었습니다.</p>
      </div>
      <BookList finished={bookRail('finished')} reading={bookRail('reading')} counts={{ finished: books.filter((b) => b.status === 'finished').length, reading: books.filter((b) => b.status === 'reading').length }} />
      {reviews.length > 0 && (
        <>
          <div className={s.heading}>
            <h2>
              영화 감상 <small>{reviews.length}편</small>
            </h2>
          </div>
          <JournalRail noun="기록" entries={reviews.map(journalEntry)} />
        </>
      )}
      <p className={s.aside}>
        회고와 떠도는 생각들은 <Link href="/posts/#journal">글</Link>에 모아 두었습니다.
      </p>
    </>
  );

  return (
    <div className="wrap">
      <Shelves dev={dev} records={records} />
    </div>
  );
}
