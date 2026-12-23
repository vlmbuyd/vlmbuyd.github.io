/**
 * 첫 화면의 상황마다 벌어지는 작은 이야기들. 하나가 한 장면입니다.
 * 종이비행기, 그림자놀이, 별 낚시, 살아난 고래 그림, 비눗방울, 한밤의 라면, 고양이 사진, 고양이 모자, 컵을 떨어뜨리는 고양이, 어항에 담긴 고양이, 그리고 꿈입니다.
 * 대본(play)이 몸짓을 이끌고, 물건은 뒤(back), 무릎 위(lap), 맨 앞(front)의 차례로 그립니다.
 * 노트북을 치우고 되돌리는 일은 home.ts 의 shut 과 open 이 합니다.
 */
import { CAT, Cat } from '@/app/about/puppet/cat';
import { CROSS, HOME, LEGS } from '@/app/about/puppet/cover';
import { DEG, Springs, cap, clamp, during, ease, even, lerp, pick, rand, span, type Name, type Painter, type Pt, type Script, type Tint } from '@/app/about/puppet/painter';
import { Person, SIT, STAND, spark, zzz, type Hand } from '@/app/about/puppet/person';
import type { Home } from './home';

const CHALK: Tint = [7.4, 7.1, 6.4];
const GOLD: Tint = [8.8, 6.7, 3.6];
const as = (name: string) => name as Name;
const run = (n: number, f: (u: number, i: number) => Pt) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
const mix = (a: Pt[], b: Pt[], u: number) => a.map(([x, y], i): Pt => [lerp(x, b[i][0], u), lerp(y, b[i][1], u)]);
/** 점들을 부드럽게 지나는 길. 길이로 자리를 찾습니다. */
function road(pts: Pt[]) {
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

export abstract class Act {
  t = 0;
  constructor(protected h: Home) {}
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
const FLY = road([[112, -96], [146, -120], [180, -137], [208, -165], [180, -194], [152, -166], [180, -138], [210, -164], [182, -198], [120, -206], [56, -188], [0, -178], [-44, -164], [-50, -140], [-22, -126], [30, -122], [96, -112], [140, -84], [168, -72], [204, -92], [224, -128], [198, -154], [140, -166], [92, -176], [58, -166], [38, -151]]);
class Plane extends Act {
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
    while (this.s < FLY.mark[17] && this.landed < 0) {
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
    const u = this.s / FLY.length;
    this.s = Math.min(FLY.length, this.s + dt * lerp(82, 128, clamp((this.at[1] + 200) / 130)) * lerp(1.15, 1, ease(u * 12)) * lerp(1, 0.42, ease((u - 0.93) / 0.07)));
    this.at = FLY.get(this.s);
    const loop = this.s < FLY.mark[8] - 8;
    const goal = loop || this.course()[0] > 0 ? 1 : -1;
    this.roll += (goal - this.roll) * (1 - Math.exp(-dt * 5.5));
    if (this.s >= FLY.length) this.landed = this.t;
  }
  private course(): Pt {
    const [a, b] = [FLY.get(this.s - 2), FLY.get(this.s + 2)];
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
      p.ink(run(3, (u) => FLY.get(d - 12 + u * 5.6)), 0.5, { tint: CHALK, alpha: 0.75 * (1 - (this.s - d) / 190) * (this.landed < 0 ? 1 : clamp(1 - (this.t - this.landed) / 1.2)), taper: 0.2 });
    const [dx, dy] = this.course();
    const rest = this.landed < 0 ? 0 : ease((this.t - this.landed) / 0.5);
    const a = Math.atan2(dy, dx) / DEG + Math.sin(this.t * 5) * 2;
    const [x, y] = this.at;
    const head = this.h.me.v.head;
    if (rest) p.group(x + (head + 5) * 0.9 * rest, y, lerp(a, 186 + head, rest), 0.92, 0.92 * this.roll, () => this.dart(p));
    else p.group(x, y, a, 0.92, 0.92 * this.roll, () => this.dart(p));
  }
  back(p: Painter) {
    if (this.s > FLY.mark[11] && this.s < FLY.mark[16]) this.plane(p);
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
    if (!(this.s > FLY.mark[11] && this.s < FLY.mark[16])) this.plane(p);
  }
}

// ── 그림자놀이 ──
const WALL: Pt = [172, -150];
const DARK: Tint = [0.09, 0.08, 0.09];
class Shadow extends Act {
  private who = 'none';
  private show = new Springs({ on: 0, x: 0, y: 0, a: 0 });
  private beat = 0;
  private boo = new Springs({ y: 80, mouth: 0 });
  private *turnTo(who: string): Script {
    this.show.to({ on: 0 }, 0.22);
    yield 0.24;
    this.who = who;
    this.show.set({ x: 0, y: 0, a: 0 });
    this.show.to({ on: 1 }, 0.4, 0.2);
  }
  *play(): Script {
    const { h } = this;
    const { me } = h;
    yield* h.shut();
    this.hands('hand-open', 'hand-open');
    h.catRun(this.sneak());
    const up = { mx: 84, my: -88, ma: -52, nx: 92, ny: -94, na: -40 };
    me.to({ ...CROSS, tilt: 2, curve: 18, head: -10, ...up, up: 1, gx: 1, gy: -0.7, smile: 0.4 }, 1);
    yield 0.9;
    // 토끼: 귀를 쫑긋거리며 깡충 뜁니다
    yield* this.turnTo('rabbit');
    yield 0.7;
    for (let i = 0; i < 4; i++) {
      this.show.to({ x: [-14, 6, -4, 0][i], y: -9 }, 0.24);
      me.to({ mx: up.mx + 3, my: up.my - 6, ma: -62, nx: up.nx + 2, ny: up.ny - 5 }, 0.24);
      yield 0.22;
      this.show.to({ y: 0 }, 0.22, 0.2);
      me.to(up, 0.24);
      yield 0.55;
    }
    // 강아지: 입을 벌려 짖습니다
    me.to({ mx: 86, my: -84, ma: -30, nx: 88, ny: -90, na: -34 }, 0.4);
    yield* this.turnTo('dog');
    yield 0.7;
    for (let i = 0; i < 3; i++) {
      this.beat = 1;
      me.to({ ma: -44, my: -86 }, 0.12);
      yield 0.2;
      me.to({ ma: -30, my: -84 }, 0.2);
      yield i === 1 ? 0.8 : 0.32;
    }
    // 새: 두 손을 엇갈려 날갯짓합니다
    me.to({ mx: 82, my: -92, ma: -76, nx: 92, ny: -96, na: -30 }, 0.4);
    yield* this.turnTo('bird');
    this.show.to({ y: -12, x: 8 }, 3);
    for (let i = 0; i < 9; i++) {
      me.to(i % 2 ? { ma: -76, na: -30, my: -92, ny: -96 } : { ma: -40, na: -62, my: -89, ny: -93 }, 0.34);
      yield 0.36;
    }
    // 그때 밑에서 커다란 고양이 그림자가 올라옵니다
    this.boo.to({ y: 14 }, 1.5);
    me.to({ gy: -0.4 }, 0.4);
    yield 1.3;
    me.to({ eye: 1.25, brow: 1, smile: 0 }, 0.3);
    this.boo.to({ mouth: 1, y: 6 }, 0.3);
    yield 0.25;
    this.show.to({ x: 92, y: -76, a: -30 }, 0.7); // 새가 깜짝 놀라 달아납니다
    yield 0.6;
    this.boo.to({ mouth: 0.25 }, 0.5);
    me.to({ mx: 70, my: -50, ma: 14, nx: 78, ny: -50, na: 12, brow: 0, eye: 0, smile: 1, head: 2 }, 0.8);
    for (let i = 0; i < 5; i++) {
      me.to({ tilt: i % 2 ? 1 : 3.6 }, 0.2); // 킥킥 웃습니다
      yield 0.2;
    }
    yield 1;
    me.to({ eye: 1, gy: 0.7, head: 3 }, 0.6);
    this.boo.to({ y: 84 }, 1.6);
    this.show.to({ on: 0 }, 0.3);
    yield 1.8;
    yield* h.open();
  }
  private *sneak(): Script {
    const { h } = this;
    const { cat } = h;
    yield* h.turn(400);
    cat.to('sit', 0.5);
    for (let s = 0; s < 14.6; s += 0.05) {
      cat.prey = [WALL[0] + this.show.v.x, WALL[1] + this.show.v.y];
      yield 0.05;
    }
    // 불빛 앞에서 앞발을 들고 일어섭니다
    cat.to('bat', 0.5);
    cat.press(-1.4);
    yield 1.6;
    cat.to({ yawn: 1, ears: 0.2 }, 0.3);
    yield 0.7;
    cat.to({ yawn: 0 }, 0.3);
    yield 1.2;
    cat.prey = null;
    cat.to('sit', 0.6);
    cat.greet();
    yield 3;
  }
  step(dt: number) {
    super.step(dt);
    this.show.step(dt);
    this.boo.step(dt);
    this.beat = Math.max(0, this.beat - dt * 4);
  }
  back(p: Painter) {
    const { t, who } = this;
    const { on, x, y, a } = this.show.v;
    const R = (pts: Pt[], w: number | ((s: number) => number)) => {
      const f = typeof w === 'number' ? () => w : w;
      p.ribbon('paper', even(pts, 16), f, { tint: DARK });
      for (const [q, r] of [[pts[0], f(0)], [pts[pts.length - 1], f(1)]] as const) p.blob('paper', q[0], q[1], r, r, { tint: DARK });
    };
    const B = (bx: number, by: number, rx: number, ry = rx) => p.blob('paper', bx, by, rx, ry, { tint: DARK });
    const hole = (bx: number, by: number, rx: number, ry = rx) => p.blob('paper', bx, by, rx, ry, { tint: [0.62, 0.55, 0.42] });
    const bend = (a: Pt, b: Pt, c: Pt) => run(12, (u) => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * b[0] + u * u * c[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * b[1] + u * u * c[1]]);
    p.clip(WALL[0], WALL[1] + 0.8, 55.6, 57, () => {
      const old = p.fade;
      p.fade = old * ease(on * 2.2);
      if (on > 0.03 && who !== 'none')
        p.group(WALL[0] + x, WALL[1] + y, a, lerp(0.7, 1, on), Math.max(0.05, on), () => {
          if (who === 'rabbit') {
            // 팔은 불빛 밖에서 들어옵니다
            R(bend([-58, 66], [-26, 30], [-7, 10]), (s) => 12 - s * 2.4);
            B(1, 2, 15, 12.4);
            B(12, 5, 8.4, 7);
            for (const [k, dx] of [[1, -8], [0, 0.6]]) {
              const wave = Math.sin(t * 3.2 + k) * 2.6 + (k ? Math.sin(t * 5.4) * 1.4 : 0);
              R(bend([dx, -5], [dx - 1, -18], [dx + (k ? -13 : -3) + wave, -31]), (s) => 3 + Math.sin(s * 2.7 + 0.3) * 2.3);
            }
            R(bend([5, 11], [11, 17], [16, 15 + Math.sin(t * 5.4)]), (s) => 3.4 - s * 1.2);
            hole(8, -1, 1.7);
          } else if (who === 'dog') {
            const open = ease(this.beat * 1.5);
            R(bend([-58, 64], [-32, 26], [-12, 5]), (s) => 13.5 - s * 1.5);
            B(-6, -2, 14.5, 13);
            R(bend([-4, -5], [9, -8 - open * 2], [21, -4 - open * 4]), (s) => 8.8 - s * 3);
            R(bend([-4, 5], [7, 7 + open * 5], [16, 6.6 + open * 10]), (s) => 5.6 - s * 2.6);
            R(bend([-10, -8], [-15, -17 - open * 3], [-9, -25 - open * 4]), (s) => 5.4 - s * 3);
            hole(3, -6, 1.6);
            if (open > 0.05) for (const i of [-1, 0, 1]) p.ink([[35, i * 7 - 1], [40 + open * 3, i * 10 - 1]], 0.9, { alpha: open });
          } else {
            const flap = Math.sin(t * 8.6);
            B(0, 0, 6.4, 8.6);
            B(1.6, -9, 4.6);
            for (const s of [-1, 1])
              for (let i = 0; i < 4; i++) {
                // 손가락 네 개가 깃털이 됩니다
                const deg = lerp(-46, 26, 0.5 + flap * 0.5) + i * 17;
                const L = 35 - i * 4.5;
                const [cx, cy] = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
                R(bend([s * 2, 0], [s * cx * L * 0.5, cy * L * 0.5 - 6], [s * cx * L, cy * L]), (u) => 5 - u * 3.4);
              }
          }
        });
      p.fade = old;
      const { y: by, mouth } = this.boo.v;
      if (by > 78) return;
      // 고양이 그림자. 불빛 아래에서 떠올라 앞발을 쳐듭니다
      const [cx, cy] = [WALL[0] + 2, WALL[1] + by + 12];
      const swing = Math.sin(t * 2.4) * 2;
      for (const s of [-1, 1]) {
        R([[cx + s * 15, cy - 9], [cx + s * 19, cy - 25], [cx + s * 22 + swing * 0.3, cy - 40]], (u) => lerp(9.5, 1, u));
        for (const k of [-1, 1]) p.ink([[cx + s * 25, cy + 3 + k * 2], [cx + s * 39, cy + 1 + k * 6 + swing * 0.4]], 0.7, { taper: 0.6 });
      }
      B(cx, cy, 27, 19.6);
      B(cx, cy + 42, 25, 30);
      const paw: Pt = [cx - 34 + mouth * 8, cy + lerp(30, -12, mouth)];
      R(bend([cx - 18, cy + 34], [cx - 34, cy + 24], paw), (u) => 8 - u * 1.4);
      B(paw[0], paw[1], 7.4, 7);
    });
  }
}

// ── 별 낚시 ──
const SKY: Pt[] = [[150, -188], [206, -198], [224, -146]];
class Fishing extends Act {
  private rod = new Springs({ on: 0, bend: 0, flick: 0 });
  private hook = new Springs({ x: 100, y: -90 });
  private sky = SKY.map((q) => ({ at: [...q] as Pt, state: 'sky' as 'sky' | 'hook' | 'jar' | 'home', since: 0, tug: 0 }));
  private jar = new Springs({ on: 0, tip: 0, glow: 0 });
  *play(): Script {
    const { h } = this;
    const { me, cat } = h;
    yield* h.shut();
    this.hands('hand-wand', 'hand-cup');
    me.hold = (p) => this.pole(p);
    me.overLap = false;
    me.to({ ...CROSS, tilt: 0, curve: 18, head: -4, mx: 12, my: -50, ma: 150, nx: 77, ny: -40, na: -20 }, 0.9);
    yield 0.8;
    this.jar.to({ on: 1 }, 0.5);
    this.rod.to({ on: 1 }, 0.4);
    me.to({ mx: 70, my: -66, ma: 16 }, 0.8);
    h.catRun(this.stare());
    yield 1;
    for (const [i, star] of this.sky.entries()) {
      this.eye(star.at, 0.5);
      yield 0.5;
      // 낚싯대를 뒤로 젖혔다가 던집니다
      me.to({ mx: 58, my: -78, ma: -28, tilt: -6 }, 0.55);
      this.rod.to({ flick: -1 }, 0.5);
      yield 0.6;
      me.to({ mx: 80, my: -70, ma: 24, tilt: 7 }, 0.26);
      this.rod.to({ flick: 0.7 }, 0.2);
      yield 0.12;
      this.hook.to({ x: star.at[0], y: star.at[1] + 9 }, 0.75, 0.12);
      yield 0.3;
      this.rod.to({ flick: 0 }, 0.7, 0.3);
      me.to({ mx: 76, my: -66, ma: 14, tilt: 2 }, 0.8);
      yield i === 1 ? 1.5 : 0.95;
      for (let j = 0; j < 2; j++) {
        star.tug = 1; // 톡, 톡
        this.rod.to({ bend: 0.45 }, 0.12);
        yield 0.16;
        this.rod.to({ bend: 0.05 }, 0.25);
        yield 0.35;
      }
      me.to({ eye: 1.2, brow: 0.6 }, 0.2);
      me.to({ mx: 64, my: -80, ma: -14, tilt: -8, curve: 13 }, 0.6);
      this.rod.to({ bend: 1 }, 0.4);
      yield 0.65;
      h.pop(star.at[0], star.at[1]);
      star.state = 'hook';
      this.rod.to({ bend: 0.3 }, 0.4, 0.4);
      this.hook.to({ x: 100, y: -112 }, 1, 0.22);
      me.to({ brow: 0, eye: 1, smile: 0.7, mx: 66, my: -76, ma: 2, tilt: 0 }, 0.9);
      for (let s = 0; s < 1.1; s += 0.05) {
        this.eye([this.hook.v.x, this.hook.v.y + 20], 0.3);
        yield 0.05;
      }
      this.hook.to({ x: 101, y: -84 }, 0.6);
      yield 0.6;
      star.state = 'jar';
      star.since = this.t;
      this.rod.to({ bend: 0 }, 0.3, 0.3);
      yield 0.35;
      this.jar.to({ glow: (i + 1) / 3 }, 0.8);
      me.to({ head: 9, gx: 0.8, gy: 1, eye: 0.9 }, 0.5);
      yield 1.1;
    }
    // 병을 한참 들여다보다가, 뚜껑을 열어 하늘로 돌려보냅니다
    this.rod.to({ on: 0 }, 0.4);
    me.to({ mx: 66, my: -44, ma: 6, head: 12, smile: 0.8, tilt: 6 }, 0.9);
    cat.flick();
    yield 0.4;
    this.hands('hand-type', 'hand-cup');
    me.hold = null;
    yield 2.2;
    this.jar.to({ tip: 1 }, 0.7);
    for (const star of this.sky) {
      star.state = 'home';
      star.since = this.t;
      yield 0.5;
      this.eye([130, -150], 0.8);
    }
    this.jar.to({ glow: 0 }, 1.6);
    yield 2.8;
    me.to({ eye: 0, smile: 0.9 }, 0.7);
    yield 1;
    this.jar.to({ on: 0, tip: 0 }, 0.5);
    me.to({ eye: 1, smile: 0.3, up: 0, head: 0 }, 0.6);
    yield 0.6;
    me.overLap = true;
    yield* h.open();
  }
  private *stare(): Script {
    const { h } = this;
    const { cat } = h;
    yield* h.turn(0);
    cat.to('sit', 0.6);
    for (let n = 0; n < 700; n++) {
      cat.prey = this.rod.v.on > 0.5 ? [this.hook.v.x, this.hook.v.y] : [100, -56];
      if (n === 330) cat.to('bat', 0.3);
      if (n === 350) cat.to('sit', 0.5);
      if (this.jar.v.on < 0.1 && n > 100) break;
      yield 0.05;
    }
    cat.prey = null;
    yield 1;
  }
  step(dt: number) {
    super.step(dt);
    for (const s of [this.rod, this.hook, this.jar]) s.step(dt);
    if (this.rod.v.on < 0.4) {
      const [x, y] = this.end();
      this.hook.set({ x, y: y + 16 });
    }
    for (const [i, s] of this.sky.entries()) {
      s.tug = Math.max(0, s.tug - dt * 3);
      const u = this.t - s.since;
      if (s.state === 'hook') s.at = [this.hook.v.x + Math.sin(this.t * 4) * 1.5, this.hook.v.y + 8];
      else if (s.state === 'jar') s.at = [lerp(s.at[0], 95 + i * 5, 1 - Math.exp(-dt * 6)), Math.min(-47 + (i % 2) * 4 - (i === 2 ? 6 : 0), s.at[1] + dt * (30 + u * 190))];
      else if (s.state === 'home') {
        const k = ease(u / 2.2);
        const [gx, gy] = SKY[i];
        s.at = [lerp(100, gx, k) + Math.sin(u * 3 + i) * 9 * (1 - k), lerp(-54, gy, k)];
      }
    }
  }
  private end(d = 56): Pt {
    const { bend, flick } = this.rod.v;
    const a = (this.h.me.wrist + ROD + flick * 16) * DEG;
    const [x, y] = this.tip(...GRIP);
    return [x + Math.cos(a) * d + (d > 0 ? bend * 9 : 0), y + Math.sin(a) * d + (d > 0 ? bend * 20 : 0)];
  }
  /** 낚싯대. 손 뒤에 그려 엄지와 검지 사이로 나옵니다. */
  private pole(p: Painter) {
    const { on, bend } = this.rod.v;
    if (on < 0.03) return;
    const { me } = this.h;
    const old = p.fade;
    p.fade = old * on;
    const [e, b] = [this.end(), this.end(-13)];
    const [x, y] = [me.v.mx, me.v.my];
    const mid: Pt = [lerp(b[0], e[0], 0.55) - bend * 2, lerp(b[1], e[1], 0.55) - bend * 9];
    p.group(0, 0, -me.wrist, 1, 1, () => p.ribbon('edge', run(12, (u) => [(1 - u) ** 2 * b[0] + 2 * u * (1 - u) * mid[0] + u * u * e[0] - x, (1 - u) ** 2 * b[1] + 2 * u * (1 - u) * mid[1] + u * u * e[1] - y]), (q) => lerp(1.5, 0.5, q)));
    p.fade = old;
  }
  private star(p: Painter, i: number) {
    const s = this.sky[i];
    const shake = s.tug * Math.sin(this.t * 34) * 9;
    const k = (s.state === 'jar' ? 0.66 : 0.98) * (1 + 0.06 * Math.sin(this.t * 2.2 + i * 2));
    p.sprite(as('soft'), s.at[0], s.at[1], 0, 1.7 * k, undefined, { tint: [1, 0.84, 0.5], alpha: 0.4 + 0.14 * Math.sin(this.t * 2 + i) });
    p.sprite(as('starlet'), s.at[0], s.at[1] + s.tug * 2, shake + Math.sin(this.t * 1.3 + i) * 6 + (s.state === 'jar' ? i * 40 - 30 : 0), k);
  }
  back(p: Painter) {
    this.sky.forEach((s, i) => {
      if (s.state === 'sky') p.ink([[s.at[0], -226], [s.at[0] + Math.sin(this.t + i) * 0.8, s.at[1] - 7]], 0.34, { tint: CHALK, alpha: 0.5, taper: 0 });
      if (s.state === 'sky' || s.state === 'home') this.star(p, i);
    });
  }
  lap(p: Painter) {
    const { on, tip, glow } = this.jar.v;
    if (on < 0.03) return;
    if (glow > 0.01) p.sprite(as('soft'), 98, -58, 0, 6.4, undefined, { tint: [1, 0.8, 0.45], alpha: 0.34 * glow * (0.92 + 0.08 * Math.sin(this.t * 3)) });
    p.group(99, -38, tip * 9, on, on, () => {
      const wall = [[-10, -22], [-13, -17], [-13, -3], [-10, 0], [10, 0], [13, -3], [13, -17], [10, -22]] as Pt[];
      p.flat(wall, [0.74, 0.84, 0.92], 0.26 + glow * 0.1);
    });
    this.sky.forEach((s, i) => s.state === 'jar' && this.star(p, i));
    p.group(99, -38, tip * 9, on, on, () => {
      p.ink([[-9, -25], [-9.6, -22], [-13, -17], [-13, -3], [-10, 0], [10, 0], [13, -3], [13, -17], [9.6, -22], [9, -25]], 0.72, { taper: 0 });
      p.ink([[-10, -25.4], [10, -25.4]], 1.1, { taper: 0 });
      p.ink([[-10, -15], [-10, -6]], 0.6, { tint: CHALK, alpha: 0.9 });
    });
  }
  front(p: Painter) {
    const { on, bend } = this.rod.v;
    if (on < 0.03) return;
    const old = p.fade;
    p.fade = old * on;
    const e = this.end();
    const { x: hx, y: hy } = this.hook.v;
    const slack = (1 - bend) * 12;
    p.ink(run(14, (u) => [lerp(e[0], hx, u) + Math.sin(u * Math.PI) * Math.sin(this.t * 1.7) * 2, lerp(e[1], hy, u) + Math.sin(u * Math.PI) * slack]), 0.36, { taper: 0, tint: CHALK });
    p.ink([[hx, hy], [hx + 0.4, hy + 4], [hx - 2, hy + 6], [hx - 3.6, hy + 3.4]], 0.62, { tint: CHALK, taper: 0.1 });
    this.sky.forEach((s, i) => s.state === 'hook' && this.star(p, i));
    p.fade = old;
  }
}

// ── 살아난 그림 ──
const SEA: Tint = [0.4, 0.5, 0.72];
const WHALE: { pts: Pt[]; w: number }[] = [
  { w: 0.88, pts: [[40, -3], [26, -12], [6, -19], [-16, -20], [-34, -14], [-45, -3], [-46, 6]] },
  { w: 0.88, pts: [[-46, 6], [-38, 14], [-20, 19], [4, 17], [24, 9], [40, 3]] },
  { w: 0.88, pts: [[40, -3], [49, -8], [55, -19], [60, -9], [71, -9], [62, 0], [50, 4], [40, 3]] },
  { w: 0.8, pts: [[-46, 6], [-34, 6], [-23, 1]] },
  { w: 0.9, pts: [[-10, 9], [-5, 22], [6, 27], [5, 12]] },
  { w: 0.5, pts: [[-36, 11], [-22, 13.5], [-8, 13]] },
  { w: 0.5, pts: [[-30, 15], [-18, 17], [-6, 16]] },
];
class Whale extends Act {
  private ink = 0; // 그린 만큼
  private pad = new Springs({ on: 0 });
  private sea = new Springs({ on: 0, alive: 0 });
  private x = 166;
  private spout = -9;
  private fish: { x: number; y: number; k: number; s: number }[] = [];
  private lengths = WHALE.map(({ pts }) => pts.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0));
  private total = this.lengths.reduce((a, b) => a + b, 0);
  private roads = WHALE.map(({ pts }) => road(pts));
  /** 등선과 배선 사이의 [자리, 위, 아래]. 속을 칠할 때 씁니다. */
  private body = run(22, (u) => [-45.6 + u ** 1.25 * 85.6, 0]).map(([x]) => {
    const near = (i: number) => {
      const r = this.roads[i];
      let best: Pt = [999, 0];
      for (let s = 0; s <= 1; s += 0.004) {
        const q = r.get(s * r.length);
        if (Math.abs(q[0] - x) < Math.abs(best[0] - x)) best = q;
      }
      return best[1];
    };
    return [x, near(0), near(1)] as const;
  });
  private at(): Pt {
    let left = this.ink * this.total;
    for (const [i, L] of this.lengths.entries()) {
      if (left <= L || i === WHALE.length - 1) return this.roads[i].get((clamp(left / L)) * this.roads[i].length);
      left -= L;
    }
    return [0, 0];
  }
  *play(): Script {
    const { h } = this;
    const { me, cat } = h;
    yield* h.shut();
    this.hands('hand-pinch', 'hand-type');
    me.to({ ...CROSS, tilt: 5, curve: 22, head: 11, mx: 66, my: -52, ma: 20, nx: 84, ny: -30, na: 10, up: 1, gx: 0.7, gy: 1, eye: 0.85 }, 0.9);
    yield 0.5;
    this.pad.to({ on: 1 }, 0.5);
    yield 0.8;
    // 손이 스케치북에 긋는 대로 벽에도 커다랗게 그려집니다
    for (const [i, L] of this.lengths.entries()) {
      const from = this.ink;
      const to = from + L / this.total;
      const sec = 0.35 + L * 0.0125;
      for (let s = 0; s < sec; s += 1 / 60) {
        this.ink = lerp(from, to, ease(s / sec));
        yield 1 / 60;
      }
      this.ink = to;
      if (i === 1 || i === 3) {
        me.to({ gy: -0.7, gx: 1, head: -8 }, 0.5); // 한 번 올려다보고
        yield 0.8;
        me.to({ gy: 1, gx: 0.7, head: 11 }, 0.45);
        yield 0.3;
      } else yield 0.12;
    }
    this.ink = 1;
    h.pop(WHALE[0].pts[0][0] + 138, -146); // 눈을 콕 찍으면
    yield 0.5;
    me.to({ gy: -0.7, gx: 1, head: -9, eye: 1.15, brow: 0.6 }, 0.5);
    this.sea.to({ alive: 1 }, 1.4);
    h.catRun(this.gawk());
    yield 1.2;
    this.sea.to({ on: 1 }, 1.8);
    this.fish = Array.from({ length: 6 }, (_, i) => ({ x: 236 + i * 19 + rand(-3, 3), y: -184 + ((i * 2) % 5) * 13 + rand(-2, 2), k: rand(0.8, 1.2), s: rand(23, 25) }));
    this.spout = this.t;
    me.to({ smile: 0.8, brow: 0, eye: 1, mx: 62, my: -46, ma: 24 }, 0.7);
    yield 1.4;
    while (this.x > -62) {
      this.eye([this.x, -160], 0.5);
      yield 0.06;
    }
    this.sea.to({ on: 0 }, 2.4);
    me.to({ head: -12, gx: -0.4, gy: -0.8 }, 0.8);
    yield 1.4;
    me.to({ smile: 1, eye: 0, head: -4 }, 0.7);
    cat.greet();
    yield 1.4;
    this.pad.to({ on: 0 }, 0.5);
    me.to({ eye: 1, up: 0, head: 0, smile: 0.4 }, 0.6);
    yield 0.5;
    yield* h.open();
  }
  private *gawk(): Script {
    const { h } = this;
    const { cat } = h;
    yield* h.turn(400);
    cat.to('sit', 0.5);
    while (this.x > 40) {
      cat.prey = [this.x - 20, -150];
      if (this.x < 128 && this.x > 122) cat.to('bat', 0.3);
      if (this.x < 84 && this.x > 78) cat.to('sit', 0.5);
      yield 0.05;
    }
    yield* h.turn(0);
    cat.prey = null;
    yield* h.pose('wrap', 0.8, 3);
  }
  step(dt: number) {
    super.step(dt);
    this.pad.step(dt);
    this.sea.step(dt);
    if (this.sea.v.on > 0.3 || this.x < 150) this.x -= dt * 25 * ease(this.sea.v.alive) * (1 + 0.25 * Math.sin(this.t * 2.1));
    for (const f of this.fish) f.x -= dt * f.s * (1 + 0.3 * Math.sin(this.t * 3 + f.y));
    const { me } = this.h;
    if (this.pad.v.on > 0.9 && this.ink < 1 && this.ink > 0) {
      const [x, y] = this.at();
      const [tx, ty] = this.onPad(x, y);
      const [px, py] = this.nib();
      const goal = { mx: me.v.mx + tx - px, my: me.v.my + ty - py, ma: 24 };
      const k = 1 - Math.exp(-dt * 18);
      me.s.set({ mx: lerp(me.v.mx, goal.mx, k), my: lerp(me.v.my, goal.my, k), ma: goal.ma });
    }
  }
  /** 색연필 심의 자리. 손끝을 지나 비스듬히 내려옵니다. */
  private nib(): Pt {
    const [x, y] = this.tip(19, -1);
    return [x + 4, y + 7];
  }
  private onPad(x: number, y: number): Pt {
    const [u, v] = [17 + (x - 12) * 0.19, -12 + y * 0.24];
    return [81 + u * 0.95 - v * 0.42, -32 - u * 0.24 + v * 0.8];
  }
  /** 몸이 머리에서 꼬리로 갈수록 크게 물결칩니다. */
  private swim([x, y]: Pt): Pt {
    const { alive } = this.sea.v;
    const s = clamp((x + 46) / 116);
    const bob = Math.sin(this.t * 1.05) * 4 * alive;
    return [this.x + x, -158 + y + bob + Math.sin(this.t * 2.1 - s * 2.6) * s ** 1.7 * 13 * alive];
  }
  back(p: Painter) {
    const { on, alive } = this.sea.v;
    const old = p.fade;
    // 물결
    if (on > 0.02)
      for (const [i, y] of [-206, -190, -128, -116].entries()) {
        const n = 26;
        const [a, b] = i < 2 ? [66, 236] : [100, 236];
        p.ink(run(n, (u) => [lerp(b, lerp(b, a, on), u), y + Math.sin(u * 15 + this.t * (1.4 + i * 0.2) + i * 2) * 2.2]), 0.42, { tint: [4.4, 5.6, 7.4], alpha: 0.5 * on });
      }
    const gone = clamp((this.x + 62) / 60);
    p.fade = old * gone;
    if (gone > 0.01) {
      if (alive > 0.02) {
        const spine = this.body.map(([x, a, b]) => this.swim([x, (a + b) / 2]));
        p.ribbon('paper', spine, (s) => {
          const f = s * (this.body.length - 1);
          const i = Math.min(this.body.length - 2, Math.floor(f));
          const [m, n] = [this.body[i], this.body[i + 1]];
          return lerp(m[2] - m[1], n[2] - n[1], f - i) / 2;
        }, { tint: SEA, alpha: alive, from: 0.1, to: 0.9 });
        p.flat(([[-10, 9], [-5, 21.5], [5.5, 26], [5, 12]] as Pt[]).map((q) => this.swim(q)), SEA, alive);
        p.flat(([[48, -2], [34, -6.5], [40, -3], [49, -8], [55, -18], [60, -9], [70, -9], [62, 0], [50, 4], [40, 3], [34, 5], [34, -6.5]] as Pt[]).map((q) => this.swim(q)), SEA, alive);
      }
      let left = this.ink * this.total;
      WHALE.forEach(({ w }, i) => {
        const u = clamp(left / this.lengths[i]);
        left -= this.lengths[i];
        if (u > 0.01) p.ink(run(Math.max(3, Math.round(26 * u)), (s) => this.swim(this.roads[i].get(s * u * this.roads[i].length))), w, { tint: CHALK, taper: 0.3 });
      });
      if (this.ink >= 1) {
        const [x, y] = this.swim([-28, -3]);
        p.ribbon('paper', run(6, (u) => [x, y - 2.2 + u * 4.4]), (s) => 2 * Math.sqrt(Math.max(0.02, 1 - (2 * s - 1) ** 2)), { tint: [0.98, 0.95, 0.88] });
      }
      // 물 뿜기
      const s = (this.t - this.spout) % 4.6;
      if (this.spout > 0 && s < 1.6)
        for (let i = 0; i < 9; i++) {
          const u = clamp((s - i * 0.05) / 1.1);
          if (u <= 0 || u >= 1) continue;
          const side = (i % 3) - 1 + (i % 2) * 0.3;
          const [x, y] = this.swim([-14, -21]);
          p.blob('paper', x + side * 13 * u, y - 24 * Math.sin(u * 2.6) + 4 * u, 1.7 * (1 - u * 0.5), undefined, { tint: [0.76, 0.86, 1], alpha: 1 - u ** 3 });
        }
    }
    for (const f of this.fish) {
      if (f.x < -50) continue;
      p.fade = old * clamp((f.x + 50) / 40) * clamp((236 - f.x) / 16) * alive;
      const wag = Math.sin(this.t * 9 + f.y) * 1.6;
      p.group(f.x, f.y + Math.sin(this.t * 1.8 + f.k * 9) * 2, 0, f.k, f.k, () => {
        p.ink([[5, 0], [1, -3], [-5, -2], [-7, 0], [-5, 2], [1, 3], [5, 0], [9, -3 + wag], [9, 3 + wag], [5, 0]], 0.5, { tint: GOLD, taper: 0 });
      });
    }
    p.fade = old;
  }
  lap(p: Painter) {
    const { on } = this.pad.v;
    if (on < 0.03) return;
    const old = p.fade;
    p.fade = old * ease(on * 1.6);
    p.plate(as('sketch'), [0.95 * on, -0.24 * on, -0.42 * on, 0.8 * on, 81, -32]);
    let left = this.ink * this.total;
    WHALE.forEach((_, i) => {
      const u = clamp(left / this.lengths[i]);
      left -= this.lengths[i];
      if (u > 0.02 && i < 5) p.ink(run(9, (s) => this.onPad(...this.roads[i].get(s * u * this.roads[i].length))), 0.36, { taper: 0.1 });
    });
    p.fade = old;
  }
  front(p: Painter) {
    const { on } = this.pad.v;
    if (on > 0.03) p.sprite(as('crayon'), ...this.nib(), -32, on);
  }
}

// ── 비눗방울 ──
type Bubble = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; seed: number; gone: number };
const TINTS: Tint[] = [[7.6, 5.4, 6.6], [5.2, 6.8, 7.9], [6, 7.5, 6], [7.8, 6.8, 4.6]];
class Bubbles extends Act {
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
      if (b.age > b.life || b.x > 236 || b.y < -222) b.gone = 0.001;
    }
    this.list = this.list.filter((b) => b.gone < 1);
  }
  private film(p: Painter, x: number, y: number, r: number, seed: number) {
    const w = 0.05 * Math.sin(this.t * 5 + seed);
    const round = (k: number, a: number, b: number, n = 26) => run(n, (u) => [x + Math.cos(lerp(a, b, u)) * r * k * (1 + w), y + Math.sin(lerp(a, b, u)) * r * k * (1 - w)]);
    const c = Math.floor(seed) % 4;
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
          p.ink([[b.x + c * r0, b.y + s * r0], [b.x + c * r1, b.y + s * r1]], 0.5, { tint: CHALK, alpha: 1 - b.gone });
        }
    }
  }
}

