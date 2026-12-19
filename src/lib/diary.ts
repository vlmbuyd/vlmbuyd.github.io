import { DIARY_YEARS, type DiaryCover } from '@/data/diary';
import { getNotebook, type NotebookEntry } from './content';

/** 기록이 있는 해만 오래된 해부터 차례로 돌려줍니다. 비어 있는 해는 서가에도 두지 않습니다. */
export function getDiaryYears() {
  const groups = new Map<number, NotebookEntry[]>();
  for (const entry of getNotebook()) {
    const year = entry.data.date.getUTCFullYear();
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year)!.push(entry);
  }
  return [...groups.keys()]
    .sort((a, b) => a - b)
    .map((year) => {
      const cover: DiaryCover = DIARY_YEARS[year] ?? { title: '', note: '', pencil: 'blue', motif: 'pencil' };
      return { year, entries: groups.get(year)!, cover };
    });
}
