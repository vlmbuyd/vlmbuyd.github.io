/**
 * 조용히 움직이는 소품과 방에 번지는 빛. 가습기의 김, 라바 램프, 줄에 달린 전구, 도는 팬, 노래에 맞춰 숨 쉬는 스피커, 지금 시각을 보여 주는 시계입니다.
 * 모니터의 빛은 화면 둘레와 책상과 마루로 번지고, 화면이 바뀌는 만큼 아주 조금씩 흔들립니다. 자리는 방 그림(1800 x 1600) 좌표로 적습니다.
 */
import { clamp, during, lerp, span, type Painter, type Pt, type Tint } from '@/app/about/puppet/painter';
import { SCREENS, UNIT, at, type ScreenName, type Screens } from './screens';

export const MISTER: Pt = [624, 1006];
const LAVA: Pt = [428, 1146];
const CLOCK: Pt = [900, 873];
/** 창가 줄에 달린 전구 */
const BULBS: Pt[] = [[389, 69], [447, 90], [508, 104], [567, 98], [628, 75], [687, 61], [749, 70], [808, 91], [872, 110], [931, 109], [994, 89], [1053, 67], [1116, 60], [1175, 75], [1240, 97], [1298, 104], [1359, 91], [1417, 68]];
const FANS: [number, number, Tint][] = [[682, 1058, [0.2, 0.8, 1]], [682, 1100, [0.2, 0.8, 1]], [1121, 1058, [1, 0.35, 0.7]], [1121, 1100, [1, 0.35, 0.7]]];
const RINGS: [number, number, Tint][] = [[339, 857, [1, 0.3, 0.62]], [1493, 850, [0.3, 0.9, 1]]];
/** 화면마다 번지는 빛깔과 세기 */
const GLOW: [ScreenName, Tint, number][] = [
  ['main', [0.2, 0.42, 1], 0.5], ['page', [0.86, 0.5, 0.72], 0.5], ['big', [0.34, 0.36, 1], 0.42], ['tube', [0.24, 0.4, 1], 0.4], ['graph', [0.9, 0.6, 0.3], 0.22],
  ['left', [0.2, 0.6, 0.95], 0.3], ['right', [0.9, 0.3, 0.75], 0.3], ['mid-l', [0.8, 0.3, 0.8], 0.22], ['mid-r', [0.25, 0.55, 1], 0.22], ['high-l', [0.2, 0.6, 1], 0.2], ['high-r', [0.5, 0.4, 1], 0.2], ['tall-l', [0.4, 0.45, 1], 0.22], ['tall-r', [0.55, 0.35, 1], 0.22],
];
const soft = (p: Painter, [x, y]: Pt, rx: number, ry: number, tint: Tint, alpha: number) => p.sprite('soft', x, y, 0, rx / 10, ry / 10, { tint, alpha });
/** 천천히 흔들리는 세기. 1 언저리입니다. */
const waver = (t: number, i: number) => 1 + 0.1 * Math.sin(t * 0.9 + i * 2.1) + 0.06 * Math.sin(t * 2.3 + i * 1.3);

/** 화면에서 나와 방에 번지는 빛 */
function light(p: Painter, t: number, dim: number) {
  const on = 1 - dim * 0.7;
  GLOW.forEach(([name, tint, power], i) => {
    const [a, b, c, d] = SCREENS[name];
    const mid: Pt = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4];
    soft(p, mid, (b[0] - a[0]) * 0.95, (d[1] - a[1]) * 1.1, tint, power * waver(t, i) * on);
  });
  // 책상 위와 내 둘레, 마루로 흘러내린 빛
  soft(p, at(714, 968), 92, 22, [0.2, 0.5, 1], 0.5 * waver(t, 1) * on);
  soft(p, at(1086, 968), 92, 22, [0.95, 0.42, 0.66], 0.42 * waver(t, 2) * on);
  soft(p, at(900, 985), 120, 74, [0.36, 0.38, 0.95], 0.46 * waver(t, 3) * on);
  soft(p, at(900, 1210), 150, 62, [0.24, 0.22, 0.72], 0.34 * waver(t, 4) * on);
}

/** 가습기 주둥이에서 피어올라 옆으로 풀리는 김 */
function mist(p: Painter, t: number) {
  const [x, y] = at(MISTER[0], MISTER[1] - 31 * UNIT);
  const N = 22;
  for (let i = 0; i < N; i++) {
    const v = t / 9 + i / N;
    const u = v % 1;
    const n = i * 2.4 + Math.floor(v) * 1.7; // 피어오를 때마다 조금씩 다른 길로 흩어집니다
    const r = lerp(2.4, 23, u ** 0.85);
    // 위로 갈수록 창가 바람에 옆으로 눕습니다
    const [px, py] = [x + Math.sin(u * 6 - t * 0.5) * (0.6 + 6 * u) + Math.sin(n) * 7 * u + u * u * 26, y - 1 - u * 92];
    p.sprite('puff', px, py, n * 57 + t * (i % 2 ? 9 : -9), r / 10, (r / 10) * 0.92, { tint: [0.66, 0.76, 0.98], alpha: clamp(u / 0.04) * (1 - span(u, 0.4, 1)) * lerp(0.8, 0.4, u) });
  }
}

