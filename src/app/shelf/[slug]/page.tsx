import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import Volume from '../Volume';
import { personalSeries, seriesStatus } from '@/lib/shelf';
import PluckLine from '@/components/PluckLine';
import ViewTrigger from '@/components/ViewTrigger';
import { decodeSlug, getSeries, isNote, readingMinutes, type Post } from '@/lib/content';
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
  const x = getSeries().find((v) => v.id === decodeSlug(slug));
  return x ? { title: x.data.title, description: x.data.description } : {};
}

export default async function SeriesPage({ params }: Params) {
  const { slug } = await params;
  const allSeries = getSeries();
  const series = allSeries.find((v) => v.id === decodeSlug(slug));
  if (!series) notFound();
  const d = series.data;
  const notes = series.posts.filter(isNote);
  const published = series.posts.filter((p) => !isNote(p));
  const groups = [
    { key: 'posts', eyebrow: 'Posts', title: '블로그에 올린 글', hint: '누구에게 보여 줘도 좋게 다듬어 올린 글입니다.', items: published },
    { key: 'notes', eyebrow: 'Notes', title: '공부하며 적은 노트', hint: '스터디하며 혼자 정리해 둔 노트입니다. 블로그 글 목록에는 섞지 않았습니다.', items: notes },
  ].filter((g) => g.items.length > 0);
  const status = seriesStatus(series);
  const study = allSeries.filter((v) => v.data.kind === 'study');
  const intro = series.body.trim() ? (await renderMarkdown(series.body)).html : '';
  return (
    <div>
      <header className={clsx('wrap', s.book)}>
        <div className="dance-on-hover" data-reveal="">
          <Volume series={series} number={study.findIndex((v) => v.id === series.id) + 1} />
        </div>
        <div className={s.info}>
          <Link href={personalSeries(series) ? '/shelf/#records' : '/shelf/#dev'} className={clsx('eyebrow', s.back)} data-reveal="">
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

      {d.maps.length > 0 && (
        <section className={clsx('wrap', s.chapters)}>
          <p className="eyebrow">Maps</p>
          <h2 className={s.groupTitle}>그리며 정리한 컨셉맵</h2>
          <p className={clsx(s.groupHint, 'faint')}>개념이 서로 어떻게 이어지는지 직접 그려 보며 공부했습니다. 누르면 크게 펼쳐 볼 수 있습니다.</p>
          <div className={s.maps}>
            {d.maps.map((m, i) => (
              <ViewTrigger key={m.src} uid={`map-${series.id}-${i}`} view={{ type: 'image', src: m.src, alt: m.title }} href={m.href} eyebrow="컨셉맵" title={m.title} note={m.note}>
                <span className={s.mapCard}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.preview ?? m.src} alt="" loading="lazy" decoding="async" />
                  <span className={s.mapMeta}>
                    <span className={s.mapTitle}>{m.title}</span>
                    {m.note && <span className="faint">{m.note}</span>}
                  </span>
                </span>
              </ViewTrigger>
            ))}
          </div>
        </section>
      )}

      {series.posts.length === 0 && !(d.status === 'planned' && intro) ? (
        <section className={clsx('wrap', s.chapters)}>
          <p className="eyebrow">Contents</p>
          <PluckLine tone="play" />
          <p className={clsx(s.empty, 'hand')}>아직 첫 장을 쓰고 있습니다. 곧 이 자리에 차례가 생깁니다.</p>
        </section>
      ) : (
        groups.map((g) => (
          <section key={g.key} className={clsx('wrap', s.chapters, g.key === 'notes' && s.noteGroup)}>
            <p className="eyebrow">{g.eyebrow}</p>
            <h2 className={s.groupTitle}>
              {g.title} <span className={clsx(s.groupCount, 'mono')}>{g.items.length}</span>
            </h2>
            <p className={clsx(s.groupHint, 'faint')}>{g.hint}</p>
            <PluckLine tone="play" />
            <ChapterList posts={g.items} />
          </section>
        ))
      )}
    </div>
  );
}

function chapterNumber(post: Post, index: number) {
  const order = post.data.seriesOrder;
  const number = isNote(post) && Number.isInteger(order) ? order : index + 1;
  return String(number).padStart(2, '0');
}

function ChapterList({ posts }: { posts: Post[] }) {
  return (
    <ol>
      {posts.map((p, i) => (
        <li key={p.id} data-reveal="" style={vars({ '--d': i % 6 })}>
          <Link href={`/posts/${p.id}`} className={s.chapter}>
            <span className={clsx(s.chNum, 'mono')}>{chapterNumber(p, i)}</span>
            <span className={s.chTitle}>{p.data.title}</span>
            <span className={clsx(s.chMeta, 'faint')}>
              {formatDate(p.data.date, 'short')} / {readingMinutes(p.body)}분
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
