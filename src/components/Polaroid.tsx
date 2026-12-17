/**
 * 회고와 일기 카드. 그날의 사진을 폴라로이드처럼 스케치북에 붙여 둡니다.
 * 사진이 없는 글은 같은 틀 안에 연필 그림을 넣습니다.
 * 우아한테크코스 글에는 행성 친구가 모서리에 붙어 있다가, 마음을 올리면 튀어나옵니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import Thumbnail from './Thumbnail';
import SharedThumb from './SharedThumb';
import Planet, { planetFor } from './Planet';
import { formatDate } from '@/lib/format';
import { hash } from '@/lib/hash';
import { vars } from '@/lib/css';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import type { PostSummary } from '@/lib/content';
import s from './Polaroid.module.css';

const TAPES = ['#DDB877', '#A2BC9C', '#D9A0A4', '#9CC3E4', '#B7A8DB'];
const isWoowa = (tags: string[]) => tags.some((t) => /우아한테크코스|우테코/.test(t));

export default function Polaroid({ post, index = 0 }: { post: PostSummary; index?: number }) {
  const h = hash(post.id);
  const tilt = ((h % 7) - 3) * 0.8;
  const tape = TAPES[h % TAPES.length];
  const woowa = isWoowa(post.tags);
  // 제목 앞의 [우테코 레벨1 회고] 같은 말머리는 작은 글씨로 뺍니다.
  const m = post.title.match(/^\[([^\]]+)\]\s*(.*)$/);
  const kicker = m?.[1];
  const title = (m?.[2] ?? post.title).trim();

  return (
    <Link href={`/posts/${post.id}`} className={clsx(s.card, 'boil-on-hover')} data-reveal="" style={vars({ '--tilt': `${tilt}deg`, '--tape': tape, '--d': index % 4 })}>
      <span className={s.tape} aria-hidden="true" />
      <SharedThumb id={post.id}>
      <div className={s.frame}>
        {post.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={s.photo} src={post.photo} style={journalPhotoStyle(post.photo)} alt="" loading="lazy" decoding="async" />
        ) : (
          <Thumbnail art={post.art} logo={post.logo} shape="card" className={s.drawn} />
        )}
      </div>
      </SharedThumb>
      <div className={s.caption}>
        {kicker && <span className={s.kicker}>{kicker}</span>}
        <p className={clsx(s.title)}>{title}</p>
        <time className={clsx(s.date, 'hand')} dateTime={post.date}>
          {formatDate(new Date(post.date), 'short')}
        </time>
      </div>
      {woowa && <Planet id={planetFor(post.id)} width={64} className={s.sticker} />}
    </Link>
  );
}
