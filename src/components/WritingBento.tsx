/**
 * 처음 화면의 글 묶음. 크기가 다른 카드를 벽돌처럼 쌓습니다.
 * 위에는 분류와 날짜를 얇게 두고, 가운데에 제목, 오른쪽 아래에 손그림 낙서를 오려 붙인 것처럼 올립니다.
 * 그림은 뒤에 동그라미 없이 낙서만 올립니다. 카드마다 바탕을 다르게 둡니다. 아무것도 깔지 않거나(plain), 색연필 색을 옅게 깔거나(tint), 빛이 번지게(glow) 합니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from './Doodle';
import HashTags from './HashTags';
import { formatDate } from '@/lib/format';
import { vars } from '@/lib/css';
import { journalPhotoStyle } from '@/lib/journalPhoto';
import type { PostSummary } from '@/lib/content';
import s from './WritingBento.module.css';

export type BentoTone = 'plain' | 'tint' | 'glow';
/** href 와 kind 는 글이 아닌 카드(서평처럼 서재의 독서 기록)일 때 주소와 분류 이름을 바꿔 적습니다. */
export type BentoItem = { post: PostSummary; size: 'hero' | 'wide' | 'small' | 'half' | 'third'; tone: BentoTone; badge?: string; group?: 'popular' | 'recent'; href?: string; kind?: string };

export function kindOf(post: PostSummary) {
  if (post.episode) return post.episode;
  if (post.category === 'review') return '감상평';
  return post.category === 'journal' ? '회고' : '개발 글';
}

export function titleOf(post: PostSummary) {
  return post.category === 'journal' ? post.title.replace(/^\[[^\]]+\]\s*/, '').trim() : post.title;
}

export type BentoSize = BentoItem['size'];
export type BentoArt = { motif: string; bg: string; tint: string };

type CardProps = {
  href: string;
  /** 다른 사이트로 나가는 카드면 새 창으로 엽니다. */
  external?: boolean;
  title: string;
  desc?: string;
  kind: string;
  badge?: string;
  /** 날짜. 없으면 meta 를 그 자리에 둡니다. */
  date?: string;
  meta?: string;
  art: BentoArt;
  /** 사진이 있는 회고처럼 낙서 대신 작은 사진을 붙입니다. */
  photo?: string;
  /** 왼쪽 아래에 적는 핵심 태그. 두 개까지만 씁니다. */
  tags?: string[];
  size: BentoSize;
  tone: BentoTone;
  className?: string;
  ph?: Record<string, string>;
};

/**
 * 카드 한 장. 처음 화면의 글 묶음, 전체 글, 프로젝트 페이지의 더 읽기가 함께 씁니다.
 * 제목과 설명은 합쳐서 정한 줄 수(--card-lines)를 넘으면 말줄임으로 끝나고, 태그는 그림 옆 칸을 넘지 않습니다.
 * 어떤 글이 들어와도 그림을 밀어내거나 겹치지 않는지 scripts/check-cards.mjs 가 배포 전에 실제 화면으로 잽니다.
 */
export function BentoCard({ href, external, title, desc, kind, badge, date, meta, art, photo, tags = [], size, tone, className, ph }: CardProps) {
  const inner = (
    <>
      <p className={s.top}>
        <span className={s.kind}>
          {badge && <span className={clsx(s.badge, badge === '새 글' && s.fresh)}>{badge}</span>}
          <span className={s.kindName}>{kind}</span>
        </span>
        {date ? <time dateTime={date}>{formatDate(new Date(date), 'short')}</time> : meta && <span className={s.meta}>{meta}</span>}
      </p>
      <div className={s.body}>
        <div className={s.text} data-card-part="text">
          <h3 className={s.title}>{title}</h3>
          {desc && <p className={s.desc}>{desc}</p>}
        </div>
      </div>
      <HashTags tags={tags.slice(0, 2)} label="핵심 태그" size="sm" className={s.tags} />
      {photo ? (
        <span className={clsx(s.photo, 'torn-print')} data-card-part="art" style={journalPhotoStyle(photo)} aria-hidden="true">
          <img src={photo} alt="" loading="lazy" decoding="async" />
        </span>
      ) : (
        <span className={s.art} data-card-part="art" aria-hidden="true">
          <svg viewBox="-8 -8 216 216" className={s.svg}>
            <g className="dancer">
              <Doodle
                name={art.motif}
                asGroup
                ink="var(--bento-ink)"
                paper="var(--bento-paper)"
                tint={art.bg}
                accent={art.bg}
                weight={size === 'hero' ? 3.6 : 4.4}
                offset={3}
                boil="hover"
              />
            </g>
          </svg>
        </span>
      )}
    </>
  );
  const cls = clsx(s.card, s[tone], s[size], 'boil-on-hover dance-on-hover', className);
  const style = vars({ '--tint': art.bg, '--tint-2': art.tint });
  const data: Record<string, string> = { 'data-card': '', ...Object.fromEntries(Object.entries(ph ?? {}).map(([k, v]) => [k === 'event' ? 'data-ph' : `data-ph-${k}`, v])) };
  return external ? (
    <a href={href} target="_blank" rel="noopener" className={cls} style={style} {...data}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={cls} style={style} {...data}>
      {inner}
    </Link>
  );
}

export default function WritingBento({ items, label, heads }: { items: BentoItem[]; label: string; heads?: [string, string] }) {
  return (
    <ul className={clsx(s.bento, heads && s.split)} aria-label={label}>
      {heads?.map((head, i) => (
        <li key={head} className={clsx(s.head, i === 0 ? s.headMain : s.headSide)} aria-hidden="true">
          <span>{head}</span>
        </li>
      ))}
      {items.map(({ post, size, tone, badge, group, href, kind }, i) => (
        <li key={post.id} className={clsx(s.cell, s[size], group === 'recent' && s.recent)} data-reveal="" style={vars({ '--d': i % 4 })}>
          <BentoCard
            href={href ?? `/posts/${post.id}`}
            title={titleOf(post)}
            desc={post.description}
            kind={kind ?? kindOf(post)}
            badge={badge}
            date={post.date}
            art={post.art}
            size={size}
            tone={tone}
          />
        </li>
      ))}
    </ul>
  );
}
