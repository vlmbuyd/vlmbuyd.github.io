/**
 * 발행할 때 글을 시리즈에 맞춥니다.
 * 시리즈 글이 분명한데 시리즈가 비어 있으면 다음 회차로 넣고, 처음 올리는 글의 회차가 비었거나 이미 올라간 글과 겹치면 다음 회차로 미룹니다.
 * 어느 시리즈인지 정하는 규칙은 src/lib/seriesMatch.ts 에 있습니다. 올리기 전에 발행 창에서 보여 주고, 글쓴이가 바꿀 수 있습니다.
 */
import { matchSeries, nextOrder, type SeriesPost } from '@/lib/seriesMatch';
import { isStandalone, seriesOf, type Place } from './place';
import type { Meta } from './frontmatter';

type Listed = SeriesPost & { path: string };
const live = (p: Listed) => p.path.startsWith('content/posts/');

/** 이 시리즈에 넣으면 몇 번째인지. 새 글은 빌드할 때 저장소 초안까지 보고 센 번호보다 앞서지 않습니다. */
export const comingOrder = (place: Place, posts: readonly Listed[], first: boolean) =>
  posts.some((p) => p.series === place.series) ? nextOrder(place.series!, posts, first ? place.seriesOrder : 1) : (place.seriesOrder ?? 1);

export const seriesFor = (meta: Pick<Meta, 'title' | 'category' | 'extra'>, posts: readonly Listed[]) =>
  matchSeries({ slug: '', title: meta.title, category: meta.category, series: seriesOf(meta.extra).series, standalone: isStandalone(meta.extra) }, posts.filter(live));

export type Settled = { place: Place; order: number; /** 비어 있던 시리즈를 새로 넣는지, 회차만 미루는지 */ joins: boolean };

/** 올릴 때 바꿀 시리즈와 회차. 바꿀 것이 없으면 undefined. posts 에는 이 글을 빼고 넘깁니다. */
export function settleSeries(meta: Pick<Meta, 'title' | 'category' | 'extra'>, posts: readonly Listed[], places: readonly Place[], first: boolean): Settled | undefined {
  const { series, seriesOrder } = seriesOf(meta.extra);
  const id = series ?? seriesFor(meta, posts);
  const place = id && places.find((p) => p.series === id);
  if (!place) return undefined;
  if (series && (!first || (seriesOrder !== undefined && !posts.some((p) => live(p) && p.series === series && p.seriesOrder === seriesOrder)))) return undefined;
  return { place, order: comingOrder(place, posts, first), joins: !series };
}