// ── 한밤의 라면 ──
class Noodles extends Act {
  private bowl = new Springs({ on: 0, x: 92, y: -54, tip: 0 });
  private up = new Springs({ lift: 0, mouth: 0, len: 0, blow: 0 });
  private fed: () => boolean = () => this.naru.to === 'cat';
  private naru: { at: Pt; to: 'none' | 'stick' | 'cat'; eaten: number } = { at: [0, 0], to: 'none', eaten: 0 };
  *play(): Script {
    const { h } = this;
    const { me } = h;
    yield* h.shut();
    this.hands('hand-pinch', 'hand-cup');
    me.overLap = false;
    me.to({ ...CROSS, tilt: 5, curve: 21, head: 6, mx: 66, my: -64, ma: 26, nx: 80, ny: -40, na: -24, up: 1, gx: 0.7, gy: 0.9 }, 1);
    this.bowl.to({ on: 1 }, 0.7);
    h.catRun(this.beg());
    yield 1.5;
    me.to({ eye: 0, head: 9, smile: 0.5 }, 0.7); // 냄새를 맡고
    yield 1.4;
    for (let n = 0; n < 3; n++) {
      me.to({ mx: 68, my: -56, ma: 38, head: 8, eye: 1, gy: 0.9 }, 0.5);
      yield 0.55;
      this.up.to({ len: 1 }, 0.3);
      me.to({ mx: 72, my: -78, ma: 16, head: 2 }, 0.95);
      this.up.to({ lift: 1 }, 0.95);
      yield 1.05;
      // 후후 붑니다
      me.to({ yawn: 0.3, tilt: 7, eye: 0.8 }, 0.3);
      this.up.to({ blow: 1 }, 0.4);
      yield 0.8;
      this.up.to({ blow: 0 }, 0.8);
      me.to({ yawn: 0, tilt: 4 }, 0.3);
      yield 0.3;
      this.up.to({ mouth: 1 }, 0.42);
      me.to({ mx: 77, my: -74, ma: -16, head: 7, eye: 0 }, 0.42);
      yield 0.45;
      this.up.to({ len: 0 }, 1.15); // 후루룩
      for (let i = 0; i < 6; i++) {
        me.to({ yawn: 0.2, head: 7 - i * 0.7 + (i % 2) * 1.4 }, 0.14);
        yield 0.17;
      }
      me.to({ yawn: 0, mx: 68, my: -62, ma: 28 }, 0.7);
      this.up.to({ lift: 0, mouth: 0 }, 0.5);
      for (let i = 0; i < 7; i++) {
        me.to({ head: i % 2 ? 1 : 3.4, warm: 1, smile: 0.7 }, 0.2); // 오물오물
        yield 0.22;
      }
      if (n === 1) {
        // 곁에서 바라보는 고양이에게 어묵 한 조각을 나눠 줍니다
        me.to({ eye: 1, gx: 1, gy: 0.8, head: 5 }, 0.4);
        yield 0.9;
        me.to({ mx: 68, my: -54, ma: 40 }, 0.45);
        yield 0.5;
        this.naru.to = 'stick';
        me.to({ mx: 92, my: -56, ma: 22, tilt: 16, curve: 24, smile: 0.9 }, 0.95);
        yield 1.25;
        this.naru.to = 'cat';
        yield 0.7;
        me.to({ mx: 68, my: -62, ma: 28, tilt: 5, curve: 21 }, 0.8);
        yield 1.2;
      }
    }
    // 국물까지 마시고 하, 숨을 내쉽니다
    this.bowl.to({ x: 84, y: -82, tip: -1 }, 0.9);
    me.to({ mx: 66, my: -72, ma: -12, nx: 74, ny: -72, na: -40, head: -4, tilt: -2, eye: 0 }, 0.9);
    yield 1;
    this.bowl.to({ tip: -1.7 }, 1);
    me.to({ head: -13, tilt: -7 }, 1);
    yield 1.8;
    this.bowl.to({ x: 92, y: -50, tip: 0 }, 0.9);
    me.to({ mx: 68, my: -46, ma: 20, nx: 80, ny: -38, na: -24, head: -5, tilt: 0, yawn: 0.35, warm: 1 }, 0.9);
    yield 0.8;
    this.up.to({ blow: 1.6 }, 0.5);
    yield 1;
    this.up.to({ blow: 0 }, 1);
    me.to({ yawn: 0, smile: 1, eye: 0 }, 0.5);
    yield 1.6;
    this.bowl.to({ on: 0 }, 0.4);
    me.to({ eye: 1, smile: 0.4, up: 0, head: 0 }, 0.6);
    yield 0.5;
    me.overLap = true;
    yield* h.open();
  }
  private *beg(): Script {
    const { h } = this;
    const { cat } = h;
    yield* h.turn(0);
    yield* h.pose('sit', 0.6, 1.2);
    while (this.naru.to !== 'stick') {
      cat.prey = this.up.v.lift > 0.3 ? [84, -80] : [88, -60];
      yield 0.06;
    }
    yield 0.4;
    cat.to('bat', 0.35);
    cat.to({ ax: 13, ay: -26, bx: 8, by: -22 }, 0.35);
    while (!this.fed()) {
      cat.prey = this.naru.at;
      yield 0.04;
    }
    yield 0.35;
    cat.prey = null;
    cat.to('sit', 0.4);
    for (let i = 0; i < 12; i++) {
      cat.to({ happy: 1, eye: 0, ha: i % 2 ? 4 : -3, hy: i % 2 ? -4 : -5.4 }, 0.16); // 냠냠
      yield 0.18;
    }
    cat.to({ happy: 0, eye: 1, ha: 0, hy: -5 }, 0.4);
    cat.greet();
    yield 1.6;
    yield* h.pose('loaf', 0.9, 8);
  }
  step(dt: number) {
    super.step(dt);
    this.bowl.step(dt);
    this.up.step(dt);
    const { naru } = this;
    if (naru.to === 'stick') naru.at = this.ends();
    if (naru.to === 'cat' && naru.eaten < 1) {
      naru.eaten += dt / 0.75;
      const [x, y] = this.h.cat.nose;
      const k = 1 - Math.exp(-dt * 12);
      naru.at = [lerp(naru.at[0], x, k), lerp(naru.at[1], y + 2, k)];
    }
  }
  /** 젓가락 끝. 먹을 때는 입 쪽으로 돌아섭니다. */
  private ends(): Pt {
    const { mouth } = this.up.v;
    const [x, y] = this.tip(40, 2);
    return [lerp(x, 69 + this.h.me.v.tilt * 0.3, mouth), lerp(y, -87, mouth)];
  }
  private steam(p: Painter, x: number, y: number) {
    const { blow } = this.up.v;
    for (let i = 0; i < 5; i++) {
      const u = (this.t / 3.2 + i / 5) % 1;
      p.sprite(as('puff'), x - 12 + i * 6 + Math.sin(u * 5 + i * 2) * 4 + blow * u * 34, y - 6 - u * 46 * (1 - blow * 0.35), i * 60 + u * 40, 0.55 + u * 0.95, undefined, { alpha: during(u, 0, 1, 0.35) * 0.5 });
    }
  }
  back(p: Painter) {
    const { on, x, y } = this.bowl.v;
    if (on > 0.5) this.steam(p, x + 4, y - 14);
  }
  lap(p: Painter) {
    const { on, x, y, tip } = this.bowl.v;
    if (on < 0.03) return;
    p.group(x, y, tip * 24, on, on, () => p.sprite(as('bowl'), 0, 0));
    if (this.naru.to === 'none') p.sprite(as('naru'), x + 9, y - 0.6, 10, 0.72 * on, 0.42 * on);
  }
  front(p: Painter) {
    const { on, x, y, tip } = this.bowl.v;
    if (on < 0.03) return;
    const { len, mouth } = this.up.v;
    const [ex, ey] = this.ends();
    if (len > 0.03 && tip > -0.2) {
      const top: Pt = [lerp(ex - 3, ex, mouth), ey];
      for (let i = 0; i < 5; i++) {
        const a: Pt = [top[0] + (i - 2) * lerp(2.1, 0.7, mouth), top[1] + Math.abs(i - 2) * 0.5];
        const b: Pt = [x - 5 + i * 2.6, y + 1];
        const cut = lerp(0, 1, len); // 후루룩 빨려 들어가면 아래 끝이 올라옵니다
        const wave = Math.sin(this.t * (mouth > 0.5 ? 17 : 3) + i) * (mouth > 0.5 ? 1.5 : 0.7);
        const pts = run(10, (u) => [lerp(a[0], b[0], u * cut) + Math.sin(u * 7 + i * 1.3) * 0.7 + wave * u * (1 - cut + 0.3), lerp(a[1], b[1], u * cut)]);
        p.ribbon('edge', pts, 0.72, { grow: 0.5 });
        p.ribbon('paper', pts, 0.72, { tint: [0.98, 0.85, 0.5] });
      }
    }
    const old = p.fade;
    p.fade = old * on * clamp((tip + 1) * 1.4);
    // 젓가락은 엄지와 검지 사이를 지나 뒤로 조금 빠져나옵니다
    const [gx, gy] = this.tip(18, -1);
    for (const o of [-1, 0.6]) {
      const [a, b]: Pt[] = [[gx - (ex - gx) * 0.55 + o * 0.8, gy - (ey - gy) * 0.55 + o * 2.4], [ex + o * 0.3, ey + o * 0.9]];
      p.ribbon('edge', [a, b], (s) => 1.05 - s * 0.35, { grow: 0.35 });
      p.ribbon('paper', [a, b], (s) => 1.05 - s * 0.35, { tint: [0.74, 0.44, 0.3] });
    }
    p.fade = old;
    if (this.naru.to !== 'none' && this.naru.eaten < 1) p.sprite(as('naru'), ...this.naru.at, 12, 0.78 * (1 - ease((this.naru.eaten - 0.4) / 0.6)));
  }
}

