/** 화면을 덮는 창이 떠 있는지. 보고 있지 않은 탭에 남아 있는 창은 세지 않습니다. */
export const sheetOpen = () => [...document.querySelectorAll('[aria-modal="true"]')].some((x) => x.checkVisibility());
