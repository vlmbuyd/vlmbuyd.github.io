import type { IconName } from './icons';
import type { To } from './useDesk';

export type Entry = { id: string; icon: IconName; title: string; hint?: string; text?: string; run: (to?: To) => void };

const flat = (v: string) => v.normalize('NFC').toLowerCase().replace(/\s+/g, '');

/** 제목이 맞는 것을 앞에, 본문에만 있는 것을 뒤에 둡니다. */
export function search(entries: Entry[], query: string, limit = 40) {
  const q = flat(query);
  if (!q) return entries.slice(0, 12);
  const scored = entries.flatMap((e, at) => {
    const title = flat(e.title);
    const i = title.indexOf(q);
    if (i >= 0) return [{ e, at, score: i === 0 ? 0 : 1 }];
    return e.text && flat(e.text).includes(q) ? [{ e, at, score: 2 }] : [];
  });
  return scored.sort((a, b) => a.score - b.score || a.at - b.at).slice(0, limit).map((x) => x.e);
}
