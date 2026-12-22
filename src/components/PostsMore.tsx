/**
 * 글 탭에서 글 서랍(/posts/all)으로 넘어가는 입구 두 가지.
 * - PostsMore: 묶음 끝의 "모두 보기" 띠. 묶음마다 정한 색과 낙서를 쓰고, 손을 올리면 글 서랍의 표지처럼 색이 칠해집니다.
 * - PostsDrawerLink: 왼쪽 목차 아래의 글 서랍 입구. 글 서랍 맨 위(최근 글, 많이 읽힌 글)부터 봅니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from './Doodle';
import SketchFrame from './sketch/SketchFrame';
import { titleOf } from './WritingBento';
import { ALL_POSTS_HREF, topicHref, type PostSection, type PostTopic } from '@/lib/postGroups';
import { vars } from '@/lib/css';
import s from './PostsMore.module.css';

const Go = () => (
  <svg className={s.go} viewBox="0 0 24 14" aria-hidden="true">
    <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
  </svg>
);

export default function PostsMore({ section, topic, shown }: { section: PostSection; topic: PostTopic; shown: number }) {
  const total = topic.items.length;
  const rest = total - shown;
  return (
    <Link
      href={topicHref(section, topic.key)}
      className={clsx(s.more, 'crayon-sheet boil-on-hover dance-on-hover')}
      style={vars({ '--topic': `var(--pencil-${topic.color})` })}
      data-ph="posts_more"
      data-ph-topic={topic.key}
      aria-label={`${topic.title} 글 ${total}편을 글 서랍에서 모두 보기`}
    >
      <SketchFrame seed={'more:' + topic.key} radius={18} className={s.frame} />
      <span className={s.paint} aria-hidden="true">
        <SketchFrame seed={'more:' + topic.key} radius={18} fill />
        <span className="crayon-strokes" />
      </span>
      <span className={s.art} aria-hidden="true">
        <svg viewBox="0 0 200 200">
          <g className="dancer">
            <Doodle name={topic.motif} asGroup ink="var(--cover-ink)" paper="var(--paper)" tint="var(--cover-tint)" accent="var(--cover-accent)" weight={5} offset={3} boil="hover" />
          </g>
        </svg>
      </span>
      <span className={s.text}>
        <span className={s.title}>
          {topic.title} 글 {total}편 모두 보기
        </span>
        <span className={clsx(s.note, 'hand')}>
          <span>{titleOf(topic.items[shown])}</span>
          {rest > 1 ? ` 외 ${rest - 1}편이 더 있어요` : ' 글이 더 있어요'}
        </span>
      </span>
      <Go />
    </Link>
  );
}

/** 서랍 뒤로 보이는 색인 카드의 수. 글 제목은 적지 않습니다. 제목이 보이면 서랍 입구가 아니라 글 추천으로 읽힙니다. */
const FILED = 3;

/**
 * 왼쪽 목차 아래의 글 서랍 입구. 서랍 앞판 뒤로 빈 색인 카드의 끝만 살짝 보이고, 카드마다 묶음 색 이름표가 하나씩 달려 있습니다.
 * 손을 올리면 카드가 뒤에서부터 차례로 밀려 올라옵니다.
 */
export function PostsDrawerLink({ topics, total, className }: { topics: PostTopic[]; total: number; className?: string }) {
  return (
    <Link href={ALL_POSTS_HREF + '/'} className={clsx(s.open, className)} data-ph="posts_drawer" aria-label={`글 서랍 열기: 모든 글 ${total}편을 넓은 화면에서 보기`}>
      <span className={s.file} aria-hidden="true">
        {topics.slice(0, FILED).map((topic, i) => (
          <span key={topic.key} className={s.filed} style={vars({ '--i': i, '--back': FILED - 1 - i, '--topic': `var(--pencil-${topic.color})` })}>
            <SketchFrame seed={'filed:' + topic.key} radius={9} fill />
          </span>
        ))}
      </span>
      <span className={s.front}>
        <SketchFrame seed="drawer:front" radius={12} fill />
        <span className={s.openTitle}>글 서랍</span>
        <span className={clsx(s.openCount, 'mono')}>{total}편</span>
        <span className={s.openNote}>모든 글 한자리에서 보기</span>
        <Go />
      </span>
    </Link>
  );
}
