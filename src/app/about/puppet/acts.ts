/**
 * 소개 표지와 첫 화면이 함께 쓰는 작은 이야기들. 하나가 한 장면입니다. 종이비행기, 비눗방울, 고양이 사진입니다.
 * 대본(play)이 몸짓을 이끌고, 물건은 뒤(back), 무릎 위(lap), 맨 앞(front)의 차례로 그립니다.
 * 노트북을 치우고 되돌리는 일은 cover.ts 의 shut 과 open 이 합니다. 첫 화면에만 나오는 장면은 components/room/acts.ts 에 있습니다.
 */
import { CROSS, type Cover } from './cover';
import { DEG, Springs, clamp, ease, lerp, rand, type Name, type Painter, type Pt, type Script, type Tint } from './painter';
import { spark, type Hand } from './person';

export const CHALK: Tint = [7.4, 7.1, 6.4];
export const as = (name: string) => name as Name;
export const run = (n: number, f: (u: number, i: number) => Pt) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
export const mix = (a: Pt[], b: Pt[], u: number) => a.map(([x, y], i): Pt => [lerp(x, b[i][0], u), lerp(y, b[i][1], u)]);
/** 점들을 부드럽게 지나는 길. 길이로 자리를 찾습니다. */
export function road(pts: Pt[]) {
  const at: Pt[] = [];
  const far: number[] = [];
  const mark: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    mark.push(at.length);
    for (let j = 0; j < 24; j++) {
      const t = j / 24;
      const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      at.push([f(0), f(1)]);
    }
  }
  at.push(pts[pts.length - 1]);
  mark.push(at.length - 1);
  at.forEach((q, i) => far.push(i ? far[i - 1] + Math.hypot(q[0] - at[i - 1][0], q[1] - at[i - 1][1]) : 0));
  const get = (s: number): Pt => {
    let [l, r] = [0, at.length - 1];
    while (r - l > 1) {
      const m = (l + r) >> 1;
      if (far[m] > s) r = m;
      else l = m;
    }
    const u = clamp((s - far[l]) / (far[r] - far[l] || 1));
    return [lerp(at[l][0], at[r][0], u), lerp(at[l][1], at[r][1], u)];
  };
  return { get, length: far[far.length - 1], mark: mark.map((m) => far[m]) };
}

/** 막대나 낚싯대를 쥔 자리(손목에서)와, 손이 향한 쪽에서 막대가 선 각도 */
export const GRIP: Pt = [13, -5];
export const ROD = -56;

export abstract class Act<H extends Cover = Cover> {
  t = 0;
  constructor(protected h: H) {}
  abstract play(): Script;
  step(dt: number) {
    this.t += dt;
  }
  back(_: Painter) {}
  lap(_: Painter) {}
  front(_: Painter) {}
  /** 가까운 손에서 앞으로 d, 옆으로 o 만큼 떨어진 자리 */
  protected tip(d: number, o = 0): Pt {
    const { me } = this.h;
    const [c, s] = [Math.cos(me.wrist * DEG), Math.sin(me.wrist * DEG)];
    return [me.v.mx + c * d - s * o, me.v.my + s * d + c * o];
  }
  /** 손 모양을 바꿉니다. */
  protected hands(near: string, far = near) {
    [this.h.me.hand, this.h.me.farHand] = [near as Hand, far as Hand];
  }
  /** (x, y)를 눈과 고개로 좇습니다. */
  protected eye([x, y]: Pt, sec = 0.35) {
    const [dx, dy] = [x - 62, y + 106];
    const d = Math.hypot(dx, dy) || 1;
    this.h.me.to({ up: 1, gx: clamp(dx / d, -0.7, 1), gy: dy / d, head: clamp((Math.atan2(dy, Math.abs(dx) + 60) / DEG) * 0.42 - 2, -20, 14) }, sec);
  }
}

