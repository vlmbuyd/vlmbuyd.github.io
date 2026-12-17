/** 글 카드. 주제에 맞춘 연필 그림 썸네일을 씁니다. */
import Link from 'next/link';
import Thumbnail from './Thumbnail';
import { formatDate } from '@/lib/format';
import { vars } from '@/lib/css';
import type { PostSummary } from '@/lib/content';
import s from './PostCard.module.css';

export default function PostCard({ post, index = 0, showDescription = true }: { post: PostSummary; index?: number; showDescription?: boolean }) {
  return (
    <Link href={`/posts/${post.id}`} className={`${s.card} dance-on-hover`} data-reveal="" style={vars({ '--d': index % 4 })}>
      <Thumbnail art={post.art} logo={post.logo} />
      <div className={s.body}>
        {post.review && (
          <p className={s.reviewOf}>
            {post.review.title}
            {post.review.rating != null && <span className={s.stars}>{'★'.repeat(Math.round(post.review.rating))}</span>}
          </p>
        )}
        <h3 className={s.title}>{post.title}</h3>
        {showDescription && post.description && <p className={s.desc}>{post.description}</p>}
      </div>
      <div className={s.meta}>
        <ul className={s.tags} aria-label="태그">
          {post.tags.slice(0, 3).map((tag) => (
            <li key={tag}>#{tag}</li>
          ))}
        </ul>
        <time dateTime={post.date}>{formatDate(new Date(post.date), 'short')}</time>
      </div>
    </Link>
  );
}
