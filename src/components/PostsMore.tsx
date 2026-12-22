/**
 * 글 탭에서 글 서랍(/posts/all)으로 넘어가는 입구 두 가지. 둘 다 상자나 색칠 없이 목차와 같은 글줄로 조용히 둡니다.
 * - PostsMore: 묶음 끝의 "모두 보기". 묶음마다 정한 낙서를 작게 곁들이고, 손을 올릴 때만 묶음 색이 드러납니다.
 * - PostsDrawerLink: 왼쪽 목차 아래의 글 서랍. 목차 항목과 같은 크기의 한 줄이고, 손을 올리면 서랍 한 칸이 살짝 열립니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from './Doodle';
import { ALL_POSTS_HREF, topicHref, type PostSection, type PostTopic } from '@/lib/postGroups';
import { vars } from '@/lib/css';
import s from './PostsMore.module.css';

const Go = () => (
  <svg className={s.go} viewBox="0 0 24 14" aria-hidden="true">
    <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
  </svg>
);

export default function PostsMore({ section, topic }: { section: PostSection; topic: PostTopic }) {
  const total = topic.items.length;
  return (
    <Link
      href={topicHref(section, topic.key)}
      className={clsx(s.more, 'boil-on-hover')}
      style={vars({ '--topic': `var(--pencil-${topic.color})` })}
      data-ph="posts_more"
      data-ph-topic={topic.key}
      aria-label={`${topic.title} 글 ${total}편을 글 서랍에서 모두 보기`}
    >
      <Doodle name={topic.motif} className={s.motif} ink="currentColor" paper="transparent" tint="var(--motif-tint)" accent="currentColor" weight={6} offset={3} boil="hover" />
      <span className={s.label}>
        <b>{topic.title}</b> 모두 보기
      </span>
      <span className={clsx(s.count, 'mono')}>{total}</span>
      <Go />
    </Link>
  );
}

/** 글 수는 빌드할 때 정해지므로 글을 더해도 따로 고치지 않습니다. */
export function PostsDrawerLink({ total, className }: { total: number; className?: string }) {
  return (
    <Link href={ALL_POSTS_HREF + '/'} className={clsx(s.open, className)} data-ph="posts_drawer" aria-label={`글 서랍: 모든 글 ${total}편을 넓은 화면에서 보기`}>
      <svg className={s.drawer} viewBox="0 0 26 26" aria-hidden="true">
        <path d="M4.2 3.4C10 2.9 16 3 21.8 3.3C22.2 9.6 22.2 16.4 21.7 22.6C15.8 23 10 23 4.3 22.7C3.8 16.4 3.8 9.8 4.2 3.4Z" />
        <path d="M11 17.9C12.4 17.7 13.7 17.7 15 17.9" />
        <g className={s.tray}>
          <path d="M4.1 3.4C10 2.9 16 3 21.9 3.3C22.1 6.6 22.1 9.8 21.9 12.9C16 13.2 10 13.2 4 12.9C3.8 9.7 3.8 6.6 4.1 3.4Z" />
          <path d="M11 8.1C12.4 7.9 13.7 7.9 15 8.1" />
        </g>
      </svg>
      <span className={s.label}>글 서랍</span>
      <span className={clsx(s.count, 'mono')}>{total}</span>
      <Go />
    </Link>
  );
}
