/**
 * 일기 책 이야기의 소품. 소개 페이지의 이야기와 같은 붓(puppet/painter.ts)으로 칠하고 먹선을 두릅니다.
 */
import { PAPER } from '@ds/tokens';
import { clamp, ease, lerp, type Painter, type Pt, type Tint } from '@/app/about/puppet/painter';
import type { Person, Pose, Wear } from '@/app/about/puppet/person';
import { pop, wave } from '@/app/about/puppet/scenes';
import { BLACK, alpha, seed } from '@/app/about/toon/set';

export type Ctx = CanvasRenderingContext2D;

/** 칠하고 먹선을 두른 모양. 볼록한 모양만 받습니다. */
export function solid(p: Painter, pts: Pt[], tint: Tint, w = 1.3, a = 1) {
  p.flat(pts, tint, a);
  if (w) p.ribbon('line', [...pts, pts[0]], w, { alpha: a });
}
export const box = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y + 0.6], [x + w - 0.5, y + h], [x + 0.4, y + h - 0.4]];
export const oval = (x: number, y: number, rx: number, ry = rx, n = 22, from = 0, to = Math.PI * 2): Pt[] => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(lerp(from, to, i / n)) * rx, y + Math.sin(lerp(from, to, i / n)) * ry]);
export const line = (p: Painter, pts: Pt[], w = 1.2, a = 1, tint?: Tint) => p.ribbon('line', pts, w, { alpha: a, tint });

export const OLIVE: Tint = [0.55, 0.62, 0.44];
const MOSS: Tint = [0.42, 0.49, 0.34];
/** 군복. 머리는 저마다 다르고, 나는 늘 까만 머리입니다. */
export const soldier = (head: Wear['head'] = 'head', more: Partial<Wear> = {}): Wear => ({ head, top: 'cloth', sleeve: 'sleeve-cloth', legTint: [0.5, 0.57, 0.42], shoe: [0.36, 0.33, 0.32], tint: OLIVE, neck: 'collar', inner: OLIVE, ...more });

/** 고개를 따라 움직이는 자리에 그립니다. 사람을 그린 바로 뒤에 불러야 합니다. (0, 0)은 눈입니다. */
export const onHead = (p: Painter, one: Person, draw: () => void) => {
  const [x, y, deg] = one.brow;
  const big = one.wear.big ?? 1;
  p.group(one.x, 0, 0, one.k * (Math.sign(one.turned) || 1), one.k, () => p.group(x, y, deg, big, big, draw));
};
/** 방탄모 */
export const helmet = (p: Painter, one: Person, sprig = false) =>
  onHead(p, one, () => {
    p.group(-1, -7, -7, 0.95, 0.93, () => shell(p, sprig));
  });
const shell = (p: Painter, sprig: boolean) => {
  const dome: Pt[] = [[-54, -6], ...oval(-19, -13, 35.5, 34, 16, Math.PI, Math.PI * 2), [15, -9], [-18, -3]];
  solid(p, dome, MOSS, 1.5);
  line(p, [[-57, -5], [-40, -1], [-18, 0.4], [4, -3], [19, -8]], 2.4);
  for (const [a, b] of [[-40, -34], [-28, -40], [-8, -36]]) line(p, [[a, b], [a + 5, b - 2.6], [a + 9, b - 1]], 0.8, 0.5);
  line(p, [[8, -5], [10, 10], [2, 18]], 1, 0.8);
  if (sprig) solid(p, oval(-34, -44, 5, 3.4, 10), [0.95, 0.76, 0.78], 0.9);
};
/** 바닥에 벗어 둔 방탄모 */
export const offHelmet = (p: Painter, x: number, y: number, k = 1) => p.group(x + 19 * k, y + 3 * k, 0, k, k, () => shell(p, false));
/** 챙이 달린 전투모 */
export const cap = (p: Painter, one: Person) =>
  onHead(p, one, () => {
    solid(p, [[-49, -13], ...oval(-19, -20, 30.5, 26, 14, Math.PI, Math.PI * 2), [12, -14], [-18, -10]], OLIVE, 1.4);
    solid(p, [[2, -17], [16, -20], [29, -15], [27, -11.5], [12, -12]], MOSS, 1.2);
    line(p, [[-48, -20], [-20, -18], [11, -22]], 0.8, 0.6);
  });
