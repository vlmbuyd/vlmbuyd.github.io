/**
 * 곁에 있는 검은 고양이. 큰 귀와 동그란 흰 눈을 하고 나와 같은 노란 목도리를 둘렀습니다. 뒷모습으로 앉아 있다가 돌아보고, 걷고, 눕고, 달립니다.
 * 고양이답게 보이는 것은 순서입니다. 눈과 고개가 먼저 가고, 가슴과 엉덩이가 따라가고, 꼬리가 맨 나중에 끌려옵니다.
 * - 몸이 검어서 겹치는 다리와 허벅지, 꼬리는 둘레에 밝은 틈(RIM)을 두어 나눕니다.
 * - 고개는 공처럼 돕니다. 눈, 코, 수염이 얼굴 위를 미끄러져 뒤통수로 넘어갑니다.
 * - 꼬리는 마디마다 스프링이 달려 뿌리의 움직임이 끝으로 흘러갑니다.
 */
import { DEG, Springs, cap, clamp, ease, even, lerp, limb, rand, reach, shape, span, type Name, type Painter, type Pt, type Tint } from './painter';

const BACK = {
  rx: 0, ry: -7.8, cx: 0, cy: -20.5, arch: 0, // 엉덩이, 가슴, 등의 굽음(- 위로 둥글게)
  wr: 12.6, wm: 9.7, wc: 5.4, // 반폭
  th: 0, tx: 2, ty: 2, // 허벅지의 크기와 자리
  hx: 0, hy: -3.6, ha: 0, // 머리의 자리와 갸웃한 각도
  yaw: 180, pitch: 0, // 고개를 돌린 각도. 0이면 정면, 180이면 뒤통수
  ears: 0, eye: 1, happy: 0, yawn: 0, // 귀를 눕힌 정도, 눈, 웃는 눈, 하품
  legs: 0, // 다리가 나온 정도
  ax: 9, ay: 0, bx: 6, by: 0, // 앞발 (가까운, 먼)
  ex: 2, ey: 0, fx: -2, fy: 0, // 뒷발
  bk: 1, // 뒷모습인 정도
  ta: 16, tc: -118, tl: 33, // 꼬리 각도, 말림, 길이
};
export type CatPose = typeof BACK;
type P = Partial<CatPose>;
const SIDE: P = { bk: 0, yaw: 27, pitch: 0, ears: 0, eye: 1, happy: 0, yawn: 0, ha: 0, tl: 32 };
/** 뒷모습이 기본이고, 나머지는 옆모습입니다. */
export const CAT = {
  back: BACK as P,
  sit: { ...SIDE, rx: -5, ry: -9.6, cx: 4.6, cy: -21, arch: -9, wr: 9.8, wm: 9.2, wc: 6.6, th: 8, tx: 1.5, ty: 1.6, hx: 2.6, hy: -5, legs: 1, ax: 9.5, ay: 0, bx: 6.5, by: 0, ex: 5, ey: 0, fx: 0, fy: 0, ta: 168, tc: 74 } as P,
  wrap: { ...SIDE, rx: -5, ry: -9.6, cx: 4.4, cy: -21.4, arch: -9, wr: 9.8, wm: 9.2, wc: 6.6, th: 8, tx: 1.5, ty: 1.6, hx: 2.4, hy: -5, legs: 1, ax: 8.5, ay: 0, bx: 6, by: 0, ex: 4, ey: 0, fx: 0, fy: 0, ta: 84, tc: -158, tl: 36 } as P,
  stand: { ...SIDE, rx: -13, ry: -18.5, cx: 8, cy: -19.4, arch: 4, wr: 7.4, wm: 7.2, wc: 6.8, th: 6.6, tx: 0.5, ty: 2, hx: 8.6, hy: -6, legs: 1, ax: 10, ay: 0, bx: 6, by: 0, ex: -13, ey: 0, fx: -17, fy: 0, ta: -112, tc: 46 } as P,
  loaf: { ...SIDE, rx: -8, ry: -9.4, cx: 6, cy: -10.6, arch: -12, wr: 9.4, wm: 9.6, wc: 8.4, th: 7.4, tx: 1, ty: 1.6, hx: 5.6, hy: -6.4, legs: 0.36, ax: 13, ay: 0, bx: 9, by: 0, ex: -1, ey: 0, fx: -4, fy: 0, ta: 84, tc: -140, tl: 34 } as P,
  sleep: { ...SIDE, rx: -7, ry: -9.4, cx: 6, cy: -9, arch: -13, wr: 9.2, wm: 9.6, wc: 8, th: 7.6, tx: 0.5, ty: 1.6, hx: 8, hy: -0.4, ha: 14, yaw: 18, pitch: 1, legs: 0.42, ax: 16, ay: 0, bx: 12, by: 0, ex: 1, ey: 0, fx: -3, fy: 0, eye: 0, ta: 84, tc: -104, tl: 38 } as P,
  stretch: { ...SIDE, rx: -14, ry: -22, cx: 8, cy: -9, arch: 22, wr: 7.8, wm: 6.6, wc: 6.4, th: 7, tx: 0.5, ty: 2, hx: 8, hy: -4, ha: -12, yaw: 36, ears: 0.4, eye: 0, happy: 1, legs: 1, ax: 27, ay: 0, bx: 23, by: 0, ex: -14, ey: 0, fx: -18, fy: 0, ta: -80, tc: -52, tl: 33 } as P,
  crouch: { ...SIDE, rx: -12, ry: -13, cx: 7, cy: -9, arch: -4, wr: 8.4, wm: 7.6, wc: 7, th: 7.6, tx: 1, ty: 1.5, hx: 8, hy: -4, pitch: 0.6, eye: 1.35, legs: 1, ax: 15, ay: 0, bx: 11, by: 0, ex: -7, ey: 0, fx: -11, fy: 0, ta: 178, tc: -8 } as P,
  roll: { ...SIDE, rx: -10, ry: -9, cx: 8, cy: -8.4, arch: 9, wr: 9.2, wm: 9.4, wc: 8, th: 6.4, tx: 1, ty: -4, hx: 14, hy: -8, ha: 112, yaw: 10, eye: 0, happy: 1, legs: 1, ax: 9, ay: -24, bx: 14, by: -20, ex: -6, ey: -25, fx: -12, fy: -21, ta: 176, tc: -34 } as P,
  /** 뛰어오르며 몸을 쭉 편 자세, 가장 높은 데서 네 발을 모은 자세, 앞발부터 내려딛는 자세 */
  leap: { ...SIDE, rx: -12, ry: -17, cx: 8, cy: -20, arch: 5, wr: 7.6, wm: 6.8, wc: 6.5, th: 6.6, tx: 0.5, ty: 2, hx: 8.4, hy: -5, eye: 1.2, ears: 0.35, legs: 1, ax: 23, ay: -11.5, bx: 19, by: -10, ex: -24, ey: -5, fx: -28, fy: -3, ta: 178, tc: -16 } as P,
  tuck: { ...SIDE, rx: -9, ry: -17, cx: 7, cy: -18.6, arch: -14, wr: 8, wm: 7.6, wc: 6.8, th: 7, tx: 1, ty: 2, hx: 8.4, hy: -5, eye: 1.2, ears: 0.2, legs: 1, ax: 14, ay: -7, bx: 10, by: -8, ex: -2, ey: -8, fx: -6, fy: -7, ta: 196, tc: 28 } as P,
  reach: { ...SIDE, rx: -12, ry: -20, cx: 8, cy: -18, arch: 3, wr: 7.6, wm: 7, wc: 6.7, th: 6.6, tx: 0.5, ty: 2, hx: 8.4, hy: -5, eye: 1.1, ears: 0.1, pitch: 0.8, legs: 1, ax: 17, ay: 1, bx: 13, by: -1, ex: -14, ey: -9, fx: -18, fy: -7, ta: 206, tc: 30 } as P,
  /** 앞발로 매달린 자세와 앞발을 치켜든 자세 */
  hang: { ...SIDE, rx: -5, ry: -6, cx: -1.5, cy: -24, arch: 2, wr: 8, wm: 6.8, wc: 6.2, th: 6.4, tx: 1, ty: 2, hx: 0, hy: -4, eye: 1.25, ears: 0.3, pitch: -1.2, legs: 1, ax: 13.5, ay: -46, bx: 19, by: -45.4, ex: 1, ey: 8, fx: -5, fy: 9, ta: 100, tc: 20 } as P,
  bat: { ...SIDE, rx: -5, ry: -10.4, cx: 2.4, cy: -25, arch: -7, wr: 9.2, wm: 8.2, wc: 6.4, th: 8, tx: 1.5, ty: 1.6, hx: 1.8, hy: -5.4, eye: 1.3, pitch: -1.4, ha: -8, legs: 1, ax: 14, ay: -36, bx: 9, by: -20, ex: 5, ey: 0, fx: 0, fy: 0, ta: 168, tc: 60 } as P,
};
export type CatPoseName = keyof typeof CAT;
/** 부위마다 걸리는 시간의 비율. 고개가 앞서고 꼬리가 뒤처집니다. */
const LAG: Partial<Record<keyof CatPose, number>> = { yaw: 0.7, pitch: 0.7, eye: 0.5, happy: 0.5, ears: 0.6, hx: 0.86, hy: 0.86, ha: 0.86, rx: 1.12, ry: 1.12, wr: 1.12, th: 1.12, ta: 1.3, tc: 1.45, tl: 1.3 };
const CLAY: Tint = [0.93, 0.55, 0.42];
const RIM: Tint = [0.92, 0.9, 0.86];
const PALE: Tint = [7.6, 7.5, 7.2]; // 검은 털 위에 긋는 밝은 선
const CREAM: Tint = [7.8, 7, 6.4]; // 입
const SNOW: Tint = [1.03, 1.04, 1.08];
const JOINTS = 12;
/** 꺾인 자리를 깎아 부드럽게 잇습니다. */
const soften = (pts: Pt[]): Pt[] => [pts[0], ...pts.slice(1).flatMap((q, i): Pt[] => [[lerp(pts[i][0], q[0], 0.25), lerp(pts[i][1], q[1], 0.25)], [lerp(pts[i][0], q[0], 0.75), lerp(pts[i][1], q[1], 0.75)]]), pts[pts.length - 1]];