// ── 고양이 사진 ──
class Snap extends Act {
  private cam = new Springs({ on: 0, x: 88, y: -96 });
  private flash = -9;
  private card = new Springs({ on: 0, x: 0, y: 0, deg: 0, dev: 0, k: 1 });
  private where: 'none' | 'slot' | 'hand' | 'air' | 'rope' = 'none';
  private hung = 0;
  *play(): Script {
    const { h } = this;
    const { me } = h;
    yield* h.shut();
    this.hands('hand-hold', 'hand-cup');
    me.to({ ...CROSS, tilt: 4, curve: 20, head: 4, mx: 68, my: -60, ma: -10, nx: 82, ny: -60, na: -30, up: 1, gx: 1, gy: 0.7 }, 0.9);
    this.cam.set({ x: 88, y: -62 });
    this.cam.to({ on: 1 }, 0.6);
    h.catRun(this.model());
    yield 1.2;
    const EYE_ = { mx: 72, my: -90, ma: -16, nx: 78, ny: -84, na: -40 };
    for (let n = 0; n < 3; n++) {
      me.to({ ...EYE_, head: 3, tilt: 5 + n * 2, eye: 0.7 }, 0.7);
      this.cam.to({ x: 93, y: -97 }, 0.7);
      yield n ? 1 : 1.3;
      me.to({ ma: -10 }, 0.12);
      yield 0.12;
      this.flash = this.t; // 찰칵
      me.to({ ma: -16 }, 0.2);
      yield 0.6;
      if (n < 2) {
        me.to({ mx: 70, my: -76, ny: -72, head: 1, smile: 0.7, eye: 1, gx: 1, gy: 0.6 }, 0.6);
        this.cam.to({ x: 91, y: -81 }, 0.6);
        yield 1;
      }
    }
    // 사진이 스르륵 나오면 뽑아서 흔들어 말립니다
    me.to({ mx: 70, my: -70, ny: -66, head: 7, eye: 1, gx: 0.9, gy: 0.9, tilt: 4 }, 0.7);
    this.cam.to({ x: 91, y: -74 }, 0.7);
    yield 0.6;
    this.where = 'slot';
    this.card.to({ on: 1 }, 1.1);
    yield 1.4;
    me.hand = 'hand-pinch' as Hand;
    me.to({ mx: 80, my: -46, ma: -6 }, 0.5);
    yield 0.55;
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
    this.card.to({ x: 163, y: -188, deg: 360 }, 1.6);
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
    const wait = function* (this: Snap): Script {
      const from = this.t;
      const old = this.flash;
      while (this.flash === old && this.t - from < 5) yield 0.05;
      yield 0.35;
    }.bind(this);
    yield* wait();
    cat.press(-1.6); // 번쩍, 깜짝
    cat.to({ eye: 1.4, ears: 0.5 }, 0.12);
    yield 0.6;
    cat.to('roll', 0.8); // 이번에는 드러눕고
    cat.wag = 0.5;
    yield* wait();
    yield 0.3;
    cat.to('bat', 0.7); // 앞발을 들어 봅니다
    cat.to({ happy: 1, ha: 8, pitch: 0 }, 0.7);
    yield* wait();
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
  step(dt: number) {
    super.step(dt);
    this.cam.step(dt);
    this.card.step(dt);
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
    p.group(163, -200, Math.sin(s * 3.2) * 9 * Math.exp(-s * 0.7) + Math.sin(this.t * 0.8) * 1.2, 1, 1, () => {
      this.photo(p, 0, 12, 0);
      p.ribbon('edge', [[0, -4], [0, 4]], 1.5, { grow: 0.5 });
      p.ribbon('paper', [[0, -4], [0, 4]], 1.5, { tint: [0.74, 0.58, 0.42] });
    });
  }
  lap(p: Painter) {
    const { on, x, y } = this.cam.v;
    if (on < 0.03) return;
    if (this.where === 'slot') this.photo(p, x + 1, y + 2 + this.card.v.on * 15, 2, 0.86);
    p.sprite(as('camera'), x, y, this.h.me.v.head * 0.4 - 2, 1.12 * on);
  }
  front(p: Painter) {
    const s = this.t - this.flash;
    const [x, y] = [this.cam.v.x + 14, this.cam.v.y - 12];
    if (s < 0.7) {
      const u = s / 0.7;
      p.sprite(as('soft'), x, y, 0, 5 + u * 16, undefined, { alpha: (1 - ease(u)) * 0.85 });
      spark(p, x, y, u, 7, 13, { tint: CHALK, w: 0.9 });
    }
    if (this.where === 'hand') {
      const a = this.h.me.wrist;
      const [hx, hy] = this.tip(21, -13);
      this.photo(p, hx, hy, a * 0.6 + 14);
    }
    if (this.where === 'air') this.photo(p, this.card.v.x, this.card.v.y - Math.sin(clamp((this.card.v.x - 100) / 63) * Math.PI) * 14, this.card.v.deg);
  }
}

// ── 고양이 모자 ──
class Knit extends Act {
  private on = new Springs({ on: 0, len: 0, hat: 0 });
  private ball = { x: 186, v: 0, turn: 0 };
  private worn = false;
  private give = false;
  private click = 0;
  *play(): Script {
    const { h } = this;
    const { me, cat } = h;
    yield* h.shut();
    this.hands('hand-pinch', 'hand-pinch');
    const HELD = { mx: 62, my: -56, ma: -6, nx: 76, ny: -52, na: -16 };
    me.to({ ...CROSS, tilt: 5, curve: 23, head: 12, ...HELD, eye: 0.8, up: 1, gx: 0.6, gy: 1 }, 1);
    this.on.to({ on: 1, len: 0.12 }, 0.7);
    yield 1.1;
    h.catRun(this.roll());
    for (let i = 0; i < 26; i++) {
      // 한 코씩, 두 바늘이 엇갈립니다
      const k = i % 2;
      this.click = k;
      me.to({ mx: HELD.mx + (k ? 3 : 0), my: HELD.my + (k ? -3.4 : 0), ma: HELD.ma + (k ? -13 : 5), nx: HELD.nx + (k ? -2 : 1), ny: HELD.ny + (k ? 1.6 : -1.4) }, 0.26);
      this.on.to({ len: 0.12 + (i / 25) * 0.88 }, 0.5);
      if (i % 6 === 0) me.to({ head: 11 + rand(-2, 2) }, 0.9);
      yield i % 8 === 7 ? 0.7 : 0.31;
      if (i === 13) {
        me.to({ gx: 1, gy: 0.7, head: 4, smile: 0.6 }, 0.5); // 털실에 폭 빠진 고양이를 보고 웃습니다
        yield 1.3;
        me.to({ gx: 0.6, gy: 1, head: 12, smile: 0.2 }, 0.5);
        yield 0.3;
      }
    }
    // 다 떴습니다
    this.on.to({ hat: 1 }, 0.6, 0.25);
    this.give = true;
    me.to({ mx: 72, my: -78, ma: -20, nx: 66, ny: -42, na: 16, head: -1, gy: 0, smile: 0.9, eye: 1 }, 0.8);
    h.pop(92, -96);
    yield 1.6;
    h.petting = true;
    h.catRun(this.come());
    while (Math.abs(cat.x - 122) > 1.5) yield 0.05;
    yield 0.4;
    me.to({ mx: 98, my: -64, ma: 12, tilt: 20, curve: 25, head: 5, gy: 0.8 }, 0.9);
    yield 0.95;
    this.worn = true;
    cat.press(1.6);
    cat.flick(0);
    cat.flick(1);
    me.hand = 'hand-open';
    yield 0.3;
    for (let i = 0; i < 4; i++) {
      me.to({ mx: 100 + (i % 2) * 6, my: -62 - (i % 2) * 3 }, 0.34); // 토닥토닥
      yield 0.34;
    }
    me.to({ mx: 68, my: -48, ma: 14, tilt: 3, curve: 20, head: 2, smile: 1, eye: 0 }, 0.9);
    cat.to({ happy: 1, eye: 0 }, 0.4);
    yield 1.6;
    h.petting = false;
    me.to({ eye: 1 }, 0.4);
    this.on.to({ on: 0 }, 0.6);
    yield 0.6;
    yield* h.open();
  }
  /** 털실 뭉치를 굴리고 쫓아갑니다. */
  private *roll(): Script {
    const { h, ball } = this;
    const { cat } = h;
    yield* h.turn(400);
    cat.to('crouch', 0.5);
    cat.prey = [ball.x, -8];
    cat.wiggle = 0.8;
    yield 1;
    cat.wiggle = 0;
    for (let i = 0; i < 3; i++) {
      yield* h.walk(ball.x - 27, 48);
      cat.to('sit', 0.3);
      cat.prey = [ball.x, -8];
      yield 0.4;
      cat.to({ ax: 21, ay: -9 }, 0.12); // 툭
      yield 0.1;
      ball.v = i === 1 ? -14 : 46 - i * 12;
      cat.to({ ax: 11, ay: -2 }, 0.3);
      for (let s = 0; s < 1.1; s += 0.04) {
        cat.prey = [ball.x, -8];
        yield 0.04;
      }
    }
    cat.prey = null;
    yield* h.pose('loaf', 0.8, 6);
  }
  private *come(): Script {
    const { h } = this;
    const { cat } = h;
    cat.prey = null;
    yield* h.walk(122, 30);
    cat.to('sit', 0.5);
    cat.to({ pitch: -0.8 }, 0.5);
    while (h.petting) yield 0.1;
    cat.to('sit', 0.4);
    yield* h.turn(400);
    yield* h.walk(HOME, 26);
    yield* h.turn(0);
    yield* h.pose('wrap', 0.8, 2);
    cat.greet();
    yield 4;
  }
  step(dt: number) {
    super.step(dt);
    this.on.step(dt);
    const { ball } = this;
    ball.v *= Math.exp(-dt * 1.5);
    ball.x = clamp(ball.x + ball.v * dt, 166, 226);
    ball.turn += ((ball.v * dt) / 8) / DEG;
    if (!this.worn && this.on.v.on > 0.9 && this.on.v.hat < 0.1) ball.turn -= dt * 24 * (0.5 + this.click); // 실이 풀리며 조금씩 돕니다
  }
  private needles(): [Pt, Pt] {
    const { nx, ny } = this.h.me.v;
    return [this.tip(17, -4), [nx + 13, ny - 9]];
  }
  back(p: Painter) {
    const { on, hat } = this.on.v;
    if (on < 0.03 || hat > 0.95) return;
    const [, b] = this.needles();
    const { x } = this.ball;
    const old = p.fade;
    p.fade = old * on * (1 - hat);
    p.ink(run(22, (u) => [lerp(b[0], x - 4, u), lerp(b[1], -9, ease(u * 1.25)) + Math.sin(u * Math.PI) * 7 + Math.sin(u * 11 + this.t) * 0.9 * u]), 0.52, { tint: [7.2, 3.8, 3.3], taper: 0 });
    p.fade = old;
  }
  front(p: Painter) {
    const { on, len, hat } = this.on.v;
    const { cat } = this.h;
    const old = p.fade;
    if (on > 0.03) {
      p.sprite(as('ball'), this.ball.x, -7.4, this.ball.turn, on * (1 - len * 0.18));
      const [a, b] = this.needles();
      if (hat < 0.98) {
        p.fade = old * on * (1 - hat);
        // 바늘 아래로 뜬 만큼 늘어집니다
        const L = 2 + len * 17;
        const m: Pt = [lerp(a[0], b[0], 0.5) + 1, lerp(a[1], b[1], 0.5) + 3];
        const sway = Math.sin(this.t * 2.2) * len;
        const piece = [m, [m[0] + sway * 0.5, m[1] + L * 0.5], [m[0] + sway, m[1] + L]] as Pt[];
        p.ribbon('edge', piece, 8.6, { grow: 0.9 });
        p.ribbon('paper', piece, 8.6, { tint: [0.81, 0.44, 0.38] });
        for (let y = 2.4; y < L; y += 3) p.ink(run(9, (u) => [m[0] - 7.6 + u * 15.2 + (sway * y) / L, m[1] + y + (Math.round(u * 9) % 2) * 1.3]), 0.36, { alpha: 0.75, taper: 0 });
        const cross = (from: Pt, to: Pt) => {
          p.ribbon('edge', [from, to], 0.8, { grow: 0.4 });
          p.ribbon('paper', [from, to], 0.8, { tint: [0.9, 0.78, 0.56] });
        };
        cross([a[0] - 12, a[1] + 5], [m[0] + 12, m[1] - 6 - this.click * 2]);
        cross([b[0] + 9, b[1] + 6], [m[0] - 10, m[1] - 8 + this.click * 2]);
        p.fade = old;
      }
    }
    if (this.give && !this.worn) {
      const [x, y] = this.tip(19, 4);
      p.sprite(as('hat'), x, y, Math.sin(this.t * 2) * 3, 0.95 * ease(hat));
    }
    if (this.worn) {
      const [x, y, a] = cat.crown;
      const [c, s] = [Math.cos(a * DEG), Math.sin(a * DEG)];
      const up = -15.4;
      p.sprite(as('hat'), cat.x + (x - s * up) * cat.k, cat.y + (y + c * up) * cat.k, a, 0.82);
    }
  }
}

// ── 꿈 ──
const [BX, BY] = [152, -156];
interface Vision {
  sec: number;
  fill: Tint;
  mood: Partial<{ smile: number; brow: number; head: number }>;
  step(dt: number, s: number): void;
  draw(p: Painter, s: number): void;
}
const mini = (k: number, pose = {}) => new Person({ head: 'head', scarf: true }, k, pose);
const mist = (p: Painter, x: number, y: number, k: number, tint: Tint, alpha = 1) => {
  for (const [dx, dy, r] of [[-9, 1, 5], [-2, -2, 7], [7, 0, 5.6], [0, 3, 6]]) p.blob('paper', x + dx * k, y + dy * k, r * k, r * 0.72 * k, { tint, alpha });
};
/** 커다란 고양이를 타고 밤하늘을 납니다. */
class Ride implements Vision {
  sec = 8.6;
  fill: Tint = [0.33, 0.38, 0.58];
  mood = { smile: 0.8 };
  private cat = new Cat();
  private me = mini(0.225, { ...SIT, tilt: 4, head: -6, up: 1, gx: 1, eye: 1, smile: 1, mx: 74, my: -44, nx: 84, ny: -46 });
  constructor() {
    this.cat.k = 0.86;
    this.cat.to('leap', 0.01);
    this.me.breathe = 0;
  }
  step(dt: number, s: number) {
    this.cat.step(dt);
    this.me.step(dt);
    const w = Math.sin(s * 3.4);
    this.cat.to({ ax: 21 + w * 4, bx: 17 - w * 4, ex: -22 - w * 4, fx: -26 + w * 4, ta: 178 + w * 12 }, 0.3);
  }
  draw(p: Painter, s: number) {
    for (let i = 0; i < 8; i++) {
      const x = 58 - ((s * (7 + (i % 3) * 3) + i * 31) % 116);
      p.sprite(as('starlet'), BX + x, BY - 28 + ((i * 17) % 34), i * 30, 0.18 + 0.05 * Math.sin(s * 3 + i), undefined, { alpha: clamp((56 - Math.abs(x)) / 12) });
    }
    // 저 아래 마을의 지붕들
    for (let i = 0; i < 6; i++) {
      const x = 62 - ((s * 13 + i * 21) % 126);
      const e = clamp((50 - Math.abs(x)) / 14);
      const h = 9 + ((i * 7) % 5);
      p.flat([[BX + x - 7, BY + 34], [BX + x - 7, BY + 34 - h], [BX + x, BY + 27 - h], [BX + x + 7, BY + 34 - h], [BX + x + 7, BY + 34]], [0.2, 0.22, 0.36], e);
      p.flat([[BX + x - 2, BY + 32 - h * 0.4], [BX + x - 2, BY + 28 - h * 0.4], [BX + x + 2, BY + 28 - h * 0.4], [BX + x + 2, BY + 32 - h * 0.4]], [1, 0.82, 0.46], e);
    }
    p.group(BX - 2 + Math.sin(s * 0.7) * 6, BY + 17 + Math.sin(s * 1.6) * 4, Math.sin(s * 1.6 + 0.8) * -6, 1, 1, () => {
      p.group(-15, -19, 0, 1, 1, () => this.me.draw(p));
      this.cat.draw(p);
    });
    for (const [i, y] of [22, -14, 30].entries()) {
      const x = 66 - ((s * (24 + i * 9) + i * 52) % 132);
      mist(p, BX + x, BY + y, 0.8 + i * 0.12, [0.86, 0.88, 0.96], 0.9 * clamp((54 - Math.abs(x)) / 14));
    }
  }
}
/** 집채만 한 고양이의 등에서 낮잠을 잡니다. */
class Giant implements Vision {
  sec = 8;
  fill: Tint = [0.8, 0.6, 0.46];
  mood = { smile: 0.6 };
  private cat = new Cat();
  private me = mini(0.2, { ...SIT, hx: 30, tilt: -44, curve: -2, head: 16, eye: 0, smile: 0.8, mx: 36, my: -42, nx: 40, ny: -44 });
  constructor() {
    this.cat.k = 1.5;
    this.cat.to('sleep', 0.01);
    this.cat.to({ eye: 0, happy: 1 }, 0.01);
  }
  step(dt: number) {
    this.cat.step(dt * 0.6);
    this.me.step(dt);
  }
  draw(p: Painter, s: number) {
    const breath = 0.5 - 0.5 * Math.cos(s * 1.5);
    p.blob('paper', BX + 30, BY - 21, 9, 9, { tint: [0.98, 0.84, 0.56] });
    p.ink([[BX - 58, BY + 32], [BX - 20, BY + 33], [BX + 58, BY + 31.6]], 0.7);
    p.group(BX - 8, BY + 32, 0, 1, 1 + breath * 0.055, () => this.cat.draw(p));
    p.group(BX - 23, BY + 5 - breath * 1.7, 6, 1, 1, () => this.me.draw(p));
    zzz(p, BX + 26, BY - 8, s);
  }
}
/** 하늘에서 끝없이 떨어집니다. */
class Fall implements Vision {
  sec = 4.4;
  fill: Tint = [0.4, 0.5, 0.68];
  mood = { brow: 0.6, smile: -0.4 };
  private me = mini(0.3, { ...STAND, wow: 0.9, eye: 1.3, up: 1, gx: 0.6, gy: 0.8 });
  step(dt: number, s: number) {
    this.me.step(dt);
    const w = Math.sin(s * 13);
    this.me.to({ mx: 86 + w * 6, my: -122 - w * 16, ma: -60, nx: 92 - w * 8, ny: -104 + w * 16, na: -40, ax: 62 + w * 14, ay: -22, bx: 30 - w * 16, by: -14 }, 0.12);
  }
  draw(p: Painter, s: number) {
    const fast = 60 + s * 34;
    for (let i = 0; i < 9; i++) {
      const y = 44 - ((s * fast * 0.8 + i * 23) % 88);
      const x = -52 + ((i * 41) % 106);
      p.ink([[BX + x, BY + y], [BX + x, BY + y - 10 - s * 3]], 0.6, { tint: CHALK, alpha: 0.7 * clamp((38 - Math.abs(y)) / 10) * clamp((56 - Math.abs(x)) / 8) });
    }
    for (let i = 0; i < 3; i++) {
      const y = 48 - ((s * fast * 0.55 + i * 34) % 96);
      mist(p, BX - 34 + i * 34, BY + y, 0.9, [0.9, 0.93, 0.98], 0.9 * clamp((34 - Math.abs(y)) / 12));
    }
    const k = lerp(1, 0.72, clamp(s / this.sec));
    p.group(BX + Math.sin(s * 2.4) * 8, BY - 4 + s * 2, 150 + s * 62, k, k, () => p.group(-15, 24, 0, 1, 1, () => this.me.draw(p)));
  }
}
/** 커다란 벌레가 쫓아옵니다. 달아나도 달아나도 가까워집니다. */
class Bug implements Vision {
  sec = 7.4;
  fill: Tint = [0.27, 0.19, 0.31];
  mood = { brow: 1, smile: -0.9 };
  private me = mini(0.27, { ...STAND, wow: 0.7, eye: 1.3, up: 1, gx: -0.5, brow: 1 });
  step(dt: number, s: number) {
    this.me.pace = 190;
    this.me.step(dt);
    this.me.x = 0;
  }
  draw(p: Painter, s: number) {
    const near = ease((s - 1) / (this.sec - 2.2));
    const lunge = ease((s - this.sec + 0.75) / 0.6);
    p.ink([[BX - 60, BY + 29], [BX, BY + 30], [BX + 60, BY + 29]], 0.8, { tint: [4, 3.4, 4.4] });
    for (let i = 0; i < 7; i++) {
      const x = 60 - ((s * 74 + i * 19) % 120);
      p.ink([[BX + x, BY + 33 + (i % 2) * 3], [BX + x + 7, BY + 33 + (i % 2) * 3]], 0.6, { tint: [4, 3.4, 4.4], alpha: clamp((52 - Math.abs(x)) / 12) });
    }
    if (lunge < 0.6) p.group(BX + 16 + near * 8 + Math.sin(s * 3) * 2, BY + 30, 0, 1, 1, () => this.me.draw(p));
    // 땀방울
    for (let i = 0; i < 3; i++) {
      const u = (s * 2.2 + i / 3) % 1;
      if (lunge < 0.3) p.blob('paper', BX + 26 + near * 8 - u * 14, BY - 8 - Math.sin(u * 3) * 7, 1.1, 1.5, { tint: [0.76, 0.88, 1], alpha: 1 - u });
    }
    const k = lerp(0.72, 1.1, near) + lunge * 1.5;
    const step = Math.sin(s * 15);
    p.group(BX - 44 + near * 21 + lunge * 24, BY + 8 + lunge * 4 - Math.abs(step) * 1.6, step * 2, k, k, () => {
      for (let i = 0; i < 6; i++) {
        const [side, w] = [i < 3 ? -1 : 1, Math.sin(s * 15 + i * 2.1) * 5];
        const x = -12 + (i % 3) * 11;
        p.ink([[x, 4], [x + side * 5 + w * 0.5, 11 + side], [x + side * 3 + w, 20 / k + 2]], 1.25, { taper: 0.1 });
      }
      p.blob('edge', -4, -3, 21, 16, { grow: 1.1 });
      p.blob('paper', -4, -3, 21, 16, { tint: [0.6, 0.24, 0.24] });
      p.ink([[-22, -7], [-8, -10], [8, -13]], 0.7);
      for (const [x, y, r] of [[-13, -2, 3], [-6, 6, 2.4], [-4, -7, 2]]) p.blob('edge', x, y, r, r * 0.9);
      p.blob('edge', 13, -5, 11, 10.6, { grow: 1 });
      p.blob('paper', 13, -5, 11, 10.6, { tint: [0.45, 0.17, 0.2] });
      for (const [x, d] of [[9, -1], [16, 1]]) {
        p.ink([[x, -14], [x + d * 2 + step, -21], [x + d * 6 + step * 2, -24]], 0.8, { taper: 0.1 });
        p.blob('paper', x, -8, 3.6, 4, { tint: [1, 0.86, 0.42] });
        p.dot(x + 1, -7.4, 1.1, 1.9);
      }
      const jaw = 2.4 + Math.abs(step) * 2 + lunge * 4;
      p.blob('edge', 14, 1.4, 7, jaw);
      for (let i = 0; i < 4; i++) p.flat([[9 + i * 2.8, 0.4 - jaw * 0.5], [11.2 + i * 2.8, 0.4 - jaw * 0.5], [10.1 + i * 2.8, 2.6 - jaw * 0.3]], [0.98, 0.95, 0.88]);
    });
    // 세미콜론도 함께 쏟아집니다
    for (let i = 0; i < 4; i++) {
      const u = (s * 0.7 + i / 4) % 1;
      p.sprite(as(['bit-semi', 'bit-brace', 'bit-paren', 'bit-tag'][i]), BX - 46 + u * 78, BY - 28 + Math.sin(u * 5 + i) * 7, u * 200, 0.46, undefined, { alpha: during(u, 0, 1, 0.2) * near });
    }
  }
}
const HEAD: Pt = [-2, -113];
class Dream extends Act {
  private air = new Springs({ on: 0, shake: 0 });
  private now: Vision | null = null;
  private s = 0;
  private burst = -9;
  private last: Tint = [1, 1, 1];
  private asleep = -1;
  private sweat = -9;
  *play(): Script {
    const { h } = this;
    const { me, cat } = h;
    yield* h.shut();
    this.hands('hand-type');
    // 너무 눕히면 왼쪽 글에 머리가 닿으므로 베개에 살짝만 기댑니다
    const REST = { ...LEGS, hx: 25, tilt: -27, curve: 3, head: 14, mx: 40, my: -40, ma: 30, nx: 46, ny: -42, na: 26, up: 0, smile: 0, brow: 0, wow: 0, neck: 0 };
    me.to({ ...LEGS, tilt: -4, curve: 10, head: -12, yawn: 1, eye: 0, mx: 72, my: -100, ma: -110 }, 0.9); // 하품하고
    yield 1.5;
    me.to({ yawn: 0, eye: 0.6 }, 0.5);
    me.to(REST, 1.5); // 베개에 푹 기댑니다
    yield 1.6;
    h.catRun(this.nap());
    for (const [head, eye, sec] of [[19, 0.3, 0.9], [12, 0.55, 0.5], [22, 0.1, 1.2]] as const) {
      me.to({ head, eye }, sec);
      yield sec;
    }
    me.to({ eye: 0, head: 19 }, 0.8); // 턱이 목도리에 살짝 묻힙니다
    me.breathe = 1.7;
    this.asleep = this.t;
    yield 1.6;
    // 좋은 꿈 하나, 놀라는 꿈 하나
    for (const [n, dream] of [pick([() => new Ride(), () => new Giant()])(), pick([() => new Fall(), () => new Bug()])()].entries()) {
      this.now = dream;
      this.s = 0;
      this.last = dream.fill;
      this.air.to({ on: 1, shake: 0 }, 1.1);
      yield 0.9;
      me.to({ ...dream.mood }, 1);
      if (n === 0) {
        yield dream.sec - 1.6;
        this.air.to({ on: 0 }, 1);
        yield 1;
        me.to({ smile: 0.2, brow: 0 }, 0.8);
        me.to({ head: 21 }, 1.4);
        yield 1.8;
        this.now = null;
        continue;
      }
      const bug = dream instanceof Bug;
      for (let s = 0.9; s < dream.sec; s += 0.2) {
        // 꿈이 급해질수록 뒤척입니다
        const w = clamp(s / dream.sec);
        this.air.to({ shake: bug ? w * w : 0 }, 0.3);
        me.to({ head: 19 + rand(-6, 6) * w, mx: 40 + rand(-4, 4) * w, my: -40 + rand(-3, 3) * w }, 0.3);
        yield 0.2;
      }
      this.burst = this.t;
      this.air.set({ on: 0, shake: 0 });
      this.now = null;
      this.asleep = -1;
      me.breathe = 1;
      if (!bug) {
        // 움찔. 다리가 저절로 튀고 눈이 번쩍 뜨입니다
        me.to({ ax: SIT.ax + 7, ay: -26, aa: -24, tilt: -17, head: -6, eye: 1.3, up: 1, gx: 0.4, wow: 0.5, brow: 0.8, mx: 48, my: -50 }, 0.16, 0.25);
        cat.flick();
        cat.to({ eye: 1.2, ha: 0 }, 0.3);
        yield 0.35;
        me.to({ ax: SIT.ax, ay: SIT.ay, aa: 0 }, 0.4);
        yield 1;
        me.to({ gx: 1, gy: 0.4, wow: 0 }, 0.4);
        yield 0.9;
        me.to({ gx: -0.6, gy: 0 }, 0.4);
        yield 0.8;
        me.to({ smile: 0.9, brow: 0, eye: 0, warm: 1, head: 6, tilt: -24 }, 0.8); // 멋쩍게 웃고
        yield 1.8;
      } else {
        this.sweat = this.t;
        me.to({ hx: SIT.hx, tilt: 9, curve: 8, head: -6, neck: -1.4, eye: 1.35, up: 1, gx: 0.9, gy: 0, wow: 1, brow: 1, smile: 0, mx: 64, my: -62, ma: -10, nx: 76, ny: -64, na: -20 }, 0.17, 0.28);
        cat.press(-3);
        cat.to('leap', 0.12);
        const sec = cat.leap(HOME + 12, 0, 22);
        cat.to({ ears: 0.9, eye: 1.4 }, 0.15);
        h.pop(66, -150);
        yield sec;
        cat.press(2);
        cat.to('crouch', 0.2);
        for (let i = 0; i < 7; i++) {
          me.to({ tilt: i % 2 ? 9 : 4, neck: i % 2 ? -1 : 0, wow: 0.7 - i * 0.08 }, 0.3); // 헉, 헉
          yield 0.3;
        }
        me.to({ gx: -0.7, head: -2, wow: 0 }, 0.35);
        yield 0.8;
        me.to({ gx: 1, gy: 0.5, head: 2 }, 0.4);
        cat.to('sit', 0.6);
        yield 0.9;
        this.hands('hand-open', 'hand-type');
        me.to({ mx: 70, my: -100, ma: -118, eye: 0, brow: 0.3, tilt: 0, head: -2, nx: 70, ny: -44, na: 14 }, 0.6); // 이마의 땀을 닦고
        yield 0.6;
        me.to({ mx: 79, my: -99, ma: -96 }, 0.5);
        yield 0.6;
        me.to({ mx: 68, my: -46, ma: 14, tilt: 4, head: 6, yawn: 0.3, brow: 0 }, 0.9); // 휴
        yield 1;
        me.to({ yawn: 0, smile: 0.9, eye: 1, gx: 1, gy: 0.7 }, 0.6);
        cat.greet();
        yield 1.6;
      }
    }
    me.to({ warm: 0, up: 0, eye: 1, smile: 0.2 }, 0.8);
    me.to({ hx: SIT.hx, tilt: SIT.tilt, curve: SIT.curve, head: 0 }, 0.9);
    yield 0.8;
    yield* h.open();
  }
  private *nap(): Script {
    const { h } = this;
    yield* h.turn(0);
    yield* h.pose('loaf', 0.8, 1.6);
    h.cat.to('sleep', 1.3);
    yield 60;
  }
  step(dt: number) {
    super.step(dt);
    this.air.step(dt);
    if (this.now) {
      this.s += dt;
      this.now.step(dt, this.s);
    }
  }
  /** 뭉게뭉게 피어나는 생각 구름. 먹선을 먼저 깔고 속을 칠해 하나의 덩어리로 보입니다. */
  private cloud(p: Painter, u: number, tint: Tint) {
    const { shake } = this.air.v;
    const wob = (i: number) => 1 + 0.028 * Math.sin(this.t * 1.5 + i * 1.7) + shake * 0.06 * Math.sin(this.t * 19 + i * 3);
    const puffs = Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2 + 0.2;
      return [BX + Math.cos(a) * 49 * u, BY + Math.sin(a) * 28 * u, (17 + (i % 3) * 2.2) * u * wob(i)] as const;
    });
    for (const [x, y, r] of puffs) p.blob('edge', x, y, r, r * 0.92, { grow: 1.2 });
    for (const [x, y, r] of puffs) p.blob('paper', x, y, r, r * 0.92, { tint });
    p.blob('paper', BX, BY, 54 * u, 34 * u, { tint });
    // 머리에서 구름까지 이어지는 방울
    for (const [i, k] of [0.24, 0.46, 0.7].entries()) {
      const g = ease(clamp(u * 2.4 - i * 0.35));
      if (g < 0.05) continue;
      const [x, y] = [lerp(HEAD[0] + 26, BX - 58, k), lerp(HEAD[1] - 14, BY + 8, k) - Math.sin(k * 3) * 13 + Math.sin(this.t * 1.7 - i) * 1.4];
      p.blob('edge', x, y, (2.4 + i * 1.8) * g, undefined, { grow: 1 });
      p.blob('paper', x, y, (2.4 + i * 1.8) * g, undefined, { tint });
    }
  }
  back(p: Painter) {
    const { on, shake } = this.air.v;
    const since = this.t - this.burst;
    if (since < 0.6) {
      // 구름이 조각조각 흩어집니다
      const u = since / 0.6;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const d = 40 + ease(u * 1.4) * 34;
        const r = 9 * (1 - ease(u));
        if (r < 0.5) continue;
        p.blob('edge', BX + Math.cos(a) * d * 1.3, BY + Math.sin(a) * d * 0.8, r, undefined, { grow: 0.9 });
        p.blob('paper', BX + Math.cos(a) * d * 1.3, BY + Math.sin(a) * d * 0.8, r, undefined, { tint: this.last });
      }
    }
    if (on < 0.03 || !this.now) return;
    const jolt = shake * 2.4;
    p.group(Math.sin(this.t * 31) * jolt, Math.cos(this.t * 27) * jolt, 0, 1, 1, () => {
      this.cloud(p, ease(on), this.now!.fill);
      const r = ease((on - 0.25) / 0.7);
      if (r > 0.02) p.clip(BX, BY, 59 * r, 38 * r, () => this.now!.draw(p, this.s));
    });
  }
  front(p: Painter) {
    if (this.asleep > 0 && this.air.v.on < 0.4) zzz(p, HEAD[0] + 40, HEAD[1] - 26, this.t - this.asleep);
    const s = this.t - this.sweat;
    if (s < 3.4)
      for (let i = 0; i < 4; i++) {
        const u = (s * 0.9 + i / 4) % 1;
        const [x, y] = [[46, -146], [78, -138], [84, -122], [36, -132]][i];
        const alpha = during(u, 0, 1, 0.2) * (1 - span(s, 2.6, 3.4));
        for (const [name, grow, tint] of [['edge', 0.6, undefined], ['paper', 0, [0.68, 0.84, 1] as Tint]] as const) {
          p.ribbon(name, [[x, y + u * 13 - 3.6], [x, y + u * 13]], (k) => 0.2 + k * 1.6, { grow, tint, alpha });
          p.blob(name, x, y + u * 13 + 0.4, 1.9, 2, { grow, tint, alpha });
        }
      }
  }
}

