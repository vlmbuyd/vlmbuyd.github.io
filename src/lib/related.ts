/**
 * 글을 끝까지 읽었을 때 왼쪽 아래에 뜨는 추천(NextRead)에 무엇을 놓을지 정합니다.
 * - 같은 시리즈에 같은 갈래의 글이 둘 이상이면 그 시리즈를 놓습니다. 다음 편이 있으면 다음 편부터, 마지막 편이면 바로 앞 편부터 보여 줍니다.
 * - 아니면 src/data/related.ts 에 골라 둔 비슷한 글을 놓습니다. 시리즈도 골라 둔 글도 없으면 추천을 띄우지 않습니다.
 * 블로그에 올린 글과 혼자 정리한 노트(공부 노트, 감상평)는 서로 섞지 않습니다.
 */
import { CATEGORY_META } from '@/data/site';
import { RELATED_POSTS } from '@/data/related';
import { isNote, postArt, type Post, type Series } from './content';
import { chapterNumber } from './shelf';

export type NextItem = {
  id: string;
  title: string;
  description?: string;
  /** 제목 위 작은 표시. 시리즈면 몇 편, 비슷한 글이면 글 종류 */
  label: string;
  art: ReturnType<typeof postArt>;
  logo?: string;
};

/** 추천 한 묶음. lead 는 카드 맨 위에 적는 한 줄입니다. */
export type NextReads = { lead: string; items: NextItem[] };

const item = (p: Post, label: string): NextItem => ({
  id: p.id,
  title: p.data.title,
  description: p.data.description,
  label,
  art: postArt(p),
  logo: p.data.logo,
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

export function nextReads(post: Post, all: Post[], series?: Series): NextReads | undefined {
  const note = isNote(post);
  const chapters = series?.posts.filter((p) => isNote(p) === note) ?? [];
  if (series && chapters.length > 1) {
    const at = chapters.findIndex((p) => p.id === post.id);
    const label = (p: Post) => (note ? `노트 ${chapterNumber(p, chapters.indexOf(p))}` : `${series.data.title} ${chapters.indexOf(p) + 1}편`);
    const after = chapters.slice(at + 1);
    const before = chapters.slice(0, Math.max(0, at)).reverse();
    return { lead: after.length ? '다음 편이 이어집니다' : '같은 시리즈의 다른 글', items: (after.length ? after : before).slice(0, 3).map((p) => item(p, label(p))) };
  }
  const picks = relatedPosts(post, all);
  if (!picks.length) return undefined;
  return { lead: '이어서 읽기 좋은 글', items: picks.map((p) => item(p, CATEGORY_META[p.data.category].label)) };
}
