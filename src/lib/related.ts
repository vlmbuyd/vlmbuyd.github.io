/**
 * 글을 끝까지 읽었을 때 왼쪽 아래에 뜨는 추천(NextRead)과, 글 왼쪽의 시리즈 이름을 누르면 펼쳐지는 시리즈 카드(SeriesPeek)에 무엇을 놓을지 정합니다.
 * - 추천은 src/data/related.ts 에 골라 둔 글만 놓습니다. 같은 시리즈라는 까닭만으로는 띄우지 않습니다. 골라 둔 글이 없으면 뜨지 않습니다.
 * - 공부 노트에는 그 노트에서 이어진 블로그 글이 있을 때만 띄웁니다. 노트끼리는 추천하지 않습니다.
 * - 시리즈 카드는 읽는 사람이 직접 누른 것이므로 그 시리즈의 모든 편을 순서대로 놓습니다.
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

/** 추천에 놓을 글. 시리즈의 다른 편이면 몇 편인지, 아니면 글 종류를 제목 위에 적습니다. */
export function nextReads(post: Post, all: Post[], series: Series[]): NextReads | undefined {
  const picks = (RELATED_POSTS[post.id] ?? []).map((id) => all.find((p) => p.id === id)).filter((p): p is Post => !!p);
  if (!picks.length) return undefined;
  const label = (p: Post) => {
    const own = p.data.series === post.data.series ? series.find((x) => x.id === p.data.series) : undefined;
    const chapters = own?.posts.filter((x) => isNote(x) === isNote(p)) ?? [];
    return own && chapters.length > 1 && !isNote(post) ? `${own.data.title} ${chapters.indexOf(p) + 1}편` : CATEGORY_META[p.data.category].label;
  };
  return {
    lead: isNote(post) ? '이 노트에서 이어진 글' : '함께 읽으면 좋은 글',
    items: picks.slice(0, 3).map((p) => item(p, label(p))),
  };
}

/** 시리즈 카드에 넘겨 볼 모든 편 */
export function seriesReads(series: Series, chapters: Post[], note: boolean): NextItem[] {
  return chapters.map((p, i) => item(p, note ? `노트 ${chapterNumber(p, i)}` : `${series.data.title} ${i + 1}편`));
}
