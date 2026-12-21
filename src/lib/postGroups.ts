/**
 * 글 탭과 글 전체 페이지가 함께 쓰는 묶음 규칙. 개발 글은 주제(설계, 제품과 팀, 원리와 구현)로,
 * 회고는 우아한테크코스와 떠도는 생각들로 나눕니다. 화면 쪽에서도 쓰므로 서버 모듈을 불러오지 않습니다.
 */
import { ARTICLE_TOPICS, JOURNAL_TOPICS, POPULAR_POSTS } from '@/data/site';
import type { PostSummary } from './content';

/** 글 탭에서 묶음마다 먼저 보여 줄 최신 글 수. 개발은 4편, 회고는 6편이고 나머지는 글 서랍에서 펼쳐 봅니다. */
export const PREVIEW_COUNT: Record<'article' | 'journal', number> = { article: 4, journal: 6 };
export const ALL_POSTS_HREF = '/posts/all';

export type PostSection = 'article' | 'journal';
export type PostTopic = { key: string; title: string; hint: string; tags: readonly string[]; items: PostSummary[] };

/** 모든 묶음을 최근 글부터 놓습니다. 연재 글(knot 연재 4편, 3편 …)도 마지막 편부터 거꾸로 놓습니다. */
export const byEpisode = (a: PostSummary, b: PostSummary) =>
  a.order != null && b.order != null ? b.order - a.order : b.date.localeCompare(a.date);

const TOPICS = { article: ARTICLE_TOPICS, journal: JOURNAL_TOPICS };

export function groupPosts(posts: PostSummary[]): Record<PostSection, PostTopic[]> {
  const of = (section: PostSection) => {
    const topics = TOPICS[section];
    const mine = posts.filter((post) => post.category === section);
    const topicOf = (post: PostSummary) => topics.find((t) => t.tags.length === 0 || t.tags.some((tag) => post.tags.includes(tag)))!.key;
    return topics
      .map((t) => ({ key: t.key, title: t.title, hint: t.hint, tags: t.tags, items: mine.filter((post) => topicOf(post) === t.key).sort(byEpisode) }))
      .filter((t) => t.items.length > 0);
  };
  return { article: of('article'), journal: of('journal') };
}

/** 인기 순위. 반응이 좋았던 글 목록에 없는 글은 뒤로 갑니다. */
export const popularRank = (post: PostSummary) => {
  const i = POPULAR_POSTS.indexOf(post.id);
  return i < 0 ? Infinity : i;
};

/** 묶음의 대표 글: 반응이 좋았던 글이 있으면 그 글, 없으면 가장 최근 글. */
export function leadOf(items: PostSummary[]) {
  const popular = [...items].sort((a, b) => popularRank(a) - popularRank(b))[0];
  if (popular && popularRank(popular) !== Infinity) return { post: popular, reason: '인기 글' as const };
  const latest = [...items].sort((a, b) => b.date.localeCompare(a.date))[0];
  return { post: latest, reason: '최신 글' as const };
}

/** 글 전체 페이지에서 묶음 자리로 바로 가는 주소 */
export const topicHref = (section: PostSection, key: string) => `${ALL_POSTS_HREF}/?v=${section}#${key}`;
