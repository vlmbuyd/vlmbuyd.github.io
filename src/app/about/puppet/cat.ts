/**
 * 곁에 있는 삼색 고양이. 뒷모습으로 앉아 있다가 옆으로 서고, 눕고, 달립니다.
 * 몸통은 엉덩이(r)에서 가슴(c)까지 휘는 띠 하나라, 어떤 자세로든 이어서 바뀝니다.
 */
import { DEG, Springs, clamp, ease, lerp, limb, rand, reach, shape, type Painter, type Pt } from './painter';

const BACK = {
  rx: 0, ry: -7, cx: 0, cy: -25, arch: 0, // 엉덩이, 가슴, 등의 굽음
  wr: 11.4, wm: 11.6, wc: 6.6, // 반폭
  hx: 0, hy: 2, ha: 0, // 머리
  legs: 0, // 다리가 나온 정도
  ax: 12, ay: 0, bx: 8, by: 0, // 앞발 (가까운, 먼)
  ex: 2, ey: 0, fx: -2, fy: 0, // 뒷발
  ta: 8, tc: -120, tl: 27, // 꼬리 각도, 말림, 길이
  eye: 1, happy: 0,
};
export type CatPose = typeof BACK;
type P = Partial<CatPose>;
/** 뒷모습이 기본이고, 나머지는 옆모습입니다. */
export const CAT = {
  back: BACK as P,
  sit: { rx: -4, ry: -10, cx: 6, cy: -23, arch: -10, wr: 10.6, wm: 9.4, wc: 6.8, hx: 3, hy: -1, ha: 0, legs: 1, ax: 12, ay: 0, bx: 8, by: 0, ex: 5, ey: 0, fx: 1, fy: 0, ta: 172, tc: 90, tl: 27, eye: 1, happy: 0 } as P,
  stand: { rx: -13, ry: -17, cx: 9, cy: -18, arch: -6, wr: 7.6, wm: 7.6, wc: 7, hx: 8, hy: -5, ha: 0, legs: 1, ax: 12, ay: 0, bx: 6, by: 0, ex: -12, ey: 0, fx: -17, fy: 0, ta: -128, tc: 60, tl: 27, eye: 1, happy: 0 } as P,
  loaf: { rx: -10, ry: -9, cx: 7, cy: -9.5, arch: -10, wr: 9.4, wm: 9.8, wc: 8.6, hx: 6, hy: -5, ha: 0, legs: 0, ax: 9, ay: 0, bx: 7, by: 0, ex: -8, ey: 0, fx: -9, fy: 0, ta: 176, tc: 40, tl: 24, eye: 1, happy: 0 } as P,
  sleep: { rx: -9, ry: -9, cx: 6, cy: -7.5, arch: -24, wr: 9.8, wm: 10, wc: 8, hx: 9, hy: 2.6, ha: 12, legs: 0, ax: 12, ay: 0, bx: 7, by: 0, ex: -8, ey: 0, fx: -9, fy: 0, ta: 150, tc: -150, tl: 30, eye: 0, happy: 0 } as P,
  stretch: { rx: -14, ry: -21, cx: 9, cy: -8, arch: 26, wr: 7.8, wm: 6.8, wc: 6.4, hx: 8, hy: -2, ha: -16, legs: 1, ax: 27, ay: 0, bx: 23, by: 0, ex: -14, ey: 0, fx: -18, fy: 0, ta: -86, tc: -40, tl: 28, eye: 0, happy: 1 } as P,
  crouch: { rx: -13, ry: -15, cx: 7, cy: -8, arch: 10, wr: 8.2, wm: 7.6, wc: 7, hx: 8, hy: -2, ha: -4, legs: 1, ax: 15, ay: 0, bx: 12, by: 0, ex: -9, ey: 0, fx: -13, fy: 0, ta: -150, tc: 70, tl: 27, eye: 1, happy: 0 } as P,
  roll: { rx: -11, ry: -8, cx: 8, cy: -8, arch: 22, wr: 9, wm: 9.2, wc: 8, hx: 11, hy: -7, ha: 158, legs: 1, ax: 8, ay: -24, bx: 13, by: -21, ex: -8, ey: -23, fx: -13, fy: -20, ta: 170, tc: -40, tl: 27, eye: 0, happy: 1 } as P,
  up: { rx: -5, ry: -13, cx: 5, cy: -34, arch: -8, wr: 9.4, wm: 8, wc: 7, hx: 3, hy: -3, ha: -10, legs: 1, ax: 17, ay: -36, bx: 14, by: -30, ex: 2, ey: 0, fx: -4, fy: 0, ta: 176, tc: 40, tl: 27, eye: 1, happy: 0 } as P,
};
export type CatPoseName = keyof typeof CAT;

