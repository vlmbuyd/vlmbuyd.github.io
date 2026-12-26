/**
 * 독서 기록에서 읽어 낸 이야기를 문장으로 적습니다. 서재의 서평 전체 보기 머리에 놓습니다.
 * 기록에 적힌 저자, 갈래, 별점, 읽은 때만 씁니다. 느낌이나 까닭은 지어내지 않고, 두드러지는 것이 없으면 그 문장을 뺍니다.
 */
import { josa, type Josa } from './josa';

export type Reading = {
  id: string;
  title: string;
  author: string;
  status: 'reading' | 'finished';
  /** 다 읽은 책은 다 읽은 해, 읽는 중인 책은 읽기 시작한 해 */
  year: string;
  stars: number;
  categories: string[];
};

/** 글자, 또는 힘주어 보여 줄 말(책이면 id). */
export type Piece = string | { text: string; book?: string };

const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const books = (n: number) => (COUNT[n] ? `${COUNT[n]} 권` : `${n}권`);

/** 가, 나와 다 + 조사 */
function list(items: Exclude<Piece, string>[], last?: Josa): Piece[] {
  return items.flatMap((item, i): Piece[] => {
    if (i === items.length - 1) return last ? [item, josa(item.text, last)] : [item];
    return [item, i === items.length - 2 ? josa(item.text, '과') + ' ' : ', '];
  });
}

const tally = (keys: string[]) => [...keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);

export function readingInsights(all: Reading[]): Piece[][] {
  const lines: Piece[][] = [];
  const title = (b: Reading) => ({ text: b.title, book: b.id });

  // 두 권 넘게 펼친 작가가 한 명으로 두드러질 때만 적습니다.
  const authors = tally(all.map((b) => b.author).filter(Boolean));
  if (authors[0]?.[1] > 1 && authors[0][1] !== authors[1]?.[1]) {
    const [author, n] = authors[0];
    lines.push([{ text: author }, '의 책을 가장 자주 펼쳤습니다. ', ...list(all.filter((b) => b.author === author).map(title)), `까지 모두 ${books(n)}입니다.`]);
  }

  const [first, second] = tally(all.flatMap((b) => b.categories));
  if (first?.[1] > 1) {
    const pair = second && second[1] > 1 ? [first, second] : [first];
    lines.push([
      ...list(pair.map(([text]) => ({ text })), '을'),
      ` 즐겨 읽습니다. ${all.length}권 가운데 ${pair.map(([name, n]) => `${name}${josa(name, '이')} ${n}권`).join(', ')}입니다.`,
    ]);
  }

  const best = all.filter((b) => b.stars === 5);
  if (best.length && best.length < 4) lines.push(['별 다섯 개를 준 책은 ', ...list(best.map(title)), '입니다.']);
  return lines;
}
