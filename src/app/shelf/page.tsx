import type { Metadata } from 'next';
import Link from 'next/link';
import clsx from 'clsx';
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
  description: '주제를 정해 공부한 시리즈와 여러 편에 나눠 쓴 연재, 읽은 책과 본 작품의 기록을 모았습니다.',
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
      <div className={s.shelfHead}>
        <h2>
          시리즈 <small>{study.length}개</small>
        </h2>
        <p>책 한 권이나 주제 하나를 정해 두고 공부하며 정리한 기록입니다.<br />궁금한 편부터 골라 읽어도 괜찮습니다.</p>
      </div>
      <div className={s.volumes}>
        {study.map((v, i) => (
          <Link className={s.item} key={v.id} href={`/shelf/${v.id}`} style={vars({ '--order': i })}>
            <Volume series={v} number={i + 1} />
            <div className={s.detail}>
              <strong>{v.posts.length ? `${v.posts.length}편 정리` : '아직 정리한 글이 없습니다'}</strong>
              <span>{seriesStatus(v)}</span>
            </div>
          </Link>
        ))}
      </div>
      {writing.length > 0 && (
        <div className={s.shelfHead}>
          <h2>
            연재 <small>{writing.length}개</small>
          </h2>
          <p>하나의 이야기를 여러 편에 나눠 썼습니다.<br />1편부터 차례로 읽으면 흐름이 이어집니다.</p>
        </div>
      )}
      <div className={s.series}>
        {writing.map((v) => (
          <article key={v.id}>
            <Link className={s.item} href={`/shelf/${v.id}`} aria-label={v.data.title + ' 연재 전체 보기'}>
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
                {v.posts.slice(0, 4).map((p) => (
                  <li key={p.id}>
                    <Link href={`/posts/${p.id}`}>{p.data.title}</Link>
                  </li>
                ))}
              </ol>
              {v.posts[0] && (
                <Link className={s.startHere} href={`/posts/${v.posts[0].id}`}>
                  1편부터 읽기 <span aria-hidden="true">→</span>
                </Link>
              )}
              {v.posts.length > 4 && <p className={s.more}>이어지는 {v.posts.length - 4}편은 연재 페이지에서 볼 수 있습니다.</p>}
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
        <p>보는 데서 그치지 않고 작품이 건네는 이야기를 한동안 곱씹어 보는 편입니다.<br />그렇게 오래 남은 생각들을 이곳에 하나씩 적어 두었습니다.</p>
        <p>읽다가 마음에 와닿거나 인상적인 문장을 만나면 하나씩 저장해 두는 습관이 있습니다.<br />그 문장들을 이곳에 함께 기록해 두었고, 곁을 떠돌던 소소한 생각들도 붙잡아 조금씩 덧붙여 두었습니다.</p>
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
      <p className={s.tuck}>
        <span className="hand">더 자세한 개인적인 이야기가 궁금하시다면</span>
        <Link href="/diary" className={clsx(s.tuckLink, 'hand')}>
          일기장 펼쳐 보기
        </Link>
      </p>
    </>
  );

  return (
    <div className="wrap">
      <Shelves dev={dev} records={records} />
    </div>
  );
}
