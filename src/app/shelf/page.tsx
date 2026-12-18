import type { Metadata } from 'next';
import Link from 'next/link';
import Doodle from '@/components/Doodle';
import BookCover from '@/components/BookCover';
import { getBooks, type Book } from '@/lib/books';
import { getPosts, getSeries } from '@/lib/content';
import { newestStudyFirst, personalSeries, recentFirst, seriesStatus, SHELF_PREVIEW, volumeNumber } from '@/lib/shelf';
import { vars } from '@/lib/css';
import Shelves from './Shelves';
import BookList from './BookList';
import JournalRail, { type RailEntry } from './JournalRail';
import Volume from './Volume';
import { journalEntry, newestFirst } from './entries';
import { formatDate } from '@/lib/format';
import s from './library.module.css';

export const metadata: Metadata = {
  title: '서재',
  description: '주제를 정해 공부한 노트와 여러 편에 나눠 쓴 시리즈, 서평과 감상평, 일기를 모았습니다.',
};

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

export default function ShelfPage() {
  const series = getSeries();
  const study = series.filter((v) => v.data.kind === 'study');
  const writing = series.filter((v) => v.data.kind === 'writing' && v.posts.length && !personalSeries(v));
  const books = getBooks();
  const posts = getPosts();
  const reviews = posts.filter((p) => p.data.category === 'review');

  const bookReviews = reviews.filter((p) => p.data.review?.kind === 'book');
  const screenReviews = reviews.filter((p) => p.data.review?.kind !== 'book');

  const dev = (
    <>
      <div className={s.shelfHead}>
        <h2>
          공부 노트 <small>{study.length}권</small>
        </h2>
        <p>책 한 권이나 주제 하나를 정해 두고 공부하며 정리한 기록입니다.<br />궁금한 편부터 골라 읽어도 괜찮습니다.</p>
      </div>
      <div className={s.volumes}>
        {newestStudyFirst(study)
          .slice(0, SHELF_PREVIEW)
          .map((v, i) => (
          <Link className={s.item} key={v.id} href={`/shelf/${v.id}`} style={vars({ '--order': i })}>
            <Volume series={v} number={volumeNumber(v, series)} />
            <div className={s.detail}>
              <strong>{v.posts.length ? `${v.posts.length}편 정리` : '아직 정리한 글이 없습니다'}</strong>
              <span>{seriesStatus(v)}</span>
            </div>
          </Link>
        ))}
      </div>
      {study.length > SHELF_PREVIEW && <ShelfMore href="/shelf/notes/" rest={study.length - SHELF_PREVIEW} unit="권" />}
      {writing.length > 0 && (
        <div className={s.shelfHead}>
          <h2>
            시리즈 <small>{writing.length}개</small>
          </h2>
          <p>하나의 이야기를 여러 편에 나눠 썼습니다.<br />최근에 쓴 글부터 여섯 편까지 보여 드립니다.</p>
        </div>
      )}
      <div className={s.series}>
        {recentFirst(writing)
          .slice(0, SHELF_PREVIEW)
          .map((v) => (
          <article key={v.id}>
            <Link className={s.item} href={`/shelf/${v.id}`} aria-label={v.data.title + ' 시리즈 전체 보기'}>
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
                {newestFirst(v.posts)
                  .slice(0, SHELF_PREVIEW)
                  .map((p) => (
                    <li key={p.id}>
                      <Link href={`/posts/${p.id}`}>
                        <time dateTime={p.data.date.toISOString()}>{formatDate(p.data.date, 'short').slice(2)}</time>
                        <span>{p.data.title}</span>
                      </Link>
                    </li>
                  ))}
              </ol>
              {v.posts.length > SHELF_PREVIEW && (
                <Link className={s.startHere} href={`/shelf/${v.id}`}>
                  더보기 <small>{v.posts.length - SHELF_PREVIEW}편 더</small> <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
      {writing.length > SHELF_PREVIEW && <ShelfMore href="/shelf/series/" rest={writing.length - SHELF_PREVIEW} unit="개" />}
    </>
  );

  const bookRail = (status: Book['status']) => [
    <JournalRail key={status} kind="book" noun="책" track="book_open" entries={books.filter((b) => b.status === status).map(bookEntry)} />,
  ];

  const recordsIntro = (
    <div className={s.recordsIntro}>
      <p>평소에 책과 영화, 애니메이션과 드라마를 즐겨 봅니다.</p>
      <p>보는 데서 그치지 않고 작품이 건네는 이야기를 한동안 곱씹어 보는 편입니다.<br />그렇게 오래 남은 생각들을 이곳에 하나씩 적어 두었습니다.</p>
      <p>읽다가 마음에 와닿거나 인상적인 문장을 만나면 하나씩 저장해 두는 습관이 있습니다.<br />그 문장들을 이곳에 함께 기록해 두었고, 곁을 떠돌던 소소한 생각들도 붙잡아 조금씩 덧붙여 두었습니다.</p>
    </div>
  );

  const records = (
    <>
      {recordsIntro}
      <BookList finished={bookRail('finished')} reading={bookRail('reading')} counts={{ finished: books.filter((b) => b.status === 'finished').length, reading: books.filter((b) => b.status === 'reading').length }} />
      {bookReviews.length > 0 && <JournalRail noun="서평" entries={bookReviews.map(journalEntry)} />}
    </>
  );

  const reviewsPanel = (
    <>
      {recordsIntro}
      {screenReviews.length ? (
        <JournalRail noun="감상평" entries={screenReviews.map(journalEntry)} />
      ) : (
        <div className={s.emptyReviews}>
          <Doodle name="clapper" ink="var(--text)" paper="var(--surface-2)" />
          <p>아직 올린 감상평이 없습니다.</p>
        </div>
      )}
    </>
  );

  return (
    <div className="wrap">
      <Shelves dev={dev} records={records} reviews={reviewsPanel} />
    </div>
  );
}

/** 첫 화면에 다 싣지 못한 묶음을 독서 기록처럼 펼쳐 보는 페이지로 이어 줍니다. */
function ShelfMore({ href, rest, unit }: { href: string; rest: number; unit: string }) {
  return (
    <p className={s.shelfMore}>
      <Link className={s.startHere} href={href}>
        더보기 <small>{rest + unit} 더</small> <span aria-hidden="true">→</span>
      </Link>
    </p>
  );
}