/** 등에 진 커다란 군장. 사람보다 먼저 그립니다. */
export const pack = (p: Painter, one: Person) => {
  const [x, y] = one.brow;
  if (!x && !y) return;
  p.group(one.x, 0, 0, one.k * (Math.sign(one.turned) || 1), one.k, () =>
    p.group(x - 44, y + 52, 6, 1, 1, () => {
      solid(p, box(-19, -30, 34, 62), MOSS, 1.6);
      solid(p, oval(-2, -36, 21, 8.5), OLIVE, 1.4);
      solid(p, box(-23, 2, 14, 24), OLIVE, 1.1);
      line(p, [[-19, -12], [15, -11]], 1);
      line(p, [[-6, -28], [-7, 30]], 0.9, 0.6);
    }),
  );
};

/** 작은 노트. open 이면 펼친 채로 놓입니다. */
export const notebook = (p: Painter, x: number, y: number, deg = 0, k = 1, lines = 3) =>
  p.group(x, y, deg, k, k, () => {
    solid(p, box(-9, -13, 18, 26), [0.98, 0.95, 0.87], 1.2);
    solid(p, box(-9, -13, 4, 26), [0.8, 0.42, 0.34], 0.9);
    for (let i = 0; i < lines; i++) line(p, [[-2, -7 + i * 5], [6 - (i % 2) * 2, -7.4 + i * 5]], 0.7, 0.7);
  });

/** 다리 둘 달린 식탁 */
export function desk(p: Painter, a: number, b: number, top: number, wood: Tint = [0.72, 0.5, 0.38]) {
  for (const x of [a + 14, b - 14]) {
    const leg: Pt[] = [[x, top + 6], [x + 0.6, top / 2], [x, -1]];
    p.ribbon('edge', leg, 3.4, { grow: 1.2 });
    p.ribbon('paper', leg, 3.4, { tint: wood });
  }
  solid(p, [[a, top], [b, top], [b - 1, top + 9], [a + 1, top + 9]], wood, 1.5);
}
/** 국물이 든 그릇. full 은 남은 정도입니다. */
export function bowl(p: Painter, x: number, y: number, k = 1, tint: Tint = [0.98, 0.95, 0.88], soup: Tint | null = null, full = 1) {
  p.group(x, y, 0, k, k, () => {
    solid(p, [[-15, -11], [15, -11], [11, -2], [6, 0], [-6, 0], [-11, -2]], tint, 1.2);
    if (soup && full > 0.05) solid(p, oval(0, -11, 13.5 * Math.sqrt(full), 2.6, 16), soup, 0.8);
    line(p, [[-11, -6], [0, -5], [11, -6]], 0.7, 0.5);
  });
}
/** 모락모락 오르는 김 */
export const steam = (p: Painter, x: number, y: number, t: number, a = 0.4, n = 3) => {
  for (let i = 0; i < n; i++) line(p, Array.from({ length: 9 }, (_, j): Pt => [x + (i - (n - 1) / 2) * 9 + Math.sin(t * 1.7 + j * 0.7 + i * 2) * 2.6, y - j * 3.4 - ((t * 3 + i * 2) % 4)]), 0.9, a, [7, 7, 7]);
};