export class Cat {
  s = new Springs<CatPose>(BACK);
  x = 0;
  y = 0;
  k = 1;
  face = 1;
  turned = 1;
  back = true; // 뒤통수가 보이는지
  pace = 0;
  gait = 0;
  wag = 1; // 꼬리를 흔드는 세기
  lick = 0;
  wiggle = 0;
  private shown = 1; // 뒤통수(1) 얼굴(-1)
  private t = rand(0, 50);
  private step_ = 0;
  private blink = 9;
  private nextBlink = 3;
  private ear = 0;
  private earSpeed = 0;
  private nextEar = 4;
  private tip = 0;
  private tipGoal = 0;
  private nextTip = 2;

  to(pose: CatPoseName | P, sec = 0.6, bounce = 0.14) {
    this.s.to(typeof pose === 'string' ? CAT[pose] : pose, sec, bounce);
    if (typeof pose === 'string') this.back = pose === 'back';
    return this;
  }
  flick() {
    this.earSpeed += 34;
  }
  step(dt: number) {
    this.t += dt;
    this.s.step(dt);
    this.turned += (this.face - this.turned) * (1 - Math.exp(-dt * 12));
    this.shown += ((this.back ? 1 : -1) - this.shown) * (1 - Math.exp(-dt * 13));
    this.gait += ((this.pace ? 1 : 0) - this.gait) * (1 - Math.exp(-dt * 9));
    this.x += this.pace * this.face * dt;
    this.step_ += (this.pace * dt) / (this.pace > 80 ? 62 : 30);
    this.blink += dt;
    if ((this.nextBlink -= dt) <= 0) {
      this.blink = 0;
      this.nextBlink = rand(2.5, 6);
    }
    this.earSpeed += (-this.ear * 1400 - this.earSpeed * 22) * dt;
    this.ear += this.earSpeed * dt;
    if ((this.nextEar -= dt) <= 0) {
      this.flick();
      this.nextEar = Math.random() < 0.3 ? 0.25 : rand(4, 10);
    }
    this.tip += (this.tipGoal - this.tip) * (1 - Math.exp(-dt * 4));
    if ((this.nextTip -= dt) <= 0) {
      this.tipGoal = rand(-36, 34) * this.wag;
      this.nextTip = rand(0.6, 2.6);
    }
  }

  draw(p: Painter) {
    const flip = Math.sign(this.turned || 1) * Math.max(0.2, Math.abs(this.turned));
    p.group(this.x, this.y, 0, this.k * flip, this.k, () => this.body(p));
  }

  private body(p: Painter) {
    const v = this.s.v;
    const g = this.gait;
    const run = clamp((this.pace - 60) / 60) * g;
    const ph = this.step_ * Math.PI * 2;
    const puff = 0.5 - 0.5 * Math.cos(this.t * 2.1);
    // 달릴 때는 등을 굽혔다 폅니다.
    const gather = Math.sin(ph);
    const wig = this.wiggle * Math.sin(this.t * 17) * 1.4;
    const lift = -run * Math.max(0, Math.sin(ph + 1.2)) * 7 + g * (1 - run) * Math.sin(ph * 2) * 0.7;
    const r: Pt = [v.rx + wig + run * gather * 4, v.ry + lift - run * gather * 2.5];
    const c: Pt = [v.cx - run * gather * 4, v.cy + lift + run * gather * 2.5];
    const [dx, dy] = [c[0] - r[0], c[1] - r[1]];
    const d = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / d, dy / d];
    const arch = ((v.arch - run * gather * 24) / 100) * d;
    const e = [v.wr * 0.72, v.wc * 0.5];
    const pts: Pt[] = Array.from({ length: 13 }, (_, i) => {
      const s = lerp(-e[0], d + e[1], i / 12);
      const u = s / d;
      const h = arch * 4 * u * (1 - u) * (u > 0 && u < 1 ? 1 : 0.3);
      return [r[0] + ux * s - uy * h, r[1] + uy * s + ux * h];
    });
    const fat = 1 + puff * 0.022;
    const w = (s: number) => lerp(shape([0, v.wr], [0.45, v.wm], [1, v.wc])(s), 0, 0) * Math.sqrt(clamp(Math.min(s * 5.2 + 0.1, (1 - s) * 7 + 0.42))) * fat;