export class Cat {
  s = new Springs<CatPose>(BACK);
  x = 0;
  y = 0;
  k = 0.9;
  face = 1;
  turned = 1;
  pace = 0;
  wag = 1; // 꼬리를 흔드는 세기
  /** 걸으면서 따라갈 윗선. 글자 위를 걸을 때 씁니다. */
  track: ((x: number) => number) | null = null;
  /** 눈으로 좇는 것 */
  prey: Pt | null = null;
  /** 코끝의 자리 */
  nose: Pt = [0, 0];
  /** 머리의 자리와 기울기(고양이 기준). 모자를 씌울 때 씁니다 */
  crown: [number, number, number] = [0, -26, 0];
  /** 다른 모습(어항에 담긴 몸)과 자리를 바꿀 때 남은 머리의 어긋남. 금세 0으로 돌아갑니다 */
  slide = new Springs({ x: 0, y: 0, deg: 0 });
  private flight: { vx: number; vy: number; g: number; left: number; to: Pt } | null = null;
  private lean = new Springs({ deg: 0 });
  lick = 0;
  wiggle = 0;
  private speed = 0;
  private gait = 0;
  private t = rand(0, 50);
  private step_ = 0;
  private blink = 9;
  private nextBlink = 3;
  private slow = false; // 천천히 감았다 뜨는 눈인사
  /** 두 귀가 쫑긋거린 정도 */
  ear = [0, 0];
  private earSpeed = [0, 0];
  private nextEar = 4;
  private tip = 0;
  private nextTip = 2;
  private gaze = new Springs({ yaw: 0, pitch: 0 });
  private nextGaze = 2;
  private squash = 0;
  private squashSpeed = 0;
  private bend: number[] = Array.from({ length: JOINTS }, (_, i) => BACK.ta + BACK.tc * (i / (JOINTS - 1)) ** 1.2);
  private bendSpeed: number[] = Array(JOINTS).fill(0);
  private wrapped = false;
  private raised: (() => void) | null = null; // 얼굴을 닦는 앞발은 머리보다 앞에 옵니다

