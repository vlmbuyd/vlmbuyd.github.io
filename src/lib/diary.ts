import { DIARY_YEARS, type DiaryCover } from '@/data/diary';
import { getNotebook, type NotebookEntry } from './content';

/** 표지만 있는 해와 아직 표지를 고르지 않은 새해도 서재에 함께 놓습니다. */
export function getDiaryYears() {
  const groups = new Map<number, NotebookEntry[]>();
  for (const entry of getNotebook()) {
    const year = entry.data.date.getUTCFullYear();
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year)!.push(entry);
  }
  const years = new Set([...Object.keys(DIARY_YEARS).map(Number), ...groups.keys()]);
  return [...years].sort((a, b) => a - b).map((year) => {
    const entries = groups.get(year) ?? [];
    const cover: DiaryCover = DIARY_YEARS[year] ?? {
      title: `${year}년의 기록`, note: '', pencil: 'blue', motif: 'pencil',
    };
    if (!entries.length) {
      return { year, entries, cover: { ...cover, title: '비워 둔 한 장', note: `${year}년에 쓴 기록은 아직 없습니다.` } };
    }
    return { year, entries, cover };
  });
}
