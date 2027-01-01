/**
 * 서평 책장을 묶는 두 가지 방법. 해마다(year) 또는 갈래마다(kind) 한 줄 띠로 나눕니다.
 * 갈래로 볼 때 책은 처음 적은 갈래에 한 번만 꽂습니다. 한 권뿐인 갈래는 줄이 휑해 보여서 '그 밖에'로 모으고, 어떤 갈래인지는 note 에 남깁니다.
 */
export type GroupBy = 'year' | 'kind';
export type BookGroup<T> = { name: string; note?: string; list: T[] };

export const REST = '그 밖에';

export function groupBooks<T extends { year: string; kind?: string }>(books: T[], by: GroupBy): BookGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const b of books) {
    const key = by === 'year' ? b.year : (b.kind ?? REST);
    groups.set(key, [...(groups.get(key) ?? []), b]);
  }
  if (by === 'year') return [...groups].map(([name, list]) => ({ name, list }));
  const lone = [...groups].filter(([name, list]) => name === REST || list.length === 1);
  const rest = new Set(lone.flatMap(([, list]) => list));
  const big = [...groups].filter(([name]) => !lone.some(([n]) => n === name)).sort((a, b) => b[1].length - a[1].length);
  return [
    ...big.map(([name, list]) => ({ name, list })),
    ...(rest.size ? [{ name: REST, note: lone.map(([n]) => n).filter((n) => n !== REST).join(', ') || undefined, list: books.filter((b) => rest.has(b)) }] : []),
  ];
}
