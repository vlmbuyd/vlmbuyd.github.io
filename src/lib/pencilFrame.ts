/**
 * 화면 틀(목차 상자, 버튼 테두리, 세로 선)을 연필로 그은 것처럼 만드는 경로.
 * 실제 크기(px)를 받아 그 안에 그리므로, 상자가 길어져도 선의 떨림이 늘어나지 않습니다.
 * 같은 씨앗이면 늘 같은 선이 나와 다시 그려도 모양이 바뀌지 않습니다.
 */
import { rng } from '@ds/visuals/hash';

const f = (n: number) => Math.round(n * 10) / 10;

/**
 * 모서리가 둥근 상자를 한 획으로 두릅니다. 손으로 닫을 때처럼 끝이 시작점을 살짝 지나칩니다.
 * closed 를 주면 지나치는 획 없이 닫힌 모양만 돌려줘 칠하는 면으로 씁니다.
 */
export function boxPath(w: number, h: number, seed: string, radius = 14, closed = false) {
  const r = rng(`box:${seed}`);
  const j = (a: number) => (r() - 0.5) * a;
  const p = 1.5;
  const x0 = p;
  const y0 = p;
  const x1 = w - p;
  const y1 = h - p;
  const R = Math.max(2, Math.min(radius, (x1 - x0) / 2, (y1 - y0) / 2));
  // 긴 변일수록 가운데가 조금 더 휘지만, 2.4px 을 넘지 않게 둡니다.
  const bowX = Math.min(2.4, w / 120);
  const bowY = Math.min(2.4, h / 120);
  const sx = x0 + R + j(2);
  const sy = y0 + j(0.8);
  let d = `M${f(sx)} ${f(sy)}`;
  d += ` C${f(x0 + (x1 - x0) * 0.33)} ${f(y0 + j(bowX * 2))} ${f(x0 + (x1 - x0) * 0.66)} ${f(y0 + j(bowX * 2))} ${f(x1 - R)} ${f(y0 + j(0.8))}`;
  d += ` Q${f(x1 + j(0.8))} ${f(y0 + j(0.8))} ${f(x1 + j(0.6))} ${f(y0 + R)}`;
  d += ` C${f(x1 + j(bowY * 2))} ${f(y0 + (y1 - y0) * 0.33)} ${f(x1 + j(bowY * 2))} ${f(y0 + (y1 - y0) * 0.66)} ${f(x1 + j(0.6))} ${f(y1 - R)}`;
  d += ` Q${f(x1 + j(0.8))} ${f(y1 + j(0.8))} ${f(x1 - R)} ${f(y1 + j(0.6))}`;
  d += ` C${f(x0 + (x1 - x0) * 0.66)} ${f(y1 + j(bowX * 2))} ${f(x0 + (x1 - x0) * 0.33)} ${f(y1 + j(bowX * 2))} ${f(x0 + R)} ${f(y1 + j(0.6))}`;
  d += ` Q${f(x0 + j(0.8))} ${f(y1 + j(0.8))} ${f(x0 + j(0.6))} ${f(y1 - R)}`;
  d += ` C${f(x0 + j(bowY * 2))} ${f(y0 + (y1 - y0) * 0.66)} ${f(x0 + j(bowY * 2))} ${f(y0 + (y1 - y0) * 0.33)} ${f(x0 + j(0.6))} ${f(y0 + R)}`;
  if (closed) return `${d} Q${f(x0)} ${f(y0)} ${f(sx)} ${f(sy)}Z`;
  // 시작점을 1px 남짓 비켜 지나가며 끝냅니다. 겹친 자리가 연필 자국처럼 보입니다.
  const over = Math.min(26, (x1 - x0 - 2 * R) * 0.5 + R * 0.6);
  d += ` Q${f(x0 + j(0.8))} ${f(y0 + 1.2 + j(0.6))} ${f(x0 + R)} ${f(y0 + 1 + j(0.8))}`;
  d += ` T${f(x0 + R + over)} ${f(y0 - 0.4 + j(1))}`;
  return d;
}

/** 위에서 아래로 내려 긋는 세로 선. 길이에 따라 가운데가 살짝 휩니다. */
export function vlinePath(h: number, seed: string, x = 2) {
  const r = rng(`v:${seed}`);
  const j = (a: number) => (r() - 0.5) * a;
  const bow = Math.min(2.2, h / 160);
  return `M${f(x + j(0.6))} ${f(1 + r() * 2)} C${f(x + j(bow * 2))} ${f(h * 0.33)} ${f(x + j(bow * 2))} ${f(h * 0.66)} ${f(x + j(0.8))} ${f(h - 1 - r() * 3)}`;
}

