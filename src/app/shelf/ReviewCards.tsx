import type { ReactNode } from 'react';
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

/** 연필로 그은 밑줄. 마우스를 올리면 그림 위 작품 이름 아래로 그려집니다. */
const UNDERLINE = 'M4 9 C40 5 78 11 118 7 S186 4 216 9';

/** 글 주소로 정하는 작은 난수. 같은 글은 언제 열어도 같은 자리, 같은 기울기에 놓입니다. */
function scatter(id: string) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/**
 * 감상평을 썸네일 카드로 놓습니다. 줄을 맞춘 격자가 아니라 책상 위에 사진을 툭툭 올려 둔 것처럼 놓입니다.
 * 규칙은 이렇습니다. 칸은 있지만 카드마다 칸 안에서 크기(--w), 가로 자리(--x), 세로로 내려앉은 정도(--y)가 조금씩 다르고,
 * 기울기(--r)는 하나 건너 하나씩 왼쪽, 오른쪽으로 번갈아 기웁니다. 값은 글 주소로 정해서 새 글이 더해져도 있던 카드의 모양은 그대로입니다.
 * 평소에는 글자 없이 그림만, 오래된 필름처럼 살짝 바래고 어둑하게 둡니다. 마우스를 올리면 필름이 걷히듯 그림이 밝아지고,
 * 그림 위에는 작품 이름이 손글씨로 써지며 밑줄과 작품 낙서가 그려지고, 그림 바로 아래에는 글 제목이 한 글자씩 타라락 일어선 뒤
 * 종류와 날짜가 스쳐 들어옵니다. 아래 글자는 숨어 있는 동안에도 자리를 지켜서 나타날 때 카드가 들썩이지 않습니다. 별점과 스포일러 알림은 글 안에서 봅니다.
 * tail 은 목록 끝, 맨 오른쪽 빈칸에 붙이는 그림입니다. 감상평이 늘면 저절로 다음 빈칸으로 밀려납니다.
 */
export default function ReviewCards({ posts, tail }: { posts: Post[]; tail?: ReactNode }) {
  return (
    <ul className={s.grid}>
      {posts.map((post, i) => {
        const { title, date, photo, review } = post.data;
        const work = review?.title ?? title;
        const kind = review ? (KIND[review.kind] ?? '작품') : '작품';
        const when = formatDate(date, 'short');
        const letters = Array.from(title);
        const rnd = scatter(post.id);
        const w = 82 + rnd() * 16;
        const place = {
          '--order': i,
          '--w': w.toFixed(1),
          '--x': (rnd() * (100 - w)).toFixed(1),
          '--y': Math.round(rnd() * 34),
          '--r': `${((i % 2 ? 1 : -1) * (0.8 + rnd() * 1.4)).toFixed(2)}deg`,
          '--side': i % 2 ? (0.7 + rnd() * 0.3).toFixed(2) : (rnd() * 0.3).toFixed(2),
          '--bob': `${(-rnd() * 8).toFixed(1)}s`,
          '--bob-t': `${(6 + rnd() * 2).toFixed(1)}s`,
        };
        return (
          <li key={post.id} style={vars(place)}>
            <Link className={s.card} href={`/posts/${post.id}`} aria-label={`${title}, ${work} ${kind}, ${when}`}>
              <span className={s.shot}>
                <span className={s.paint}>
                  {photo ? (
                    <img src={photo} style={journalPhotoStyle(photo)} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <Thumbnail art={{ ...postArt(post), look: 'paper' }} shape="wide" />
                  )}
                  <span className={s.film} aria-hidden="true" />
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
              <span className={s.body} aria-hidden="true">
                <strong className={s.title}>
                  {letters.map((ch, c) => (
                    <span key={c} className={s.ch} style={vars({ '--c': c })}>
                      {ch === ' ' ? '\u00a0' : ch}
                    </span>
                  ))}
                </strong>
                <span className={s.meta} style={vars({ '--n': letters.length })}>
                  <span className={s.bit} style={vars({ '--k': 0 })}>
                    {kind}
                  </span>
                  <time className={s.bit} style={vars({ '--k': 1 })} dateTime={date.toISOString()}>
                    {when}
                  </time>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
      {tail && (
        <li className={s.tail} aria-hidden="true">
          {tail}
        </li>
      )}
    </ul>
  );
}