// ── 컵을 떨어뜨리는 고양이 ──
const POT: Pt = [174, -188]; // 냄비 위
const SHELF = -164;
const MUGS = [
  { name: 'cup1', x: 199, h: 17, to: 184 },
  { name: 'cup2', x: 211, h: 13, to: 203 },
  { name: 'cup3', x: 223, h: 20, to: 222 },
] as const;
const ROSY: Tint = [8.4, 4.6, 4.4];
/** 말풍선 속 낙서 한 줄. 글자를 쓰지 않고, 펜이 동글동글 말려 가거나(loop) 뾰족뾰족 오르내리며(zig) 궁시렁거리는 소리를 냅니다. */
const mutter = (kind: 'loop' | 'zig', x: number, y: number, wide: number, tall: number, n: number): Pt[] =>
  kind === 'loop'
    ? run(n * 18, (u): Pt => {
        const a = u * n * Math.PI * 2;
        const r = tall * (0.72 + 0.28 * Math.sin(u * 17 + y * 2)); // 고리마다 크기가 조금씩 다릅니다
        return [x + wide * u - Math.sin(a) * r * 1.05, y + Math.cos(a) * r - r * 0.2];
      })
    : run(n * 2, (u): Pt => {
        const k = Math.round(u * n * 2);
        return [x + wide * u, y + (k % 2 ? -1 : 1) * tall * (0.6 + 0.4 * Math.sin(k * 2.3 + 1))];
      });
