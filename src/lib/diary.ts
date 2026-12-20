import { DIARY_YEARS, type DiaryCover } from '@/data/diary';
import { getNotebook, type NotebookEntry } from './content';

/**
 * 기록이 있는 해만 오래된 해부터 차례로 돌려줍니다. 비어 있는 해는 서가에도 두지 않습니다.
 * 한 해 안의 기록도 1월 1일부터 날짜순으로 둡니다. 일기장을 첫 장부터 넘기듯 읽을 수 있도록 합니다.
 * (목차, 달 묶음, 진행 줄, 방향키 넘김이 모두 이 순서를 따릅니다.)
 */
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
      const entries = groups.get(year)!.sort((a, b) => a.data.date.valueOf() - b.data.date.valueOf() || a.id.localeCompare(b.id, undefined, { numeric: true }));
      return { year, entries, cover };
    });
}
