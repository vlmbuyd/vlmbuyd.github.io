import { isNote, type Post, type Series } from './content';

export const personalSeries = (series: Series) =>
  series.data.kind === 'writing' && series.posts.length > 0 && series.posts.every((p) => p.data.category === 'journal' || p.data.category === 'review');

/** 스터디는 공부한 기간을, 그 밖의 묶음은 쓰는 중인지를 보여 줍니다. */
export function seriesStatus({ data }: Series) {
  if (data.period) {
    const month = (m: string) => m.replace('-', '.');
    return `${month(data.period.from)} ~ ${data.period.to ? month(data.period.to) : '진행 중'}`;
  }
  return data.status === 'done' ? '마무리' : data.status === 'planned' ? '준비 중' : '쓰는 중';
}

/** 노트는 원래 장이나 아이템 번호, 공개 글은 묶음 안에서의 순서를 표시합니다. */
export function chapterNumber(post: Post, index: number) {
  const order = post.data.seriesOrder;
  const number = isNote(post) && Number.isInteger(order) ? order : index + 1;
  return String(number).padStart(2, '0');
}