  to(pose: CatPoseName | P, sec = 0.6, bounce = 0.1) {
    const goal = { ...(typeof pose === 'string' ? CAT[pose] : pose) };
    if (goal.ta !== undefined) {
      // 꼬리가 몸을 가로지르지 않고 늘 등 뒤로 돌아가도록 같은 각도 가운데 길을 고릅니다.
      const now = this.s.v;
      if (goal.bk === 1) {
        if (now.ta < -230) this.spin(360);
      } else {
        if (goal.ta > 60) goal.ta -= 360;
        if (now.bk > 0.5 && now.ta > -60 && goal.ta < -230) this.spin(-360);
      }
    }
    for (const key in goal) {
      const name = key as keyof CatPose;
      this.s.to({ [name]: goal[name] } as P, sec * (LAG[name] ?? 1), name[0] === 't' && name !== 'th' ? bounce + 0.12 : bounce);
    }
    return this;
  }
  private spin(deg: number) {
    this.s.v.ta += deg;
    this.bend = this.bend.map((a) => a + deg);
  }
  /** 한쪽 귀를 쫑긋합니다. */
  flick(side = Math.random() < 0.5 ? 0 : 1) {
    this.earSpeed[side] += 36;
  }
  /** 몸이 눌렸다 펴집니다. 내려앉거나 뛰어오를 때 씁니다. */
  press(v: number) {
    this.squashSpeed -= v;
  }
  /** 포물선을 그리며 뛰어 (x, y)에 내려앉습니다. over 는 높은 쪽보다 더 솟는 높이이고, 걸리는 시간을 돌려줍니다. */
  leap(x: number, y: number, over = 12, g = 760) {
    const top = Math.min(this.y, y) - over;
    const [rise, fall] = [Math.sqrt((2 * (this.y - top)) / g), Math.sqrt((2 * (y - top)) / g)];
    const sec = rise + fall;
    this.track = null;
    this.pace = this.speed = 0;
    this.flight = { vx: (x - this.x) / sec, vy: -g * rise, g, left: sec, to: [x, y] };
    return sec;
  }
  get flying() {
    return !!this.flight;
  }
  private fly(dt: number) {
    const f = this.flight!;
    this.x += f.vx * dt;
    this.y += f.vy * dt + 0.5 * f.g * dt * dt;
    f.vy += f.g * dt;
    this.lean.to({ deg: clamp((Math.atan2(f.vy, Math.abs(f.vx) + 90) / DEG) * 0.62, -46, 40) }, 0.16);
    if ((f.left -= dt) > 0) return;
    [this.x, this.y] = f.to;
    this.flight = null;
  }
  /** 지금 화면에서 머리가 놓인 자리와 기울기 */
  get skull(): [number, number, number] {
    const [mid, a] = [16 * this.k, this.lean.v.deg * Math.sign(this.turned || 1)];
    const [x, y] = [this.crown[0] * this.k, mid + this.crown[1] * this.k];
    const [c, s] = [Math.cos(a * DEG), Math.sin(a * DEG)];
    return [this.x + x * c - y * s, this.y - mid + x * s + y * c, a + this.crown[2]];
  }
  /** 가까운 앞발과 먼 앞발의 바닥이 화면에서 닿은 자리 */
  get paws(): [Pt, Pt] {
    const { ax, ay, bx, by } = this.s.v;
    const at = (x: number, y: number): Pt => [this.x + (x + 1.3) * this.k * this.face, this.y + y * this.k];
    return [at(ax, ay), at(bx, by)];
  }
  /** 머리 가운데의 자리와 턱까지의 거리 */
  get chin(): [number, number, number] {
    const [x, y] = this.skull;
    return [x, y, 1.2 * this.k];
  }
  greet() {
    this.slow = true;
    this.blink = 0;
  }
  /** 눈을 빠르게 한 번 깜빡입니다. */
  bat() {
    this.slow = false;
    this.blink = 0;
  }
  /** 몸 없이 머리만 그립니다. 어항에 담긴 고양이처럼 몸을 따로 그릴 때 씁니다. */
  mask(p: Painter, x: number, y: number, deg = 0, sx = 1, sy = 1) {
    p.group(x, y, deg + this.slide.v.deg, this.k * sx, this.k * sy, () => this.head(p, [0, 0], 1));
  }

