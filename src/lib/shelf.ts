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

type Chapter = Series['data']['chapters'][number];

/** 노트가 그 장에 드는지. 시리즈 머리말의 chapters 에 적은 번호(seriesOrder)로 봅니다. */
export function inChapter(c: Pick<Chapter, 'from' | 'to' | 'orders'>, p: Post) {
  const o = p.data.seriesOrder ?? -1;
  if (c.orders) return c.orders.includes(o);
  return o >= (c.from ?? Infinity) && o <= (c.to ?? -Infinity);
}

/** 장 제목에서 번호만 꺼냅니다("3장 HTTP 메시지" → "3장"). 번호가 없는 제목이면 undefined 입니다. */
export const chapterName = (title: string) => /^\d+\s*장/.exec(title)?.[0].replace(/\s+/g, '');

/** 두 노트가 책의 같은 장을 정리했으면 그 장의 번호("3장") */
export function sharedChapter(series: Series, a: Post, b: Post) {
  const c = series.data.chapters.find((x) => inChapter(x, a) && inChapter(x, b));
  return c && chapterName(c.title);
}

/** 가장 최근에 손댄 때. 마지막 글의 날짜나 공부한 기간의 끝, 그것도 없으면 시작을 봅니다. 아직 아무것도 없으면 맨 뒤로 갑니다. */
export function lastActive({ data, posts }: Series) {
  const month = (m?: string) => (m ? new Date(m + '-01').valueOf() : 0);
  return Math.max(0, ...posts.map((p) => p.data.date.valueOf()), month(data.period?.to), month(data.period?.from));
}

/** 최근에 손댄 묶음부터 놓습니다. */
export const recentFirst = <T extends Series>(list: T[]) => [...list].sort((a, b) => lastActive(b) - lastActive(a));

/** 서재 첫 화면에 한 번에 보여 줄 묶음과 글의 수 */
export const SHELF_PREVIEW = 6;

const started = ({ data }: Series) => (data.period ? new Date(data.period.from + '-01').valueOf() : Infinity);

/** 공부 노트의 권 번호는 공부를 시작한 차례대로 매기고, 아직 시작하지 않은 책은 맨 뒤 번호를 받습니다. */
export function volumeNumber(series: Series, all: Series[]) {
  const study = all.filter((v) => v.data.kind === 'study').sort((a, b) => started(a) - started(b) || a.data.order - b.data.order);
  return study.findIndex((v) => v.id === series.id) + 1;
}

/** 공부 노트는 최근에 시작한 책부터 놓고, 아직 시작하지 않은 책은 맨 뒤에 둡니다. */
export const newestStudyFirst = (study: Series[]) =>
  [...study].sort((a, b) => {
    const [x, y] = [started(a), started(b)];
    if (x === Infinity || y === Infinity) return x === y ? a.data.order - b.data.order : x === Infinity ? 1 : -1;
    return y - x || b.data.order - a.data.order;
  });