/** 오른쪽에서 왼쪽으로 짧게 긋는 획. 32 x 8 안에 그립니다. */
export function tickPath(seed: string) {
  const r = rng(`t:${seed}`);
  const j = (a: number) => (r() - 0.5) * a;
  return `M${f(31 + j(0.8))} ${f(4 + j(1.6))} C${f(22 + j(3))} ${f(4 + j(2.4))} ${f(11 + j(3))} ${f(4 + j(2.4))} ${f(1 + j(0.8))} ${f(4 + j(1.8))}`;
}

/** 위에서 아래로 짧게 긋는 획. 8 x 100 안에 그리고 늘여 씁니다. 지금 읽는 자리 옆에 긋습니다. */
export function markPath(seed: string) {
  const r = rng(`m:${seed}`);
  const j = (a: number) => (r() - 0.5) * a;
  return `M${f(4 + j(1.4))} ${f(4 + r() * 4)} C${f(4 + j(3))} ${f(35 + j(8))} ${f(4 + j(3))} ${f(65 + j(8))} ${f(4 + j(1.4))} ${f(96 - r() * 4)}`;
}

/**
 * 오른쪽 변 가운데가 살짝 터진 상자. 터진 틈으로 옆의 그림까지 연필 줄을 이어 그을 때 씁니다.
 * 틈 아래에서 시작해 한 바퀴 돌고, 틈 위에서 바깥으로 살짝 빠져나가며 끝납니다. from, to 는 높이에 대한 비율입니다.
 */
export function openBoxPath(w: number, h: number, seed: string, radius = 14, from = 0.44, to = 0.6) {
  const r = rng(`open:${seed}`);
  const j = (a: number) => (r() - 0.5) * a;
  const p = 1.5;
  const x0 = p;
  const y0 = p;
  const x1 = w - p;
  const y1 = h - p;
  const R = Math.max(2, Math.min(radius, (x1 - x0) / 2, (y1 - y0) / 2));
  const bowX = Math.min(2.4, w / 120);
  const bowY = Math.min(2.4, h / 120);
  const ya = y0 + (y1 - y0) * from;
  const yb = y0 + (y1 - y0) * to;
  let d = `M${f(x1 + 2 + j(1))} ${f(yb - 3)}`;
  d += ` Q${f(x1 + j(0.6))} ${f(yb + 1)} ${f(x1 + j(0.6))} ${f(yb + 9)}`;
  d += ` C${f(x1 + j(bowY * 2))} ${f(yb + (y1 - R - yb) * 0.4)} ${f(x1 + j(bowY * 2))} ${f(yb + (y1 - R - yb) * 0.7)} ${f(x1 + j(0.6))} ${f(y1 - R)}`;
  d += ` Q${f(x1 + j(0.8))} ${f(y1 + j(0.8))} ${f(x1 - R)} ${f(y1 + j(0.6))}`;
  d += ` C${f(x0 + (x1 - x0) * 0.66)} ${f(y1 + j(bowX * 2))} ${f(x0 + (x1 - x0) * 0.33)} ${f(y1 + j(bowX * 2))} ${f(x0 + R)} ${f(y1 + j(0.6))}`;
  d += ` Q${f(x0 + j(0.8))} ${f(y1 + j(0.8))} ${f(x0 + j(0.6))} ${f(y1 - R)}`;
  d += ` C${f(x0 + j(bowY * 2))} ${f(y0 + (y1 - y0) * 0.66)} ${f(x0 + j(bowY * 2))} ${f(y0 + (y1 - y0) * 0.33)} ${f(x0 + j(0.6))} ${f(y0 + R)}`;
  d += ` Q${f(x0 + j(0.8))} ${f(y0 + j(0.8))} ${f(x0 + R)} ${f(y0 + j(0.6))}`;
  d += ` C${f(x0 + (x1 - x0) * 0.33)} ${f(y0 + j(bowX * 2))} ${f(x0 + (x1 - x0) * 0.66)} ${f(y0 + j(bowX * 2))} ${f(x1 - R)} ${f(y0 + j(0.8))}`;
  d += ` Q${f(x1 + j(0.8))} ${f(y0 + j(0.8))} ${f(x1 + j(0.6))} ${f(y0 + R)}`;
  d += ` C${f(x1 + j(bowY * 2))} ${f(y0 + R + (ya - y0 - R) * 0.4)} ${f(x1 + j(bowY * 2))} ${f(y0 + R + (ya - y0 - R) * 0.7)} ${f(x1 + j(0.6))} ${f(ya - 9)}`;
  d += ` Q${f(x1 + j(0.6))} ${f(ya - 1)} ${f(x1 + 3 + j(1))} ${f(ya + 3)}`;
  return d;
}
