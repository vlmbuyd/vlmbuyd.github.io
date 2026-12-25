/**
 * 고양이가 방석을 꾹꾹 누르는 장면. 소개 표지와 첫 화면이 함께 씁니다.
 * 방석은 납작한 선으로 그려졌다가 솜이 차오르고, 발과 턱이 놓인 자리가 실제로 눌린 만큼 꺼졌다가 천천히 도로 부풉니다.
 */
import type { Cover } from './cover';
import type { Cat } from './cat';
import { Springs, cap, clamp, ease, even, lerp, rand, span, type Painter, type Pt, type Script, type Tint } from './painter';

export const AT = 22; // 고양이에게서 방석 가운데까지
export const HALF = 20; // 방석의 반폭
const TALL = 8.4; // 솜이 다 찼을 때의 높이
const CLOTH: Tint = [0.83, 0.55, 0.52];
const SEAM: Tint = [1.05, 0.84, 0.78];
/** 두 앞발을 방석에 얹고 선 자세. 엉덩이는 높고 어깨는 낮습니다. */
const LEANING = { rx: -11.5, ry: -17.5, cx: 8, cy: -18.6, arch: 5, wr: 8, wm: 7.6, wc: 7, th: 7.2, tx: 0.5, ty: 2, hx: 9, hy: -4.2, ha: 5, yaw: 30, pitch: 0.7, ears: 0.12, legs: 1, ax: 22, bx: 13, ex: -13, ey: 0, fx: -17, fy: 0, ta: -128, tc: 34, tl: 34 };
const BEAT = 0.62; // 한 발을 누르는 시간

/** 눌린 자리 하나. 깊이는 누르는 것이 닿은 데까지 곧바로 꺼지고, 떼면 천천히 돌아옵니다. */
type Dent = { x: number; deep: number; wide: number };

export class Knead {
  private on = new Springs({ wide: 0, full: 0 });
  private dents: Dent[] = [{ x: 0, deep: 0, wide: 5 }, { x: 0, deep: 0, wide: 5 }, { x: 0, deep: 0, wide: 10 }];
  private x: number;
  private purr = 0; // 골골거리는 정도
  private purring = false;
  private laid = false; // 앞발을 얹은 뒤로만 눌립니다
  private t = 0;
  private asleep = false; // 엎드리면 앞발은 몸 밑으로 접히고 턱만 방석을 누릅니다
  over = false;

  constructor(private h: Cover) {
    this.x = h.cat.x + AT;
  }

