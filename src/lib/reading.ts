/**
 * 독서 기록에서 읽어 낸 이야기를 문장으로 적습니다. 서재의 서평 전체 보기 머리에 놓습니다.
 * 자주 찾는 작가와 갈래, 요즘 읽은 책, 책을 펼치는 버릇을 한 줄씩 가볍게 적습니다. 권수나 목록은 늘어놓지 않습니다.
 * 느낌이나 까닭은 지어내지 않고, 두드러지는 것이 없으면 그 문장을 뺍니다.
 */
import type { Book } from './books';
import { josa } from './josa';

export type Reading = Pick<Book, 'title' | 'author' | 'categories' | 'status' | 'started' | 'finished'>;

/** 글자, 또는 힘주어 보여 줄 말. */
export type Piece = string | { text: string };

const SEASONS = ['겨울', '봄', '여름', '가을'];
const tally = (keys: string[]) => [...keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);

export function readingInsights(all: Reading[]): Piece[][] {
  const lines: Piece[][] = [];

  // 두 권 넘게 펼친 작가가 한 명으로 두드러질 때만 적습니다.
  const authors = tally(all.map((b) => b.author).filter(Boolean));
  if (authors[0]?.[1] > 1 && authors[0][1] !== authors[1]?.[1]) lines.push([{ text: authors[0][0] }, '의 책을 가장 자주 펼쳤습니다.']);

  const [first, second] = tally(all.flatMap((b) => b.categories));
  if (first?.[1] > 1) {
    const last = second?.[1] > 1 ? second[0] : first[0];
    lines.push([...(last === first[0] ? [] : [{ text: first[0] }, `${josa(first[0], '과')} `]), { text: last }, `${josa(last, '을')} 즐겨 읽습니다.`]);
  }

  const last = (key: 'started' | 'finished', of: Reading['status']) =>
    all.filter((b) => b.status === of && b[key]).sort((a, b) => b[key]!.localeCompare(a[key]!))[0]?.title;
  const named = (title: string, tail: string): Piece[] => ['『', { text: title }, `』${josa(title, '을')} ${tail}`];
  const done = last('finished', 'finished');
  const now = last('started', 'reading');
  if (done) lines.push(['최근에는 ', ...named(done, now ? '다 읽었고, 지금은 ' : '다 읽었습니다.'), ...(now ? named(now, '읽고 있습니다.') : [])]);
  else if (now) lines.push(['지금은 ', ...named(now, '읽고 있습니다.')]);

  // 새 책의 절반 넘게 한 계절에 몰려 있을 때, 읽는 중인 책이 여러 권일 때만 버릇으로 적습니다.
  const starts = all.flatMap((b) => (b.started ? [SEASONS[Math.floor((Number(b.started.slice(5, 7)) % 12) / 3)]] : []));
  const [season] = tally(starts);
  const seasonal = season?.[1] >= 4 && season[1] * 2 > starts.length;
  const many = all.filter((b) => b.status === 'reading').length >= 3;
  if (seasonal) lines.push([{ text: season[0] }, `에 새 책을 가장 많이 펼치${many ? '고, 여러 권을 함께 읽는 편' : '는 편'}입니다.`]);
  else if (many) lines.push(['여러 권을 함께 펼쳐 두고 읽는 편입니다.']);
  return lines;
}