/** 혼낼 때는 세 줄을 빽빽하게, 사과할 때는 두 줄을 작고 느슨하게 */
const MUTTER = {
  scold: { wide: 36, lines: [mutter('loop', 1, -8.6, 34, 4.4, 7), mutter('zig', 1, 1, 33, 3.4, 8), mutter('loop', 3, 10.4, 21, 3.9, 4)] },
  sorry: { wide: 24, lines: [mutter('loop', 2, -4.6, 20, 3.1, 4), mutter('loop', 4, 5.4, 11, 2.6, 2)] },
};
const NOOK = -44; // 등 뒤, 베개 앞
const LAP = { mx: SIT.mx, my: SIT.my, ma: SIT.ma, nx: SIT.nx, ny: SIT.ny, na: SIT.na };
const SAT = { ...CAT.sit };
const LOW = { ...CAT.sit, ry: -8.6, cx: 7, cy: -15.6, arch: -11, hx: 4, hy: -4 }; // 천장 가까이에서 몸을 낮춘 자세
const SULK = { ...CAT.sit, cy: -19.5, hy: -3, pitch: 0.7, eye: 0.62, ears: 0.8, yaw: 40 };
type Mug = { x: number; y: number; deg: number; vx: number; vy: number; spin: number; free: boolean; down: boolean };
class Mischief extends Act {
  private mugs: Mug[] = MUGS.map(() => ({ x: 0, y: 0, deg: 0, vx: 0, vy: 0, spin: 0, free: false, down: false }));
  private slide = MUGS.map(() => new Springs({ x: 0, y: 0, deg: 0 }));
  private thud = { at: -9, x: 0 };
  private say: { how: keyof typeof MUTTER; at: number; for: number } = { how: 'scold', at: -99, for: 0 };
  private huff = -9;
  private loved = -9;
  private beat = 0; // 이야기가 어디까지 왔는지. 나와 고양이의 대본이 서로를 기다립니다