    const paw = (x: number, y: number, off: number, front: boolean): Pt => {
      if (g < 0.01) return [x, y];
      const q = (((this.step_ + off) % 1) + 1) % 1;
      const L = lerp(6, 14, run);
      const [mid] = front ? c : r;
      const plant = lerp(0.55, 0.32, run);
      const u = q < plant ? q / plant : (q - plant) / (1 - plant);
      const fx = q < plant ? lerp(L, -L, u) : lerp(-L, L, ease(u));
      const fy = q < plant ? 0 : -Math.sin(u * Math.PI) * lerp(4, 10, run);
      return [lerp(x, mid + (front ? 3 : -1) + fx, g), lerp(y, fy, g)];
    };
    const leg = (root: Pt, foot: Pt, dark: boolean, bend: number) => {
      if (v.legs < 0.08) return;
      const end: Pt = [lerp(root[0], foot[0], v.legs), lerp(root[1], foot[1] - 1.8, v.legs)];
      const l = Math.max(9, Math.hypot(end[0] - root[0], end[1] - root[1]) * 0.53);
      const { joint } = reach(root, end, l, l, bend);
      const q = limb(root, joint, end, 0.5, 5);
      const f = shape([0, 4], [0.6, 2.7], [1, 2.8]);
      const pw = (s: number) => f(s) * Math.sqrt(clamp((1 - s) * 7 + 0.35));
      p.ribbon('edge', q, pw, { grow: 0.8 });
      p.ribbon(dark ? 'paw-black' : 'paw', q, pw);
    };
    const [cf, rf]: Pt[] = [[c[0] + ux * 1, c[1] + 3], [r[0] - 1, r[1] + 2]];
    // 꼬리
    const tail: Pt[] = [];
    let [x, y] = [r[0] - ux * v.wr * 0.75 * (this.back ? -0.2 : 1) + (this.back ? 6 : 0), r[1] - uy * v.wr * 0.4 + (this.back ? 4.4 : 0)];
    for (let i = 0; i <= 9; i++) {
      tail.push([x, y]);
      const s = i / 9;
      const sway = (Math.sin(this.t * 1.5 - s * 2.4) * 9 + Math.sin(this.t * 0.6) * 6) * this.wag * s * 1.4 + this.tip * s * s + run * Math.sin(ph - s * 3) * 22;
      const a = (lerp(v.ta, -168, run) + lerp(v.tc, 20, run) * s + sway) * DEG;
      [x, y] = [x + (Math.cos(a) * v.tl) / 9, Math.min(-1.6, y + (Math.sin(a) * v.tl) / 9)];
    }
    p.ribbon('paper', tail, 1.9, { grow: 0.6 });
    p.ribbon('edge', tail, (s) => 1.75 * Math.sqrt(clamp((1 - s) * 9 + 0.2)));
    leg(cf, paw(v.bx, v.by, run > 0.4 ? 0.12 : 0.5, true), false, 0.5);
    leg(rf, paw(v.fx, v.fy, run > 0.4 ? 0.56 : 0.1, false), true, -0.8);
    p.ribbon('edge', pts, w, { grow: 0.95 });
    p.ribbon('fur', pts, w);
    leg(rf, paw(v.ex, v.ey, run > 0.4 ? 0.46 : 0.6, false), false, -0.8);
    const near = paw(v.ax, v.ay, run > 0.4 ? 0 : 0, true);
    if (this.lick > 0.5) {
      near[0] += Math.sin(this.t * 6.5) * 1.2;
      near[1] += Math.sin(this.t * 6.5 + 1) * 2.4;
    }
    leg(cf, near, false, 0.5);

    // 머리. 뒤통수와 얼굴은 고개를 돌리는 사이에 바뀝니다.
    const turn = Math.max(0.12, Math.abs(this.shown));
    const bob = this.lick * Math.sin(this.t * 6.5) * 5;
    p.group(c[0] + v.hx, c[1] + v.hy - puff * 0.25, v.ha + bob, turn, 1, () => {
      const tilt = this.ear * 4;
      p.sprite(this.shown > 0 ? 'cat-back' : 'cat-face', 0, 0, 0, 1.02, 1.02, { warp: (a, b) => [a + (b < -9 && a > 2 ? tilt * clamp((-b - 9) / 8) : 0), b] });
      if (this.shown > 0) return;
      const shut = v.eye * (this.blink < 0.09 ? 1 - this.blink / 0.09 : clamp((this.blink - 0.12) / 0.12));
      for (const side of [-1, 1]) {
        const [ex, ey] = [side * 4.1, -5.4];
        if (shut > 0.4) {
          p.dot(ex, ey, 1, 1.5 * shut, { tint: [1, 1, 1] });
        } else {
          const bow = v.happy > 0.5 ? -1.4 : 1.2;
          p.ink([[ex - 1.9, ey], [ex - 1, ey + bow * 0.8], [ex, ey + bow], [ex + 1, ey + bow * 0.8], [ex + 1.9, ey]], 0.42, { taper: 0.3 });
        }
      }
    });
  }
}
