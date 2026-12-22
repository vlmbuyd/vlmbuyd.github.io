import HashTags from '@/components/HashTags';
import OwnerEdit from '@/components/OwnerEdit';
import { postPath, presetFromPost } from '@/lib/ownerEdit';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import BrandIcon from '@/components/BrandIcon';
import Thumbnail from '@/components/Thumbnail';
import SharedThumb from '@/components/SharedThumb';
import Planet, { planetFor } from '@/components/Planet';
import PluckLine from '@/components/PluckLine';
import PostCard from '@/components/PostCard';

import TocRail from '@/components/TocRail';
import ReadingDeck from '@/components/ReadingDeck';
import { readingDeck, relatedPosts } from '@/lib/related';
import SpoilerGate from '@/components/SpoilerGate';
import { CATEGORY_META, DEFAULT_OPEN_GRAPH, REVIEW_KIND_LABEL } from '@/data/site';
import { getPost, getPosts, getSeries, isNote, makeLinkResolver, postArt, readingMinutes, toSummary } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import { underlineImage } from '@/lib/handmark';
import { chapterNumber } from '@/lib/shelf';
import { vars } from '@/lib/css';
import { formatDate } from '@/lib/format';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import ReviewHead from './ReviewHead';
import s from './post.module.css';

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  return {
    title: post.data.title,
    description: post.data.description,
    openGraph: {
      ...DEFAULT_OPEN_GRAPH,
      type: 'article',
      images: post.data.photo ? [post.data.photo] : DEFAULT_OPEN_GRAPH.images,
    },
  };
}

