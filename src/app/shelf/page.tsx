import copy from '@/data/page-copy.json';
import { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from '@/components/Doodle';
import FilmNight from '@/components/FilmNight';
import BookCover from '@/components/BookCover';
import { getBooks, type Book } from '@/lib/books';
import { getPosts, getSeries } from '@/lib/content';
import { shadedPassages } from '@/lib/passages';
import { readingInsights } from '@/lib/reading';
import { newestStudyFirst, personalSeries, recentFirst, seriesStatus, SHELF_PREVIEW, volumeNumber } from '@/lib/shelf';
import { vars } from '@/lib/css';
import Shelves from './Shelves';
import AllBooks, { type Volume as ShelfVolume } from './AllBooks';
import BookList from './BookList';
import HangingSpider from './HangingSpider';
import IntroNote from './IntroNote';
import ShelfIntro from './ShelfIntro';
import SisyphusArt from './SisyphusArt';
import ReadingBook from './ReadingBook';
import type { Passage } from './Passages';
import JournalRail, { type RailEntry } from './JournalRail';
import ReviewCards from './ReviewCards';
import Volume from './Volume';
import { journalEntry } from './entries';
import SeriesPreview from './SeriesPreview';
import s from './library.module.css';

export const metadata: Metadata = {
  title: '서재',
  description: '주제를 정해 공부한 노트와 여러 편에 나눠 쓴 시리즈, 서평과 감상평, 지나온 날의 기록을 모았습니다.',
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
          학습 노트 <small>{study.length}권</small>
        </h2>
        <p data-page-field="학습 노트">{lineBreaks(copy['/shelf']['학습 노트'])}</p>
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
          <p data-page-field="시리즈">{lineBreaks(copy['/shelf']['시리즈'])}</p>
        </div>
      )}
      <div className={s.series}>
        {recentFirst(writing)
          .slice(0, SHELF_PREVIEW)
          .map((v) => <SeriesPreview key={v.id} series={v} />)}
      </div>
      {writing.length > SHELF_PREVIEW && <ShelfMore href="/shelf/series/" rest={writing.length - SHELF_PREVIEW} unit="개" />}
    </>
  );

  const rails = new Map(books.map((b) => [b.id, bookEntry(b)]));
  const bookRail = (status: Book['status']) => [
    <JournalRail key={status} kind="book" noun="책" track="book_open" entries={books.filter((b) => b.status === status).map((b) => rails.get(b.id)!)} />,
  ];

  const introLines = (
    <>
      <p data-page-field="서평과 감상평 1">{lineBreaks(copy['/shelf']['서평과 감상평 1'])}</p>
      <p data-page-field="서평과 감상평 2">{lineBreaks(copy['/shelf']['서평과 감상평 2'])}</p>
      <p data-page-field="서평과 감상평 3">{lineBreaks(copy['/shelf']['서평과 감상평 3'])}</p>
      <p data-page-field="서평과 감상평 4">{lineBreaks(copy['/shelf']['서평과 감상평 4'])}</p>
    </>
  );
  // 서평 곁에는 돌을 밀어 올리는 시지프스, 감상평 곁에는 뒤돌아 앉아 영화를 보는 사람. 자유의 날개 문장과 나뭇잎 머리띠는 감상평 제목 곁에 작은 스티커로 붙입니다.
  // 카드 칸이 아니라 제목 줄에 두어, 감상평이 몇 편이 되어도 자리가 바뀌지 않습니다.
  // 감상평 탭의 스파이더맨(HangingSpider)은 이 그림들을 피해 빈자리에만 매달립니다.
  const recordsIntro = (
    <IntroNote label="서평 소개" seed="records" doing="read" art={<SisyphusArt />}>
      {introLines}
    </IntroNote>
  );
  const introAgain = [1, 2, 3, 4].map((n) => <p key={n}>{lineBreaks(copy['/shelf'][`서평과 감상평 ${n}` as '서평과 감상평 1'])}</p>);
  const stickers = (
    <span className={s.artPair} aria-hidden="true">
      {/* 보내 준 문장 그림과 머리띠 사진의 윤곽을 따라 블로그 낙서 결(분필 같은 연필 선, 거친 칠)로 다시 그린 그림.
          활동, 프로젝트 머리 그림처럼 늘 천천히 떠다니며 선이 꿈틀거리고, 마우스를 올리면 더 살아납니다. */}
      <img className={s.band} src="/photos/review-headband.webp" alt="" width={520} height={188} loading="lazy" decoding="async" />
      <img className={s.emblem} src="/photos/review-wings.webp" alt="" width={260} height={334} loading="lazy" decoding="async" />
    </span>
  );

  const reviewsIntro = (
    <IntroNote label="감상평 소개" seed="reviews" scene={<FilmNight />} artInside art={stickers}>
      {introLines}
    </IntroNote>
  );

  // 전체 보기: 다 읽은 책은 다 읽은 때, 읽는 중인 책은 읽기 시작한 때로 늦은 것부터 꽂습니다. 책 감상 글도 한 권으로 함께 꽂습니다.
  const at = (b: Book) => (b.status === 'reading' ? b.started : b.finished) ?? b.when.replace('.', '-');
  const volumes: ShelfVolume[] = [
    ...books.map((b) => {
      const when = b.status === 'reading' && b.started ? b.started.slice(0, 7).replace('-', '.') + '부터' : b.when;
      return { at: at(b), id: b.id, href: `/shelf/books/${b.id}`, title: b.title, status: b.status, year: at(b).slice(0, 4), when, cover: rails.get(b.id)!.picture };
    }),
    ...bookReviews.map((p) => {
      const day = p.data.date.toISOString().slice(0, 10);
      const title = p.data.review!.title;
      const cover = <BookCover id={p.id} title={title} color={p.data.color ?? 'oat'} />;
      return { at: day, id: p.id, href: `/posts/${p.id}`, title, status: 'finished' as const, year: day.slice(0, 4), when: day.slice(0, 7).replace('-', '.'), cover };
    }),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map(({ at: _, ...v }) => v);
  const passages: Passage[] = [
    ...books.flatMap((b) =>
      b.blocks.flatMap((block) =>
        block.type === 'heading' ? [] : shadedPassages(block.paras.join('\n\n')).map((text) => ({ text, title: b.title, author: b.author, href: `/shelf/books/${b.id}`, page: block.type === 'quote' ? block.page.replace(/p/g, '') : undefined })),
      ),
    ),
    ...bookReviews.flatMap((p) => shadedPassages(p.body).map((text) => ({ text, title: p.data.review!.title, href: `/posts/${p.id}` }))),
  ];
  const insights = readingInsights(books.map((b) => ({ id: b.id, title: b.coverTitle, author: b.author, status: b.status, year: at(b).slice(0, 4), stars: b.stars, categories: b.categories })));

  const front = (
    <>
      {recordsIntro}
      <BookList finished={bookRail('finished')} reading={bookRail('reading')} counts={{ finished: books.filter((b) => b.status === 'finished').length, reading: books.filter((b) => b.status === 'reading').length }} />
      {bookReviews.length > 0 && <JournalRail noun="서평" entries={bookReviews.map(journalEntry)} />}
    </>
  );
  const records = <ReadingBook front={front} all={<AllBooks volumes={volumes} insights={insights} passages={passages} intro={introAgain} />} />;

  const reviewsPanel = (
    <>
      <HangingSpider />
      {reviewsIntro}
      {screenReviews.length ? (
        <>
          <div className={clsx(s.shelfHead, s.reviewHead)}>
            <h2>
              감상평 <small>{screenReviews.length}편</small>
            </h2>
          </div>
          <ReviewCards posts={[...screenReviews].sort((a, b) => b.data.date.getTime() - a.data.date.getTime())} />
        </>
      ) : (
        <div className={s.emptyReviews}>
          <Doodle name="clapper" ink="var(--text)" paper="var(--surface-2)" />
          <p data-page-field="감상평이 없을 때">{lineBreaks(copy['/shelf']['감상평이 없을 때'])}</p>
        </div>
      )}
    </>
  );

  return (
    <div className="wrap">
      <ShelfIntro editable />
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
