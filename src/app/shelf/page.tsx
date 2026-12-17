import type { Metadata } from 'next';
import Link from 'next/link';
import BookCover from '@/components/BookCover';
import Thumbnail from '@/components/Thumbnail';
import { getBooks } from '@/lib/books';
import { getPosts, getSeries, postArt, type Post } from '@/lib/content';
import { personalSeries, seriesStatus } from '@/lib/shelf';
import { vars } from '@/lib/css';
import { formatDate } from '@/lib/format';
import Shelves from './Shelves';
import Volume from './Volume';
import s from './library.module.css';

export const metadata: Metadata = {
  title: '서재',
  description: '개발 서가에는 공부 노트와 연재를, 기록 서가에는 읽은 책과 회고를 모았습니다.',
};

function Records({ posts }: { posts: Post[] }) {
  return posts.map((p) => {
    const [, label, title] = p.data.title.match(/^\[([^\]]+)\]\s*(.*)$/) ?? [];
    return (
      <Link href={`/posts/${p.id}`} key={p.id} className={s.row}>
        <Thumbnail art={{ ...postArt(p), look: 'night' }} shape="square" />
        <span>
          {label && <small>{label}</small>}
          {title || p.data.title}
        </span>
        <time dateTime={p.data.date.toISOString()}>{formatDate(p.data.date, 'short')}</time>
        <span aria-hidden="true">↗</span>
      </Link>
    );
  });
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
        공부하며 엮은 책 <small>{study.length}권</small>
      </h2>
      <div className={s.volumes}>
        {study.map((v, i) => (
          <Link className={s.item} key={v.id} href={`/shelf/${v.id}`} style={vars({ '--order': i })}>
            <Volume series={v} number={i + 1} />
            <div className={s.detail}>
              <span>{seriesStatus(v)}</span>
              {v.posts.length ? v.posts.length + '편' : '읽을 목록'}
            </div>
          </Link>
        ))}
      </div>
      {writing.length > 0 && (
        <h2>
          이어 쓴 글 <small>{writing.length}개 시리즈</small>
        </h2>
      )}
      <div className={s.series}>
        {writing.map((v) => (
          <article key={v.id}>
            <Link href={`/shelf/${v.id}`} className={s.item}>
              <Volume series={v} />
            </Link>
            <div>
              <h3>
                <Link href={`/shelf/${v.id}`}>
                  {v.data.title} <small>{v.posts.length}편 ↗</small>
                </Link>
              </h3>
              {v.posts
                .filter((p) => p.data.category !== 'journal')
                .slice(0, 3)
                .map((p) => (
                  <Link key={p.id} href={`/posts/${p.id}`}>
                    {p.data.title}
                  </Link>
                ))}
            </div>
          </article>
        ))}
      </div>
    </>
  );

  const records = (
    <>
      <h2>
        읽은 책 <small>{books.length}권</small>
      </h2>
      <div className={s.books}>
        {books.map((b, i) => (
          <Link className={s.item} key={b.id} href={`/shelf/books/${b.id}`} style={vars({ '--order': i })}>
            <BookCover id={b.id} title={b.title} author={b.author} color={b.color} />
            <div className={s.detail}>
              <span>{b.when}</span>
              {b.quoteCount ? '밑줄 ' + b.quoteCount + '곳' : '독서 기록'}
            </div>
          </Link>
        ))}
      </div>
      <h2>
        회고와 떠도는 생각들 <small>{journals.length}편</small>
      </h2>
      {series.filter(personalSeries).map((v) => (
        <Link className={s.collection} key={v.id} href={`/shelf/${v.id}`}>
          {v.data.title} {v.posts.length}편 모아 보기 ↗
        </Link>
      ))}
      <Records posts={journals} />
      {reviews.length > 0 && (
        <>
          <h2>
            보고 난 뒤 <small>{reviews.length}편</small>
          </h2>
          <Records posts={reviews} />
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