  /** 눈만 그립니다. 글자 'o' 와 한 몸이 되었을 때 씁니다. */
  eyes(p: Painter, x: number, y: number, deg: number, k: number) {
    p.group(x, y, deg, k, k, () => this.head(p, [0, 6], 1, true));
  }

  step(dt: number) {
    this.t += dt;
    this.s.step(dt);
    this.gaze.step(dt);
    this.turned += (this.face - this.turned) * (1 - Math.exp(-dt * 9));
    this.speed += (this.pace - this.speed) * (1 - Math.exp(-dt * (this.pace > this.speed ? 7 : 12)));
    this.gait += (clamp(this.speed / 14) - this.gait) * (1 - Math.exp(-dt * 12));
    this.x += this.speed * this.face * dt;
    if (this.flight) this.fly(dt);
    else this.lean.to({ deg: 0 }, 0.2);
    this.lean.step(dt);
    this.slide.step(dt);
    if (this.track) this.y += (this.track(this.x) - this.y) * (1 - Math.exp(-dt * 26));
    if (this.prey) {
      const [px, py] = [(this.prey[0] - this.x) * this.face, this.prey[1] - this.y + 30 * this.k];
      this.s.to({ yaw: clamp(px * 0.9, -22, 34), pitch: clamp(py / 26, -1.8, 1.1), ha: clamp(py * 0.26, -17, 9) }, 0.26, 0.05);
    }
    const run = clamp((this.speed - 70) / 80);
    this.step_ += (this.speed * dt) / lerp((2 * 7) / 0.62, (2 * 17) / 0.34, run); // 디딘 발이 미끄러지지 않는 보폭
    this.squashSpeed += (-this.squash * 420 - this.squashSpeed * 22) * dt;
    this.squash += this.squashSpeed * dt;

    this.blink += dt * (this.slow ? 0.14 : 1);
    if (this.slow && this.blink > 0.3) this.slow = false;
    if ((this.nextBlink -= dt) <= 0) {
      this.blink = 0;
      this.slow = Math.random() < 0.3;
      this.nextBlink = rand(2.8, 6.5);
    }
    for (const i of [0, 1]) {
      this.earSpeed[i] += (-this.ear[i] * 1300 - this.earSpeed[i] * 20) * dt;
      this.ear[i] += this.earSpeed[i] * dt;
    }
    if ((this.nextEar -= dt) <= 0) {
      this.flick();
      this.nextEar = Math.random() < 0.35 ? 0.22 : rand(3, 8);
    }
    // 가끔 다른 데를 봅니다. 고양이는 휙 보고 한참 멈춥니다.
    if ((this.nextGaze -= dt) <= 0) {
      const on = this.gait < 0.3 && !this.prey && this.s.v.eye > 0.5 && this.lick < 0.5;
      this.gaze.to({ yaw: on ? rand(-24, 12) : 0, pitch: on ? rand(-0.8, 0.7) : 0 }, 0.55, 0.05);
      this.nextGaze = rand(1.1, 3.6);
    }
    if ((this.nextTip -= dt) <= 0) {
      this.tip = this.tip ? 0 : rand(24, 58) * (Math.random() < 0.5 ? 1 : -1);
      this.nextTip = this.tip ? 0.24 : rand(0.8, 3.4);
    }
    this.sway(dt, run);
  }

  /** 꼬리. 뿌리의 각도가 마디를 타고 끝으로 흘러갑니다. */
  private sway(dt: number, run: number) {
    const v = this.s.v;
    const ph = this.step_ * Math.PI * 2;
    for (let i = 0; i < JOINTS; i++) {
      const s = i / (JOINTS - 1);
      const idle = (Math.sin(this.t * 1.35 - s * 2.6) * 13 + Math.sin(this.t * 0.52 - s) * 9) * s * this.wag;
      const goal = lerp(v.ta, -170, run) + lerp(v.tc, 22, run) * s ** 1.2 + idle + this.tip * s ** 3 * this.wag + run * Math.sin(ph - s * 3) * 20 + this.gait * (1 - run) * Math.sin(ph - s * 2) * 9 * s;
      const k = lerp(210, 62, s);
      this.bendSpeed[i] += ((goal - this.bend[i]) * k - this.bendSpeed[i] * 2 * 0.62 * Math.sqrt(k)) * dt;
      this.bend[i] += this.bendSpeed[i] * dt;
    }
  }

