/**
 * 책을 어디까지 읽었는지. content/books/*.md 의 `status` 에 적습니다.
 * - done    : 끝까지 읽은 책
 * - part    : 읽었지만 끝까지 읽지는 않은 책. 지금 읽고 있다는 뜻이 아닙니다.
 * - reading : 지금 읽고 있는 책. 글쓴이가 그렇다고 말한 책에만 씁니다.
 */
export type BookStatus = 'finished' | 'part' | 'reading';

/** 고르는 줄에 놓는 차례. 그 상태의 책이 한 권도 없으면 화면에 올리지 않습니다. */
export const BOOK_STATUS: { id: BookStatus; label: string }[] = [
  { id: 'finished', label: '완독' },
  { id: 'part', label: '일부 읽음' },
  { id: 'reading', label: '읽는 중' },
];

export const statusLabel = (status: BookStatus) => BOOK_STATUS.find((x) => x.id === status)!.label;

export const toStatus = (value: unknown): BookStatus => (value === 'reading' || value === 'part' ? value : 'finished');

/** 다 읽은 책은 다 읽은 날, 아니면 펼친 날. 날짜까지 남지 않은 책은 `when` 의 연월로 봅니다. */
export const readAt = (b: { status: BookStatus; started?: string; finished?: string; when: string }) =>
  (b.status === 'finished' ? b.finished : b.started) ?? b.when.replace('.', '-');

/** 화면에 적는 때. "부터"는 지금 읽고 있는 책에만 붙입니다. */
export function readWhen(b: Parameters<typeof readAt>[0]) {
  if (b.status === 'finished' || !b.started) return b.when;
  return b.started.slice(0, 7).replace('-', '.') + (b.status === 'reading' ? '부터' : '');
}
