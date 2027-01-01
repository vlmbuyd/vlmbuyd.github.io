/**
 * 소개 페이지의 상자(WorkBox)에 꽂힌 카드의 자리 셈.
 * pos 는 맨 앞에 온 차례입니다. 소수면 그만큼 넘기는 중이고, 마지막 장 다음에는 첫 장이 이어집니다.
 */
const BEHIND = 3; // 맨 앞 장 뒤로 보이는 장수

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const round = (v: number) => Math.round(v * 1000) / 1000;

/** 맨 앞에서 몇 장 뒤인지. 앞으로 젖혀지는 중이면 -1 과 0 사이입니다. */
export function depth(i: number, pos: number, n: number) {
  const d = (((i - pos) % n) + n) % n;
  return d > n - 1 && n > 1 ? d - n : d;
}

export function deal(i: number, pos: number, n: number) {
  const d = depth(i, pos, n);
  const back = Math.min(BEHIND, n - 2); // 젖혀진 장이 맨 뒤로 돌아갈 때 불쑥 나타나지 않게 한 자리는 비워 둡니다
  const fallen = Math.max(0, -d);
  const deep = Math.max(0, d);
  return {
    transform: fallen ? `rotateX(${round(-92 * fallen)}deg)` : `translateY(calc(var(--peek) * ${round(-deep)})) scale(${round(1 - deep * 0.045)})`,
    opacity: round(fallen ? clamp((1 - fallen) / 0.3, 0, 1) : n === 1 ? 1 : clamp(Math.max(back, 0) + 1 - d, 0, 1)),
    dim: round(clamp(deep * 0.13, 0, 0.5)),
    z: fallen ? n + 1 : n - Math.ceil(deep),
  };
}

/** goal 이 맨 앞일 때 i 번째 장까지 몇 장을 넘겨야 하는지 */
export const nearest = (i: number, goal: number, n: number) => (((i - goal) % n) + n) % n;
