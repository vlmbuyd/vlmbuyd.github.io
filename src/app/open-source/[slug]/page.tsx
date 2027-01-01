/**
 * 오픈소스 기여 분석 글(content/open-source). 첫 화면 걸어온 길의 오픈소스 기여에서 들어옵니다.
 * 글 상세 페이지와 같은 틀(post.module.css)을 쓰고, 글 목록과 최근 글에는 올리지 않습니다.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import PluckLine from '@/components/PluckLine';
import Thumbnail from '@/components/Thumbnail';
import TocRail from '@/components/TocRail';
import { DEFAULT_OPEN_GRAPH, sharePreview } from '@/data/site';
import { artFor, getOpenSource, makeLinkResolver, OPEN_SOURCE_STATUS, readingMinutes } from '@/lib/content';
import { vars } from '@/lib/css';
import { formatDate } from '@/lib/format';
import { underlineImage } from '@/lib/handmark';
import { renderMarkdown } from '@/lib/markdown';
import s from '../../posts/[slug]/post.module.css';

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getOpenSource().map((o) => ({ slug: o.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const entry = getOpenSource().find((o) => o.id === slug);
  if (!entry) return {};
  const { project, title, description, status } = entry.data;
  const pageTitle = `${project} ${title}`;
  return {
    title: pageTitle,
    description,
    ...sharePreview(pageTitle, { ...DEFAULT_OPEN_GRAPH, type: 'article' }),
    // 올리기 전에 검토하는 글은 주소를 아는 사람만 보도록 검색에서 뺍니다.
    ...(status === 'review' && { robots: { index: false } }),
  };
}

export default async function OpenSourcePage({ params }: Params) {
  const { slug } = await params;
  const entry = getOpenSource().find((o) => o.id === slug);
  if (!entry) notFound();
  const { project, title, description, date, status, pr, motif, color } = entry.data;
  const resolve = makeLinkResolver();
  const { html, headings } = await renderMarkdown(entry.body, { breaks: true, resolveLink: (href) => resolve(href).href ?? href });

  return (
    <>
      <article data-article="">
        <header className={clsx('wrap', s.head)}>
          <div>
            <div className={s.kicker}>
              <Link href="/#path" className={clsx('eyebrow', s.back)} data-reveal="">
                오픈소스 기여 / {project}
              </Link>
            </div>
            <h1 className={s.title} data-reveal="">
              {title}
            </h1>
            <p className={clsx(s.desc, 'muted')} data-reveal="">
              {description}
            </p>
          </div>
          <div className={clsx(s.art, s.bareArt, 'boil-on-hover')} data-reveal="">
            <Thumbnail art={artFor({ seed: entry.id, kind: 'article', motif, color })} shape="wide" bare />
          </div>
        </header>

        <div className="wrap">
          <PluckLine tone="quiet" />
        </div>

        <div className={clsx('wrap', s.body)}>
          <aside className={s.meta}>
            <dl>
              <div>
                <dt>상태</dt>
                <dd>{pr ? <a href={pr} target="_blank" rel="noopener">{OPEN_SOURCE_STATUS[status]} ↗</a> : OPEN_SOURCE_STATUS[status]}</dd>
              </div>
              <div>
                <dt>날짜</dt>
                <dd>
                  <time dateTime={date.toISOString()}>{formatDate(date)}</time>
                </dd>
              </div>
              <div>
                <dt>읽는 시간</dt>
                <dd>{readingMinutes(entry.body)}분</dd>
              </div>
            </dl>
          </aside>
          <div className={clsx(s.main, 'pencil-emphasis')} style={vars({ '--underline': underlineImage(entry.id) })}>
            <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        </div>
      </article>
      <TocRail headings={headings.filter((h) => h.depth === 2)} />
    </>
  );
}