export const hand = () => getComputedStyle(document.body).getPropertyValue('--font-hand');
/** 손글씨 한 줄 */
export function pen(c: Ctx, say: string, x: number, y: number, size: number, { a = 1, deg = 0, color = PAPER as string, k = 1 } = {}) {
  if (a < 0.02 || k < 0.02) return;
  c.save();
  c.translate(x, y);
  c.rotate((deg * Math.PI) / 180);
  c.scale(k, k);
  c.globalAlpha *= clamp(a);
  c.fillStyle = color;
  c.font = `${size}px ${hand()}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(say, 0, 0);
  c.restore();
}
/** 붓으로 두른 말풍선. tail 은 꼬리가 향하는 쪽(-1 왼쪽, 1 오른쪽)입니다. */
export function bubble(c: Ctx, x: number, y: number, w: number, h: number, k: number, tail: -1 | 1, draw: () => void) {
  if (k < 0.02) return;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  const edge = (o: number) => {
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const r = 1 + Math.sin(a * 3 + 1) * 0.014 + o * 0.006;
      const q = (v: number, s: number) => Math.sign(v) * Math.abs(v) ** 0.72 * s * r;
      c.lineTo(q(Math.cos(a), w / 2), q(Math.sin(a), h / 2));
    }
    c.closePath();
  };
  const tip = () => {
    c.beginPath();
    c.moveTo(tail * w * 0.12, h / 2 - 3);
    c.quadraticCurveTo(tail * w * 0.22, h / 2 + 10, tail * w * 0.36, h / 2 + 15);
    c.quadraticCurveTo(tail * w * 0.34, h / 2 + 5, tail * w * 0.3, h / 2 - 6);
  };
  c.strokeStyle = BLACK;
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = PAPER;
  for (const [lw, o] of [[2.6, 0], [1.2, 1]]) {
    c.lineWidth = lw;
    edge(o);
    c.stroke();
  }
  tip();
  c.lineWidth = 2.6;
  c.stroke();
  c.fill();
  edge(-1);
  c.fill();
  draw();
  c.restore();
}

/** 캔버스에 칠하고 먹선을 두른 모양. 무대 그림과 같은 굵기의 삐뚤한 선입니다. */
export function rough(c: Ctx, pts: Pt[], fill: string | null, w = 1.6, close = true) {
  const trace = (o: number) => {
    c.beginPath();
    pts.forEach(([x, y], i) => c.lineTo(x + (seed(i + Math.round(x), 3 + o) - 0.5) * o, y + (seed(i + Math.round(y), 5 + o) - 0.5) * o));
    if (close) c.closePath();
  };
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = BLACK;
  if (fill) {
    trace(0);
    c.fillStyle = fill;
    c.fill();
  }
  for (const o of w ? [0.7, 1.6] : []) {
    trace(o);
    c.lineWidth = w * (o > 1 ? 0.6 : 1);
    c.stroke();
  }
}

/** 등에 비스듬히 멘 총. 사람보다 먼저 그립니다. */
export const rifle = (p: Painter, one: Person) => {
  const [x, y] = one.brow;
  if (!x && !y) return;
  p.group(one.x, 0, 0, one.k * (Math.sign(one.turned) || 1), one.k, () =>
    p.group(x - 34, y + 44, -16, 1, 1, () => {
      const dark: Tint = [0.3, 0.32, 0.34];
      solid(p, box(-2, -62, 3.4, 40), dark, 0.9);
      solid(p, box(-3.6, -26, 7, 32), dark, 1);
      solid(p, [[-3.6, 4], [3.6, 4], [7, 34], [-3, 35]], dark, 1);
    }),
  );
};

/** 흩날리는 작은 것들(꽃잎, 눈). 손끝이 지나가면 바람이 입니다. */
export class Drift {
  private all: { x: number; y: number; z: number; r: number; vx: number; vy: number; a: number }[];
  constructor(n: number, private area: { x: number; y: number; w: number; h: number }, private fall: number, private side: number) {
    this.all = Array.from({ length: n }, (_, i) => ({ x: area.x + seed(i, 1) * area.w, y: area.y + seed(i, 2) * area.h, z: 0.55 + seed(i, 3) * 0.75, r: seed(i, 4) * 6.28, vx: 0, vy: 0, a: seed(i, 5) }));
  }
  push(x: number, y: number, dx: number, dy: number) {
    let n = 0;
    for (const q of this.all) {
      const d = Math.hypot(q.x - x, q.y - y);
      if (d > 74) continue;
      n++;
      q.vx += dx * (1 - d / 74) * 3.4;
      q.vy += dy * (1 - d / 74) * 3 - 5 * (1 - d / 74);
    }
    return n > 0;
  }
  step(dt: number, t: number) {
    const { x, y, w, h } = this.area;
    for (const q of this.all) {
      const f = Math.exp(-dt * 1.7);
      [q.vx, q.vy] = [q.vx * f, q.vy * f];
      q.x += (this.side * q.z + Math.sin(t * 0.9 + q.a * 20) * 9 + q.vx) * dt;
      q.y += (this.fall * q.z + q.vy) * dt;
      q.r += dt * (0.7 + q.a + Math.abs(q.vx) * 0.03);
      if (q.y > y + h) [q.y, q.x] = [y, x + ((q.a * 977 + t * 31) % 1) * w];
      if (q.x > x + w) q.x -= w;
      if (q.x < x) q.x += w;
    }
  }
  /** near 가 참이면 사람 앞에 떨어지는 것들만 그립니다. */
  draw(c: Ctx, near: boolean, color: string, kind: 'petal' | 'snow', a = 1) {
    for (const q of this.all) {
      if (q.z > 0.95 !== near) continue;
      c.save();
      c.translate(q.x, q.y);
      c.rotate(q.r);
      c.fillStyle = alpha(color, a * (0.62 + q.a * 0.34));
      c.beginPath();
      const k = q.z * (kind === 'petal' ? 5.4 : 3.1);
      if (kind === 'petal') {
        c.scale(1, 0.45 + 0.5 * Math.abs(Math.sin(q.r * 1.3)));
        c.moveTo(k, 0);
        c.quadraticCurveTo(k * 0.2, -k * 0.95, -k * 0.95, -k * 0.34);
        c.lineTo(-k * 0.62, 0);
        c.lineTo(-k * 0.95, k * 0.34);
        c.quadraticCurveTo(k * 0.2, k * 0.95, k, 0);
      } else for (let i = 0; i < 7; i++) c.lineTo(Math.cos(i * 0.9) * k * (0.8 + 0.3 * seed(i, 8)), Math.sin(i * 0.9) * k * (0.8 + 0.3 * seed(i, 9)));
      c.fill();
      c.restore();
    }
  }
}

/** 노트를 왼쪽 가슴에 넣습니다. */
export const TO_HEART: Partial<Pose> = { mx: 20, my: -92, ma: -140, nx: 70, ny: -52, up: 0, eye: 0.2, smile: 0.6, head: 10 };
export { clamp, ease, lerp, pop, wave };

/** 붓으로 두른 뭉게구름. n 이 다르면 모양도 다릅니다. */
export function cloud(c: Ctx, x: number, y: number, r: number, color: string, a = 1, n = 0) {
  if (r < 1 || a < 0.02) return;
  const lumps = [[-1.5, 0.12, 0.62], [-0.85, -0.42, 0.8], [0.02, -0.72, 0.95], [0.86, -0.4, 0.82], [1.55, 0.1, 0.62], [0.7, 0.24, 0.7], [-0.6, 0.26, 0.7], [0, 0.1, 0.9]];
  const put = (more: number) => {
    c.beginPath();
    lumps.forEach(([px, py, q], i) => {
      const k = q * r * (0.9 + seed(i, n + 3) * 0.2) + more;
      c.moveTo(x + px * r + k, y + py * r);
      c.arc(x + px * r, y + py * r, k, 0, Math.PI * 2);
    });
  };
  c.save();
  c.globalAlpha *= a;
  c.fillStyle = BLACK;
  put(Math.min(1.7, 0.5 + r * 0.05));
  c.fill();
  c.fillStyle = color;
  put(0);
  c.fill();
  c.restore();
}
