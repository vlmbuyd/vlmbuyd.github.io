/**
 * 캔버스 그림이 스크롤을 붙잡지 않게 맞추는 박자.
 * 그리기가 벅찬 기기에서는 스크롤하는 동안 그림이 쉬고, 멈추면 그 자리에서 이어 움직입니다. 넉넉한 기기에서는 아무것도 달라지지 않습니다.
 * 스크롤하는 동안에는 셰이더를 만들거나 큰 그림을 올리는 일도 미룹니다(calm).
 */
const REST = 140; // 마지막 스크롤 뒤로 이만큼 조용하면 멈춘 것으로 봅니다
const LATE = 24; // 이보다 벌어진 화면은 늦은 것으로 셉니다(ms)

let moved = -1e4;
let seen = 0;
let late = 0;
if (typeof window !== 'undefined') window.addEventListener('scroll', () => (moved = performance.now()), { passive: true });

export const scrolling = () => performance.now() - moved < REST;
/** 이 기기에서 그리기가 벅찬지 */
export const weak = () => late >= 6;

/**
 * 그리는 고리마다 매 화면 부릅니다. 참이면 이번 화면은 그리지 않고 넘깁니다.
 * 여러 고리가 같은 화면에서 불러도 한 번만 셉니다.
 */
export function yields(now: number) {
  if (now !== seen) {
    const gap = now - seen;
    seen = now;
    // 한 번 벅차다고 본 뒤에는, 쉬는 동안 매끄러웠다고 다시 그리기 시작하지 않습니다. 멈춰 있을 때 잘 그리면 풀립니다.
    if (gap < 400 && !(weak() && scrolling())) late = Math.min(12, Math.max(0, late + (gap > LATE ? 1 : weak() ? -0.02 : -0.1)));
  }
  return weak() && scrolling();
}

/** 스크롤이 멎고 한 화면을 그린 뒤에 이어 갑니다. 무거운 준비를 이 사이사이에 나눠 넣습니다. */
export const calm = () =>
  new Promise<void>((ok) => {
    const look = () => (scrolling() ? setTimeout(look, REST) : ok());
    if (document.hidden) return void setTimeout(look, 0);
    requestAnimationFrame(() => setTimeout(look, 0));
  });
