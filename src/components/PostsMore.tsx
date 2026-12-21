/**
 * 글 탭의 묶음 끝에 붙는 "더 보기". 카드 묶음이 부채꼴로 펼쳐지는 낙서와 함께, 글 전체 페이지의 그 묶음 자리로 보냅니다.
 * 빈 칸이 남으면 카드 한 장처럼(tile), 아니면 묶음 아래 한 줄로(row) 놓습니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from './Doodle';
import { PENCILS } from '@ds/tokens';
import { topicHref, type PostSection } from '@/lib/postGroups';
import s from './PostsMore.module.css';

type Props = { section: PostSection; topic: string; title: string; total: number; shown: number; variant: 'tile' | 'row' };

export default function PostsMore({ section, topic, title, total, shown, variant }: Props) {
  const rest = total - shown;
  const tint = section === 'article' ? PENCILS.lavender : PENCILS.ochre;
  return (
    <Link
      href={topicHref(section, topic)}
      className={clsx(s.more, s[variant], 'boil-on-hover dance-on-hover')}
      data-ph="posts_more"
      data-ph-topic={topic}
      aria-label={`${title} 글 ${total}편을 넓은 화면에서 모두 보기`}
    >
      <span className={s.art} aria-hidden="true">
        <svg viewBox="-8 -8 216 216">
          <g className="dancer">
            <Doodle name="spreaddeck" asGroup tint={tint} accent={tint} weight={variant === 'tile' ? 4.4 : 5.6} offset={3} boil="hover" />
          </g>
        </svg>
      </span>
      <span className={s.text}>
        <span className={clsx(s.note, 'hand')}>{rest > 0 ? `${rest}편이 더 기다리고 있어요` : '태그와 인기 글까지 한눈에'}</span>
        <strong className={s.title}>{rest > 0 ? `${title} 글 ${total}편 모두 보기` : `${title} 넓게 펼쳐 보기`}</strong>
      </span>
      <span className={s.go} aria-hidden="true">
        <svg viewBox="0 0 24 14">
          <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
        </svg>
      </span>
    </Link>
  );
}
