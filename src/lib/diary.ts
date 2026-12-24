import { DIARY_YEARS, type DiaryCover } from '@/data/diary';
import { DIARY_BOOKS, inDiaryBook } from '@/data/diaryBooks';
import { getNotebook, type NotebookEntry } from './content';

const byDay = (a: NotebookEntry, b: NotebookEntry) => a.data.date.valueOf() - b.data.date.valueOf() || a.id.localeCompare(b.id, undefined, { numeric: true });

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
      const entries = groups.get(year)!.sort(byDay);
      return { year, entries, cover };
    });
}

/** 한 시기의 일기만 모은 책. 연도 페이지와 같은 일기를 기간으로 골라 봅니다. */
export function getDiaryBooks() {
  const all = getNotebook();
  return DIARY_BOOKS.map((book) => ({ ...book, entries: all.filter((e) => inDiaryBook(book, e.id)).sort(byDay) }));
}

/** 같은 날 적은 일기는 한 장에 이어 적습니다. 그래서 '몇 장'은 일기를 적은 날의 수입니다. */
export const daysOf = (entries: NotebookEntry[]) => new Set(entries.map((e) => e.data.date.toISOString().slice(0, 10))).size;
