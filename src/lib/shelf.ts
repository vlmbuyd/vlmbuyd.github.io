import type { Series } from './content';

export const personalSeries = (series: Series) =>
  series.data.kind === 'writing' && series.posts.length > 0 && series.posts.every((p) => p.data.category === 'journal' || p.data.category === 'review');

export function seriesStatus({ data }: Series) {
  return data.status === 'done' ? '완결' : data.status === 'planned' ? '준비 중' : '쓰는 중';
}
