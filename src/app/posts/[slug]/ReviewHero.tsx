import Link from 'next/link';
import type { ReactNode } from 'react';
import clsx from 'clsx';
import Thumbnail from '@/components/Thumbnail';
import SharedThumb from '@/components/SharedThumb';
import { REVIEW_KIND_LABEL } from '@/data/site';
import type { Art } from '@/lib/art';
import type { Post } from '@/lib/content';
import { formatDate } from '@/lib/format';
import s from './review.module.css';

/** 손으로 그은 관람권 테두리. 양옆 가운데가 반달로 파여 있고, 모서리는 조금씩 삐뚤게 만납니다. */
const TICKET =
  'M10 6 C80 3.6 210 7.4 392 5 C395 22 394.2 34 393.6 40 C384 41 383 58 393.8 60 C394.6 72 395.4 84 391 95 C300 97.2 140 93.6 8 96 C5.6 84 6.8 72 6.2 60 C16 58.6 16.4 41.6 6 40.6 C5.4 30 4.6 18 10 6 Z';

/**
 * 연필로 그린 별. 칠한 별은 색연필로 꾹 채우고, 빈 별은 테두리만 남깁니다. 별마다 조금씩 기울어 있습니다.
 * 4.5 처럼 소수점이 있으면 마지막 별은 그만큼만 칠합니다. 별 옆에는 점수를 손글씨로 적습니다.
 */
function DoodleStars({ rating }: { rating: number }) {
  const fill = (k: number) => Math.min(1, Math.max(0, rating - k));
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
      {[0, 1, 2, 3, 4].map((k) => {
        const f = fill(k);
        return (
          <svg key={k} viewBox="0 0 24 24" className={f === 1 ? s.on : undefined} style={{ rotate: `${((k * 11) % 9) - 4}deg` }} aria-hidden="true">
            <path d={star(k)} />
            {f > 0 && f < 1 && <path className={s.part} d={star(k)} style={{ clipPath: `inset(0 ${Math.round((1 - f) * 100)}% 0 0)` }} />}
          </svg>
        );
      })}
      <span className={clsx('hand', s.score)} aria-hidden="true">
        {rating}
      </span>
    </span>
  );
}

type Props = Pick<Post['data'], 'title' | 'description' | 'date' | 'photo' | 'review'> & {
  id: string;
  art: Art;
  back: { label: string; href?: string };
  /** 앱의 편집기는 이 화면 그대로 고칩니다. 이름표, 제목, 한 줄 감상 자리에 입력 칸을, 관람권 아래에 작품 정보를 넣습니다. */
  edit?: { label: ReactNode; title: ReactNode; description: ReactNode; work: ReactNode };
};

export default function ReviewHero({ id, art, back, title, description, date, photo, review, edit }: Props) {
  const reveal = back.href ? '' : undefined;
  const kind = review ? REVIEW_KIND_LABEL[review.kind] : '작품';
  const rating = review?.rating;
  return (
    <header className={s.head}>
      <SharedThumb id={id}>
        <div className={clsx(s.screen, !photo && s.screenBare)} data-reveal={reveal}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" loading="lazy" decoding="async" />
          ) : (
            <Thumbnail art={art} shape="wide" bare />
          )}
        </div>
      </SharedThumb>

      <div className={clsx('wrap', s.titles)}>
        {edit ? (
          edit.label
        ) : back.href ? (
          <Link href={back.href} className={clsx('eyebrow', s.back)} data-reveal={reveal}>
            {back.label}
          </Link>
        ) : (
          <span className={clsx('eyebrow', s.back)}>{back.label}</span>
        )}
        {edit ? (
          <div className={clsx(s.title, s.field)}>{edit.title}</div>
        ) : (
          <h1 className={s.title} data-reveal={reveal}>
            {title}
          </h1>
        )}
        {edit && <div className={clsx(s.desc, s.field)}>{edit.description}</div>}
        {!edit && description && (
          <p className={s.desc} data-reveal={reveal}>
            {description}
          </p>
        )}

        <div className={s.ticket} data-reveal={reveal}>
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
        {edit?.work}
      </div>
    </header>
  );
}