  *play(): Script {
    const { h } = this;
    const { cat } = h;
    yield* h.turn(400);
    yield* h.pose('sit', 0.6, 0.5);
    this.x = cat.x + AT;
    this.on.to({ wide: 1 }, 0.9);
    cat.to({ pitch: 1, ha: 8 }, 0.5); // 무언가 그려지는 바닥을 내려다봅니다
    yield 0.7;
    this.on.to({ full: 1 }, 1.4);
    cat.to({ ha: -4, eye: 1.2, pitch: 0.7 }, 0.5);
    yield 1.4;
    // 킁킁 냄새를 맡아 봅니다
    cat.to('stand', 0.6);
    cat.to({ ax: 6, bx: 2, cy: -15.5, hx: 11, hy: -0.5, ha: 13, pitch: 1, eye: 0.8 }, 0.8);
    yield 1;
    for (const ha of [10, 14, 11]) {
      cat.to({ ha }, 0.24);
      yield 0.26;
    }
    // 앞발을 하나씩 올립니다
    cat.to({ ...LEANING, eye: 0.9, happy: 0, ay: -11.8, by: 0, bx: 4 }, 0.6);
    yield 0.5;
    this.laid = true;
    cat.to({ ay: -7.6 }, 0.35);
    yield 0.35;
    cat.to({ by: -11.6, bx: 13 }, 0.35);
    yield 0.35;
    cat.to({ by: -7.6 }, 0.35);
    yield 0.45;
    yield* this.press(cat, 6, 0.55, 1.12);
    this.purring = true;
    cat.to({ eye: 0, happy: 1, ears: 0.3 }, 0.8); // 눈이 스르르 감깁니다
    cat.wag = 0.6;
    yield* this.press(cat, 12, 1, 1);
    cat.to({ happy: 0, eye: 0.5, yaw: 8, ha: 0 }, 0.7); // 잠깐 이쪽을 보고
    yield* this.press(cat, 2, 0.7, 1.15);
    cat.to({ happy: 1, eye: 0, yaw: 30 }, 0.7);
    yield* this.press(cat, 5, 0.9, 1.2);
    yield* this.press(cat, 2, 0.45, 1.6); // 점점 느려지다가
    // 그대로 엎드려 방석을 베고 좁니다
    this.asleep = true;
    cat.to('sleep', 1.5);
    cat.to({ cx: 7, hx: 12, hy: -4.2, ha: 9, yaw: 30, legs: 0, ax: 14, ay: 0, bx: 10, by: 0 }, 1.5);
    cat.wag = 0.25;
    yield rand(6, 8);
    this.purring = false;
    cat.flick();
    cat.to({ ears: 0.3 }, 0.2);
    yield 0.8;
    cat.wag = 1;
    yield* h.pose('sit', 1, 0.9);
    this.drop();
    cat.greet();
    yield 1.2;
  }
  /** 두 앞발을 번갈아 꾹 누릅니다. 누르는 쪽으로 어깨와 고개가 실리고, 쉬는 발은 살짝 떴다가 앞을 다시 짚습니다. */
  private *press(cat: Cat, times: number, hard: number, slow: number): Script {
    for (let i = 0; i < times; i++) {
      const sec = BEAT * slow * rand(0.95, 1.06);
      const [down, up] = [lerp(-6, -2.6, hard), lerp(-8.6, -10.8, hard)];
      const near = i % 2 === 0;
      cat.to(near ? { by: up } : { ay: up }, sec * 0.62);
      yield sec * 0.16; // 한 발을 떼고 나서 무게가 옮겨 갑니다
      cat.to({ ...(near ? { ay: down, ax: 22.6 } : { by: down, bx: 13.6 }), cx: near ? 9 : 7.2, cy: -18.6 + hard * (near ? 1.1 : 0.7), ha: 5 + hard * (near ? 3 : -1.5), rx: near ? -11 : -12 }, sec * 0.95);
      yield sec * 0.84;
    }
    cat.to({ ay: -7.4, by: -7.4 }, 0.5);
  }

