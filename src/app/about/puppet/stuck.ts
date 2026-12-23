/**
 * 표지의 글자 'o' 에 낀 고양이. 상자만 보면 들어가고 싶어지는 고양이라, 빈 속으로 쏙 뛰어들어 글자와 한 몸이 됩니다. 귀와 눈과 꼬리만 남습니다.
 * 한참 눈만 멀뚱멀뚱 뜨고 있다가, 나오려고 버둥거리면 글자가 오뚝이처럼 흔들리고, 마침내 쏙 빠져나옵니다.
 * 몸은 letters.ts 가 잰 글자의 모양을 그대로 따르고, 글자(DOM)와 몸(캔버스)은 같은 각도로 함께 기웁니다.
 */
import { CAT } from './cat';
import { HOME, type Cover } from './cover';
import type { Hole } from './letters';
import { Springs, cap, clamp, ease, lerp, type Painter, type Pt, type Script, type Tint } from './painter';

const LILAC: Tint = [0.8, 0.67, 0.78]; // 귀 안쪽
const ROLL = 0.3; // 1도 기울 때 둥근 밑동이 굴러가는 거리
const run = (n: number, f: (u: number) => Pt) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

export class Stuck {
  inside = false;
  private t = 0;
  private deg = 0;
  private spin = 0;
  private slosh = 0; // 한 박자 늦게 출렁이는 몸
  private slip = 0;
  /** in 은 속을 채운 정도, up 은 머리가 솟은 높이, tug 는 안간힘, hop 은 글자가 들썩인 높이입니다. */
  private body = new Springs({ in: 0, up: 0, tug: 0, hop: 0 });
  private head: number; // 머리가 놓이는 높이
  private size: number;
  private still = true;

  constructor(
    private h: Cover,
    private hole: Hole,
  ) {
    const [l, r] = hole.span((hole.top + hole.low) / 2);
    this.size = Math.min(1.12, (r - l) / 2 / 13.4);
    this.head = hole.top + Math.min(34 * this.size, (hole.low - hole.top) * 0.52);
  }

