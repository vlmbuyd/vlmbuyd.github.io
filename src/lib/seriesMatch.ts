/**
 * 글이 어느 시리즈에 드는지와 몇 번째인지 정합니다. 편집기의 발행, 활동 페이지, 테스트가 함께 쓰므로 다른 모듈을 불러오지 않습니다.
 *
 * 규칙은 하나입니다. 제목 맨 앞 [머리 표시]의 첫 낱말과 글의 분류가 같은 글들이 한 시리즈에만 모여 있으면 그 시리즈의 글로 봅니다.
 * 예: "[우테코 레벨3 회고] …" 가 우아한테크코스 시리즈에 있으니 "[우테코 전체 회고] …" 도 같은 시리즈입니다.
 * 태그가 같다는 까닭만으로는 넣지 않습니다. 시리즈에 넣지 않기로 한 글은 머리말에 standalone: true 를 적습니다.
 */
export type SeriesPost = { slug: string; title: string; category: string; series?: string; seriesOrder?: number; standalone?: boolean };

const mark = (title: string) => /^\s*\[([^\]]+)\]/.exec(title)?.[1].trim() ?? '';
const firstWord = (title: string) => mark(title).split(/\s+/)[0].toLowerCase();

/** [우테코 레벨3 회고] 에서 레벨3, [우테코 전체 회고] 에서 전체 */
export const markLevel = (title: string) => mark(title).split(/\s+/).slice(1).filter((w) => w !== '회고').join(' ') || undefined;

/** 이 글이 들어갈 것이 분명한 시리즈. 조금이라도 헷갈리면 undefined */
export function matchSeries(post: SeriesPost, posts: readonly SeriesPost[]) {
  const word = firstWord(post.title);
  if (!word || post.series || post.standalone) return undefined;
  const found = new Set(posts.filter((p) => p.series && p.slug !== post.slug && p.category === post.category && firstWord(p.title) === word).map((p) => p.series));
  return found.size === 1 ? [...found][0] : undefined;
}

/** 시리즈의 다음 회차. 공부 시리즈에 끼운 블로그 글(5.5 같은 번호)은 노트의 차례를 밀지 않습니다. */
export function nextOrder(series: string, category: string, posts: readonly SeriesPost[], atLeast = 1) {
  const orders = posts.filter((p) => p.series === series && p.category === category).map((p) => p.seriesOrder ?? 0);
  return Math.max(atLeast, Math.floor(Math.max(0, ...orders)) + 1);
}
