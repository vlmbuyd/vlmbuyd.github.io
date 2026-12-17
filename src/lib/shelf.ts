import { isNote, type Post, type Series } from './content';

export const personalSeries = (series: Series) =>
  series.data.kind === 'writing' && series.posts.length > 0 && series.posts.every((p) => p.data.category === 'journal' || p.data.category === 'review');

export function seriesStatus({ data }: Series) {
  return data.status === 'done' ? '완결' : data.status === 'planned' ? '준비 중' : '쓰는 중';
}

/** 노트는 원래 장이나 아이템 번호, 공개 글은 묶음 안에서의 순서를 표시합니다. */
export function chapterNumber(post: Post, index: number) {
  const order = post.data.seriesOrder;
  const number = isNote(post) && Number.isInteger(order) ? order : index + 1;
  return String(number).padStart(2, '0');
}