  *play(): Script {
    const { h, hole, body, head } = this;
    const { cat } = h;
    const hit = (force: number) => h.touch(hole.n, force);
    // 저 구멍은 뭐지
    yield* h.pose('sit', 0.5, 0.4);
    yield* h.turn(hole.x);
    cat.prey = [hole.x, head];
    cat.to({ eye: 1.3 }, 0.25);
    yield 0.7;
    cat.flick(0);
    cat.flick(1);
    yield 0.6;
    cat.prey = null;
    cat.to('crouch', 0.4);
    cat.to({ pitch: -1.5, eye: 1.3 }, 0.3);
    yield 0.4;
    cat.wiggle = 1;
    yield 0.9;
    cat.wiggle = 0;
    cat.press(2.2);
    yield 0.09;
    cat.press(-3);
    cat.to('leap', 0.17);
    const sec = cat.leap(hole.x, head + 16 * this.size, 20);
    yield sec * 0.44;
    cat.to('tuck', sec * 0.4);
    yield sec * 0.56;
    while (cat.flying) yield 0.01;
    // 쏙. 빈 속이 고양이로 꽉 찹니다
    this.inside = true;
    this.still = false;
    [cat.face, cat.turned] = [1, 1];
    cat.to({ ...CAT.sit, yaw: 0, pitch: 0, eye: 1.35, ears: 0.5, ha: 0, hy: 0 }, 0.16);
    body.set({ in: 0.12, up: 5, tug: 0, hop: 0 });
    body.to({ in: 1 }, 0.42, 0.34);
    body.to({ up: 0 }, 0.5, 0.3);
    this.push(62);
    this.slip += 60;
    hit(1.2);
    this.nudge(0.5);
    h.glance();
    yield 0.6;
    cat.to({ eye: 1, ears: 0.15 }, 0.5);
    // 눈만 멀뚱멀뚱
    for (const s of [1.3, 0.24, 1.5]) yield* this.stare(s);
    for (const x of [-60, 60]) {
      cat.prey = [hole.x + x, cat.y - 30];
      yield 0.75;
    }
    for (const s of [0.9, 0.22]) yield* this.stare(s);
    yield 0.8;
    // 이제 나가 볼까. 어, 안 빠집니다
    cat.to({ eye: 0, ears: 0.7 }, 0.2);
    body.to({ tug: 1, up: 5 }, 0.45);
    yield 0.35;
    this.push(24);
    yield 0.4;
    this.push(-30);
    yield 0.5;
    body.to({ tug: 0, up: 0 }, 0.2, 0.4);
    cat.to({ eye: 1.4, ears: 0.2 }, 0.12);
    this.push(26);
    hit(0.6);
    yield 0.7;
    for (const s of [0.5, 0.2, 0.9]) yield* this.stare(s);
    // 버둥버둥. 글자가 점점 크게 흔들립니다
    body.to({ tug: 0.8 }, 0.3);
    h.glance();
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1;
      this.push(side * lerp(30, 84, clamp(i / 11)));
      this.slip += side * 46;
      body.to({ up: i % 2 ? 4 : -1, hop: i > 6 && i % 2 ? 2.6 : 0 }, 0.16);
      cat.to({ eye: i % 4 === 3 ? 1.3 : 0, ears: i % 2 ? 0.7 : 0.3 }, 0.14);
      if (i > 5) this.nudge(0.3 + i * 0.03, side);
      yield 0.34;
      if (i === 5) {
        // 헥헥, 잠깐 숨을 고르고
        body.to({ tug: 0, up: 0 }, 0.3);
        cat.to({ eye: 0.9, ears: 0.2 }, 0.25);
        yield* this.stare(0.9);
        yield* this.stare(0.25);
        cat.to({ eye: 1.2 }, 0.2);
        yield 0.5;
        body.to({ tug: 1 }, 0.3);
      }
    }
    // 있는 힘껏 몸을 부풀렸다가, 쏙
    cat.to({ eye: 0, ears: 0.8, pitch: -0.6 }, 0.2);
    body.to({ up: 7, hop: 0, tug: 1 }, 0.4);
    yield 0.62;
    body.to({ in: 0.2, up: 12 }, 0.16);
    yield 0.12;
    this.inside = false;
    [cat.x, cat.y] = [hole.x, head + 16 * this.size];
    const land = Math.min(HOME, h.right - 24);
    cat.face = cat.turned = land > hole.x + 6 ? 1 : -1;
    cat.to({ ...CAT.leap, eye: 1.4 }, 0.1);
    cat.press(-3.2);
    this.push(-110 * cat.face);
    body.set({ hop: 0 });
    body.to({ hop: 4 }, 0.1);
    hit(1.4);
    this.nudge(0.6);
    h.pop(hole.x, hole.top - 6);
    const out = cat.leap(land, 0, 22);
    yield 0.12;
    body.to({ hop: 0 }, 0.2, 0.3);
    yield out * 0.4;
    cat.to('tuck', out * 0.3);
    yield out * 0.26;
    cat.to('reach', 0.2);
    while (cat.flying) yield 0.01;
    cat.press(2.8);
    cat.to('crouch', 0.15);
    yield 0.35;
    // 부르르 털고, 아직 흔들리는 글자를 모르는 척 돌아봅니다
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
    yield* h.pose('sit', 0.5, 0.4);
    yield* h.turn(hole.x);
    cat.prey = [hole.x, head];
    yield 1.4;
    cat.prey = null;
    cat.greet();
    cat.to({ pitch: 0, ha: 0, yaw: 27 }, 0.4);
    yield 1.2;
    cat.to({ ax: 15, ay: -20, ha: 9, pitch: 1.2, eye: 0, happy: 1 }, 0.4);
    yield 0.4;
    cat.lick = 1;
    yield 1.6;
    cat.lick = 0;
    yield* h.pose('sit', 0.4, 0.4);
  }
  /** 정면만 바라보며 sec 만큼 있다가 눈을 깜빡입니다. */
  private *stare(sec: number): Script {
    const { cat } = this.h;
    cat.prey = [cat.x, cat.y - 30 * cat.k];
    yield sec;
    cat.bat();
  }
  private push(v: number) {
    this.spin += v;
    this.still = false;
  }
  /** 옆 글자까지 툭 칩니다. side 를 주면 그쪽만 칩니다. */
  private nudge(force: number, side = 0) {
    if (side <= 0) this.h.touch(this.hole.n - 1, force);
    if (side >= 0) this.h.touch(this.hole.n + 1, force);
  }
  /** 화면 폭이 바뀌거나 떠날 때. 고양이는 글자 앞으로 나오고 글자는 똑바로 섭니다. */
  drop() {
    const { h, hole } = this;
    if (this.inside) {
      [h.cat.x, h.cat.y] = [hole.x, this.head + 16 * this.size];
      h.cat.to('leap', 0.12);
    }
    this.inside = false;
    this.still = true;
    this.deg = this.spin = 0;
    h.sway(hole.n, 0, [hole.x, hole.foot], 0, 0);
  }

  step(dt: number) {
    const { h, hole, body } = this;
    this.t += dt;
    body.step(dt);
    if (this.inside) [h.cat.x, h.cat.y] = [hole.x, hole.low];
    if (this.still) return;
    this.spin += (-this.deg * 62 - this.spin * 2.3) * dt;
    this.deg = clamp(this.deg + this.spin * dt, -13, 13);
    this.slip += (-(this.slosh + this.deg * 0.5) * 95 - this.slip * 5) * dt;
    this.slosh += this.slip * dt;
    if (!this.inside && Math.abs(this.deg) < 0.03 && Math.abs(this.spin) < 0.2 && body.v.hop < 0.03) {
      this.still = true;
      this.deg = this.spin = 0;
    }
    h.sway(hole.n, this.deg, [hole.x, hole.foot], this.deg * ROLL, this.still ? 0 : -body.v.hop);
  }

  draw(p: Painter) {
    const { hole, body } = this;
    if (this.inside) p.group(hole.x + this.deg * ROLL, hole.foot - body.v.hop, this.deg, 1, 1, () => p.group(-hole.x, -hole.foot, 0, 1, 1, () => this.liquid(p)));
    // 크게 흔들릴 때 위쪽에 긋는 선
    const stir = clamp((Math.abs(this.spin) - 34) / 40);
    if (stir < 0.05) return;
    for (const s of [-1, 1])
      for (const i of [0, 1]) p.ink(run(8, (u): Pt => [hole.x + s * (hole.rim * lerp(0.3, 0.8, u) + i * 2), hole.crown - 19 * this.size - i * 4 + 9 * u * u]), 0.6, { alpha: stir * 0.8, taper: 0.5 });
  }
  /** 글자와 한 몸이 된 고양이. 속을 글자의 먹으로 메우고, 글자 위로 귀가, 아래로 꼬리가 나오고, 속에는 눈만 남습니다. */
  private liquid(p: Painter) {
    const { t, hole, slosh, size: k } = this;
    const { cat } = this.h;
    const { in: full, up, tug } = this.body.v;
    const f = clamp(full);
    const { ink } = hole;
    const strip = (pts: Pt[], w: (s: number) => number) => {
      const n = pts.length - 1;
      const side = pts.map(([x, y], i): [Pt, Pt] => {
        const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(n, i + 1)]];
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const [nx, ny] = [((b[1] - a[1]) / d) * w(i / n), (-(b[0] - a[0]) / d) * w(i / n)];
        return [[x + nx, y + ny], [x - nx, y - ny]];
      });
      for (let i = 0; i < n; i++) p.flat([side[i][0], side[i + 1][0], side[i + 1][1], side[i][1]], ink);
    };
    /** 높이마다 잰 왼쪽과 오른쪽 사이를 채웁니다. */
    const fill = (top: number, low: number, at: (y: number) => readonly [number, number], n = 40) => {
      const rows = run(n, (u) => [0, lerp(top, low, 0.5 - 0.5 * Math.cos(u * Math.PI))]).map(([, y]) => [y, ...at(y)] as const);
      rows.slice(1).forEach(([y, l, r], i) => p.flat([[rows[i][1], rows[i][0]], [rows[i][2], rows[i][0]], [r, y], [l, y]], ink));
    };
    const mid = this.head;
    // 글자를 캔버스에 한 번 더 그려 귀와 꼬리와 속이 이음매 없이 붙게 합니다. fat 은 뒤의 글자가 비치지 않을 만큼의 여유입니다
    const fat = 1.008 + 0.018 * tug * (1 + Math.sin(t * 13));
    const skin = (y: number) => hole.skin(y).map((x) => hole.x + (x - hole.x) * fat) as [number, number];
    const heart = (hole.crown + hole.foot) / 2;
    p.group(hole.x, heart, 0, 1, fat, () => p.group(-hole.x, -heart, 0, 1, 1, () => {
      if (f > 0.97) fill(hole.crown, hole.foot, skin);
      else {
        fill(hole.crown, hole.top + 0.2, skin, 8);
        fill(hole.top, hole.low, (y) => [skin(y)[0], hole.span(y)[0]]);
        fill(hole.top, hole.low, (y) => [hole.span(y)[1], skin(y)[1]]);
        fill(hole.low - 0.2, hole.foot, skin, 8);
        const [top, low] = [lerp(mid - 16 * k, hole.top, f), lerp(mid + 16 * k, hole.low, f)];
        fill(top, low, (y) => {
          const ball = 13 * k * Math.sqrt(Math.max(0, 1 - ((2 * (y - top)) / (low - top) - 1) ** 2));
          const [l, r] = hole.span(y);
          return [Math.max(l, hole.x - ball * (1 + f * 0.3)), Math.min(r, hole.x + ball * (1 + f * 0.3))];
        });
      }
    }));
    // 귀. 글자의 어깨에서 돋아나 쫑긋거리고, 힘을 주면 옆으로 눕습니다
    const grow = ease((f - 0.3) / 0.6);
    const back = clamp(cat.s.v.ears);
    if (grow > 0.02)
      for (const s of [-1, 1]) {
        const flick = cat.ear[s > 0 ? 1 : 0] * 5 + back * 7;
        const root = hole.x + s * hole.rim * 0.44;
        const shoulder = (x: number) => {
          let y = hole.crown;
          while (y < mid && !(x > hole.skin(y)[0] && x < hole.skin(y)[1])) y += 0.4;
          return y + 1.6;
        };
        const half = 6.6 * k;
        const [a, b] = [root - s * half, root + s * half];
        const tip: Pt = [root + s * (2.6 * k + flick) - slosh * 0.12, hole.crown + (-13 + back * 5) * k * grow - up * 0.3];
        const [pa, pb]: Pt[] = [[a, shoulder(a)], [b, shoulder(b)]];
        p.flat([pa, [lerp(a, tip[0], 0.55) - s * 0.7 * k, lerp(pa[1], tip[1], 0.55)], [tip[0] - s * 0.7, tip[1]], [tip[0] + s * 0.7, tip[1] + 0.3], [lerp(b, tip[0], 0.5) + s * 0.8 * k, lerp(pb[1], tip[1], 0.5)], pb], ink);
        // 귀 안쪽
        const base: Pt = [root + s * 0.6 * k, lerp(pa[1], pb[1], 0.5) - 1.6 * k];
        p.ribbon('paper', run(8, (u): Pt => [lerp(base[0], tip[0], u * 0.8), lerp(base[1], tip[1], u * 0.8)]), (u) => 3 * k * grow * (1 - u) ** 0.7 * cap(u * 9 + 0.5, 2.4), { tint: LILAC });
      }
    // 꼬리. 밑동에서 늘어져 살랑거리다가 힘을 줄 때는 빳빳해집니다
    if (f > 0.65) {
      const long = 27 * k * ease((f - 0.65) / 0.3);
      const tail = run(18, (u): Pt => [hole.x + 2 * k + (-9 * u + Math.sin(t * lerp(1.6, 16, tug) - u * 2.6) * lerp(6, 2, tug) * u * u) * k, hole.foot - 2.5 + long * u - 5 * k * u ** 3]);
      strip(tail, (u) => lerp(2.6, 1.9, u) * k * cap((1 - u) * 26, 2.2));
    }
    const pant = Math.sin(t * lerp(1.7, 15, tug)) * lerp(0.4, 0.7, tug);
    cat.eyes(p, hole.x + clamp(slosh * 0.22, -2.4, 2.4) * k + tug * Math.sin(t * 23) * 0.4, mid - 2 * k - up * k + pant * 0.4, clamp(-slosh * 0.5, -10, 10), k * 1.18);
  }
}
