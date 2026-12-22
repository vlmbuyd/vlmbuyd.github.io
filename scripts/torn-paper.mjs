// 회고 사진에 쓰는 찢은 종이 모양을 만듭니다. 값을 고친 뒤 `node scripts/torn-paper.mjs` 를 돌리면 src/styles/torn-paper.css 가 새로 써집니다.
// 한 장은 두 겹입니다. 바깥 겹(paper)은 종이 자체, 안쪽 겹(print)은 그 위에 인화된 그림입니다.
// 찢은 변에서는 그림이 종이보다 들쭉날쭉하게 먼저 벗겨져 하얀 속지가 넓어졌다 좁아졌다 하고, 찢지 않은 변에는 인화지의 얇은 테두리만 남습니다.
import { writeFileSync } from 'node:fs';

/**
 * 변 하나의 값 [찢은 정도, 시작 깊이, 끝 깊이, 속지 너비]. 깊이와 너비는 짧은 변을 100 으로 본 크기입니다.
 * 찢은 정도가 0 이면 가위로 자른 변입니다. 장마다 어느 변을 얼마나 찢었는지가 달라야 틀로 찍어 낸 것처럼 보이지 않습니다.
 */
const SHEETS = [
  { seed: 11, top: [0, 0.4, 0.9, 1], right: [0.8, 0.8, 2.4, 1.7], bottom: [1, 2.6, 1, 2], left: [0, 0.8, 0.3, 1] },
  { seed: 29, top: [1, 2.4, 0.8, 1.9], right: [0, 0.4, 0.9, 1], bottom: [0, 0.9, 0.5, 1], left: [0.8, 2, 0.8, 1.6] },
  { seed: 47, top: [0.7, 0.8, 2, 1.6], right: [1, 2.3, 0.8, 1.9], bottom: [0, 0.9, 0.4, 1], left: [0, 0.5, 1, 1] },
  { seed: 63, top: [0, 0.9, 0.4, 1], right: [0, 0.4, 0.9, 1], bottom: [1, 1, 2.6, 2], left: [0.8, 0.8, 2.2, 1.7] },
  { seed: 82, top: [1, 1, 2.6, 2], right: [0.6, 2, 0.8, 1.5], bottom: [0, 0.5, 0.9, 1], left: [0, 0.3, 0.8, 1] },
  { seed: 97, top: [0, 0.9, 0.5, 1], right: [0, 0.8, 0.4, 1], bottom: [0.8, 0.8, 2, 1.7], left: [1, 2.4, 0.9, 1.9] },
];
const STEPS = 84;

const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** 0~1 구간을 n 칸으로 나눈 부드러운 잡음. -1~1 사이 값을 냅니다. */
function noise(rnd, n) {
  const at = Array.from({ length: n + 2 }, () => rnd() * 2 - 1);
  return (t) => {
    const x = t * n;
    const i = Math.min(n, Math.floor(x));
    const f = x - i;
    return at[i] + (at[i + 1] - at[i]) * f * f * (3 - 2 * f);
  };
}
/** 변 하나의 종이 깊이와 그림 깊이. 큰 굽이, 중간 굽이, 손끝에서 뜯긴 잔결을 겹칩니다. */
function side(rnd, [tear, from, to, core]) {
  const [wave, bend, nick, fray] = [3, 7, 17, 58].map((n) => noise(rnd, n));
  const [peel, chip, grit] = [4, 11, 52].map((n) => noise(rnd, n));
  const depth = (t) => Math.max(0.15, from + (to - from) * t + tear * (wave(t) * 0.6 + bend(t) * 0.5 + nick(t) * 0.32 + fray(t) * 0.2));
  // 사진의 네모 모양은 지킵니다. 깊이는 짧은 변의 4% 안쪽에 머물게 해, 찢긴 결은 보이되 사진이 파이거나 기울어 보이지 않게 합니다.
  // 속지는 고른 테두리가 아니라, 거의 사라졌다가 한쪽에서 넓게 벗겨지기를 되풀이합니다.
  const width = (t) => (tear ? Math.max(0.2, core * (0.7 + peel(t) * 0.45 + chip(t) * 0.25) + tear * grit(t) * 0.25) : core * 0.8);
  return { depth, inner: (t) => depth(t) + width(t) };
}
function outline(sides, pick) {
  const [top, right, bottom, left] = sides.map((s) => s[pick]);
  const along = (a, b, put) => Array.from({ length: STEPS }, (_, i) => put(a + ((b - a) * i) / STEPS));
  const p = [
    ...along(left(0), 100 - right(0), (x) => [x, top(x / 100)]),
    ...along(top(1), 100 - bottom(1), (y) => [100 - right(y / 100), y]),
    ...along(100 - right(1), left(1), (x) => [x, 100 - bottom(x / 100)]),
    ...along(100 - bottom(0), top(0), (y) => [left(y / 100), y]),
  ];
  return 'M' + p.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join('L') + 'Z';
}
const url = (d) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='${d}'/%3E%3C/svg%3E")`;

/** 속지의 종이 섬유 결. 짧은 가로 올이 드문드문 비치는 잡음입니다. */
const FIBER = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.5 .8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .36 0 0 0 0 .31 0 0 0 0 .24 0 0 0 1.1 -.42'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23f)'/%3E%3C/svg%3E")`;

const lines = SHEETS.flatMap((sheet, i) => {
  const rnd = random(sheet.seed);
  const sides = ['top', 'right', 'bottom', 'left'].map((k) => side(rnd, sheet[k]));
  return [`  --torn-paper-${i + 1}: ${url(outline(sides, 'depth'))};`, `  --torn-print-${i + 1}: ${url(outline(sides, 'inner'))};`];
});
writeFileSync(
  new URL('../src/styles/torn-paper.css', import.meta.url),
  `/* scripts/torn-paper.mjs 가 만든 파일입니다. 직접 고치지 않습니다. */\n:root {\n  --torn-fiber: ${FIBER};\n${lines.join('\n')}\n}\n`,
);
