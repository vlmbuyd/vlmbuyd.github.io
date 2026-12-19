import { DIARY_YEARS, type DiaryCover } from '@/data/diary';
import { getNotebook, type NotebookEntry } from './content';

/** 처음과 마지막 기록 사이에 일기를 쓰지 않은 해도 연도만 표시합니다. */
export function getDiaryYears() {
  const groups = new Map<number, NotebookEntry[]>();
  for (const entry of getNotebook()) {
    const year = entry.data.date.getUTCFullYear();
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year)!.push(entry);
  }
  if (!groups.size) return [];
  const first = Math.min(...groups.keys());
  const last = Math.max(...groups.keys());
  return Array.from({ length: last - first + 1 }, (_, offset) => {
    const year = first + offset;
    const entries = groups.get(year) ?? [];
    const cover: DiaryCover = entries.length && DIARY_YEARS[year]
      ? DIARY_YEARS[year]
      : { title: '', note: '', pencil: 'blue', motif: 'pencil' };
    return { year, entries, cover };
  });
}
