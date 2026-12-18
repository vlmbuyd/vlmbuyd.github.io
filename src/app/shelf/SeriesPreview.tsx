import Link from 'next/link';
import type { Series } from '@/lib/content';
import { chapterNumber } from '@/lib/shelf';
import { newestFirst } from './entries';
import Volume from './Volume';
import s from './library.module.css';

const PREVIEW_CHAPTERS = 3;

export default function SeriesPreview({ series }: { series: Series }) {
  const { id, data, posts } = series;
  const href = `/shelf/${id}`;
  const recent = newestFirst(posts).slice(0, PREVIEW_CHAPTERS);

  return (
    <article>
      <Link className={s.item} href={href} aria-label={`${data.title} 시리즈 전체 보기`}>
        <Volume series={series} />
      </Link>
      <div>
        <h3>
          <Link href={href}>
            <span>{data.title}</span>
            <small>
              {posts.length}편{posts.length > PREVIEW_CHAPTERS && ' 모두 보기'} <span aria-hidden="true">↗</span>
            </small>
          </Link>
        </h3>
        <ol aria-label={`${data.title} 최근 글`}>
          {recent.map((post) => (
            <li key={post.id}>
              <Link href={`/posts/${post.id}`}>
                <span className={s.episode}>
                  {chapterNumber(post, posts.indexOf(post))}<span className="sr-only">편 </span>
                </span>
                <span className={s.episodeTitle}>{post.data.title}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