// ── 종이비행기 ──
const SKYBLUE: Tint = [0.7, 0.81, 0.93]; // 흰 바지 위에서도 보이는 색종이
const FOLD: Pt[][] = [
  [[-16, -8], [14, -13], [18, 5], [-12, 9]],
  [[-16, 1], [14, -4], [18, 5], [-12, 9]],
  [[-13, -2], [17, 2.4], [18, 3], [-12, 8]],
];
const FLY: Pt[] = [[112, -96], [146, -120], [180, -137], [208, -165], [180, -194], [152, -166], [180, -138], [210, -164], [182, -198], [120, -206], [56, -188], [0, -178], [-44, -164], [-50, -140], [-22, -126], [30, -122], [96, -112], [140, -84], [168, -72], [204, -92], [224, -128], [198, -154], [140, -166], [92, -176], [58, -166], [38, -151]];
export class Plane extends Act {
  /** 좁은 화면에서는 오른쪽 끝에 닿지 않게 길을 좁힙니다. */
  private fly = road(FLY.map(([x, y]): Pt => [x > 110 ? 110 + (x - 110) * Math.min(1, (this.h.right - 122) / 114) : x, y]));
  private fold = new Springs({ f: 0, on: 0 });
  private s = -1; // 날아간 거리
  private roll = 1;
  private held = false;
  private landed = -1;
  private at: Pt = [0, 0];
  *play(): Script {
    const { h } = this;
    const { me, cat } = h;
    yield* h.shut();
    this.hands('hand-pinch', 'hand-cup');
    me.overLap = false; // 왼손은 종이 뒤에서 받치고, 엄지만 앞으로 넘어옵니다
    me.to({ ...CROSS, tilt: 6, curve: 24, head: 11, mx: 56, my: -56, ma: 4, nx: 76, ny: -46, na: -8, eye: 0.8 }, 0.9);
    yield 0.6;
    this.fold.to({ on: 1 }, 0.5);
    yield 0.6;
    for (const f of [1, 2]) {
      // 오른손으로 위쪽 귀퉁이를 집어 내려 접고, 손끝으로 금을 꾹 눌러 훑습니다
      me.hand = 'hand-pinch' as Hand;
      me.to(f < 2 ? { mx: 56, my: -56, ma: 4 } : { mx: 57, my: -47, ma: 4 }, 0.4);
      yield 0.42;
      this.fold.to({ f }, 0.65);
      me.to({ mx: 57, my: f < 2 ? -47 : -45, ma: 10 }, 0.62);
      yield 0.6;
      me.to({ mx: 79, my: f < 2 ? -53 : -46, ma: 8, head: 13 }, 0.6);
      yield 0.62;
      me.to({ mx: 57, my: -48, ma: 8, head: 11 }, 0.45);
      yield 0.42;
    }
    me.to({ mx: 60, my: -47, ma: 6 }, 0.35);
    yield 0.35;
    me.farHand = 'hand-type';
    this.held = true;
    h.catRun(this.chase());
    me.to({ mx: 74, my: -80, ma: -14, nx: 62, ny: -40, na: 20, head: -2, up: 1, gx: 1, gy: -0.3 }, 0.8);
    yield 0.9;
    me.to({ mx: 56, my: -78, ma: -6, tilt: -4, head: -7 }, 0.65); // 뒤로 당겼다가
    yield 0.7;
    me.to({ mx: 92, my: -92, ma: -22, tilt: 11, head: -4 }, 0.26);
    yield 0.17;
    this.held = false;
    this.s = 0;
    yield 0.2;
    me.to({ mx: 68, my: -46, ma: 14, tilt: 2, smile: 0.5 }, 0.9);
    me.hand = 'hand-type';
    while (this.landed < 0) {
      this.eye(this.at, 0.4);
      yield 0.05;
    }
    me.to({ gx: 0.1, gy: -1, head: -5, smile: 0.2, neck: 0.4 }, 0.3); // 어디 갔지
    yield 1.1;
    me.to({ smile: 1, eye: 0 }, 0.5);
    cat.greet();
    yield 1.3;
    me.hand = 'hand-pinch' as Hand;
    me.to({ mx: 68, my: -130, ma: -128, eye: 1, up: 0.6, neck: 0 }, 0.8);
    yield 0.85;
    this.held = true;
    this.s = -1;
    me.to({ mx: 74, my: -70, ma: 0, head: 5, gx: 0.6, gy: 0.8 }, 0.9);
    yield 1.3;
    me.to({ mx: 10, my: -48, ma: 150, head: 0, up: 0, smile: 0.4 }, 0.9);
    yield 0.75;
    this.fold.to({ on: 0 }, 0.3);
    yield 0.4;
    this.held = false;
    me.overLap = true;
    yield* h.open();
  }
  private *chase(): Script {
    const { h } = this;
    const { cat } = h;
    yield* h.turn(400);
    cat.to('sit', 0.5);
    while (this.s < this.fly.mark[17] && this.landed < 0) {
      cat.prey = this.s < 0 ? this.tip(20) : this.at;
      yield 0.04;
    }
    cat.to('bat', 0.25);
    cat.press(-1.6);
    for (let i = 0; i < 9; i++) {
      cat.prey = this.at;
      cat.to(i % 3 ? { ax: 17, ay: -38, bx: 10, by: -26 } : { ax: 9, ay: -24, bx: 15, by: -38 }, 0.2);
      yield 0.2;
    }
    cat.to('sit', 0.5);
    while (this.landed < 0) {
      cat.prey = this.at;
      yield 0.04;
    }
    yield 2;
    cat.prey = null;
    yield* h.pose('wrap', 0.8, 6);
  }
  step(dt: number) {
    super.step(dt);
    this.fold.step(dt);
    if (this.s < 0 || this.landed >= 0) return;
    // 내려갈 때 빨라지고 오를 때 느려집니다
    const u = this.s / this.fly.length;
    this.s = Math.min(this.fly.length, this.s + dt * lerp(82, 128, clamp((this.at[1] + 200) / 130)) * lerp(1.15, 1, ease(u * 12)) * lerp(1, 0.42, ease((u - 0.93) / 0.07)));
    this.at = this.fly.get(this.s);
    const loop = this.s < this.fly.mark[8] - 8;
    const goal = loop || this.course()[0] > 0 ? 1 : -1;
    this.roll += (goal - this.roll) * (1 - Math.exp(-dt * 5.5));
    if (this.s >= this.fly.length) this.landed = this.t;
  }
  private course(): Pt {
    const [a, b] = [this.fly.get(this.s - 2), this.fly.get(this.s + 2)];
    return [b[0] - a[0], b[1] - a[1]];
  }
  private dart(p: Painter) {
    const face = (pts: Pt[], light: number) => {
      p.flat(pts, [SKYBLUE[0] * light, SKYBLUE[1] * light, SKYBLUE[2] * light]);
      p.ink([...pts, pts[0]], 0.62, { taper: 0.1 });
    };
    face([[16, 0], [-13, -11], [-14, -7]], 0.78);
    face([[16, 0], [-9, -1], [-11, 6]], 0.86);
    face([[16, 0], [-14, -7.4], [-9, -1]], 1.06);
  }
  private plane(p: Painter) {
    if (this.s < 0) return;
    // 지나온 길이 점선으로 남았다가 옅어집니다
    for (let d = Math.floor(this.s / 11) * 11; d > this.s - 190 && d > 6; d -= 11)
      p.ink(run(3, (u) => this.fly.get(d - 12 + u * 5.6)), 0.5, { tint: this.h.chalk, alpha: 0.75 * (1 - (this.s - d) / 190) * (this.landed < 0 ? 1 : clamp(1 - (this.t - this.landed) / 1.2)), taper: 0.2 });
    const [dx, dy] = this.course();
    const rest = this.landed < 0 ? 0 : ease((this.t - this.landed) / 0.5);
    const a = Math.atan2(dy, dx) / DEG + Math.sin(this.t * 5) * 2;
    const [x, y] = this.at;
    const head = this.h.me.v.head;
    if (rest) p.group(x + (head + 5) * 0.9 * rest, y, lerp(a, 186 + head, rest), 0.92, 0.92 * this.roll, () => this.dart(p));
    else p.group(x, y, a, 0.92, 0.92 * this.roll, () => this.dart(p));
  }
  back(p: Painter) {
    if (this.s > this.fly.mark[11] && this.s < this.fly.mark[16]) this.plane(p);
  }
  lap(p: Painter) {
    const { f, on } = this.fold.v;
    if (on < 0.02 || this.s >= 0) return;
    if (this.held) {
      const [x, y] = this.tip(20, -4);
      p.group(x, y, this.h.me.wrist * 0.7 - 6, 0.92 * on, 0.92 * on, () => this.dart(p));
      return;
    }
    const pts = f < 1 ? mix(FOLD[0], FOLD[1], clamp(f)) : mix(FOLD[1], FOLD[2], clamp(f - 1));
    p.group(90, -50, -4, 1.15 * on, 1.15 * on, () => {
      p.flat(pts, SKYBLUE);
      p.ink([...pts, pts[0]], 0.62, { taper: 0.1 });
      if (f > 0.1) p.ink([pts[3], [lerp(pts[3][0], pts[1][0], 0.5), lerp(pts[3][1], pts[1][1], 0.5) + 1], pts[1]], 0.4, { alpha: clamp(f) });
    });
    // 종이 아래쪽을 앞에서 누르는 왼손 엄지
    const { nx, ny } = this.h.me.v;
    p.sprite('thumb' as Name, nx + 14, ny + 4, 16, 0.85 * on, undefined, { alpha: on });
  }
  front(p: Painter) {
    if (!(this.s > this.fly.mark[11] && this.s < this.fly.mark[16])) this.plane(p);
  }
}

