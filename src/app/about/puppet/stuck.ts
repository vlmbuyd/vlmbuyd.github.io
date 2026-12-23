/**
 * 표지의 글자 'o' 에 낀 고양이. 상자만 보면 들어가고 싶어지는 고양이라, 빈 속으로 쏙 뛰어들어 물처럼 꽉 채웁니다.
 * 한참 눈만 멀뚱멀뚱 뜨고 있다가, 나오려고 버둥거리면 글자가 오뚝이처럼 흔들리고, 마침내 쏙 빠져나옵니다.
 * 몸은 letters.ts 가 잰 빈 속의 모양을 그대로 따르고, 글자(DOM)와 몸(캔버스)은 같은 각도로 함께 기웁니다.
 */
import { CAT } from './cat';
import { HOME, type Cover } from './cover';
import type { Hole } from './letters';
import { Springs, cap, clamp, ease, lerp, type Painter, type Pt, type Script, type Tint } from './painter';

const BEAN: Tint = [0.95, 0.62, 0.55]; // 발바닥
const RIM: Tint = [0.92, 0.9, 0.86];
const ROLL = 0.3; // 1도 기울 때 둥근 밑동이 굴러가는 거리
const run = (n: number, f: (u: number) => Pt) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

export class Stuck {
  inside = false;
  private t = 0;
  private deg = 0;
  private spin = 0;
  private slosh = 0; // 한 박자 늦게 출렁이는 몸
  private slip = 0;
  /** in 은 속을 채운 정도, up 은 머리가 솟은 높이, tug 는 안간힘, paws 는 테두리를 짚은 정도, hop 은 글자가 들썩인 높이입니다. */
  private body = new Springs({ in: 0, up: 0, tug: 0, paws: 0, hop: 0 });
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
    body.set({ in: 0.12, up: 5, tug: 0, paws: 0, hop: 0 });
    body.to({ in: 1 }, 0.42, 0.34);
    body.to({ up: 0 }, 0.5, 0.3);
    this.push(62);
    this.slip += 60;
    hit(1.2);
    this.nudge(0.5);
    h.glance();
    yield 0.6;
    body.to({ paws: 1 }, 0.4);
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
      for (const i of [0, 1]) p.ink(run(8, (u): Pt => [hole.x + s * (hole.rim * lerp(0.3, 0.8, u) + i * 2), hole.top - 9 - i * 4 + 7 * u * u]), 0.6, { alpha: stir * 0.8, taper: 0.5 });
  }
  /** 글자의 빈 속 모양대로 담긴 몸. 아래로는 꼬리가 빠져나와 있습니다. */
  private liquid(p: Painter) {
    const { t, hole, slosh, size: k } = this;
    const { cat } = this.h;
    const { in: full, up, tug, paws } = this.body.v;
    const f = clamp(full);
    const pant = Math.sin(t * lerp(1.7, 15, tug)) * lerp(0.4, 0.7, tug);
    const hx = hole.x + clamp(slosh * 0.22, -2.4, 2.4) * k + tug * Math.sin(t * 23) * 0.4;
    const hy = this.head - up * k + pant * 0.4;
    const mid = this.head;
    const [top, low] = [lerp(mid - 16 * k, hole.top - 0.4, f), lerp(mid + 14 * k, hole.low + 0.4, f)];
    const fat = 1 + 0.03 * tug * (1 + Math.sin(t * 13)) + Math.max(0, full - 1) * 0.5;
    // 꼬리. 밑으로 늘어져 살랑거리다가 힘을 줄 때는 빳빳해집니다
    const from: Pt = [hole.x + 2 * k, hole.low - 4];
    const tail = run(14, (u): Pt => [from[0] + (-9 * u + Math.sin(t * lerp(1.6, 16, tug) - u * 2.6) * lerp(6, 2, tug) * u * u) * k, from[1] + 27 * k * u * f - 5 * k * u ** 3]);
    if (f > 0.65) p.ribbon('edge', tail, (s) => lerp(2.6, 1.8, s) * k * cap((1 - s) * 28, 2) * ease((f - 0.5) / 0.4));
    // 곧은 등뼈에서 왼쪽과 오른쪽 폭을 따로 재어 빈 속의 테두리를 그대로 따릅니다. 둥근 위아래 끝은 촘촘히 그립니다
    p.ribbon('fur', run(40, (u): Pt => [hole.x, lerp(top, low, 0.5 - 0.5 * Math.cos(u * Math.PI))]), (s): Pt => {
      const [l, r] = hole.span(lerp(top, low, s));
      const ball = 11 * k * Math.sqrt(Math.max(0.02, 1 - (2 * s - 1) ** 2));
      return [lerp(ball, (hole.x - l + 0.4) * fat, f), lerp(ball, (r - hole.x + 0.4) * fat, f)];
    });
    // 뒷발. 글자 바닥에 발바닥을 붙이고 앉아 있다가 버둥거릴 때 번갈아 찹니다
    const pad = (x: number, y: number, deg: number, big: number) =>
      p.group(x, y, deg, big * k, big * k, () => {
        p.blob('paper', 0, 0, 5.3, 4.6, { tint: RIM });
        p.blob('edge', 0, 0, 4.8, 4.1);
        p.blob('paper', 0, 1, 1.9, 1.4, { tint: BEAN });
        for (const i of [-1, 0, 1]) p.blob('paper', i * 2.3, -1.7 - (i ? 0 : 0.6), 0.85, 0.95, { tint: BEAN });
      });
    if (f > 0.6)
      for (const s of [-1, 1]) {
        const kick = tug * Math.max(0, Math.sin(t * 13 + (s > 0 ? Math.PI : 0)));
        const y = hole.low - 9 * k - kick * 5 * k;
        const [l, r] = hole.span(y);
        pad(clamp(hole.x + s * 5.6 * k, l + 3 * k, r - 3 * k), y, s * (10 + kick * 14), ease((f - 0.6) / 0.4));
      }
    // 턱 밑에 눌린 목도리
    const y = hy + 4 * k;
    const [l, r] = hole.span(y);
    const wide = Math.min(13 * k, (r - l) / 2 - 0.6);
    p.ribbon('scarf', run(12, (u): Pt => [hx + lerp(-wide, wide, u), y + Math.sin(u * Math.PI) * 3.4 * k]), (s) => 2.5 * k * cap(s * 26, 2.2) * cap((1 - s) * 26, 2.2));
    p.ribbon('scarf', [[hx + 4 * k, y + 3 * k], [hx + 5.4 * k, y + 7 * k], [hx + (5.6 + slosh * 0.1) * k, y + 12 * k]], (s) => lerp(1.8, 2.7, s) * k);
    cat.mask(p, hx, hy, clamp(-slosh * 0.5, -10, 10), k * lerp(1, 1.04, f), k * lerp(1, 1.04, f));
    // 앞발. 글자 테두리를 짚고 버팁니다
    if (paws < 0.05) return;
    for (const s of [-1, 1]) {
      const work = tug * Math.sin(t * 11 + (s > 0 ? Math.PI : 0));
      const at = this.head + 17 * k - work * 4 * k;
      const [a, b] = hole.span(at);
      const x = (s < 0 ? a : b) - s * lerp(5, 0.5, paws) * k + s * Math.max(0, work) * 1.6;
      p.group(x, at, s * 12, paws * k, paws * k, () => {
        p.blob('paper', 0, 0, 4.7, 4, { tint: RIM });
        p.blob('edge', 0, 0, 4.2, 3.5);
        for (const i of [-1, 1]) p.ink([[s * 1.2 + i * 1.3, 0.6], [s * 1.4 + i * 1.4, 2.9]], 0.36, { taper: 0.3, tint: [7.6, 7.5, 7.2] });
      });
    }
  }
}