function lava(p: Painter, t: number) {
  const [x, y] = at(...LAVA);
  const k = 1.12;
  p.shine = true;
  soft(p, [x, y - 28], 62, 52, [1, 0.34, 0.42], 0.46 * waver(t, 7));
  p.shine = false;
  p.group(x, y, 0, k, k, () => {
    p.wash = [0.82, 0.76, 0.92];
    p.sprite('lava', 0, 0);
    p.wash = [1, 1, 1];
    p.shine = true;
    soft(p, [0, -26], 12, 20, [1, 0.3, 0.36], 0.6);
    p.blob('paper', 0, -15.6, 7, 2.4, { tint: [1, 0.5, 0.36] });
    for (let i = 0; i < 4; i++) {
      // 데워진 방울은 길쭉하게 떠오르고, 식으면 동그랗게 가라앉습니다
      const q = t * (0.17 + i * 0.023) + i * 1.7;
      const h = 0.5 - 0.5 * Math.cos(q);
      const pull = Math.sin(q) * 0.2;
      const r = [3, 2.3, 2.7, 1.7][i] * lerp(1.1, 0.78, h);
      p.blob('paper', Math.sin(q * 1.4 + i * 2) * 2 * (1 - h * 0.6), lerp(-17, -35.4, h), r * (1 - pull), r * (1 + pull), { tint: [1, 0.46 + h * 0.14, 0.38], alpha: 0.92 });
    }
    p.shine = false;
  });
}

/** 일곱 획 숫자. 획의 순서는 위, 오른쪽 위, 오른쪽 아래, 아래, 왼쪽 아래, 왼쪽 위, 가운데입니다. */
const DIGITS = [0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110, 0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111];
const STROKES: [Pt, Pt][] = [[[0, 0], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [1, 2]], [[0, 2], [1, 2]], [[0, 1], [0, 2]], [[0, 0], [0, 1]], [[0, 1], [1, 1]]];
function clock(p: Painter, t: number) {
  const [x, y] = at(...CLOCK);
  const now = new Date();
  const digits = [now.getHours(), now.getMinutes()].flatMap((n) => [Math.floor(n / 10), n % 10]);
  p.wash = [0.72, 0.66, 0.86];
  p.sprite('clock', x, y);
  p.wash = [1, 1, 1];
  p.shine = true;
  soft(p, [x, y - 5.5], 26, 13, [0.2, 0.8, 0.9], 0.34);
  const tint: Tint = [0.42, 0.95, 1];
  digits.forEach((n, i) => {
    const left = x + [-11, -5.6, 2.2, 7.6][i];
    STROKES.forEach(([a, b], j) => {
      if ((DIGITS[n] >> j) & 1) p.ribbon('paper', [[left + a[0] * 3.3, y - 8.6 + a[1] * 3], [left + b[0] * 3.3, y - 8.6 + b[1] * 3]], 0.52, { tint });
    });
  });
  if (t % 1 < 0.55) for (const dy of [-7, -4.2]) p.dot(x, y + dy, 0.62, 0.62, { tint: [4, 9, 9.6] });
  p.shine = false;
}

export function props(p: Painter, t: number, screens: Screens) {
  p.shine = true;
  light(p, t, screens.dim);
  BULBS.forEach(([x, y], i) => soft(p, at(x, y), 11, 11, [1, 0.74, 0.36], 0.34 + 0.3 * Math.sin(t * (0.7 + (i % 5) * 0.17) + i * 2.4)));
  for (const [i, [x, y, c]] of FANS.entries()) {
    const [cx, cy] = at(x, y);
    for (const o of [0, 2.09, 4.19])
      p.ribbon('paper', Array.from({ length: 5 }, (_, j): Pt => {
        const a = t * 4.4 + i + o + j * 0.17;
        return [cx + Math.cos(a) * 5.8, cy + Math.sin(a) * 5.8];
      }), 0.7, { tint: c, alpha: (s) => s * 0.9 });
  }
  const beat = Math.exp(-((t * 0.806) % 1) * 3.4) * screens.music;
  for (const [x, y, c] of RINGS) soft(p, at(x, y), 28 + beat * 7, 28 + beat * 7, c, 0.32 + beat * 0.3);
  p.shine = false;
  lava(p, t);
  clock(p, t);
  const [mx, my] = at(...MISTER);
  p.sprite('soft', mx, my + 0.5, 0, 1.7, 0.4, { tint: [0.02, 0.02, 0.06], alpha: 0.7 });
  p.wash = [0.74, 0.76, 0.96];
  p.sprite('mister', mx, my);
  p.wash = [1, 1, 1];
  p.shine = true;
  soft(p, [mx, my - 5], 22, 14, [0.2, 0.75, 1], 0.4 + 0.08 * Math.sin(t * 1.1));
  p.shine = false;
  mist(p, t);
}
