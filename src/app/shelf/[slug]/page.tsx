import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import Thumbnail from '@/components/Thumbnail';
import PluckLine from '@/components/PluckLine';
import { artFor, getSeries, readingMinutes } from '@/lib/content';
import { formatDate } from '@/lib/format';
import { renderMarkdown } from '@/lib/markdown';
import { vars } from '@/lib/css';
import s from '../shelf.module.css';

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getSeries().map((x) => ({ slug: x.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const x = getSeries().find((v) => v.id === slug);
  return x ? { title: x.data.title, description: x.data.description } : {};
}

export default async function SeriesPage({ params }: Params) {
  const { slug } = await params;
  const series = getSeries().find((v) => v.id === slug);
  if (!series) notFound();
  const d = series.data;
  const art = artFor({ seed: series.id, kind: d.kind === 'study' ? 'study' : 'article', motif: d.motif, color: d.color });
  const status = d.status === 'done' ? '완결' : d.status === 'planned' ? '준비 중' : '쓰는 중';
  const intro = series.body.trim() ? (await renderMarkdown(series.body)).html : '';
  return (
    <div>
      <header className={clsx('wrap', s.book)}>
        <div className="dance-on-hover" data-reveal="">
          <Thumbnail art={art} shape="cover" />
        </div>
        <div className={s.info}>
          <Link href="/shelf" className={clsx('eyebrow', s.back)} data-reveal="">
            ← Library
          </Link>
          <h1 className={s.title} data-reveal="" style={vars({ '--d': 1 })}>
            {d.title}
          </h1>
          <p className={clsx(s.desc, 'muted')} data-reveal="" style={vars({ '--d': 2 })}>
            {d.description}
          </p>
          <p className={clsx(s.meta, 'mono')} data-reveal="" style={vars({ '--d': 3 })}>
            {status} / {series.posts.length}편
          </p>
          {intro && <div className={clsx('prose', s.intro)} data-reveal="" dangerouslySetInnerHTML={{ __html: intro }} />}
        </div>
      </header>

      <section className={clsx('wrap', s.chapters)}>
        <p className="eyebrow">Contents</p>
        <PluckLine tone="play" />
        {series.posts.length === 0 ? (
          <p className={clsx(s.empty, 'hand')}>아직 첫 장을 쓰고 있습니다. 곧 이 자리에 차례가 생깁니다.</p>
        ) : (
          <ol>
            {series.posts.map((p, i) => (
              <li key={p.id} data-reveal="" style={vars({ '--d': i % 6 })}>
                <Link href={`/posts/${p.id}`} className={s.chapter}>
                  <span className={clsx(s.chNum, 'mono')}>{String(i + 1).padStart(2, '0')}</span>
                  <span className={s.chTitle}>{p.data.title}</span>
                  <span className={clsx(s.chMeta, 'faint')}>
                    {formatDate(p.data.date, 'short')} / {readingMinutes(p.body)}분
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
