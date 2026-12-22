/** 글 카드. 주제에 맞춘 연필 그림 썸네일을 씁니다. */
import { journalPhotoStyle } from '@/lib/journalPhoto';
import Link from 'next/link';
import Thumbnail from './Thumbnail';
import SharedThumb from './SharedThumb';
import HashTags from './HashTags';
import { formatDate } from '@/lib/format';
import { vars } from '@/lib/css';
import { mainTags } from '@/lib/cardTags';
import { cardSky } from '@/lib/cosmos';
import type { PostSummary } from '@/lib/content';
import s from './PostCard.module.css';

export default function PostCard({ post, index = 0, showDescription = true }: { post: PostSummary; index?: number; showDescription?: boolean }) {
  const sky = cardSky(post.id);
  return (
    <Link
      href={`/posts/${post.id}`}
      className={`${s.card} dance-on-hover`}
      data-reveal=""
      data-card=""
      data-sky={sky.kind}
      style={vars({ '--d': index % 4, ...sky.style })}
    >
      <SharedThumb id={post.id}>
        {(post.category === 'journal' || post.category === 'review') && post.photo ? (
          <div className={s.print} data-card-part="art">
            <img src={post.photo} style={journalPhotoStyle(post.photo)} alt="" loading="lazy" decoding="async" />
          </div>
        ) : (
          <Thumbnail art={post.art} logo={post.logo} />
        )}
      </SharedThumb>
      <div className={s.body} data-card-part="text">
        {post.review && (
          <p className={s.reviewOf}>
            {post.review.title}
            {post.review.rating != null && <span className={s.stars}>{'★'.repeat(Math.round(post.review.rating))}</span>}
          </p>
        )}
        {post.episode && <p className={s.episode}>{post.episode}</p>}
        <h3 className={s.title}>{post.category === 'journal' ? post.title.replace(/^\[[^\]]+\]\s*/, '') : post.title}</h3>
        {showDescription && post.description && <p className={s.desc}>{post.description}</p>}
      </div>
      <div className={s.meta}>
        <HashTags tags={mainTags(post.tags)} size="sm" className={s.tags} />
        <time dateTime={post.date}>{formatDate(new Date(post.date), 'short')}</time>
      </div>
    </Link>
  );
}
