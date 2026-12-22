/**
 * 글 탭에서 글 서랍(/posts/all)으로 넘어가는 입구 두 가지.
 * - PostsMore: 묶음 끝의 "모두 보기" 띠. 묶음마다 정한 색과 낙서를 쓰고, 손을 올리면 글 서랍의 표지처럼 색이 칠해집니다.
 * - PostsDrawerLink: 왼쪽 목차 아래의 카드 색인함. 글 서랍 맨 위(최근 글, 많이 읽힌 글)부터 봅니다.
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

/** 색인함에 꽂아 보일 카드. 묶음마다 가장 최근 글 하나씩 뽑아 새 글부터 세 장을 앞에 둡니다. */
const FILED = 3;

/**
 * 왼쪽 목차 아래의 글 서랍. 장식 그림 대신 실제 글 제목이 적힌 카드가 꽂힌 색인함을 그대로 보여 줍니다.
 * 손을 올리면 카드가 뒤에서부터 차례로 밀려 올라와 제목이 더 드러납니다.
 * 글 수와 제목은 빌드할 때 정해지므로 글을 더해도 따로 고치지 않습니다.
 */
export function PostsDrawerLink({ topics, total, className }: { topics: PostTopic[]; total: number; className?: string }) {
  const filed = topics
    .map((t) => ({ topic: t, post: [...t.items].sort((a, b) => b.date.localeCompare(a.date))[0] }))
    .filter((x) => x.post)
    .sort((a, b) => b.post.date.localeCompare(a.post.date))
    .slice(0, FILED)
    .reverse();
  return (
    <Link href={ALL_POSTS_HREF + '/'} className={clsx(s.open, className)} data-ph="posts_drawer" aria-label={`글 서랍 열기: 모든 글 ${total}편을 넓은 화면에서 보기`}>
      <span className={s.file} aria-hidden="true">
        {filed.map(({ topic, post }, i) => (
          <span key={post.id} className={s.filed} style={vars({ '--back': filed.length - 1 - i, '--topic': `var(--pencil-${topic.color})` })}>
            <SketchFrame seed={'filed:' + topic.key} radius={9} fill />
            <span className={s.filedTitle}>{titleOf(post)}</span>
          </span>
        ))}
      </span>
      <span className={s.front}>
        <SketchFrame seed="drawer:front" radius={12} fill />
        <span className={s.openTitle}>글 서랍</span>
        <span className={clsx(s.openCount, 'mono')}>{total}</span>
        <span className={s.openNote}>모두 꺼내 보기</span>
        <Go />
      </span>
    </Link>
  );
}