// ── 비눗방울 ──
type Bubble = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; seed: number; gone: number };
const TINTS: Tint[] = [[7.6, 5.4, 6.6], [5.2, 6.8, 7.9], [6, 7.5, 6], [7.8, 6.8, 4.6]];
export class Bubbles extends Act {
  private wand = new Springs({ on: 0, dip: 0 });
  private list: Bubble[] = [];
  private grow = 0; // 막대에 매달려 부푸는 방울의 크기
  private seed = rand(0, 9); // 그 방울의 빛깔
  private nosed = false;
  /** 부풀던 자리, 크기, 빛깔 그대로 막대를 떠납니다. 여기서 달라지면 방울이 사라졌다 나타난 것처럼 보입니다. */
  private free = (vx: number, vy: number) => {
    const [x, y] = this.bud();
    this.list.push({ x, y, vx, vy, r: this.grow, age: 0, life: rand(5.5, 9), seed: this.seed, gone: 0 });
    this.grow = 0;
    this.seed = rand(0, 9);
  };
  private *blow(from: number, to: number, sec: number): Script {
    for (const t0 = this.t; this.t - t0 < sec; ) {
      this.grow = lerp(from, to, ease((this.t - t0) / sec));
      yield 1 / 120;
    }
    this.grow = to;
  }
  private bud(): Pt {
    const [x, y] = this.ring();
    return [x + this.grow * 0.85, y];
  }
  private ring(): Pt {
    const [x, y] = this.tip(31, -7);
    const { dip } = this.wand.v;
    return [lerp(x, 99, dip), lerp(y, -45, dip)];
  }
  *play(): Script {
    const { h } = this;
    const { me } = h;
    yield* h.shut();
    this.hands('hand-pinch', 'hand-cup');
    me.overLap = false;
    me.to({ ...CROSS, tilt: 4, curve: 20, head: 6, mx: 76, my: -46, ma: 60, nx: 80, ny: -42, na: -20, up: 1, gx: 0.7, gy: 0.8 }, 0.9);
    this.wand.to({ on: 1 }, 0.6);
    yield 1.1;
    h.catRun(this.toy());
    for (let n = 0; n < 4; n++) {
      me.to({ mx: 79, my: -74, ma: 30, head: 7, gy: 0.9, gx: 0.7 }, 0.45); // 비눗물에 콕 담갔다가
      yield 0.25;
      this.wand.to({ dip: 1 }, 0.4);
      yield 0.6;
      me.to({ my: -69 }, 0.16);
      yield 0.18;
      this.wand.to({ dip: 0 }, 0.45);
      me.to({ mx: 66, my: -72, ma: -26, head: -2, gy: 0, gx: 1, tilt: 1 }, 0.7);
      yield 0.8;
      me.to({ tilt: -3, curve: 15, head: -5 }, 0.55); // 숨을 들이마시고
      yield 0.6;
      me.to({ tilt: 6, curve: 21, head: -1, yawn: 0.34, brow: 0.3 }, 0.9);
      if (n % 2 === 0) {
        // 천천히 불어 하나를 크게 만듭니다
        yield* this.blow(1.5, n ? 12.5 : 10.5, 1.9);
        this.free(15, -9);
      } else
        for (let i = 0; i < 9; i++) {
          yield* this.blow(0.8, rand(2.6, 6.4), 0.15);
          this.free(rand(20, 46), rand(-20, 2));
        }
      me.to({ yawn: 0, smile: 0.8, brow: 0, tilt: 1, mx: 70, my: -58, ma: 0 }, 0.6);
      for (let s = 0; s < 1.7; s += 0.1) {
        const b = this.list[this.list.length - 1];
        if (b) this.eye([b.x, b.y], 0.4);
        yield 0.1;
      }
    }
    me.to({ mx: 66, my: -46, ma: 20, smile: 0.6 }, 0.8);
    while (this.list.length > 2) {
      const b = this.list[0];
      this.eye([b.x, b.y], 0.5);
      yield 0.1;
    }
    this.wand.to({ on: 0 }, 0.4);
    yield 0.4;
    me.overLap = true;
    yield* h.open();
  }
  private *toy(): Script {
    const { h } = this;
    const { cat } = h;
    yield* h.turn(0);
    cat.to('sit', 0.5);
    for (let n = 0; n < 420; n++) {
      const near = this.list.filter((b) => !b.gone).sort((a, b) => Math.hypot(a.x - cat.x, a.y + 34) - Math.hypot(b.x - cat.x, b.y + 34))[0];
      cat.prey = near ? [near.x, near.y] : null;
      if (near && Math.abs(near.x - cat.x) < 30 && near.y > -82 && near.y < -30) {
        cat.to('bat', 0.18);
        yield 0.16;
        cat.to({ ax: near.x < cat.x ? 14 : 17, ay: -40, bx: 9, by: -24 }, 0.12);
        yield 0.1;
        near.gone ||= 0.001;
        yield 0.3;
        cat.to('sit', 0.4);
      }
      if (n > 60 && !this.list.length && this.wand.v.on < 0.2) break;
      yield 0.06;
    }
    cat.prey = null;
    cat.greet();
    yield 1.5;
  }
  step(dt: number) {
    super.step(dt);
    this.wand.step(dt);
    const { cat } = this.h;
    for (const b of this.list) {
      b.age += dt;
      if (b.gone) {
        b.gone += dt * 4;
        continue;
      }
      b.vx += (Math.sin(this.t * 0.7 + b.seed) * 7 + 4 - b.vx) * dt * 0.7;
      b.vy += (-6 + Math.sin(this.t * 0.9 + b.seed * 3) * 6 - b.vy) * dt * 0.6;
      for (const o of this.list) {
        // 겹친 방울은 서로 살며시 밀어냅니다
        const [dx, dy] = [b.x - o.x, b.y - o.y];
        const d = Math.hypot(dx, dy) || 1;
        const deep = b.r + o.r + 1.5 - d;
        if (o === b || o.gone || deep <= 0) continue;
        const push = (deep * dt * 26 * o.r) / (b.r + o.r);
        b.vx += (dx / d) * push;
        b.vy += (dy / d) * push;
      }
      if (!this.nosed && b.r > 8 && b.age > 1.6 && !cat.flying) {
        // 큰 방울 하나는 고양이 코로 갑니다
        const [nx, ny] = cat.nose;
        b.vx += (nx - b.x) * dt * 1.5;
        b.vy += (ny - b.r - 1 - b.y) * dt * 1.5;
        if (Math.hypot(nx - b.x, ny - b.r - b.y) < 5) {
          this.nosed = true;
          b.gone = 0.001;
          cat.press(-1.5);
          cat.flick(0);
          cat.flick(1);
          cat.to({ ears: 0.8, eye: 1.35 }, 0.12);
          cat.to({ ears: 0 }, 1.6);
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.age > b.life || b.x > Math.min(236, this.h.right - 6) || b.y < -222) b.gone = 0.001;
    }
    this.list = this.list.filter((b) => b.gone < 1);
  }
  private film(p: Painter, x: number, y: number, r: number, seed: number) {
    const w = 0.05 * Math.sin(this.t * 5 + seed);
    const round = (k: number, a: number, b: number, n = 26) => run(n, (u) => [x + Math.cos(lerp(a, b, u)) * r * k * (1 + w), y + Math.sin(lerp(a, b, u)) * r * k * (1 - w)]);
    const c = Math.floor(seed) % 4;
    if (!this.h.chalk) p.ink(round(1.02, 0, 6.4), 0.34, { alpha: 0.5, taper: 0 }); // 밝은 종이 위에서는 연필로 옅게 두릅니다
    p.shine = true; // 테두리 없이 빛만 얹어 얇은 막처럼 보입니다
    p.flat(round(1, 0, 6.28, 20), [0.7, 0.8, 0.95], 0.1);
    p.ink(round(1, 0, 6.4), 0.42, { tint: CHALK, alpha: 0.85, taper: 0 });
    p.ink(round(0.84, 0.3 + seed, 2 + seed, 12), Math.min(1, r * 0.1), { tint: TINTS[c], alpha: 0.8 });
    p.ink(round(0.86, 2.7 + seed, 3.9 + seed, 10), Math.min(0.9, r * 0.09), { tint: TINTS[(c + 1) % 4], alpha: 0.7 });
    p.ink(round(0.68, 3.7, 4.5, 8), Math.min(1.1, r * 0.13), { tint: [8.6, 8.6, 8.4], alpha: 0.95 });
    p.shine = false;
  }
  private stick(p: Painter) {
    const { on } = this.wand.v;
    const old = p.fade;
    p.fade = old * on;
    const [a, b] = [this.tip(11, -2), this.ring()];
    const m: Pt = [lerp(a[0], b[0], 0.78), lerp(a[1], b[1], 0.78)];
    p.ink([a, m], 1, { tint: [8, 4.9, 6], taper: 0 });
    p.ink(run(16, (u) => [b[0] + Math.cos(u * 6.4) * 3.4, b[1] + Math.sin(u * 6.4) * 4.6]), 0.8, { tint: [8, 4.9, 6], taper: 0 });
    p.fade = old;
  }
  lap(p: Painter) {
    const { on, dip } = this.wand.v;
    if (on < 0.03) return;
    if (dip > 0.55) this.stick(p); // 담근 동안에는 통 뒤로 들어갑니다
    p.sprite(as('soap'), 99, -44, 5, on);
  }
  front(p: Painter) {
    const { on, dip } = this.wand.v;
    if (on > 0.03) {
      if (dip <= 0.55) this.stick(p);
      if (this.grow > 0) this.film(p, ...this.bud(), this.grow, this.seed);
    }
    for (const b of this.list) {
      if (!b.gone) this.film(p, b.x, b.y, b.r, b.seed);
      else
        for (let i = 0; i < 7; i++) {
          const [c, s] = [Math.cos(i * 0.9 + b.seed), Math.sin(i * 0.9 + b.seed)];
          const [r0, r1] = [b.r * (0.95 + b.gone * 0.5), b.r * (1.15 + b.gone * 0.8)];
          p.ink([[b.x + c * r0, b.y + s * r0], [b.x + c * r1, b.y + s * r1]], 0.5, { tint: this.h.chalk, alpha: 1 - b.gone });
        }
    }
  }
}

// ── 고양이 사진 ──
export class Snap extends Act {
  private cam = new Springs({ on: 0, x: 90, y: -58, deg: 0 });
  private up = 0; // 눈에 갖다 댄 정도
  private held = false; // 두 손으로 카메라를 쥔 동안. 손은 카메라에 붙어 함께 움직입니다
  private flash = -9;
  private card = new Springs({ on: 0, x: 0, y: 0, deg: 0, dev: 0, k: 1 });
  private where: 'none' | 'slot' | 'hand' | 'air' | 'rope' = 'none';
  private hung = 0;
  private pulled = 0; // 카메라에서 사진을 뽑은 때
  *play(): Script {
    const { h } = this;
    const { me } = h;
    yield* h.shut();
    this.hands('hand-hold', 'hand-cup');
    me.to({ ...CROSS, tilt: 9, curve: 24, head: 12, mx: 74, my: -38, ma: -30, nx: 88, ny: -35, na: -40, up: 1, gx: 1, gy: 0.7 }, 0.9);
    this.cam.set({ x: 90, y: -58, deg: 10 });
    this.cam.to({ on: 1 }, 0.6);
    h.catRun(this.model());
    yield 0.9;
    this.held = true;
    yield 0.3;
    for (let n = 0; n < 3; n++) {
      // 고양이 눈높이로 몸을 숙이고 눈을 갖다 댑니다. 렌즈가 어디를 보는지는 aim 이 정합니다
      me.to({ tilt: 13 + n * 1.5, curve: 27, eye: 0.7 }, 0.7);
      this.up = 1;
      yield n ? 1.1 : 1.4;
      this.flash = this.t; // 찰칵
      me.to({ tilt: 14.5 + n * 1.5 }, 0.12);
      yield 0.12;
      me.to({ tilt: 13 + n * 1.5 }, 0.2);
      yield 0.6;
      if (n < 2) {
        me.to({ tilt: 9, curve: 24, smile: 0.7, eye: 1, gx: 1, gy: 0.7 }, 0.6);
        this.up = 0.25;
        yield 1;
      }
    }
    this.held = false;
    // 사진이 스르륵 나오면 뽑아서 흔들어 말립니다
    me.to({ mx: 70, my: -70, ny: -66, head: 7, eye: 1, gx: 0.9, gy: 0.9, tilt: 4, curve: 20 }, 0.7);
    this.cam.to({ x: 91, y: -74, deg: 0 }, 0.7);
    yield 0.6;
    this.where = 'slot';
    this.card.to({ on: 1 }, 1.1);
    yield 1.4;
    me.hand = 'hand-pinch' as Hand;
    me.to({ mx: 80, my: -46, ma: -6 }, 0.5);
    yield 0.55;
    this.pulled = this.t;
    this.where = 'hand';
    this.cam.to({ on: 0 }, 0.5);
    me.to({ mx: 76, my: -72, ma: -34, nx: 74, ny: -40, na: 10, head: 1, gy: 0.2 }, 0.6);
    me.farHand = 'hand-type';
    yield 0.6;
    for (let i = 0; i < 6; i++) {
      me.to({ ma: i % 2 ? -52 : -14, mx: i % 2 ? 74 : 79 }, 0.16);
      yield 0.17;
    }
    this.card.to({ dev: 1 }, 2.6);
    me.to({ mx: 76, my: -72, ma: -30, head: 3, eye: 0.95 }, 0.5);
    yield 2.2;
    me.to({ smile: 1, head: 0 }, 0.6);
    yield 1.4;
    // 줄의 빈자리로 날려 보냅니다
    me.to({ mx: 88, my: -92, ma: -40, tilt: 7, head: -6, gy: -0.6 }, 0.6);
    yield 0.5;
    this.where = 'air';
    const [x, y] = this.tip(20, -14);
    this.card.set({ x, y, deg: 0 });
    const [hx, hy] = h.hook;
    this.card.to({ x: hx, y: hy + 12, deg: 360 }, 1.6);
    yield 0.4;
    me.hand = 'hand-type';
    me.to({ mx: 68, my: -48, ma: 14 }, 0.9);
    yield 1.2;
    this.where = 'rope';
    this.hung = this.t;
    yield 1.8;
    me.to({ eye: 0, smile: 1 }, 0.6);
    h.cat.greet();
    yield 1.2;
    yield* h.open();
  }
  private *model(): Script {
    const { h } = this;
    const { cat } = h;
    yield* h.turn(0);
    yield* h.pose('sit', 0.5, 0.8);
    cat.to({ ha: -8 }, 0.5);
    const wait = function* (this: Snap, look: boolean): Script {
      const from = this.t;
      const old = this.flash;
      while (this.flash === old && this.t - from < 5) {
        if (look) this.h.cat.prey = [this.cam.v.x, this.cam.v.y]; // 렌즈를 빤히 봅니다
        yield 0.05;
      }
      this.h.cat.prey = null;
      yield 0.35;
    }.bind(this);
    yield* wait(true);
    cat.press(-1.6); // 번쩍, 깜짝
    cat.to({ eye: 1.4, ears: 0.5 }, 0.12);
    yield 0.6;
    cat.to('roll', 0.8); // 이번에는 드러눕고
    cat.wag = 0.5;
    yield* wait(false);
    yield 0.3;
    cat.to('bat', 0.7); // 앞발을 들어 봅니다
    cat.to({ happy: 1, ha: 8, pitch: 0 }, 0.7);
    yield* wait(true);
    yield 0.5;
    cat.wag = 1;
    cat.to('sit', 0.6);
    yield 1;
    for (let s = 0; s < 9; s += 0.05) {
      if (this.where === 'hand') cat.prey = this.tip(20);
      else if (this.where === 'air') cat.prey = [this.card.v.x, this.card.v.y];
      else cat.prey = null;
      yield 0.05;
    }
    cat.prey = null;
    yield 1;
  }
  /** 렌즈를 고양이 얼굴로 돌립니다. 고양이가 드러누우면 카메라와 고개도 따라 내려갑니다. */
  private aim() {
    const { me, cat } = this.h;
    const [ex, ey] = me.brow;
    const [nx, ny] = cat.nose;
    const deg = clamp(Math.atan2(ny - this.cam.v.y, nx - this.cam.v.x) / DEG, 0, 58);
    const [c, s] = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
    const eye: Pt = [ex + 25 * c, ey + 25 * s]; // 들여다보는 창이 눈에 닿는 자리
    this.cam.to({ x: lerp(92, eye[0], this.up), y: lerp(-62, eye[1], this.up), deg: deg * lerp(0.7, 1, this.up) }, 0.45);
    me.to({ head: lerp(10, deg * 0.5, this.up) }, 0.45);
    const [m, n] = [this.at(-12, 23), this.at(2, 24)];
    me.to({ mx: m[0], my: m[1], nx: n[0], ny: n[1], ma: this.cam.v.deg - 72, na: this.cam.v.deg - 80 }, 0.08, 0);
  }
  step(dt: number) {
    super.step(dt);
    if (this.held) this.aim();
    this.cam.step(dt);
    this.card.step(dt);
  }
  /** 카메라에서 본 자리를 화면으로 옮깁니다. */
  private at(dx: number, dy: number): Pt {
    const { x, y, deg } = this.cam.v;
    const [c, s] = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
    return [x + dx * c - dy * s, y + dx * s + dy * c];
  }
  private photo(p: Painter, x: number, y: number, deg: number, k = 1) {
    p.group(x, y, deg, k, k, () => {
      p.sprite(as('photo'), 0, 0);
      const { dev } = this.card.v;
      if (dev > 0.01) p.sprite(as('shot'), 0, 0, 0, 1, undefined, { alpha: ease(dev) });
    });
  }
  back(p: Painter) {
    if (this.where !== 'rope') return;
    const s = this.t - this.hung;
    p.group(...this.h.hook, Math.sin(s * 3.2) * 9 * Math.exp(-s * 0.7) + Math.sin(this.t * 0.8) * 1.2, 1, 1, () => {
      this.photo(p, 0, 12, 0);
      p.ribbon('edge', [[0, -4], [0, 4]], 1.5, { grow: 0.5 });
      p.ribbon('paper', [[0, -4], [0, 4]], 1.5, { tint: [0.74, 0.58, 0.42] });
    });
  }
  lap(p: Painter) {
    const { on, x, y, deg } = this.cam.v;
    if (on < 0.12) return;
    if (this.where === 'slot') this.photo(p, ...this.at(1, 2 + this.card.v.on * 15), deg + 2, 0.86);
    p.sprite(as('camera'), x, y, deg, 1.12 * on);
  }
  front(p: Painter) {
    const s = this.t - this.flash;
    if (s < 0.7) {
      const u = s / 0.7;
      // 불빛도 렌즈가 보는 쪽으로 번집니다
      p.sprite(as('soft'), ...this.at(16 + u * 26, -6), 0, 5 + u * 16, undefined, { alpha: (1 - ease(u)) * 0.85 });
      p.group(...this.at(17, -6), this.cam.v.deg + 90, 1, 1, () => spark(p, 0, 0, u, 7, 13, { tint: this.h.chalk, w: 0.9 }));
    }
    if (this.where === 'hand') {
      const a = this.h.me.wrist;
      const [hx, hy] = this.tip(21, -13);
      const [sx, sy] = this.at(1, 17); // 카메라에 물려 있던 자리에서 손끝으로 옮겨 옵니다
      const u = ease((this.t - this.pulled) / 0.3);
      this.photo(p, lerp(sx, hx, u), lerp(sy, hy, u), lerp(this.cam.v.deg + 2, a * 0.6 + 14, u), lerp(0.86, 1, u));
    }
    if (this.where === 'air') this.photo(p, this.card.v.x, this.card.v.y - Math.sin(clamp((this.card.v.x - 100) / Math.max(20, this.h.hook[0] - 100)) * Math.PI) * 14, this.card.v.deg);
  }
}