  draw(p: Painter) {
    const flip = Math.sign(this.turned || 1) * Math.max(0.24, Math.abs(this.turned));
    const s = clamp(this.squash, -0.3, 0.3);
    // 뛰는 동안에는 몸통 가운데를 축으로 나아가는 쪽을 향해 기웁니다.
    const mid = 16 * this.k;
    p.group(this.x + this.slide.v.x, this.y + this.slide.v.y - mid, this.lean.v.deg * flip, 1, 1, () =>
      p.group(0, mid, 0, this.k * (1 - s * 0.7), this.k * (1 + s), () => {
        let head: Pt = [0, 0];
        p.group(0, 0, 0, flip, 1, () => (head = this.body(p)));
        this.head(p, [head[0] * flip, head[1]], flip);
        if (this.raised) p.group(0, 0, 0, flip, 1, this.raised);
        this.raised = null;
      }),
    );
  }

  /** 몸을 그리고 머리가 놓일 자리를 돌려줍니다. */
  private body(p: Painter): Pt {
    const v = this.s.v;
    const g = this.gait;
    const run = clamp((this.speed - 70) / 80);
    const ph = this.step_ * Math.PI * 2;
    const breath = 0.5 - 0.5 * Math.cos(this.t * lerp(1.5, 2.3, clamp(v.eye)));
    // 걸을 때는 어깨와 엉덩이가 엇갈려 오르내리고, 달릴 때는 등을 굽혔다 폅니다.
    const gather = Math.sin(ph) * run;
    const wig = this.wiggle * Math.sin(this.t * 19);
    const air = -run * (0.5 + 0.5 * Math.sin(ph + 1.9)) * 7;
    const walk = g * (1 - run);
    const r: Pt = [v.rx + wig * 1.1 + gather * 5, v.ry + air - Math.max(0, gather) * 2 + walk * Math.sin(ph * 2) * 0.8 - Math.abs(wig) * 0.7];
    const c: Pt = [v.cx - gather * 3.5, v.cy + air + Math.max(0, -gather) * -1.5 + walk * Math.sin(ph * 2 + 1.6) * 0.8 - breath * 0.35];
    const [dx, dy] = [c[0] - r[0], c[1] - r[1]];
    const d = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / d, dy / d];
    const arch = ((v.arch - Math.max(0, gather) * 30 + Math.max(0, -gather) * 14 - breath * 1.6) / 100) * d;
    const [e0, e1] = [v.wr * 0.78, v.wc * 0.7];
    const L = d + e0 + e1;
    const spine = even(
      Array.from({ length: 25 }, (_, i): Pt => {
        const s = lerp(-e0, d + e1, i / 24);
        const h = arch * (1 - (2 * clamp(s / d, -0.4, 1.4) - 1) ** 2);
        return [r[0] + ux * s - uy * h, r[1] + uy * s + ux * h];
      }),
      32,
    );
    const girth = shape([0, v.wr], [0.5, v.wm + breath * 0.3], [1, v.wc]);
    const wide = (s: number) => girth(s) * cap(s * L + v.bk * 1.5, lerp(v.wr, 5.4, v.bk)) * cap((1 - s) * L, v.wc);
    const head: Pt = [c[0] + v.hx - gather * 1.5, c[1] + v.hy + gather * 1.2 - walk * Math.sin(ph * 2 + 1.2) * 0.5];

    // 네 발. 걸을 때는 뒤, 앞, 뒤, 앞 순서로 하나씩, 달릴 때는 뒷발과 앞발이 짝지어 움직입니다.
    const paw = (x: number, y: number, slow: number, fast: number, front: boolean): [Pt, number] => {
      if (g < 0.01) return [[x, y], 0];
      const q = (((this.step_ + lerp(slow, fast, run)) % 1) + 1) % 1;
      const reachX = lerp(7, 17, run);
      const plant = lerp(0.62, 0.34, run);
      const u = q < plant ? q / plant : (q - plant) / (1 - plant);
      const fx = q < plant ? lerp(reachX, -reachX, u) : lerp(-reachX, reachX, ease(u));
      const up = q < plant ? 0 : Math.sin(u * Math.PI) * lerp(4.4, 8, run);
      const mid = front ? c[0] + 1.5 : r[0] - 0.5;
      return [[lerp(x, mid + fx, g), lerp(y, -up, g)], q < plant ? 0 : up / 8];
    };
    /** 앞다리와 발 */
    const foreleg = (root: Pt, [foot, lift]: [Pt, number]) => {
      if (v.legs < 0.08) return;
      const end: Pt = [lerp(root[0], foot[0], clamp(v.legs * 1.6)), foot[1] - 2.2];
      const l = Math.max(8, Math.hypot(end[0] - root[0], end[1] - root[1]) * 0.515);
      const { joint } = reach(root, end, l, l, foot[1] < -12 ? -0.7 : 0.6 + lift);
      this.limb(p, even(limb(root, joint, end, 0.6, 8), 14), shape([0, 4.4], [0.55, 2.9], [1, 2.6]), end, foot[1] < -12 ? 0 : 1);
    };
    /** 뒷다리. 무릎은 앞으로, 뒤꿈치는 뒤로 꺾입니다. */
    const hindleg = (root: Pt, [foot, lift]: [Pt, number]) => {
      if (v.legs < 0.08) return;
      const end: Pt = [foot[0], foot[1] - 2.2];
      const tall = clamp((-root[1] - 11) / 6) * (foot[1] < -14 ? 0 : 1);
      const heel: Pt = [end[0] - lerp(5, 3.2 + lift * 3, tall), end[1] - lerp(0.6, 5 - lift * 1.5, tall)];
      const l = Math.max(6.5, Math.hypot(heel[0] - root[0], heel[1] - root[1]) * 0.56);
      const { joint } = reach(root, heel, l, l, foot[1] < -14 ? 0.6 : -0.9);
      const pts = even([...limb(root, joint, heel, 0.6, 7).slice(0, -1), ...limb(joint, heel, end, 0.4, 5).slice(2)], 18);
      this.limb(p, pts, shape([0, lerp(3, 5, tall)], [0.45, lerp(2.8, 3.8, tall)], [0.75, 2.3], [1, 2.3]), end, foot[1] < -14 ? 0 : 1.25);
    };
    const shoulder: Pt = [c[0] + ux, c[1] + 3];
    const hip: Pt = [r[0] + v.tx * 0.4, r[1] + v.ty * 0.7];