export default async function PostPage({ params }: Params) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const { title, description, date, category, tags, review, spoiler, source, photo, velogThumbnail, logo } = post.data;
  const resolve = makeLinkResolver();
  const { html, headings } = await renderMarkdown(post.body, { resolveLink: (href) => resolve(href).href ?? href });
  const toc = headings.filter((h) => h.depth === 2 || h.depth === 3);
  const minutes = readingMinutes(post.body);
  // 머리 그림은 바깥 카드와 같은 그림으로 두고, velog 썸네일은 본문 첫머리로 옮깁니다.
  // 본문이 이미 그림으로 시작하면 두 장이 겹쳐 보이니 넣지 않습니다.
  // 우아한테크코스 회고에는 행성 친구가 제목 옆에 앉아 있습니다.
  const keywords = post.data.keywords.length ? post.data.keywords : post.data.keyword ? [post.data.keyword] : [];
  const woowa = tags.some((t) => /우아한테크코스|우테코/.test(t));
  const firstLine = post.body.split('\n').find((l) => l.trim()) ?? '';
  const opensWithImage = /^(>\s*)?(!\[|<img|<p[^>]*>\s*<img)/.test(firstLine.trim());
  // 머리에는 목록 카드와 같은 그림을 바탕 없이 둡니다. 사진은 목록에서도 사진을 쓰는 회고에만 붙입니다.
  const headPhoto = category === 'journal' || category === 'review' ? photo : undefined;
  const cover = velogThumbnail && !opensWithImage && velogThumbnail !== headPhoto ? velogThumbnail : undefined;

  const all = getPosts();
  const series = post.data.series ? getSeries().find((x) => x.id === post.data.series) : undefined;
  const note = isNote(post);
  const chapters = series?.posts.filter((p) => isNote(p) === note) ?? [];
  const seriesIndex = chapters.findIndex((p) => p.id === post.id);
  // 개인 노트는 시리즈 순서대로, 공개 글은 같은 분류의 날짜 순서대로 넘깁니다. 두 갈래는 서로 섞지 않습니다.
  const realm = all.filter((p) => isNote(p) === note);
  let newer, older;
  if (note && series) {
    newer = chapters[seriesIndex + 1];
    older = chapters[seriesIndex - 1];
  } else {
    const same = realm.filter((p) => p.data.category === category);
    const idx = same.findIndex((p) => p.id === post.id);
    newer = idx > 0 ? same[idx - 1] : undefined;
    older = idx < same.length - 1 ? same[idx + 1] : undefined;
  }
  // 오른쪽 읽을거리 카드: 시리즈 글이면 시리즈를, 아니면 골라 둔 비슷한 글을 놓습니다.
  // 감상평은 극장 화면 머리가 길어 옆 칸이 없으므로 카드도 두지 않습니다.
  const deck = category === 'review' ? undefined : readingDeck(post, all, series);
  // 글 끝의 이어서 읽기도 같은 비슷한 글을 먼저 씁니다. 시리즈 글은 시리즈 상자가 따로 있으니 예전처럼 태그와 종류로 고릅니다.
  const picks = deck?.kind === 'related' && !note ? relatedPosts(post, all) : [];
  const related = picks.length
    ? picks.slice(0, 2)
    : note
      ? []
      : realm.filter((p) => p.id !== post.id && (p.data.tags.some((t) => tags.includes(t)) || p.data.category === category)).slice(0, 2);
  // 감상평과 서평은 개발 글과 다른 머리(극장 화면과 관람권)를 쓰고, 옆 칸 없이 본문만 가운데에 둡니다.
  const isReview = category === 'review';
  const back = category === 'review'
    ? review?.kind === 'book'
      ? { href: '/shelf/#records', label: '서평' }
      : { href: '/shelf/#reviews', label: '감상평' }
    : note && series
      ? { href: `/shelf/${series.id}`, label: `학습 노트 / ${series.data.title}` }
      : { href: `/posts?c=${category}`, label: CATEGORY_META[category].label };

  return (
    <>
      <OwnerEdit edit={postPath(post)} write={presetFromPost(post)} />
      <article data-article="">
        {isReview ? (
          <ReviewHead post={post} back={back} />
        ) : (
          <>
            <header className={clsx('wrap', s.head)}>
              <div>
                <div className={s.kicker}>
                  <Link href={back.href} className={clsx('eyebrow', s.back)} data-reveal="">
                    {back.label}
                  </Link>
                  {woowa && <Planet id={planetFor(post.id)} width={88} ink="var(--text)" fill="var(--accent)" sketch className={s.planet} />}
                </div>
                <h1 className={s.title} data-reveal="">
                  {title}
                </h1>
                {description && (
                  <p className={clsx(s.desc, 'muted')} data-reveal="">
                    {description}
                  </p>
                )}
                {category === 'study' && (
                  <p className={clsx(s.noteTag, 'hand')} data-reveal="">
                    공부하다 끄적인 것들
                  </p>
                )}
                {keywords.length > 0 && (
                  <div className={s.keyword} data-reveal="">
                    <HashTags tags={keywords} label="키워드" />
                  </div>
                )}
              </div>
              <SharedThumb id={post.id}>
              <div className={clsx(s.art, !headPhoto && s.bareArt, 'boil-on-hover')} data-reveal="">
                {headPhoto ? (
                  <figure className={s.photo} style={journalPhotoStyle(headPhoto)}>
                    <span className={s.tape} aria-hidden="true" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={headPhoto} alt="" />
                  </figure>
                ) : (
                  <Thumbnail art={postArt(post)} logo={logo} shape="wide" bare />
                )}
              </div>
              </SharedThumb>
            </header>

            <div className="wrap">
              <PluckLine tone="quiet" />
            </div>
          </>
        )}

        <div className={clsx('wrap', s.body, isReview && s.solo)}>
          {!isReview && (
            <aside className={s.meta}>
              <dl>
                <div>
                  <dt>날짜</dt>
                  <dd>
                    <time dateTime={date.toISOString()}>{formatDate(date)}</time>
                  </dd>
                </div>
                <div>
                  <dt>읽는 시간</dt>
                  <dd>{minutes}분</dd>
                </div>
                {review && (
                  <div>
                    <dt>{REVIEW_KIND_LABEL[review.kind]}</dt>
                    <dd>
                      {review.title}
                      {review.rating != null && <span className={s.stars}> {'★'.repeat(Math.round(review.rating))}</span>}
                    </dd>
                  </div>
                )}
                {series && (
                  <div className={clsx(deck?.kind === 'series' && s.seriesRow)}>
                    <dt>시리즈</dt>
                    <dd>
                      <Link className="link-line" href={`/shelf/${series.id}`}>
                        {series.data.title}
                      </Link>{' '}
                      <span className="faint">
                        {note ? `노트 ${chapterNumber(post, seriesIndex)}` : `${seriesIndex + 1} / ${chapters.length}`}
                      </span>
                    </dd>
                  </div>
                )}
              </dl>
              {tags.length > 0 && (
                <HashTags tags={tags} size="sm" className={s.tags} />
              )}
              <span hidden data-visitors="post" />
            </aside>
          )}

          <div className={clsx(s.main, 'pencil-emphasis')} style={vars({ '--underline': underlineImage(post.id) })}>
            {cover && (
              <figure className={s.cover}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cover} alt={title + ' 대표 이미지'} />
              </figure>
            )}
            {spoiler ? <SpoilerGate html={html} /> : <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />}

            <span data-read-end={post.id} aria-hidden="true" />
            {isReview && <span hidden data-visitors="post" />}
            {source && (
              <a className={s.source} href={source} target="_blank" rel="noopener" aria-label="velog에서 원문 읽기 (새 창)" data-ph="velog_original" data-ph-post={post.id}>
                <BrandIcon id="velog" size={21} />
                <span>velog에서 원문 읽기</span>
                <span aria-hidden="true" className="arrow">↗</span>
              </a>
            )}

            {series && chapters.length > 1 && (
              <nav className={s.seriesBox} aria-labelledby="series-heading">
                <p className="eyebrow" id="series-heading">같은 시리즈의 다른 글</p>
                <p className={s.seriesTitle}>{series.data.title}</p>
                <ol>
                  {chapters.map((p, i) => (
                    <li key={p.id} className={clsx(p.id === post.id && s.current)}>
                      <span className={clsx('mono', s.num)}>{chapterNumber(p, i)}</span>
                      {p.id === post.id ? (
                        <span>{p.data.title}</span>
                      ) : (
                        <Link className="link-line" href={`/posts/${p.id}`}>
                          {p.data.title}
                        </Link>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            <nav className={s.pager} aria-label="이전 글과 다음 글">
              {older ? (
                <Link href={`/posts/${older.id}`} className={s.pagerLink}>
                  <span className="faint">{note ? '← 앞 장' : '← 이전 글'}</span>
                  <span className={s.pagerTitle}>{older.data.title}</span>
                </Link>
              ) : (
                <span />
              )}
              {newer && (
                <Link href={`/posts/${newer.id}`} className={clsx(s.pagerLink, s.next)}>
                  <span className="faint">{note ? '다음 장 →' : '다음 글 →'}</span>
                  <span className={s.pagerTitle}>{newer.data.title}</span>
                </Link>
              )}
            </nav>
          </div>

          {deck && <ReadingDeck key={post.id} deck={deck} className={s.deck} />}
        </div>
        <TocRail headings={toc} />
      </article>

      {related.length > 0 && (
        <section className={clsx('wrap', s.related)}>
          <p className="eyebrow">이어서 읽기</p>
          <div className={s.relatedGrid}>
            {related.map((p, i) => (
              <PostCard key={p.id} post={toSummary(p)} index={i} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
