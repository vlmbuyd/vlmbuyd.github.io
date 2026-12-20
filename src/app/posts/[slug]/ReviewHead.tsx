import Link from 'next/link';
import clsx from 'clsx';
import Thumbnail from '@/components/Thumbnail';
import SharedThumb from '@/components/SharedThumb';
import { REVIEW_KIND_LABEL } from '@/data/site';
import { postArt, type Post } from '@/lib/content';
import { formatDate } from '@/lib/format';
import s from './review.module.css';

type Props = {
  post: Post;
  back: { href: string; label: string };
  minutes: number;
};

/**
 * 감상평과 서평의 머리. 개발 글처럼 제목과 그림을 나란히 두지 않고,
 * 어두운 극장 화면에 장면이 비치듯 그림을 넓게 띄운 뒤 그 아래에 제목을 가운데로 놓습니다.
 * 날짜와 별점 같은 정보는 옆 칸 대신 관람권 한 장에 적어 둡니다.
 */
export default function ReviewHead({ post, back, minutes }: Props) {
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
          <p className={s.stub}>
            <span className={clsx('hand', s.work)}>{review?.title ?? title}</span>
            <span className={s.kind}>{kind}</span>
          </p>
          <dl className={s.slip}>
            {rating != null && (
              <div>
                <dt>별점</dt>
                <dd className={s.stars} aria-label={`5점 만점에 ${rating}점`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} aria-hidden="true" className={n <= Math.round(rating) ? s.on : undefined}>
                      ★
                    </span>
                  ))}
                </dd>
              </div>
            )}
            <div>
              <dt>적은 날</dt>
              <dd>
                <time dateTime={date.toISOString()}>{formatDate(date, 'short')}</time>
              </dd>
            </div>
            <div>
              <dt>읽는 시간</dt>
              <dd>{minutes}분</dd>
            </div>
          </dl>
        </div>
      </div>
    </header>
  );
}
