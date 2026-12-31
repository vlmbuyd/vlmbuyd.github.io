/**
 * 지금 편집기에 열려 있는 글들. 바깥에서 글을 고칠 때(desktop/outside.ts) 저장소만 고치면 열린 편집기가 옛 글로 덮어쓰므로,
 * 열려 있는 글은 꼭 그 편집기를 거칩니다. 여는 중이거나 닫으며 저장하는 중이면 끝날 때까지 기다립니다.
 */
import type { Meta } from './frontmatter';
import type { Draft } from './store';

export type Put = { done: number; missed: number; /** 넣기 바로 전과 바로 뒤의 블록들 */ was: string[]; now: string[] };
export type OpenPage = {
  /** 저장하지 않은 글자까지 든 지금 글 */
  read(): { draft: Draft; meta: Meta; blocks: string[] };
  /** before 를 after 로 바꾼 일을 화면과 커서를 움직이지 않고 넣고 저장합니다. label 을 주면 고치기 전을 지난 판에 남깁니다. */
  put(before: string[], after: string[], label?: string): Promise<Put>;
  info(patch: Partial<Pick<Meta, 'title' | 'description' | 'tags'>>, label?: string): Promise<void>;
};

const open = new Map<string, OpenPage>();
const waits = new Map<string, Promise<unknown>>();
const opening = new Map<string, () => void>();

function wait(id: string, until: Promise<unknown>) {
  const job = Promise.race([until.catch(() => {}), new Promise((done) => setTimeout(done, 5000))]).then(() => {
    if (waits.get(id) === job) waits.delete(id);
  });
  waits.set(id, job);
}

/** 곧 이 글을 편집기에 엽니다. 돌려준 함수를 부르면 열지 않기로 한 것입니다. */
export function willOpen(id: string) {
  wait(id, new Promise<void>((done) => opening.set(id, done)));
  return () => opening.get(id)?.();
}
export function joinOpen(id: string, page: OpenPage) {
  open.set(id, page);
  opening.get(id)?.();
  opening.delete(id);
  /** saving 은 닫으면서 하는 마지막 저장 */
  return (saving?: Promise<unknown>) => {
    if (open.get(id) === page) open.delete(id);
    if (saving) wait(id, saving);
  };
}
export async function openPage(id: string) {
  while (waits.has(id)) await waits.get(id);
  return open.get(id);
}
export const isOpen = (id: string) => open.has(id);