    // 꼬리가 앞으로 감기면 몸 앞에, 아니면 몸 뒤에 놓습니다.
    const tail: Pt[] = [];
    let [x, y] = [lerp(r[0] - ux * v.wr * 0.7, r[0] + 3, v.bk), lerp(r[1] - uy * v.wr * 0.3 + lerp(0, 3.4, clamp((-v.ry - 9) / -6)), r[1] + 6, v.bk)];
    const seg = (v.tl * lerp(1, 0.94, run)) / (JOINTS - 1);
    for (const deg of this.bend) {
      tail.push([x, y]);
      const [tx, ty] = [Math.cos(deg * DEG) * seg, Math.sin(deg * DEG) * seg];
      const floor = -2.1 - this.y;
      if (y + ty > floor) {
        const drop = Math.max(0, floor - y);
        [x, y] = [x + clamp(tx / (seg * 0.4), -1, 1) * Math.sqrt(Math.max(0, seg * seg - drop * drop)), y + drop]; // 바닥에 닿으면 눕습니다
      } else [x, y] = [x + tx, y + ty];
    }
    const lead = tail[JOINTS - 1][0] - tail[0][0];
    this.wrapped = v.bk < 0.5 && (this.wrapped ? lead > 0 : lead > 6 && v.ta < -225);
    const drawTail = () => {
      const pts = even(soften(soften(soften(tail))), 28);
      const w = (s: number) => lerp(2.6, 1.8, s) * cap((1 - s) * v.tl, 2.2) * (this.wrapped ? cap(s * v.tl + 0.6, 2.6) : 1);
      p.ribbon('paper', pts, (s) => w(s) + 0.6 * clamp(s * 6 - 0.6), { tint: RIM });
      p.ribbon('edge', pts, w);
    };

