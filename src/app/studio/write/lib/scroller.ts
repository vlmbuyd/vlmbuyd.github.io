/** 글이 스크롤되는 틀. 웹에서는 창 전체이고, 앱에서는 나란히 놓인 칸(data-pane) 하나입니다. */
export const paneOf = (el: Element) => el.closest<HTMLElement>('[data-pane]');

export function frameOf(el: Element) {
  const pane = paneOf(el);
  if (!pane) return { left: 0, top: 0, right: innerWidth, bottom: innerHeight, /** 스크롤 막대를 뺀 오른쪽 끝 */ inner: document.documentElement.clientWidth };
  const { left, top, right, bottom } = pane.getBoundingClientRect();
  return { left, top, right, bottom, inner: left + pane.clientWidth };
}
export const scrolledIn = (el: Element) => paneOf(el)?.scrollTop ?? window.scrollY;
export const scrollIn = (el: Element, top: number) => (paneOf(el) ?? window).scrollBy({ top, behavior: 'instant' });
