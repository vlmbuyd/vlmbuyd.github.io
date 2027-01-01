import copy from '@/data/page-copy.json';
import { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from '@/components/Doodle';
import CosmosBackdrop from '@/components/CosmosBackdrop';
import FilmNight from '@/components/FilmNight';
import BookCover from '@/components/BookCover';
import { getBooks, type Book } from '@/lib/books';
import { readAt, readWhen } from '@/lib/bookStatus';
import { getPosts, getSeries } from '@/lib/content';
import { shadedPassages } from '@/lib/passages';
import { readingInsights } from '@/lib/reading';
import { newestStudyFirst, personalSeries, recentFirst, seriesStatus, SHELF_PREVIEW, volumeNumber } from '@/lib/shelf';
import { vars } from '@/lib/css';
import Shelves from './Shelves';
import AllBooks, { type Volume as ShelfVolume } from './AllBooks';
import HangingSpider from './HangingSpider';
import IntroPeek from './IntroPeek';
import RubberVisit from './RubberVisit';
import ShelfHead from './ShelfHead';
import SisyphusArt from './SisyphusArt';
import type { Passage } from './Passages';
import ReviewCards from './ReviewCards';
import Volume from './Volume';
import SeriesPreview from './SeriesPreview';
import head from './head.module.css';
import s from './library.module.css';

export const metadata: Metadata = {
  title: '서재',
  description: '주제를 정해 공부한 노트와 여러 편에 나눠 쓴 시리즈, 서평과 감상평, 지나온 날의 기록을 모았습니다.',
};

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
      <ShelfHead what="Things" className={head.dev}>
        <p data-page-field="소개">{lineBreaks(copy['/shelf']['소개'])}</p>
        <CosmosBackdrop scene="shelf" />
      </ShelfHead>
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

  // 머리말은 서평의 끈(IntroDrop)과 감상평의 관람권(IntroPeek)에 같은 글로 담습니다.
  const intro = ([1, 2, 3, 4] as const).map((n) => (
    <p key={n} data-page-field={`서평과 감상평 ${n}`}>{lineBreaks(copy['/shelf'][`서평과 감상평 ${n}`])}</p>
  ));
  const filmArt = (
    <span className={head.film}>
      {/* 보내 준 문장 그림과 머리띠 사진의 윤곽을 따라 블로그 낙서 결(분필 같은 연필 선, 거친 칠)로 다시 그린 그림.
          활동, 프로젝트 머리 그림처럼 늘 천천히 떠다니며 선이 꿈틀거리고, 마우스를 올리면 더 살아납니다. */}
      <span className={s.artPair} aria-hidden="true">
        <img className={s.band} src="/photos/review-headband.webp" alt="" width={520} height={188} loading="lazy" decoding="async" />
        <img className={s.emblem} src="/photos/review-wings.webp" alt="" width={260} height={334} loading="lazy" decoding="async" />
      </span>
      <FilmNight />
    </span>
  );

  // 책장: 다 읽은 책은 다 읽은 때, 아닌 책은 펼친 때로 늦은 것부터 꽂습니다. 책 감상 글도 한 권으로 함께 꽂습니다.
  const volumes: ShelfVolume[] = [
    ...books.map((b) => ({ at: readAt(b), id: b.id, href: `/shelf/books/${b.id}`, title: b.title, status: b.status, year: readAt(b).slice(0, 4), when: readWhen(b), kind: b.categories[0], cover: <BookCover id={b.id} title={b.coverTitle} author={b.author} color={b.color} /> })),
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
      b.blocks.flatMap((block, i) =>
        block.type === 'heading' ? [] : shadedPassages(block.paras.join('\n\n'), true).map(({ text, mark }) => ({ text, title: b.title, author: b.author, href: `/shelf/books/${b.id}#shade-${i}-${mark}`, page: block.type === 'quote' ? block.page.replace(/p/g, '') : undefined })),
      ),
    ),
    ...bookReviews.flatMap((p) => shadedPassages(p.body).map(({ text, mark }) => ({ text, title: p.data.review!.title, href: `/posts/${p.id}#shade-${mark}` }))),
  ];
  const insights = readingInsights(books);

  const records = (
    <AllBooks
      volumes={volumes}
      insights={insights}
      passages={passages}
      intro={intro}
      art={<span className="dance-on-hover" data-draw="" data-reveal="" aria-hidden="true"><SisyphusArt /></span>}
    />
  );

  const reviewsPanel = (
    <>
      <HangingSpider />
      <IntroPeek kind="ticket" label="감상평 소개" what="Scenes" lead={intro[0]} art={filmArt}>
        {intro.slice(1)}
      </IntroPeek>
      <h2 className="sr-only">감상평 {screenReviews.length}편</h2>
      {screenReviews.length ? (
        <RubberVisit>
          <ReviewCards posts={[...screenReviews].sort((a, b) => b.data.date.getTime() - a.data.date.getTime())} />
        </RubberVisit>
      ) : (
        <div className={s.emptyReviews}>
          <Doodle name="clapper" ink="var(--text)" paper="var(--surface-2)" />
          <p data-page-field="감상평이 없을 때">{lineBreaks(copy['/shelf']['감상평이 없을 때'])}</p>
        </div>
      )}
    </>
  );

  return (
    <Shelves dev={dev} records={records} reviews={reviewsPanel} />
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