  *play(): Script {
    const { h } = this;
    const { me } = h;
    h.settle(0.8);
    me.type = 0.95;
    h.catRun(this.prowl());
    yield* this.until(1);
    // 첫 번째 컵. 소리에 고개를 들지만, 어쩌다 그랬으려니 합니다
    me.type = 0;
    me.to({ brow: 1, eye: 1.15, neck: -1 }, 0.2);
    this.eye([MUGS[0].to, -4], 0.4);
    yield 1.1;
    this.eye(POT, 0.6);
    me.to({ brow: 0.4, eye: 1 }, 0.5);
    yield 1.5;
    h.settle(0.8);
    me.type = 0.95;
    yield 0.7;
    yield* this.until(2);
    // 두 번째. 이번에는 고양이를 빤히 봅니다
    me.type = 0;
    me.to({ brow: 1, eye: 1.15, neck: -1 }, 0.2);
    this.eye([MUGS[1].to, -4], 0.3);
    yield 0.7;
    this.eye([196, -190], 0.5);
    me.to({ tilt: 2, brow: -0.7, eye: 0.95, smile: -0.3 }, 0.7);
    yield* this.until(3);
    // 세 번째는 눈을 마주친 채로 밀었습니다
    me.to({ brow: 1, eye: 1.2, wow: 0.7, neck: -2 }, 0.18);
    yield 0.75;
    me.hand = 'hand-open';
    this.say = { how: 'scold', at: this.t, for: 2.9 };
    me.to({ mx: 92, my: -92, ma: -62, tilt: 6, brow: -1, wow: 0, smile: -0.5, neck: 0 }, 0.35, 0.1);
    this.beat = 4;
    yield* this.talk(6, true);
    me.to({ mx: 88, my: -84, ma: -50 }, 0.5);
    yield 0.7;
    me.hand = 'hand-type';
    me.to({ ...LAP, tilt: SIT.tilt, brow: 0, smile: -0.2 }, 0.8);
    // 내려와서 등 뒤로 가는 고양이를 눈으로 좇습니다
    while (this.beat < 5) {
      this.eye([h.cat.x, h.cat.y - 26], 0.4);
      yield 0.1;
    }
    h.settle(0.9);
    me.type = 0.7;
    yield 3;
    // 두드리다 말고 등 뒤가 마음에 걸립니다
    me.type = 0;
    me.to({ up: 1, gx: -1, gy: 0.5, head: -5, tilt: 1, brow: 0.3, smile: -0.6 }, 0.8);
    yield 1.7;
    this.say = { how: 'sorry', at: this.t, for: 2.6 };
    yield* this.talk(4);
    me.to({ smile: 0.3 }, 0.6);
    this.beat = 6;
    yield* this.until(7);
    // 돌아온 고양이에게 손을 내밀고 기다립니다
    me.to({ up: 1, gx: 1, gy: 0.8, head: 3, tilt: 8, brow: 0.2, smile: 0.3 }, 0.7);
    yield 1.8;
    me.hand = 'hand-open';
    me.to({ tilt: 25, curve: 26, head: 3, mx: 120, my: -40, ma: 28, nx: 84, ny: -60, smile: 0.6 }, 1);
    this.beat = 8;
    yield* this.until(9);
    this.loved = this.t;
    me.to({ up: 0, smile: 1, brow: 0, warm: 0.7 }, 0.5);
    for (let i = 0; i < 7; i++) {
      me.to(i % 2 ? { mx: 118, my: -52, ma: 26 } : { mx: 126, my: -45, ma: 46 }, 0.5);
      h.cat.to({ hy: i % 2 ? -5 : -3, ha: i % 2 ? -9 : 6, happy: 1, eye: 0, ears: i % 2 ? 0.15 : 0.6, pitch: -0.8 }, 0.46);
      yield 0.5;
    }
    this.beat = 10;
    me.to({ mx: 104, my: -70, ma: 0, tilt: 10, smile: 0.7, warm: 0 }, 0.6);
    yield 0.6;
    me.hand = 'hand-type';
    h.settle(0.8);
    yield 0.6;
    me.type = 1;
    yield 3.4;
  }
  /** 입을 벌렸다 다물며 궁시렁거립니다. 혼낼 때는 든 손도 말에 맞춰 까딱입니다. */
  private *talk(n: number, scold = false): Script {
    const { me } = this.h;
    for (let i = 0; i < n; i++) {
      me.to({ wow: i % 3 === 1 ? 0.6 : 0.95, head: 1 }, 0.12);
      if (scold) me.to(i % 2 ? { my: -92, ma: -62 } : { my: -95, ma: -74 }, 0.3);
      yield 0.17;
      me.to({ wow: 0.15, head: -1 }, 0.14);
      yield i % 3 === 2 ? 0.3 : 0.17;
    }
    me.to({ wow: 0 }, 0.2);
  }
  private *until(n: number): Script {
    while (this.beat < n) yield 0.05;
  }

