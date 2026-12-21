/**
 * 글 오른쪽 읽을거리 카드에 무엇을 놓을지 정합니다.
 * - 같은 시리즈에 같은 갈래의 글이 둘 이상이면 그 시리즈를 차례대로 놓습니다. 지금 읽는 글 다음 편부터 보여 줍니다.
 * - 아니면 src/data/related.ts 에 골라 둔 비슷한 글을 놓습니다. 시리즈도 골라 둔 글도 없으면 카드를 두지 않습니다.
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

/**
 * 비슷한 글. src/data/related.ts 에 골라 둔 글만 씁니다.
 * 태그 하나 겹친다고 끼워 넣으면 느슨하게 엮인 글까지 따라오므로, 골라 둔 글이 없으면 카드를 두지 않습니다.
 */
export function relatedPosts(post: Post, all: Post[], limit = 3): Post[] {
  const note = isNote(post);
  const realm = all.filter((p) => p.id !== post.id && isNote(p) === note);
  return (RELATED_POSTS[post.id] ?? [])
    .map((id) => realm.find((p) => p.id === id))
    .filter((p): p is Post => !!p)
    .slice(0, limit);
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
