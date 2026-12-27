import HashTags from '@/components/HashTags';
import OwnerEdit from '@/components/OwnerEdit';
import { postPath, presetFromPost } from '@/lib/ownerEdit';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { preload } from 'react-dom';
import clsx from 'clsx';
import BrandIcon from '@/components/BrandIcon';
import Thumbnail from '@/components/Thumbnail';
import SharedThumb from '@/components/SharedThumb';
import Planet, { planetFor } from '@/components/Planet';
import PluckLine from '@/components/PluckLine';
import PostCard from '@/components/PostCard';
import PostVideo from '@/components/PostVideo';

import TocRail from '@/components/TocRail';
import NextRead from '@/components/NextRead';
import PencilUnderline from '@/components/PencilUnderline';
import SeriesPeek from '@/components/SeriesPeek';
import { nextReads, seriesReads } from '@/lib/related';
import SpoilerGate from '@/components/SpoilerGate';
import { CATEGORY_META, DEFAULT_OPEN_GRAPH, REVIEW_KIND_LABEL } from '@/data/site';
import { getPost, getPosts, getSeries, isNote, makeLinkResolver, postArt, readingMinutes, toSummary } from '@/lib/content';
import { photoSize, renderMarkdown } from '@/lib/markdown';
import { shadeAnchors } from '@/lib/passages';
import { underlineImage } from '@/lib/handmark';
import { deckOf, previewSlide } from '@/lib/slides';
import SlidesPeek from '@/components/SlidesPeek';
import { chapterNumber, sharedChapter } from '@/lib/shelf';
import { POST_VIDEOS } from '@/data/post-videos';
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

/**
 * 첫머리 그림은 loading="lazy" 로 두고 미리 받기만 부탁합니다.
 * React 는 화면을 옮길 때 lazy 가 아닌 그림을 다 받을 때까지 새 화면을 붙잡아 두므로, 글자가 그림을 기다리지 않게 하려는 것입니다.
 */
const preloadHead = (src?: string) => src?.startsWith('/') && preload(src, { as: 'image', fetchPriority: 'high' });

export default async function PostPage({ params }: Params) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const { title, description, date, category, tags, review, spoiler, source, photo, velogThumbnail, logo } = post.data;
  const resolve = makeLinkResolver();
  // 벨로그처럼 문단 안의 한 줄 개행도 줄바꿈으로 보여 줍니다. 글쓴이가 엔터 한 번으로 나눈 줄이 한 줄로 붙지 않게 하려는 것입니다.
  const { html: drawn, headings } = await renderMarkdown(post.body, { breaks: true, parts: isNote(post), resolveLink: (href) => resolve(href).href ?? href });
  // 발표 영상이 있는 글은 맨 위 사진을 그 자리에서 재생되는 영상의 표지로 씁니다(PostVideo).
  const video = POST_VIDEOS[post.id];
  const body = shadeAnchors()(drawn);
  const html = video ? body.replace(/<img [^>]*>/, (img) => `<div class="talk post-video" data-post-video>${img}</div>`) : body;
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

  preloadHead(headPhoto ?? cover);

  const all = getPosts();
  const shelf = getSeries();
  const series = post.data.series ? shelf.find((x) => x.id === post.data.series) : undefined;
  const note = isNote(post);
  const deck = note ? deckOf(post) : undefined;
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
  // 책의 한 장을 노트 여럿으로 나눴으면 "앞 장" 대신 같은 장의 노트라고 적습니다.
  const beside = (p: typeof post, side: string) => {
    const same = series && sharedChapter(series, post, p);
    return same ? `같은 ${same}의 ${side} 노트` : `${side} 장`;
  };
  // 끝까지 읽으면 왼쪽 아래에 뜨는 추천: 이어서 읽으면 정말 좋은 글을 골라 둔 글에만 있습니다(src/data/related.ts).
  const next = nextReads(post, all, shelf);
  // 추천이 뜨지 않는 글에만 예전처럼 글 끝에 이어서 읽기 카드를 둡니다. 같은 추천을 두 번 보여 주지 않습니다.
  const related = next || note || chapters.length > 1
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
                    <img src={headPhoto} {...photoSize(headPhoto)} alt="" loading="lazy" decoding="async" />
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
                  <div>
                    <dt>시리즈</dt>
                    <dd>
                      <SeriesPeek
                        key={post.id}
                        id={series.id}
                        title={series.data.title}
                        place={note ? `노트 ${chapterNumber(post, seriesIndex)}` : `${seriesIndex + 1} / ${chapters.length}`}
                        reading={post.id}
                        items={seriesReads(series, chapters, note)}
                      />
                    </dd>
                  </div>
                )}
                {deck && (
                  <div>
                    <dt>발표</dt>
                    <dd>
                      <SlidesPeek id={deck.id} slides={await Promise.all(deck.slides.map(previewSlide))} />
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
                <img src={cover} {...photoSize(cover)} alt={title + ' 대표 이미지'} loading="lazy" decoding="async" />
              </figure>
            )}
            {spoiler ? <SpoilerGate html={html} /> : <div className={clsx('prose', note && 'study-parts')} dangerouslySetInnerHTML={{ __html: html }} />}
            {video && <PostVideo {...video} />}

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
                        <Link href={`/posts/${p.id}`}>
                          <PencilUnderline seed={p.id}>{p.data.title}</PencilUnderline>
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
                  <span className="faint">{note ? `← ${beside(older, '앞')}` : '← 이전 글'}</span>
                  <span className={s.pagerTitle}>{older.data.title}</span>
                </Link>
              ) : (
                <span />
              )}
              {newer && (
                <Link href={`/posts/${newer.id}`} className={clsx(s.pagerLink, s.next)}>
                  <span className="faint">{note ? `${beside(newer, '다음')} →` : '다음 글 →'}</span>
                  <span className={s.pagerTitle}>{newer.data.title}</span>
                </Link>
              )}
            </nav>
          </div>

        </div>
        <TocRail headings={toc} />
      </article>
      {next && <NextRead key={post.id} reads={next} />}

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