  // ── 고양이 ──
  private *prowl(): Script {
    const { h } = this;
    const { cat } = h;
    const face: Pt = [66, -104];
    yield* h.pose('sit', 0.6, 0.5);
    cat.prey = [200, -196]; // 저 위에 반짝이는 것
    yield 1.4;
    cat.flick();
    yield 0.4;
    cat.prey = null;
    yield* h.hop(...POT, { over: 4, ready: 0.45 });
    cat.to({ ...LOW }, 0.5);
    yield 0.8;
    // 앞발로 톡톡 건드려 보다가, 아래를 내려다보고, 툭
    yield* this.paw(0, 2);
    yield 0.35;
    this.tip_(0);
    yield 0.25;
    yield* this.peer(0);
    this.beat = 1;
    yield 1.5;
    // 모르는 척 딴 데를 봅니다
    cat.prey = null;
    cat.to({ ...LOW, yaw: 34, pitch: -1, ha: 6 }, 0.6);
    yield 2.2;
    yield* h.hop(191, SHELF, { over: 7, ready: 0.24 });
    yield* h.pose('sit', 0.45, 0.4);
    yield* this.paw(1, 1);
    cat.prey = face; // 나를 한 번 보고
    yield 0.9;
    cat.prey = null;
    yield* this.paw(1, 1);
    this.tip_(1);
    yield 0.25;
    yield* this.peer(1);
    this.beat = 2;
    yield 1.3;
    cat.prey = null;
    yield* h.walk(203, 20);
    yield* h.pose('sit', 0.45, 0.2);
    // 눈을 똑바로 마주친 채 천천히 밉니다
    cat.prey = face;
    yield 1.2;
    cat.to({ ax: 17, ay: -9, cx: 6 }, 0.7);
    yield 0.9;
    for (let i = 1; i <= 3; i++) {
      this.slide[2].to({ x: i * 1.4, y: i * 0.9, deg: i * 2 }, 0.3);
      cat.to({ ax: 17 + i * 1.7 }, 0.3);
      yield 0.62;
    }
    cat.to({ ax: 25, ay: -10 }, 0.12);
    this.tip_(2);
    yield 0.6;
    cat.to({ ...SAT }, 0.4);
    this.beat = 3;
    yield* this.until(4);
    // 혼이 나서 귀를 눕히고 눈을 피합니다
    cat.press(2.4);
    cat.prey = null;
    cat.to({ ears: 1, eye: 1.3, hy: -3.4, cy: -19 }, 0.16);
    yield 0.9;
    cat.to({ yaw: 34, pitch: 0.9, eye: 0.6, ha: 8 }, 0.5);
    yield 1.3;
    yield* h.hop(HOME, 0, { over: 6, ready: 0.3 });
    // 등 뒤로 돌아가 등을 돌리고 앉습니다
    cat.wag = 0.4;
    cat.to('stand', 0.4);
    yield* h.turn(0);
    h.behind = true;
    yield* this.trudge(NOOK);
    cat.to({ ...SULK }, 0.7);
    this.beat = 5;
    yield 0.9;
    this.huff = this.t; // 흥
    cat.press(1.4);
    cat.wag = 2.3;
    yield* this.until(6);
    cat.flick(0);
    cat.to({ ears: 0.3 }, 0.3);
    yield 0.8;
    cat.to({ yaw: -34, pitch: -0.6, eye: 0.9, ha: -4 }, 0.6); // 어깨 너머로 슬쩍 보고
    yield 1.5;
    cat.to({ ...SULK, ears: 0.5 }, 0.45); // 아직이라는 듯 다시 고개를 돌립니다
    yield 1.5;
    cat.wag = 1;
    cat.flick(1);
    cat.to({ ears: 0.1, eye: 1 }, 0.4);
    yield 0.7;
    yield* h.turn(400);
    yield* this.trudge(172);
    // 돌아와서는 조금 떨어져 딴 데를 보고 앉습니다
    cat.to({ ...SAT, yaw: 32, pitch: -0.4 }, 0.6);
    this.beat = 7;
    yield* this.until(8);
    yield 0.6;
    cat.to({ yaw: -22, pitch: -0.3 }, 0.6); // 내민 손을 보고
    yield 1.2;
    cat.greet();
    yield 0.9;
    yield* h.turn(0);
    yield* h.walk(140, 26);
    cat.wag = 0.7;
    cat.to('sit', 0.6);
    yield 0.5;
    cat.to({ hx: 6, hy: -5, ha: -8, pitch: -0.4 }, 0.4); // 손끝에 코를 대 보고
    yield 0.8;
    cat.to({ hx: 7.5, hy: -4, ha: 10, happy: 1, eye: 0 }, 0.4); // 머리를 비빕니다
    yield 0.35;
    this.beat = 9;
    yield* this.until(10);
    cat.greet();
    cat.to({ happy: 0, eye: 1, ha: 0, hy: -5, ears: 0 }, 0.4);
    yield 0.8;
    yield* h.pose('loaf', 0.8, 6);
  }
  /** 삐진 걸음. 고개를 낮추고 걷습니다. */
  private *trudge(to: number): Script {
    const { h } = this;
    h.cat.to({ pitch: 0.6, hy: -3 }, 0.4);
    yield* h.walk(to, 46);
  }
  /** 앞발로 컵을 톡톡 건드립니다. 건드릴 때마다 선반 끝으로 조금씩 밀립니다. */
  private *paw(i: number, n: number): Script {
    const { cat } = this.h;
    const mug = MUGS[i];
    const [ax, ay] = [(mug.x - 5 - cat.x) / cat.k, (SHELF - mug.h * 0.7 - cat.y) / cat.k];
    cat.prey = [mug.x, SHELF - 6];
    cat.to(i ? { cx: 6, cy: -20 } : { cx: 8 }, 0.3);
    for (let j = 0; j < n; j++) {
      cat.to({ ax: ax - 5, ay: ay - 6 }, 0.24);
      yield 0.3;
      cat.to({ ax: ax + 1, ay }, 0.1);
      yield 0.09;
      const s = this.slide[i];
      s.to({ x: s.v.x + 1, y: s.v.y + 1.2, deg: 7 }, 0.1);
      yield 0.12;
      s.to({ deg: 1.5 }, 0.3, 0.55);
      cat.to({ ax: ax - 4, ay: ay - 4 }, 0.2);
      yield 0.42;
    }
  }
  /** 컵이 선반 앞으로 넘어갑니다. */
  private tip_(i: number) {
    const { cat } = this.h;
    const mug = MUGS[i];
    if (i < 2) cat.to({ ax: (mug.x - 1 - cat.x) / cat.k, ay: (SHELF - mug.h * 0.6 - cat.y) / cat.k }, 0.1);
    const m = this.mugs[i];
    const s = this.slide[i].v;
    const fall = Math.sqrt((2 * (-SHELF - s.y - 5)) / 620);
    Object.assign(m, { x: s.x, y: s.y, deg: s.deg, free: true, vx: (mug.to - mug.x - s.x) / fall / 1.25, vy: 0, spin: ((i === 1 ? -90 : 90) - s.deg) / fall });
  }
  /** 떨어진 것을 고개를 빼고 내려다봅니다. */
  private *peer(i: number): Script {
    const { cat } = this.h;
    cat.to({ cx: 8, cy: i ? -17 : -14.6, hx: 6, hy: -2, ax: 9.5, ay: 0 }, 0.35);
    while (!this.mugs[i].down) {
      cat.prey = [MUGS[i].x + this.mugs[i].x, SHELF + this.mugs[i].y];
      yield 0.03;
    }
    cat.flick();
  }
  step(dt: number) {
    super.step(dt);
    MUGS.forEach((mug, i) => {
      const [m, s] = [this.mugs[i], this.slide[i]];
      if (!m.free) {
        s.step(dt);
        Object.assign(m, s.v);
      } else if (Math.abs(m.vx) + Math.abs(m.vy) + Math.abs(m.spin) > 0) {
        m.vy += 620 * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.deg += m.spin * dt;
        // 옆으로 누우면 컵의 가운데가 이불에서 반폭만큼 떠 있습니다
        const floor = -SHELF - 4.4 + mug.h / 2 + 0.6;
        if (m.y > floor) {
          m.y = floor;
          const flat = Math.sign(m.deg) * 90;
          if (!m.down) this.thud = { at: this.t, x: mug.x + m.x };
          m.down = true;
          if (m.vy > 60) [m.vy, m.vx, m.spin] = [-m.vy * 0.26, m.vx * 0.5, (flat - m.deg) * 4];
          else [m.vy, m.vx, m.spin, m.deg] = [0, 0, 0, flat];
        }
      }
      const to = this.h.back.loose[mug.name];
      [to.x, to.y, to.deg] = [m.x, m.y, m.deg];
    });
  }
  front(p: Painter) {
    const { t } = this;
    spark(p, this.thud.x, 0, (t - this.thud.at) / 0.55, 5, 13, { tint: CHALK, w: 0.6 });
    this.speech(p);
    // 흥, 하고 코로 내쉰 숨
    const u = (t - this.huff) / 1.1;
    if (u > 0 && u < 1)
      for (const i of [0, 1]) {
        const [x, y, r] = [NOOK - 22 - ease(u) * (9 + i * 5), -30 + i * 6 - u * 4, 1.6 + ease(u) * (2.6 - i)];
        p.ink(run(10, (s): Pt => [x + Math.cos(s * 5.4) * r, y + Math.sin(s * 5.4) * r * 0.85]), 0.55, { tint: CHALK, alpha: during(u, 0, 1, 0.3), taper: 0.2 });
      }
    // 화해한 뒤 떠오르는 작은 하트
    for (const i of [0, 1]) {
      const s = (t - this.loved - 0.5 - i * 0.9) / 2.6;
      if (s <= 0 || s >= 1) continue;
      const k = (i ? 0.7 : 1) * ease(s * 5);
      p.group(133 + i * 9 + Math.sin(s * 6 + i) * 3, -66 - ease(s) * 30, Math.sin(s * 5) * 9, k, k, () => {
        const heart = run(20, (q): Pt => [5.2 * Math.sin(q * 6.283) ** 3, -(4.2 * Math.cos(q * 6.283) - 1.6 * Math.cos(q * 12.566) - 0.7 * Math.cos(q * 18.85) - 0.3 * Math.cos(q * 25.13))]);
        p.ink(heart, 0.95, { tint: ROSY, taper: 0, alpha: during(s, 0, 1, 0.25) });
      });
    }
  }
  /** 입가에서 부풀어 오르는 말풍선. 글자 대신, 말하는 동안 궁시렁거리는 낙서가 한 줄씩 그어집니다. */
  private speech(p: Painter) {
    const { how, at, for: long } = this.say;
    const { wide, lines } = MUTTER[how];
    const u = this.t - at;
    if (u < 0 || u > long) return;
    const k = ease(u / 0.22) * (1 - ease((u - long + 0.3) / 0.3));
    if (k < 0.02) return;
    p.group(82, -121, Math.sin(u * 3) * 0.8 - 3, k, k, () => {
      const tall = how === 'scold' ? 21 : 14;
      const [cx, cy, rx, ry] = [wide / 2 + 5, -8 - tall, wide / 2 + 9.5, tall];
      const rim = run(30, (s): Pt => {
        const a = (118 + 336 * s) * DEG; // 꼬리가 나올 자리를 비우고 한 바퀴
        return [cx + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * rx, cy + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8 * ry];
      });
      p.ink([[-3, 3], ...rim, [-3, 3]], 0.85, { tint: CHALK, taper: 0 });
      const pen = clamp((u - 0.15) / (long * 0.62)) * lines.length;
      const shake = Math.floor(u * 7); // 손으로 다시 그은 듯 초마다 몇 번씩 조금 떨립니다
      lines.forEach((q, i) => {
        const s = clamp(pen - i);
        if (s < 0.02) return;
        const [dx, dy] = [Math.sin(shake * 12.9 + i * 4.1) * 0.5, Math.sin(shake * 7.7 + i * 2.3) * 0.5];
        const n = Math.max(4, Math.round(q.length * s * (q.length < 30 ? 4 : 1)));
        p.ink(run(n, (v): Pt => along(q, v * s)).map(([x, y]): Pt => [cx - wide / 2 + x + dx * 0.8, cy + y + dy * 0.8]), how === 'scold' ? 0.6 : 0.52, { tint: CHALK, taper: 0.12 });
      });
    });
  }
}
/** 꺾은선에서 길이의 u 만큼 간 자리 */
function along(q: Pt[], u: number): Pt {
  const far = q.reduce<number[]>((a, c, i) => [...a, i ? a[i - 1] + Math.hypot(c[0] - q[i - 1][0], c[1] - q[i - 1][1]) : 0], []);
  const d = u * far[far.length - 1];
  const i = Math.max(1, far.findIndex((f) => f >= d - 1e-6));
  const s = clamp((d - far[i - 1]) / (far[i] - far[i - 1] || 1));
  return [lerp(q[i - 1][0], q[i][0], s), lerp(q[i - 1][1], q[i][1], s)];
}

// ── 어항에 담긴 고양이 ──
const MOUTH = -45; // 어항 주둥이의 높이. (0, 0)은 바닥의 가운데입니다
const FULL = -33; // 다 담겼을 때 몸이 차오른 높이
const GLASS: Tint = [0.72, 0.84, 0.94];
const BEAN: Tint = [0.95, 0.62, 0.55];
/** 높이마다 어항의 반폭. 둥근 배에서 목이 살짝 오므라들고 주둥이가 벌어집니다. */
const belly = (y: number) => 25 * Math.sqrt(Math.max(0.05, 1 - ((y + 22) / 24.4) ** 2)) + clamp((-y - 41) / 4) ** 1.4 * 4.6;
const wall = (side: number, from: number, to: number, inset = 0, n = 16) => run(n, (u): Pt => {
  const y = lerp(from, to, u);
  return [side * (belly(y) - inset), y];
});
class Fishbowl extends Act {
  private jar = new Springs({ on: 0, x: 203, hop: 0 });
  /** in 은 담긴 정도, up 은 머리가 솟은 높이, tug 는 안간힘을 쓰는 정도입니다. */
  private body = new Springs({ in: 0, up: 0, tug: 0, paws: 0 });
  private deg = 0;
  private spin = 0;
  private lean: number | null = null; // 넘어질 듯 기울어 버티는 각도
  private slosh = 0; // 출렁이는 몸
  private slip = 0;
  private beat = 0;

