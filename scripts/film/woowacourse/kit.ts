/** 영상 장면들이 함께 쓰는 붓과 시간 도구 */
import { PAPER } from '@ds/tokens';
import { clamp, contour, ease, lerp, type Pt } from '@/app/about/puppet/painter';
import type { Person } from '@/app/about/puppet/person';
import { BLACK, LAMP, alpha, bit, seed } from '@/app/about/toon/set';
import { pen, rough, type Ctx } from '@/app/diary/story/props';
import { Scene } from '@/app/about/puppet/scenes';
import type { Cam } from './film';

/** 카메라를 뒤흔드는 정도를 스스로 정하는 장면 */
export abstract class Take extends Scene {
  jolt = 0;
  /** 부딪히는 순간 화면을 훅 당기는 정도 */
  kick = 0;
}

export const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
/** 양 끝이 아주 부드러운 0에서 1 */
export const silk = (t: number, a = 0, b = 1) => {
  const q = clamp((t - a) / (b - a));
  return q * q * q * (q * (q * 6 - 15) + 10);
};
type Stop = [at: number, x: number, y: number, w: number, deg?: number, back?: number];
/** [때, x, y, 너비, 기울기, 배경 배율] 을 멈칫거리지 않고 지나는 카메라 */
export const track = (...stops: Stop[]) => {
  const [x, y, w, deg, back] = [1, 2, 3, 4, 5].map((i) => (stops.length > 1 ? contour(...stops.map((s): [number, number] => [s[0], s[i] ?? (i === 5 ? 1 : 0)])) : () => stops[0][i] ?? (i === 5 ? 1 : 0)));
  return (t: number): Cam => ({ x: x(t), y: y(t), w: w(t), deg: deg(t), back: back(t) });
};
/** 컷을 나눕니다. [컷이 시작하는 때, 그 컷의 카메라] */
export const cuts = <S extends Scene>(...all: [number, (t: number, s: S) => Cam][]) => (t: number, s: Scene) => (all.findLast(([at]) => t >= at) ?? all[0])[1](t, s as S);
/** [때, 값] 을 부드럽게 잇는 값 */
export const keys = (...stops: [number, number][]) => contour(...stops);
export const arc = (a: Pt, b: Pt, q: number, up: number): Pt => [lerp(a[0], b[0], q), lerp(a[1], b[1], q) - Math.sin(q * Math.PI) * up];
/** 세 점을 지나는 부드러운 길 */
export const way = (pts: Pt[], q: number): Pt => {
  const at = pts.map((_, i) => i / (pts.length - 1));
  return [contour(...pts.map((p, i): [number, number] => [at[i], p[0]]))(q), contour(...pts.map((p, i): [number, number] => [at[i], p[1]]))(q)];
};

/** 번지는 빛. 움직여도 결이 돌지 않습니다. */
export function glow(c: Ctx, x: number, y: number, r: number, color: string, a: number) {
  if (a < 0.01 || r < 1) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, a * 0.55));
  g.addColorStop(0.45, alpha(color, a * 0.2));
  g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  bit(c, color === LAMP ? 'haze' : 'haze-pale', x, y, r, 30, a * 0.4);
}
/** 물음표를 적은 쪽지. 영상 내내 따라다니는 질문입니다. */
export function mark(c: Ctx, x: number, y: number, k = 1, deg = 0, a = 1, color: string = LAMP) {
  if (k < 0.02 || a < 0.02) return;
  c.save();
  c.globalAlpha *= a;
  c.translate(x, y);
  c.rotate((deg * Math.PI) / 180);
  c.scale(k, k);
  c.fillStyle = alpha(BLACK, 0.22);
  c.beginPath();
  c.ellipse(2.5, 4, 19, 19, 0, 0, 7);
  c.fill();
  const edge = Array.from({ length: 22 }, (_, i): Pt => [Math.cos((i / 22) * 6.283) * (18 + seed(i, 7) * 2.4), Math.sin((i / 22) * 6.283) * (18 + seed(i, 9) * 2.4)]);
  rough(c, edge, color, 1.7);
  c.strokeStyle = alpha(PAPER, 0.5);
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(0, 0, 14.5, 3.5, 4.7);
  c.stroke();
  pen(c, '?', 0, 1.5, 29, { color: BLACK });
  c.restore();
}
/** 입과 배의 자리. 사람을 한 번 그린 뒤부터 맞습니다. */
export const mouth = (one: Person): Pt => [one.x + one.face * one.k * (one.brow[0] + 7), one.k * (one.brow[1] + 17) - one.hop * one.k];
export const belly = (one: Person): Pt => [one.x + one.face * one.k * 5, -98 * one.k];
/** 부딪힌 자리에서 튀는 작은 조각들 */
export function chips(c: Ctx, x: number, y: number, s: number, n: number, color: string, far = 90, floor = 0) {
  if (s < 0 || s > 1.1) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.08 + 0.84 * seed(i, 11));
    const v = far * (1.4 + seed(i, 12) * 2);
    const px = x + Math.cos(a) * v * s;
    const py = Math.min(floor, y + Math.sin(a) * v * s + 330 * s * s);
    const r = (2.4 + seed(i, 13) * 4.6) * (1 - span(s, 0.7, 1.1));
    c.save();
    c.translate(px, py);
    c.rotate(s * (6 + i) * (i % 2 ? 1 : -1));
    rough(c, [[-r, -r * 0.5], [r * 0.3, -r], [r, r * 0.2], [-r * 0.2, r]], color, 1);
    c.restore();
  }
}
/** 켜졌다가 흩어지는 별 */
export function sparks(c: Ctx, x: number, y: number, s: number, n = 8, far = 60, k = 1.4) {
  if (s <= 0 || s >= 1) return;
  const out = 1 - (1 - s) ** 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + seed(i, 31);
    const r = far * (0.45 + seed(i, 32) * 0.7) * out;
    bit(c, i % 2 ? 'star-1' : 'star-0', x + Math.cos(a) * r, y + Math.sin(a) * r, k * (1 - s) * (0.7 + seed(i, 33) * 0.6), s * 160 + i * 40, 1 - s);
  }
}
/** 별빛 꼬리. at 은 지금(0)부터 지난 자리(1)까지를 냅니다. */
export function tail(c: Ctx, at: (back: number) => Pt, n = 22, w = 9, color: string = LAMP, a = 0.7) {
  c.lineCap = 'round';
  let last = at(0);
  for (let i = 1; i <= n; i++) {
    const now = at(i / n);
    c.strokeStyle = alpha(color, a * (1 - i / n) ** 1.6);
    c.lineWidth = w * (1 - i / n) + 0.4;
    c.beginPath();
    c.moveTo(...last);
    c.lineTo(...now);
    c.stroke();
    last = now;
  }
}
/** 붓으로 써 내려가듯 왼쪽부터 드러나는 손글씨. q 는 0에서 1 */
export function write(c: Ctx, say: string, x: number, y: number, size: number, q: number, color: string, wide: number) {
  if (q <= 0) return;
  c.save();
  if (q < 1) {
    c.beginPath();
    const right = x - wide / 2 - size * 0.3 + (wide + size * 0.8) * q;
    c.moveTo(x - wide, y - size);
    c.lineTo(right + size * 0.24, y - size);
    c.lineTo(right - size * 0.24, y + size);
    c.lineTo(x - wide, y + size);
    c.clip();
  }
  pen(c, say, x, y, size, { color });
  c.restore();
}
