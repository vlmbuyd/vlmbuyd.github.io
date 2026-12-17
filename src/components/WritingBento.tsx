/**
 * 처음 화면의 글 묶음. 크기가 다른 카드를 벽돌처럼 쌓습니다.
 * 위에는 분류와 날짜를 얇게 두고, 가운데에 제목, 오른쪽 아래에 손그림 낙서를 오려 붙인 것처럼 올립니다.
 * 카드마다 바탕을 다르게 둡니다. 아무것도 깔지 않거나(plain), 색연필 색을 옅게 깔거나(tint), 빛이 번지게(glow) 합니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from './Doodle';
import { formatDate } from '@/lib/format';
import { vars } from '@/lib/css';
import type { PostSummary } from '@/lib/content';
import s from './WritingBento.module.css';

export type BentoTone = 'plain' | 'tint' | 'glow';
export type BentoItem = { post: PostSummary; size: 'hero' | 'wide' | 'small' | 'half' | 'third'; tone: BentoTone; badge?: string; group?: 'popular' | 'recent' };

function kindOf(post: PostSummary) {
  if (post.episode) return post.episode;
  return post.category === 'journal' ? '회고' : '개발 글';
}

function titleOf(post: PostSummary) {
  return post.category === 'journal' ? post.title.replace(/^\[[^\]]+\]\s*/, '').trim() : post.title;
}

export default function WritingBento({ items, label, heads }: { items: BentoItem[]; label: string; heads?: [string, string] }) {
  return (
    <ul className={clsx(s.bento, heads && s.split)} aria-label={label}>
      {heads?.map((head, i) => (
        <li key={head} className={clsx(s.head, i === 0 ? s.headMain : s.headSide)} aria-hidden="true">
          <span>{head}</span>
        </li>
      ))}
      {items.map(({ post, size, tone, badge, group }, i) => (
        <li key={post.id} className={clsx(s.cell, s[size], group === 'recent' && s.recent)} data-reveal="" style={vars({ '--d': i % 4 })}>
          <Link
            href={`/posts/${post.id}`}
            className={clsx(s.card, s[tone], 'boil-on-hover dance-on-hover')}
            style={vars({ '--tint': post.art.bg, '--tint-2': post.art.tint })}
          >
            <p className={s.top}>
              <span className={s.kind}>
                {badge && <span className={clsx(s.badge, badge === '새 글' && s.fresh)}>{badge}</span>}
                {kindOf(post)}
              </span>
              <time dateTime={post.date}>{formatDate(new Date(post.date), 'short')}</time>
            </p>
            <div className={s.body}>
              <h3 className={s.title}>{titleOf(post)}</h3>
              {post.description && <p className={s.desc}>{post.description}</p>}
            </div>
            <span className={s.art} aria-hidden="true">
              {tone === 'tint' && <span className={s.blob} />}
              <svg viewBox="-8 -8 216 216" className={s.svg}>
                <g className="dancer">
                  <Doodle
                    name={post.art.motif}
                    asGroup
                    ink="var(--bento-ink)"
                    paper="var(--bento-paper)"
                    tint={post.art.bg}
                    accent={post.art.bg}
                    weight={size === 'hero' ? 3.6 : 4.4}
                    offset={3}
                    boil="hover"
                  />
                </g>
              </svg>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