  *play(): Script {
    const { h } = this;
    const { me } = h;
    h.settle(0.8);
    me.type = 0.95;
    this.jar.to({ on: 1 }, 0.8);
    h.catRun(this.fill());
    yield* this.until(1);
    // 뭔가 이상해서 돌아봅니다. 고양이는 태연하게 눈만 깜빡입니다
    me.type = 0;
    me.to({ brow: 0.9, eye: 1.12 }, 0.25);
    this.eye([200, -30], 0.45);
    yield 1.5;
    me.wink();
    yield 1.1;
    me.to({ tilt: 7, head: 7, brow: 0.5 }, 0.8);
    yield 1.3;
    me.wink();
    me.to({ smile: 0.8, brow: 0 }, 0.5);
    yield 1.4;
    h.settle(0.8);
    me.type = 0.95;
    yield* this.until(2);
    // 어항이 뒤뚱거리며 다가옵니다
    me.type = 0;
    me.to({ brow: 1, eye: 1.15, neck: -1 }, 0.2);
    while (this.beat < 3) {
      this.eye([this.jar.v.x, -26], 0.4);
      yield 0.08;
    }
    // 넘어질 뻔한 어항을 얼른 붙잡습니다
    me.hand = 'hand-open';
    me.to({ wow: 0.8, brow: 1, tilt: 24, curve: 26, head: 0, mx: 118, my: -34, ma: 10, nx: 82, ny: -58 }, 0.34);
    yield 0.62;
    this.lean = 0;
    me.to({ wow: 0, brow: 0.2, eye: 1, mx: 129, my: -30, ma: 4, tilt: 27, smile: 0.4, neck: 0 }, 0.6);
    yield 1.1;
    me.to({ smile: 1, brow: 0, eye: 0 }, 0.4);
    yield 1;
    me.to({ eye: 1 }, 0.3);
    this.beat = 4;
    yield* this.until(5);
    // 뿅 하고 빠져나가는 고양이를 올려다봅니다
    me.to({ brow: 0.9, head: -10, gx: 1, gy: -0.7, up: 1, tilt: 18 }, 0.22);
    yield 0.55;
    this.eye([206, -20], 0.4);
    me.to({ mx: 104, my: -66, ma: -6, tilt: 8, brow: 0, smile: 1 }, 0.7);
    yield 1;
    me.to({ eye: 0 }, 0.4);
    yield 1.2;
    me.hand = 'hand-type';
    me.to({ ...LAP, eye: 1 }, 0.8);
    yield* this.until(6);
    this.jar.to({ on: 0 }, 0.7);
    yield 0.8;
  }
  private *until(n: number): Script {
    while (this.beat < n) yield 0.05;
  }
  /** 고양이. 들여다보고, 뛰어들어 물처럼 담기고, 한참 태연하다가, 나가고 싶어집니다. */
  private *fill(): Script {
    const { h, jar, body } = this;
    const { cat } = h;
    yield 0.9;
    cat.prey = [203, -30];
    yield 0.7;
    cat.prey = null;
    yield* h.walk(166, 30);
    cat.to('sit', 0.5);
    cat.to({ cx: 8, cy: -18, hx: 6, hy: -3 }, 0.5);
    for (const y of [-12, -34, -20]) {
      cat.prey = [186, y]; // 킁킁
      yield 0.55;
    }
    // 주둥이에 앞발을 걸치고 안을 들여다봅니다
    cat.to('bat', 0.45);
    cat.prey = null;
    cat.to({ ax: 25, ay: -47, bx: 20, by: -45, cx: 7, cy: -28, hx: 5, hy: -7, ha: 12, pitch: 1.1, yaw: 40 }, 0.5);
    this.push(26);
    yield 1.3;
    cat.flick();
    yield 0.5;
    cat.to('crouch', 0.4);
    cat.to({ pitch: -1.5 }, 0.3);
    yield 0.45;
    cat.wiggle = 0.8;
    yield 0.8;
    cat.wiggle = 0;
    cat.press(2.2);
    yield 0.09;
    cat.press(-3);
    cat.to('leap', 0.17);
    const sec = cat.leap(jar.v.x, MOUTH + 4, 26);
    yield sec * 0.44;
    cat.to('tuck', sec * 0.4);
    yield sec * 0.56 + 0.01;
    while (cat.flying) yield 0.01;
    // 주룩 흘러내려 어항을 채웁니다
    h.poured = true;
    [cat.face, cat.turned, cat.y] = [1, 1, 0];
    cat.to({ ...CAT.sit, yaw: 0, eye: 1.2, ears: 0.1, ha: 0, tl: 32 }, 0.2);
    body.set({ up: 1 });
    body.to({ in: 1 }, 1.05);
    this.push(60);
    yield 0.3;
    body.to({ up: 0 }, 0.75, 0.24);
    yield 0.75;
    this.sway(4);
    body.to({ paws: 1 }, 0.5);
    cat.to({ eye: 1, ears: 0.12 }, 0.4);
    // 앞만 보고 눈만 깜빡깜빡
    yield* this.stare(1.3);
    yield* this.stare(0.24);
    this.beat = 1;
    for (const sec of [1.5, 0.26, 1.7, 1.2, 0.24]) yield* this.stare(sec);
    cat.greet();
    yield* this.still(2.6);
    // 슬슬 나가고 싶은데, 몸이 꽉 낍니다
    for (const x of [-50, 60, 0]) {
      cat.prey = [jar.v.x + x, -60];
      yield 0.62;
    }
    body.to({ tug: 1 }, 0.3);
    cat.to({ eye: 0, ears: 0.6 }, 0.2);
    body.to({ up: 0.42 }, 0.5);
    yield 1.1;
    body.to({ up: 0, tug: 0 }, 0.22, 0.4); // 쏙
    cat.to({ eye: 1.35, ears: 0.2 }, 0.14);
    this.push(-40);
    this.sway(6);
    yield 0.9;
    yield* this.stare(0.2);
    this.beat = 2;
    // 뒤뚱뒤뚱. 어항째 이쪽저쪽으로 몸을 던지며 나에게 옵니다
    body.to({ tug: 0.7 }, 0.4);
    for (let i = 0; i < 9; i++) {
      const side = i % 2 ? 1 : -1;
      this.push(side * lerp(70, 128, clamp(i / 5)));
      cat.to({ eye: i % 3 === 2 ? 0 : 1.2, ears: i % 2 ? 0.5 : 0.2 }, 0.14);
      cat.prey = [jar.v.x + side * 30, -26];
      if (i > 1) {
        jar.to({ x: jar.v.x - 7.6, hop: 1 }, 0.3);
        yield 0.16;
        jar.to({ hop: 0 }, 0.16);
        yield 0.25;
      } else yield 0.41;
      if (i === 4) {
        // 잠깐 숨을 고르고
        body.to({ tug: 0 }, 0.3);
        cat.to({ eye: 1, ears: 0.1 }, 0.3);
        yield* this.stare(0.8);
        yield* this.stare(0.25);
        body.to({ tug: 0.8 }, 0.3);
      }
    }
    jar.to({ x: 154 }, 0.4);
    this.lean = -21;
    cat.to({ eye: 1.5, ears: 0.8 }, 0.12);
    body.to({ tug: 0 }, 0.2);
    cat.prey = [100, -70];
    this.beat = 3;
    yield* this.until(4);
    // 잡아 주는 동안 쭈욱 늘어나다가 뿅
    cat.prey = null;
    body.to({ tug: 1 }, 0.3);
    cat.to({ yaw: 0, pitch: -0.6, ha: 0, eye: 0, ears: 0.7 }, 0.3);
    body.to({ up: 0.5 }, 0.6);
    yield 0.75;
    body.to({ up: 0.36 }, 0.25);
    yield 0.28;
    body.to({ up: 1.15, in: 0 }, 0.42);
    yield 0.34;
    h.poured = false;
    [cat.x, cat.y] = [jar.v.x, MOUTH + 2];
    cat.to('leap', 0.12);
    cat.press(-3.4);
    this.push(-60);
    this.beat = 5;
    const out = cat.leap(208, 0, 30);
    yield out * 0.5;
    cat.to('tuck', out * 0.4);
    yield out * 0.5;
    while (cat.flying) yield 0.01;
    body.set({ in: 0, up: 0, tug: 0, paws: 0 });
    cat.press(2.4);
    cat.to('crouch', 0.12);
    yield 0.3;
    // 부르르 털고, 아무 일도 없었다는 듯이
    cat.to('stand', 0.3);
    cat.to({ eye: 0 }, 0.2);
    yield 0.25;
    cat.wiggle = 1.3;
    for (let i = 0; i < 6; i++) {
      cat.to({ ha: i % 2 ? -15 : 15 }, 0.09);
      yield 0.1;
    }
    cat.wiggle = 0;
    cat.to({ ha: 0 }, 0.2);
    yield* h.pose('sit', 0.5, 0.5);
    yield* h.turn(0);
    cat.prey = [154, -30];
    yield 1.5;
    cat.prey = null;
    cat.greet();
    yield 1.4;
    this.beat = 6;
    yield 0.9;
    yield* h.walk(HOME, 30);
    cat.face = 1;
    yield* h.pose('wrap', 0.8, 5);
  }
  /** 정면만 바라보며 sec 만큼 있다가 눈을 깜빡입니다. */
  private *stare(sec: number): Script {
    yield* this.still(sec);
    this.h.cat.bat();
  }
  private *still(sec: number): Script {
    this.h.cat.prey = [this.jar.v.x, -27];
    yield sec;
  }
  private push(v: number) {
    this.spin += v;
  }
  private sway(v: number) {
    this.slip += v * 10;
  }
  step(dt: number) {
    super.step(dt);
    this.jar.step(dt);
    this.body.step(dt);
    // 오뚝이처럼 흔들리고, 담긴 몸은 한 박자 늦게 출렁입니다
    const goal = this.lean ?? 0;
    this.spin += (-(this.deg - goal) * 58 - this.spin * (this.lean === null ? 2.1 : 7)) * dt;
    this.deg = clamp(this.deg + this.spin * dt, -26, 26);
    this.slip += (-(this.slosh + this.deg * 0.5) * 95 - this.slip * 4.6) * dt;
    this.slosh += this.slip * dt;
    if (this.h.poured) this.h.cat.x = this.jar.v.x;
  }
  back(p: Painter) {
    const { on, x, hop } = this.jar.v;
    if (on < 0.02) return;
    const old = p.fade;
    p.fade = old * on;
    const foot = 11 * Math.tanh(this.deg / 2.6); // 기우는 쪽 바닥 모서리를 딛고 돕니다
    p.group(x + foot, -hop * 2.6, this.deg, 1, 1, () => p.group(-foot, 0, 0, lerp(0.92, 1, on), lerp(0.92, 1, on), () => this.bowl(p)));
    // 크게 흔들릴 때 양옆에 긋는 선
    const stir = clamp((Math.abs(this.spin) - 45) / 60);
    if (stir > 0.05)
      for (const s of [-1, 1])
        for (const i of [0, 1]) p.ink(run(8, (u): Pt => [x + s * (31 + i * 4.5 + 2.4 * Math.sin(u * Math.PI)), lerp(-36 + i * 3, -14 - i * 3, u)]), 0.62, { tint: CHALK, alpha: stir * 0.75, taper: 0.5 });
    p.fade = old;
  }
  private bowl(p: Painter) {
    const { h, body, slosh, t } = this;
    const lip = (from: number, to: number) => run(16, (u): Pt => {
      const a = lerp(from, to, u) * DEG;
      return [Math.cos(a) * belly(MOUTH), MOUTH + Math.sin(a) * 3.2];
    });
    p.ink(lip(180, 360), 0.7, { tint: CHALK, alpha: 0.6, taper: 0.1 });
    p.ribbon('paper', run(20, (u): Pt => [0, MOUTH * u]), (s) => belly(MOUTH * s), { tint: GLASS, alpha: 0.13 });
    if (h.poured) this.liquid(p, t, slosh, body.v);
    // 앞쪽 유리. 배의 윤곽과 왼쪽에 길게, 오른쪽에 짧게 비친 빛
    for (const s of [-1, 1]) p.ink(wall(s, 0, MOUTH), 0.95, { tint: CHALK, taper: 0.1 });
    p.ink([[-10.6, 0], [0, 0.7], [10.6, 0]], 0.95, { tint: CHALK, taper: 0.1 });
    p.ink(lip(0, 180), 0.85, { tint: CHALK, taper: 0.1 });
    p.ink(wall(-1, -36, -17, 4.2), 1.5, { tint: CHALK, alpha: 0.72, taper: 0.8 });
    p.ink(wall(-1, -12.5, -9.5, 4.6, 5), 1.2, { tint: CHALK, alpha: 0.6, taper: 0.7 });
    p.ink(wall(1, -13, -5.5, 3.6, 8), 0.8, { tint: CHALK, alpha: 0.5, taper: 0.8 });
  }
  /** 어항 모양대로 담긴 몸. 아래부터 차오르고, 덜 담긴 만큼은 주둥이 위로 이어져 있습니다. */
  private liquid(p: Painter, t: number, slosh: number, v: { in: number; up: number; tug: number; paws: number }) {
    const { cat } = this.h;
    const { up, tug, paws } = v;
    const full = clamp(v.in);
    const pant = Math.sin(t * lerp(1.7, 15, tug)) * lerp(0.5, 0.7, tug);
    const top = lerp(-3, FULL, full) + pant * 0.6;
    const head: Pt = [slosh * 0.34 + tug * Math.sin(t * 23) * 0.5, lerp(-11.5, -57, up) + pant * 0.5];
    // 주둥이 밖으로 빠져나온 꼬리. 끝만 살랑거리다가 힘을 줄 때는 곧게 섭니다
    const tail = run(14, (u): Pt => {
      const curl = Math.sin(t * 1.5 - u * 2.4) * lerp(5, 1.5, tug) + 5;
      return [lerp(9, 11.5, u) + curl * u * u + slosh * 0.2 * u, lerp(top + 4, MOUTH - 20 * full - 6 * tug, u)];
    });
    if (full > 0.4) p.ribbon('edge', tail, (s) => lerp(2.5, 1.7, s) * cap((1 - s) * 26, 2) * ease((full - 0.4) / 0.4));
    p.ribbon('fur', run(24, (u): Pt => [0, lerp(-0.8, top, u)]), (s) => (belly(lerp(-0.8, top, s)) - 1.3) * cap((1 - s) * -top, 7) * cap(s * -top + 1.6, 2.4), { slant: (s) => [slosh * 0.42 * s * s, -slosh * 0.42 * s * s] });
    if (up > 0.03) {
      // 늘어난 목. 주둥이를 지날 때 가늘어집니다
      const thin = lerp(13, 9.4, clamp(up * 1.6));
      const root = Math.min(top + 7, -2.4);
      p.ribbon('fur', run(20, (u): Pt => [head[0] * u, lerp(root, head[1] - 7, u)]), (s) => Math.min(lerp(lerp(17, thin, ease(s * 2.4)), 9, s), belly(lerp(root, head[1] - 7, s) < MOUTH ? MOUTH : lerp(root, head[1] - 7, s)) - 2));
    }
    // 턱 밑에 눌린 목도리
    const y = head[1] + 3.6;
    const band = run(12, (u): Pt => [head[0] + lerp(-13, 13, u) * lerp(1, 0.66, clamp(up * 1.5)), y + Math.sin(u * Math.PI) * 3.4]);
    p.ribbon('scarf', band, (s) => 2.5 * cap(s * 26, 2.2) * cap((1 - s) * 26, 2.2));
    const low = Math.min(y + 9, -4);
    const within = (x: number, at: number) => clamp(x, -belly(at) + 4.6, belly(at) - 4.6);
    const end: Pt[] = [[head[0] + 5, y + 3], [within(head[0] + 6.4 + slosh * 0.1, low), Math.min(y + 6.4, low + 1)], [within(head[0] + 7 + slosh * 0.24, low), low]];
    p.ribbon('scarf', end, (s) => lerp(1.8, 2.7, s));
    cat.mask(p, ...head, clamp(-slosh * 0.5, -12, 12), lerp(1.2, 1, clamp(up * 1.5)), lerp(0.98, 1.06, clamp(up)));
    // 유리에 눌린 앞발
    if (paws < 0.05) return;
    for (const s of [-1, 1]) {
      const work = tug * Math.sin(t * 9 + (s > 0 ? Math.PI : 0));
      const at: Pt = [s * (15.5 + work * 0.8) + slosh * 0.12, -7.2 - Math.max(0, work) * 5];
      const k = paws * (1 + tug * 0.08);
      p.group(...at, s * 14, k, k, () => {
        p.blob('paper', 0, 0, 5.4, 4.7, { tint: [0.92, 0.9, 0.86] });
        p.blob('edge', 0, 0, 4.9, 4.2);
        p.blob('paper', 0, 1, 1.9, 1.45, { tint: BEAN });
        for (const i of [-1, 0, 1]) p.blob('paper', i * 2.3, -1.7 - (i ? 0 : 0.6), 0.85, 0.95, { tint: BEAN });
      });
    }
  }
}

export const ACTS: Record<string, new (h: Home) => Act> = { plane: Plane, shadow: Shadow, fishing: Fishing, whale: Whale, bubbles: Bubbles, noodles: Noodles, snap: Snap, knit: Knit, mischief: Mischief, fishbowl: Fishbowl, dream: Dream };
