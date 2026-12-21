/**
 * 글 오른쪽 읽을거리 카드에 무엇을 놓을지 정합니다.
 * - 같은 시리즈에 같은 갈래의 글이 둘 이상이면 그 시리즈를 차례대로 놓습니다. 지금 읽는 글 다음 편부터 보여 줍니다.
 * - 아니면 src/data/related.ts 에 골라 둔 비슷한 글을, 적어 두지 않은 글은 태그가 겹치는 글을 놓습니다.
 * 블로그에 올린 글과 혼자 정리한 노트(공부 노트, 감상평)는 서로 섞지 않습니다.
 */
import { CATEGORY_META } from '@/data/site';
import { RELATED_POSTS } from '@/data/related';
import { isNote, postArt, type Post, type Series } from './content';
import { chapterNumber } from './shelf';

export type DeckItem = {
  id: string;
  title: string;
  /** 카드 위 작은 표시. 시리즈면 몇 편, 비슷한 글이면 글 종류 */
  label: string;
  art: ReturnType<typeof postArt>;
  logo?: string;
  current?: boolean;
};

export type ReadingDeck =
  | { kind: 'series'; title: string; href: string; items: DeckItem[]; start: number }
  | { kind: 'related'; items: DeckItem[]; start: 0 };

const item = (p: Post, label: string, current?: boolean): DeckItem => ({
  id: p.id,
  title: p.data.title,
  label,
  art: postArt(p),
  logo: p.data.logo,
  ...(current ? { current } : {}),
});

/** 비슷한 글. 골라 둔 글이 먼저, 모자라면 태그가 겹치는 글로 채우지 않고 그대로 둡니다. */
export function relatedPosts(post: Post, all: Post[], limit = 3): Post[] {
  const note = isNote(post);
  const realm = all.filter((p) => p.id !== post.id && isNote(p) === note);
  const picked = (RELATED_POSTS[post.id] ?? []).map((id) => realm.find((p) => p.id === id)).filter((p): p is Post => !!p);
  if (picked.length) return picked.slice(0, limit);
  // 골라 두지 않은 새 글: 태그가 겹칠수록, 같은 종류일수록, 최근 글일수록 앞에 둡니다. 태그가 하나도 안 겹치면 놓지 않습니다.
  const tags = new Set(post.data.tags);
  return realm
    .map((p) => ({ p, shared: p.data.tags.filter((t) => tags.has(t)).length }))
    .filter((x) => x.shared > 0 && (!post.data.series || x.p.data.series !== post.data.series))
    .sort((a, b) => b.shared - a.shared || Number(b.p.data.category === post.data.category) - Number(a.p.data.category === post.data.category) || b.p.data.date.valueOf() - a.p.data.date.valueOf())
    .slice(0, limit)
    .map((x) => x.p);
}

export function readingDeck(post: Post, all: Post[], series?: Series): ReadingDeck | undefined {
  const note = isNote(post);
  const chapters = series?.posts.filter((p) => isNote(p) === note) ?? [];
  if (series && chapters.length > 1) {
    const at = chapters.findIndex((p) => p.id === post.id);
    const items = chapters.map((p, i) => item(p, note ? `노트 ${chapterNumber(p, i)}` : `${i + 1}편`, p.id === post.id));
    // 다음 편이 있으면 다음 편부터, 마지막 편이면 바로 앞 편부터 보여 줍니다.
    const start = at < 0 ? 0 : at + 1 < items.length ? at + 1 : Math.max(0, at - 1);
    return { kind: 'series', title: series.data.title, href: `/shelf/${series.id}`, items, start };
  }
  const picks = relatedPosts(post, all);
  if (!picks.length) return undefined;
  return { kind: 'related', items: picks.map((p) => item(p, CATEGORY_META[p.data.category].label)), start: 0 };
}
