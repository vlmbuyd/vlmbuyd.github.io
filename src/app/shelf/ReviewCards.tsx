import Link from 'next/link';
import clsx from 'clsx';
import Thumbnail from '@/components/Thumbnail';
import { postArt, type Post } from '@/lib/content';
import { formatDate } from '@/lib/format';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import { vars } from '@/lib/css';
import WorkCharm from './WorkCharm';
import s from './ReviewCards.module.css';

const KIND: Record<string, string> = { movie: '영화', anime: '애니메이션', drama: '드라마', book: '책', etc: '작품' };

/** 연필로 그은 밑줄. 마우스를 올리면 작품 이름 아래로 그려집니다. */
const UNDERLINE = 'M4 9 C40 5 78 11 118 7 S186 4 216 9';

/**
 * 감상평을 썸네일 카드로 나란히 놓습니다.
 * 카드 아래에는 글 제목과 날짜만 두고, 작품 이름은 마우스를 올렸을 때
 * 그림 위에 손글씨로 써지며 밑줄이 그어집니다. 별점은 글 안에서 봅니다.
 */
export default function ReviewCards({ posts }: { posts: Post[] }) {
  return (
    <ul className={s.grid}>
      {posts.map((post, i) => {
        const { title, date, photo, review, spoiler } = post.data;
        const work = review?.title ?? title;
        return (
          <li key={post.id} style={vars({ '--order': i })}>
            <Link className={s.card} href={`/posts/${post.id}`}>
              <span className={s.shot}>
                <span className={s.paint}>
                  {photo ? (
                    <img src={photo} style={journalPhotoStyle(photo)} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <Thumbnail art={{ ...postArt(post), look: 'paper' }} shape="wide" />
                  )}
                  <span className={s.shade} aria-hidden="true" />
                </span>
                <span className={s.over} aria-hidden="true">
                  <span className={clsx('hand', s.overWork)}>{work}</span>
                  <svg className={s.overLine} viewBox="0 0 220 14" preserveAspectRatio="none">
                    <path d={UNDERLINE} pathLength={1} />
                  </svg>
                </span>
                <WorkCharm work={work} />
              </span>
              <span className={s.body}>
                <strong className={s.title}>{title}</strong>
                <span className={s.meta}>
                  {review && <span className={s.kind}>{KIND[review.kind] ?? '작품'}</span>}
                  <time dateTime={date.toISOString()}>{formatDate(date, 'short')}</time>
                  {spoiler && <span className={s.spoiler}>스포일러 있음</span>}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