    if (!this.wrapped) drawTail();
    foreleg([shoulder[0] - 1.5, shoulder[1]], paw(v.bx, v.by, 0.75, 0.55, true));
    if (v.legs > 0.5) hindleg([hip[0] - 1, hip[1]], paw(v.fx, v.fy, 0.5, 0.1, false));
    // 몸통과 목과 허벅지를 한 덩어리로
    const near = paw(v.ex, v.ey, 0, 0, false);
    const thigh: Pt = [r[0] + v.tx + (near[0][0] - v.ex) * 0.22 * g, r[1] + v.ty];
    const th = v.th * (1 - v.bk);
    const neck: Pt[] = even([[c[0] - ux * 2, c[1] - uy * 2], [lerp(c[0], head[0], 0.5) + 0.6, lerp(c[1], head[1] - 5, 0.5)], [head[0], head[1] - 5]], 8);
    const nape = (s: number) => lerp(v.wc * 0.96, 6.2, s);
    p.ribbon('fur', spine, wide);
    p.ribbon('edge', neck, nape);
    if (th > 1) {
      p.blob('edge', thigh[0], thigh[1], th, th * 0.94);
      const line = Array.from({ length: 11 }, (_, i): Pt => {
        const a = lerp(-104, 58, i / 10) * DEG;
        return [thigh[0] + Math.cos(a) * th, thigh[1] + Math.sin(a) * th * 0.94];
      });
      p.ink(line, 0.5, { taper: 0.7, tint: PALE });
    }
    hindleg(hip, near);
    // 허벅지가 다리 뿌리를 덮습니다
    if (th > 1) p.blob('edge', thigh[0] + th * 0.16, thigh[1] + th * 0.08, th * 0.72, th * 0.72);
    const fore = paw(v.ax, v.ay, 0.25, 0.45, true);
    if (this.lick > 0.5) {
      fore[0][0] += Math.sin(this.t * 6.2) * 0.8;
      fore[0][1] += Math.sin(this.t * 6.2 + 1) * 1.6;
    }
    if (fore[0][1] < -15 && !this.flight && v.ha < 60) this.raised = () => foreleg(shoulder, fore);
    else foreleg(shoulder, fore);
    p.blob('edge', shoulder[0] - 0.4, shoulder[1] - 2.4, 3.9, 4.4);
    this.scarf(p, c, head, [ux, uy]);
    if (this.wrapped) drawTail();
    return head;
  }

  /** 목에 두른 노란 목도리. 자락은 가슴 앞으로 늘어집니다. */
  private scarf(p: Painter, c: Pt, head: Pt, [ux]: Pt) {
    const [bx, by] = [lerp(c[0], head[0], 0.72), lerp(c[1] - 2, head[1] + 1.6, 0.72) + this.s.v.bk * 2.6];
    const [dx, dy] = [head[0] - c[0], head[1] - 5 - c[1]];
    const d = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [-dy / d, dx / d]; // 목을 가로지르는 쪽. 앞이 +
    const wide = lerp(7.2, 6.2, this.s.v.bk);
    const band = [-1, -0.5, 0, 0.5, 1].map((u): Pt => [bx + nx * u * wide - (dx / d) * (1 - u * u) * 1.6, by + ny * u * wide - (dy / d) * (1 - u * u) * 1.6]);
    const swing = Math.sin(this.t * 1.9) * 0.6 - this.speed * 0.04;
    const knot: Pt = [lerp(bx, band[4][0], 0.45), lerp(by, band[4][1], 0.45) + 0.6];
    const end = even([knot, [knot[0] + ux * 0.6 + swing * 0.5, Math.min(knot[1] + 4, -3)], [knot[0] + ux * 0.4 + swing + Math.max(0, knot[1] + 9.6) * 0.8, Math.min(knot[1] + 7.4, -2.2)]], 8); // 바닥에 닿으면 앞으로 눕습니다
    // 등을 돌리면 자락이 툭 없어지지 않고 매듭 속으로 말려 들어갑니다.
    const out = 1 - span(this.s.v.bk, 0.3, 0.8);
    if (out > 0.03) {
      const line = end.map(([x, y]): Pt => [lerp(knot[0], x, out), lerp(knot[1], y, out)]);
      p.ribbon('edge', line, (s) => lerp(1.5, 2.3, s) * out, { grow: 0.7 * out });
      p.ribbon('scarf', line, (s) => lerp(1.5, 2.3, s) * out);
      const [q, e] = [line[line.length - 3], line[line.length - 1]];
      p.sprite('fringe', e[0], e[1], Math.atan2(e[1] - q[1], e[0] - q[0]) / DEG, 0.36 * out, 0.36 * out);
    }
    p.ribbon('edge', even(band, 12), (s) => 2.1 * cap(s * 14, 1.6) * cap((1 - s) * 14, 1.6), { grow: 0.7 });
    p.ribbon('scarf', even(band, 12), (s) => 2.1 * cap(s * 14, 1.6) * cap((1 - s) * 14, 1.6));
  }

  /** 다리 하나와 동그란 발. foot 이 0이면 발끝을 따로 그리지 않습니다. */
  private limb(p: Painter, pts: Pt[], w: (s: number) => number, end: Pt, foot: number) {
    const n = pts.length;
    const L = pts.reduce((sum, q, i) => (i ? sum + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0) || 1;
    const wide = (s: number) => w(s) * cap((1 - s) * L + 0.3, 2.6);
    const [rx, ry] = [3.5 * foot, 2.35];
    const at: Pt = [end[0] + 1.3 * foot, end[1] - 0.1];
    p.ribbon('paper', pts, (s) => wide(s) - 0.4 + 0.95 * clamp((s - 0.12) * 5), { tint: RIM }); // 뿌리에는 틈을 두지 않아 몸에 이어집니다
    if (foot) p.blob('paper', ...at, rx, ry, { grow: 0.55, tint: RIM });
    p.ribbon('edge', pts, wide);
    if (foot) {
      p.blob('edge', ...at, rx, ry);
      for (const dx of [0.7, 2.1]) p.ink([[at[0] + dx * foot, at[1] - 0.2], [at[0] + (dx + 0.25) * foot, at[1] + 1.7]], 0.3, { taper: 0.3, tint: PALE });
    } else {
      const [a, b] = [pts[n - 3], pts[n - 1]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const d = Math.hypot(dx, dy) || 1;
      for (const side of [-0.9, 0.9]) p.ink([[b[0] - (dx / d) * 0.4 - (dy / d) * side, b[1] - (dy / d) * 0.4 + (dx / d) * side], [b[0] - (dx / d) * 2 - (dy / d) * side, b[1] - (dy / d) * 2 + (dx / d) * side]], 0.3, { taper: 0.3, tint: PALE });
    }
  }

  /** 머리. 얼굴의 눈, 코, 수염은 공 위의 점처럼 돌아갑니다. */
  private head(p: Painter, [x, y]: Pt, flip: number, bare = false) {
    const v = this.s.v;
    const side = clamp(flip * 1.6, -1, 1);
    const calm = 1 - v.bk;
    const yaw = v.yaw * lerp(side, 1, v.bk) + (this.gaze.v.yaw * side) * calm;
    const pitch = v.pitch + this.gaze.v.pitch * calm + v.yawn * -1.2;
    const lap = this.lick * Math.sin(this.t * 6.2);
    // 눈길을 돌리면 고개가 통째로 그쪽으로 기울며 따라갑니다.
    const turn = this.gaze.v.yaw * calm;
    this.crown = [x + turn * side * 0.05, y + this.gaze.v.pitch * calm * 0.5, (v.ha - this.lean.v.deg * 0.6 + lap * 4 + turn * 0.16) * side];
    p.group(...this.crown, 1, 1, () => {
      const front = ease((Math.cos(yaw * DEG) + 0.25) / 0.6);
      const back = clamp(v.ears + v.yawn * 0.6 + clamp((this.speed - 90) / 90) * 0.8);
      const warp = (a: number, b: number): Pt => {
        const top = clamp((-b - 15) / 13);
        const s = Math.sign(a) || 1;
        const roll = Math.sin(yaw * DEG) * (1 - (a / 14) ** 2) * front; // 머리의 결도 얼굴과 같은 쪽으로 돕니다
        return [a + roll * 1.1 * (1 - top) + top * (this.ear[a > 0 ? 1 : 0] * 4.6 * s + back * 5.4 * s) + top * Math.sin(yaw * DEG) * -1.4, b + top * (back * 8 + Math.abs(this.ear[a > 0 ? 1 : 0]) * 1.2)];
      };
      if (front < 0.99 && !bare) p.sprite('cat-back', 0, 0, 0, 1, 1, { warp });
      if (front > 0.01 && !bare) p.sprite('cat-head', 0, 0, 0, 1, 1, { warp, alpha: front });
      if (front < 0.05) return;
      const on = (deg: number, h: number): [number, number, number] => [9.6 * Math.sin((yaw * 0.86 + deg) * DEG), h + pitch * 1.2, Math.cos((yaw + deg) * DEG)];
      const lid = this.blink < 0.09 ? 1 - this.blink / 0.09 : clamp((this.blink - 0.12) / 0.12);
      const open = v.eye * lid;
      for (const deg of [-39, 39]) {
        const [ex, ey, see] = on(deg, -6.1);
        if (see < 0.12) continue;
        const wide = clamp(see * 1.32, 0.5);
        if (open > 0.25 && v.yawn < 0.3) {
          const big = Math.max(1, v.eye * 0.9);
          const lidded = Math.min(1, open);
          p.blob('paper', ex, ey, 3.6 * wide * big, 3.75 * lidded * big, { alpha: front, tint: SNOW });
          // 세로로 가는 눈동자. 보는 쪽으로 조금 먼저 갑니다.
          const look = Math.sin(yaw * DEG) * 0.75 - Math.sign(deg) * 0.22;
          const [px, py] = [ex + look * wide, ey + pitch * 0.6 + 0.1];
          const wake = v.eye > 1.1 ? 1.3 : 1;
          p.dot(px, py, 0.74 * wide * wake, 1.78 * lidded * wake, { alpha: front });
        } else {
          const bow = v.happy > 0.5 ? -2.3 : 1.7;
          p.ink([-2, -1, 0, 1, 2].map((i): Pt => [ex + i * 1.45 * wide, ey + bow * (1 - (i / 2) ** 2) - bow * 0.4]), 0.6, { taper: 0.3, alpha: front, tint: PALE });
        }
      }
      if (bare) return;
      const [nx, ny, see] = on(0, -2.5);
      const w = clamp(see, 0.35);
      this.nose = [this.x + (x + nx * 1.1) * this.k, this.y + (y + ny - 1.6) * this.k];
      // 작고 동그란 세모 코
      p.ribbon('paper', [[nx, ny - 0.75], [nx, ny - 0.4], [nx, ny], [nx, ny + 0.4]], (s) => lerp(1.4, 0.55, s) * w * cap(s * 1.5 + 0.35, 0.8), { tint: CLAY, alpha: front, from: 0.2, to: 0.8 });
      if (v.yawn > 0.08) {
        p.blob('paper', nx, ny + 2.6 + v.yawn * 1.2, 1.9 * w, 2.4 * v.yawn, { tint: CLAY, alpha: front });
      } else {
        if (this.lick > 0.5 && lap > -0.2) p.blob('paper', nx + 0.2, ny + 5, 1.1 * w, 1.3, { tint: CLAY });
        // 코에서 멀찍이, 턱 가까이에 놓인 작은 입. 코와 헷갈리지 않게 밝은 색으로 긋습니다.
        p.ink([[nx - 0.95 * w, ny + 4.5], [nx, ny + 4.95], [nx + 0.95 * w, ny + 4.5]], 0.36, { taper: 0.4, alpha: front, tint: CREAM });
      }
      for (const s of [-1, 1]) {
        const [cx, cy, seen] = on(s * 58, -1.6);
        if (seen < 0.05) continue;
        for (const i of [0, 1]) p.ink([[cx, cy + i * 1.4], [cx + s * 4.6, cy + i * 1.8 - 0.7], [cx + s * lerp(6, 9, seen), cy + i * 2.8 - 1.1]], 0.3, { taper: 0.8, alpha: front });
      }
    });
  }
}