  /** 하던 일을 그만두면 솜이 꺼지며 사라집니다. */
  drop() {
    if (this.over) return;
    this.over = true;
    this.purring = false;
    this.on.to({ full: 0 }, 0.7);
  }
  get gone() {
    return this.over && this.on.v.full < 0.03;
  }
  step(dt: number) {
    this.t += dt;
    this.on.step(dt);
    this.purr += ((this.purring ? 1 : 0) - this.purr) * (1 - Math.exp(-dt * 1.6));
    const { cat } = this.h;
    const [near, far] = cat.paws;
    const [cx, cy, r] = cat.chin;
    const touch: Pt[] = [near, far, [cx, cy + r]];
    this.dents.forEach((d, i) => {
      const [x, y] = touch[i];
      const want = this.over || !this.laid || (this.asleep && i < 2) || Math.abs(x - this.x) > HALF ? 0 : clamp(this.top(x, d) + y, 0, 6.4);
      if (want > 0.05 || d.deep < 0.3) d.x += (x - d.x) * (1 - Math.exp(-dt * 20));
      d.deep += (want - d.deep) * (1 - Math.exp(-dt * (want > d.deep ? 40 : 4.2)));
    });
  }
  /** x 에서 방석의 높이. skip 이 준 자국은 빼고 셉니다. */
  private top(x: number, skip?: Dent) {
    const u = Math.min(1, Math.abs(x - this.x) / HALF);
    let y = TALL * ease(this.on.v.full) * (1 - u ** 4) ** 0.5;
    for (const d of this.dents) {
      if (d === skip) continue;
      const far = (x - d.x) / d.wide;
      y -= d.deep * (Math.exp(-far * far) - 0.18 * Math.exp(-((Math.abs(far) - 1.9) ** 2) * 1.2) * (1 - u ** 4)); // 밀린 솜은 옆으로 봉긋 솟습니다
    }
    return Math.max(0.7, y);
  }
  private shape(p: Painter, low: number, grow: number, look: { tint?: Tint }, name: 'edge' | 'paper') {
    const wide = HALF * this.on.v.wide;
    const n = 40;
    const pts = Array.from({ length: n }, (_, i): Pt => [this.x - wide + (2 * wide * i) / (n - 1), -1.2]);
    const end = (s: number) => cap(s * 2 * wide, 3) * cap((1 - s) * 2 * wide, 3);
    p.ribbon(name, pts, (s) => [Math.max(0.1, this.top(lerp(this.x - wide, this.x + wide, s)) - 1.2 - low) * end(s), 1.1 * end(s)], { grow, from: 0.1, to: 0.9, ...look });
  }
  private get alpha() {
    return this.over ? span(this.on.v.full, 0.03, 0.4) : span(this.on.v.wide, 0, 0.2);
  }
  back(p: Painter) {
    const old = p.fade;
    p.fade = old * this.alpha;
    this.shape(p, 0, 0.7, {}, 'edge');
    this.shape(p, 0, 0, { tint: CLOTH }, 'paper');
    if (this.asleep) this.seams(p); // 엎드린 몸은 방석보다 앞에 놓입니다
    p.fade = old;
  }
  /** 바늘땀과, 눌린 자리에서 뻗는 주름 */
  private seams(p: Painter) {
    const full = ease(this.on.v.full);
    if (full > 0.3) {
      const w = HALF * this.on.v.wide;
      for (let i = 0; i < 9; i++) {
        const [a, b] = [this.x - w + 3.4 + i * 4, this.x - w + 5.8 + i * 4];
        p.ink([a, (a + b) / 2, b].map((x): Pt => [x, -this.top(x) * 0.42]), 0.34, { taper: 0.3, tint: SEAM, alpha: full });
      }
      for (const d of this.dents.slice(0, 2)) {
        const deep = clamp((d.deep - 1.2) / 3);
        if (deep < 0.05) continue;
        for (const s of [-1, 1]) {
          const x = d.x + s * 3.6;
          p.ink(even([[x, -this.top(x) + 1.2], [x + s * 1.4, -this.top(x + s * 2) + 2.4], [x + s * 3.4, -this.top(x + s * 3.4) + 2.8]], 6), 0.34, { taper: 0.8, alpha: deep });
        }
      }
    }
  }
  /** 발끝을 덮는 앞자락과 골골 소리 */
  front(p: Painter) {
    const old = p.fade;
    if (!this.asleep) {
      p.fade = old * this.alpha;
      this.shape(p, 1.7, 0, { tint: CLOTH }, 'paper');
      this.seams(p);
    }
    p.fade = old * this.purr;
    // 골골 소리. 목덜미 뒤에서 잔물결 두 줄이 떨립니다
    if (this.purr > 0.05) {
      const [x, y] = this.h.cat.chin;
      for (const i of [0, 1]) {
        const u = (this.t / 2.4 + i / 2) % 1;
        const pts = Array.from({ length: 25 }, (_, j): Pt => [x + 13 + u * 7 + j * 0.36, y - 9 - u * 6 + Math.sin(j * 0.7 + this.t * 7) * 0.8]);
        p.ink(pts, 0.42, { taper: 0.7, tint: this.h.chalk, alpha: Math.sin(u * Math.PI) * 0.75 });
      }
    }
    p.fade = old;
  }
}
