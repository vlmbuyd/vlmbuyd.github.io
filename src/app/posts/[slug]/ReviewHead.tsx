import Link from 'next/link';
import clsx from 'clsx';
import Thumbnail from '@/components/Thumbnail';
import SharedThumb from '@/components/SharedThumb';
import { REVIEW_KIND_LABEL } from '@/data/site';
import { postArt, type Post } from '@/lib/content';
import { formatDate } from '@/lib/format';
import s from './review.module.css';

/** 손으로 그은 관람권 테두리. 양옆 가운데가 반달로 파여 있고, 모서리는 조금씩 삐뚤게 만납니다. */
const TICKET =
  'M10 6 C80 3.6 210 7.4 392 5 C395 22 394.2 34 393.6 40 C384 41 383 58 393.8 60 C394.6 72 395.4 84 391 95 C300 97.2 140 93.6 8 96 C5.6 84 6.8 72 6.2 60 C16 58.6 16.4 41.6 6 40.6 C5.4 30 4.6 18 10 6 Z';

/** 연필로 그린 별. 칠한 별은 색연필로 꾹 채우고, 빈 별은 테두리만 남깁니다. 별마다 조금씩 기울어 있습니다. */
function DoodleStars({ rating }: { rating: number }) {
  const on = Math.round(rating);
  const star = (k: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 10.4 + ((k * 7 + i * 3) % 5) * 0.28 : 4.5 + ((k + i) % 3) * 0.3;
      const a = (-90 + i * 36 + ((k * 13 + i * 5) % 7) - 3) * (Math.PI / 180);
      pts.push(`${(12 + r * Math.cos(a)).toFixed(1)} ${(12.4 + r * Math.sin(a)).toFixed(1)}`);
    }
    return `M${pts.join(' L')} Z`;
  };
  return (
    <span className={s.stars} role="img" aria-label={`별점 5점 만점에 ${rating}점`}>
      {[0, 1, 2, 3, 4].map((k) => (
        <svg key={k} viewBox="0 0 24 24" className={k < on ? s.on : undefined} style={{ rotate: `${((k * 11) % 9) - 4}deg` }} aria-hidden="true">
          <path d={star(k)} />
        </svg>
      ))}
    </span>
  );
}

type Props = {
  post: Post;
  back: { href: string; label: string };
};

/**
 * 감상평과 서평의 머리. 개발 글처럼 제목과 그림을 나란히 두지 않고,
 * 어두운 극장 화면에 장면이 비치듯 그림을 넓게 띄운 뒤 그 아래에 제목을 가운데로 놓습니다.
 * 날짜와 별점 같은 정보는 옆 칸 대신 관람권 한 장에 적어 둡니다.
 */
export default function ReviewHead({ post, back }: Props) {
  const { title, description, date, photo, review } = post.data;
  const kind = review ? REVIEW_KIND_LABEL[review.kind] : '작품';
  const rating = review?.rating;
  return (
    <header className={s.head}>
      <SharedThumb id={post.id}>
        <div className={clsx(s.screen, !photo && s.screenBare)} data-reveal="">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" />
          ) : (
            <Thumbnail art={postArt(post)} shape="wide" bare />
          )}
        </div>
      </SharedThumb>

      <div className={clsx('wrap', s.titles)}>
        <Link href={back.href} className={clsx('eyebrow', s.back)} data-reveal="">
          {back.label}
        </Link>
        <h1 className={s.title} data-reveal="">
          {title}
        </h1>
        {description && (
          <p className={s.desc} data-reveal="">
            {description}
          </p>
        )}

        <div className={s.ticket} data-reveal="">
          <svg className={s.ticketLine} viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={TICKET} />
          </svg>
          <p className={s.stub}>
            <span className={clsx('hand', s.work)}>{review?.title ?? title}</span>
            <span className={clsx('hand', s.kind)}>{kind}</span>
            <svg className={s.perf} viewBox="0 0 6 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 2 C2 30 4.4 64 2.6 98" />
            </svg>
          </p>
          <p className={s.slip}>
            {rating != null && <DoodleStars rating={rating} />}
            <time className="hand" dateTime={date.toISOString()}>
              {formatDate(date, 'short')}
            </time>
          </p>
        </div>
      </div>
    </header>
  );
}
