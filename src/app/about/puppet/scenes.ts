/**
 * 이야기 일곱 장의 장면. 저마다 그 이야기에서 벌어진 일을 10초 남짓한 토막극으로 되풀이합니다.
 * 좌표는 520 x 420 그림이고, 바닥(y = 402)을 0으로 삼아 위쪽이 음수입니다. 물건은 여기 크기에 맞춰 2.2배로 찍습니다.
 */
import { Cat } from './cat';
import { DEG, Player, clamp, during, ease, lerp, span, type Name, type Painter, type Pt, type Script, type Tint } from './painter';
import { Person, SIT, STAND, laptop, spark, zzz, type Pose, type Wear } from './person';
import type { Show } from './run';

export const VIEW = { w: 520, h: 420, ground: 402 };
const Q = 2.2;
const TONE: Record<'clay' | 'sage' | 'blue' | 'lav' | 'ochre' | 'sky' | 'oat', Tint> = { clay: [0.83, 0.62, 0.5], sage: [0.67, 0.78, 0.65], blue: [0.6, 0.69, 0.95], lav: [0.75, 0.69, 0.88], ochre: [0.9, 0.75, 0.5], sky: [0.65, 0.8, 0.92], oat: [0.92, 0.87, 0.78] };
const ME: Wear = { head: 'head', scarf: true };
const friend = (head: Name, tone: keyof typeof TONE, more: Partial<Wear> = {}): Wear => ({ head, top: 'cloth', sleeve: 'sleeve-cloth', tint: TONE[tone], ...more });

/** 톡 튀어나오며 자리에 섭니다. */
const pop = (t: number, at = 0, sec = 0.55) => {
  const u = clamp((t - at) / sec) - 1;
  return t <= at ? 0 : 1 + 2.4 * u ** 3 + 1.4 * u ** 2;
};
const wave = (t: number, sec: number, off = 0) => Math.sin((t / sec + off) * Math.PI * 2);

/** 어두운 배경 위에서 보이도록 밝게 뻗는 선 */
const LIGHT: Tint = [9, 8.2, 6.4];
const burst = (p: Painter, x: number, y: number, u: number, n = 5, r = 9) => spark(p, x, y, u, n, r, { tint: LIGHT, w: 1.3 });

abstract class Scene implements Show {
  t = 0;
  people: Person[] = [];
  cat: Cat | null = null;
  private players: Player[] = [];
  protected play(...scripts: Script[]) {
    this.players = scripts.map((s) => new Player(s));
  }
  protected add(wear: Wear, x: number, k: number, pose: Partial<Pose>, face: 1 | -1 = 1) {
    const one = new Person(wear, k, pose);
    [one.x, one.face, one.turned] = [x, face, face];
    this.people.push(one);
    return one;
  }
  step(dt: number) {
    this.t += dt;
    for (const s of this.players) s.step(dt);
    for (const s of this.people) s.step(dt);
    this.cat?.step(dt);
    this.tick(dt);
  }
  protected tick(_: number) {}
  protected abstract paint(p: Painter): void;
  draw(p: Painter) {
    p.group(0, VIEW.ground, 0, 1, 1, () => this.paint(p));
  }
  protected put(p: Painter, name: Name, x: number, y: number, deg = 0, k = 1, alpha = 1, ky = k) {
    if (k > 0.01) p.sprite(name, x, y, deg, Q * k, Q * ky, { alpha });
  }
  protected floor(p: Painter, from = 4, to = 516) {
const on = ease(this.t * 1.4);
    const line = (a: number, b: number, y: number, w: number) => p.ink(Array.from({ length: 30 }, (_, i): Pt => [lerp(a, a + (b - a) * on, i / 29), y + Math.sin(i * 0.9 + a) * 0.7]), w, { taper: 0.6 });
    line(from, to, 0, 1.5);
    line(lerp(from, to, 0.2), lerp(from, to, 0.62), 6.5, 1);
  }
  protected stars(p: Painter, ...all: Pt[]) {
    all.forEach(([x, y], i) => this.put(p, 'star', x, y, wave(this.t, 5, i * 0.3) * 12, pop(this.t, 0.5 + i * 0.12) * (0.82 + 0.24 * wave(this.t, 2.3 + i * 0.4, i * 0.37))));
  }
  /** 그림 칸의 양 끝에서는 팝업 책처럼 일어서고 눕습니다. */
  protected enter(p: Painter, one: Person) {
    const k = ease((one.x + 66) / 46) * ease((586 - one.x) / 46);
    if (k > 0.01) p.group(one.x, 0, 0, 1, k, () => p.group(-one.x, 0, 0, 1, 1, () => one.draw(p)));
  }
  protected show(p: Painter, one: Person, at: number) {
    const k = pop(this.t, at);
    if (k > 0.01) p.group(one.x, 0, 0, k, k, () => p.group(-one.x, 0, 0, 1, 1, () => one.draw(p)));
  }
}

const doodle = (one: Person, x: number, y: number, wide: number, i: number) => one.to({ mx: x + Math.abs(((i * 0.37) % 2) - 1) * wide, my: y - (i % 2) * 1.6 }, 0.13);

// ── 1. 연습장에 그린 게임 ─────────────────────────────────────────────
/** 엎드려 무릎을 굽혔을 때의 발. 무릎은 바닥에 있고, 발바닥이 하늘을 보고, 발끝은 뒤로 넘어갑니다. */
const KNEE: Pt = [-31, -8];
const heel = (deg: number) => ({ x: KNEE[0] + Math.sin(deg * DEG) * 30, y: KNEE[1] - Math.cos(deg * DEG) * 30, a: deg - 142 });
const [HEEL_A, HEEL_B] = [heel(-8), heel(24)];
const KID: Partial<Pose> = { hx: 0, hy: -13, tilt: 74, curve: -46, tall: 54, hem: 8, wb: 12.5, wm: 12.6, wt: 12, rx: 1, ry: 2.6, thigh: 32.5, shin: 30, far: 1, ax: HEEL_A.x, ay: HEEL_A.y, aa: HEEL_A.a, ak: 1, bx: HEEL_B.x, by: HEEL_B.y, ba: HEEL_B.a, bk: 1, mx: 74, my: -9, ma: 30, nx: 64, ny: -6, na: 10, nk: -1, arm: 0.78, head: -10, over: 1 };
const ROAD: [number, number, number][] = [[268, -78, -6], [318, -96, -22], [366, -122, -32], [408, -162, -52], [428, -212, -80], [414, -262, -120], [372, -294, -158], [320, -304, -184]];
const FLOOR: Partial<Pose> = { ...SIT, mx: 74, my: -46, ma: 20, nx: 78, ny: -48, eye: 1, up: 1 };

const ME_X = 98;
class Game extends Scene {
  private me = this.add({ ...ME, top: 'stripe', sleeve: 'sleeve-stripe', legs: 'skin', big: 1.02 }, ME_X, 1.42, KID);
  private pal = this.add(friend('head-short', 'sage', { big: 1.12 }), 492, 0.86, FLOOR, -1);
  private at = -1; // 괴물이 선 칸
  private from = 0;
  private jump = 0;
  private rolled = 0;
  private win = -9;
  constructor() {
    super();
    this.me.hold = (p) => p.sprite('pencil', 8, 3, 28, 0.92);
    this.play(this.draws(), this.kicks(), this.turns());
  }
  private *draws(): Script {
    for (let i = 0; ; i++) {
      if (this.at < 0 || i % 40 < 26) {
        doodle(this.me, 70, -9, 12, i);
        this.me.to({ up: 0, head: -7 }, 0.5);
      } else this.me.to({ up: 1, gx: 1, gy: -1, head: -24, mx: 72, my: -14, smile: 1 }, 0.5);
      yield 0.12;
    }
  }
  /** 엎드려 두 발을 번갈아 까딱입니다. */
  private *kicks(): Script {
    for (let i = 0; ; i++) {
      const [a, b] = [heel(i % 2 ? 30 : -14), heel(i % 2 ? -10 : 34)];
      this.me.to({ ax: a.x, ay: a.y, aa: a.a, bx: b.x, by: b.y, ba: b.a }, 0.8);
      yield i % 7 === 6 ? 1.6 : 0.74;
    }
  }
  private cheer(on: boolean) {
    const { pal } = this;
    pal.hand = pal.farHand = on ? 'hand-open' : 'hand-type';
    pal.to(on ? { mx: 66, my: -118, ma: -74, nx: 44, ny: -124, na: -96, smile: 1, tilt: 0, head: -14 } : { ...FLOOR, smile: 0, tilt: 6 }, 0.32, 0.25);
  }
  private *turns(): Script {
    yield 1.6;
    for (;;) {
      this.at = 0;
      this.from = -1;
      this.jump = 0;
      yield 1.2;
      while (this.at < ROAD.length - 1) {
        this.rolled = this.t;
        yield 0.62;
        const n = this.at === 0 || this.at === 4 ? 1 : 2;
        for (let i = 0; i < n; i++) {
          this.from = this.at++;
          this.jump = 0;
          yield 0.46;
        }
        this.pal.to({ head: lerp(4, -26, this.at / 7) }, 0.4);
        yield 0.5;
      }
      this.win = this.t;
      for (let i = 0; i < 4; i++) {
        this.cheer(true);
        this.pal.to({ hy: SIT.hy - 7 }, 0.15);
        yield 0.2;
        this.pal.to({ hy: SIT.hy }, 0.15);
        yield 0.24;
      }
      this.cheer(false);
      yield 0.8;
      this.at = -1;
      yield 1.2;
    }
  }
  protected tick(dt: number) {
    this.jump = Math.min(1, this.jump + dt / 0.42);
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.floor(p);
    this.stars(p, [214, -330], [470, -340], [52, -250]);
    ROAD.forEach(([x, y, deg], i) => {
      const on = this.at === i && this.jump > 0.8 ? 4 : 0;
      this.put(p, (['tile-0', 'tile-1', 'tile-2', 'tile-0', 'tile-3', 'tile-4', 'tile-0', 'tile-1'] as Name[])[i], x, y + on + wave(t, 4, i * 0.12) * 2, deg, pop(t, 0.5 + i * 0.1) * 1.05);
    });
    const [ex, ey] = ROAD[7];
    if (this.at < 7) this.put(p, 'flag', ex - 8, ey - 12, wave(t, 1.8) * 5, pop(t, 1.4) * 0.95);
    this.put(p, 'pad', ME_X + 126, -9, 0, pop(t, 0.2) * 1.12);
    this.show(p, this.me, 0.1);
    this.show(p, this.pal, 0.7);
    const roll = clamp((t - this.rolled) / 0.62);
    const done = this.rolled ? ease(roll) : 1;
    this.put(p, 'dice', 306 + 24 * done, -17 - Math.abs(Math.sin(done * Math.PI * 2)) * 46 * (1 - done), 360 * done + 4, pop(t, 1));
    if (this.at >= 0) {
      const u = this.jump;
      const [x1, y1] = ROAD[this.at];
      const [x0, y0] = this.from < 0 ? [ME_X + 126, -12] : ROAD[this.from];
      const land = Math.max(0, Math.sin(clamp((u - 0.82) / 0.18) * Math.PI));
      const cheer = clamp(1 - Math.abs(t - this.win - 0.9) / 0.9);
      const y = lerp(y0, y1, u) - Math.sin(u * Math.PI) * 46 - 10 - Math.abs(Math.sin(t * 7)) * 16 * cheer;
      const k = this.from < 0 ? ease(u * 1.5) : 1;
      p.sprite('monster', lerp(x0, x1, u), y, Math.sin(u * Math.PI) * 12 + wave(t, 0.5) * 9 * cheer, Q * 0.82 * k * (1 + land * 0.16 - Math.sin(u * Math.PI) * 0.06), Q * 0.82 * k * (1 - land * 0.18 + Math.sin(u * Math.PI) * 0.1));
      if (this.at === 7) this.put(p, 'flag', ex + lerp(-8, 30, ease(u)), y - 14, wave(t, 0.5) * 16 * cheer + 8, 0.95); // 도착하면 깃발을 흔듭니다
      burst(p, ex, ey - 78, (t - this.win) / 0.9, 7, 24);
    }
  }
}

// ── 2. 새벽의 세탁실 ─────────────────────────────────────────────────
const BENCH: Partial<Pose> = { hx: 0, hy: -48, tilt: 9, curve: 26, tall: 70, wb: 20, wm: 20, wt: 19, rx: 7, ry: -2, thigh: 46, shin: 40, far: 1.02, ax: 50, ay: -9, bx: 60, by: -9, mx: 48, my: -68, ma: 24, nx: 62, ny: -66, na: 8, head: 6 };
const SCHOOL: Partial<Wear> = { top: 'uniform', sleeve: 'sleeve-uniform', legs: 'slacks' };

const SEAT = 186;
class Laundry extends Scene {
  private me = this.add({ ...ME, ...SCHOOL }, SEAT, 1.2, BENCH);
  private nap = -1;
  private wake = -9;
  private busy = 1;
  constructor() {
    super();
    this.me.hold = (p) => p.sprite('pencil', 9, 4, 24, 0.95);
    this.me.lap = (p) => p.sprite('book', 58, -57, -6, 1.5, 1.35);
    this.play(this.study(), this.write());
  }
  private *write(): Script {
    for (let i = 0; ; i++) {
      if (this.busy) doodle(this.me, 45, -68, 10, i);
      yield 0.13;
    }
  }
  private *study(): Script {
    const { me } = this;
    for (;;) {
      this.busy = 1;
      me.to({ ...BENCH, eye: 1, up: 0, yawn: 0 }, 0.6);
      yield 3.4;
      this.busy = 0;
      me.to({ head: 14, eye: 0.3 }, 1.1);
      yield 1;
      me.to({ head: 2, eye: 0.7 }, 0.45, 0.25);
      yield 0.6;
      me.to({ head: 25, tilt: 15, eye: 0 }, 1.6);
      yield 1.3;
      this.nap = this.t;
      me.to({ head: 29, tilt: 17 }, 1.3);
      yield 1.3;
      me.to({ head: 26, tilt: 15 }, 1.2);
      yield 1.1;
      this.nap = -1; // 세탁기가 덜컹거리는 소리에 깹니다
      this.wake = this.t;
      me.to({ head: -14, tilt: 0, eye: 1, up: 1 }, 0.2, 0.3);
      yield 0.7;
      for (const h of [-6, -18, -6, -16]) {
        me.to({ head: h }, 0.12);
        yield 0.12;
      }
      me.hand = 'hand-open';
      me.to({ mx: 40, my: -112, ma: -70, eye: 0, up: 0, head: -4 }, 0.26);
      yield 0.3;
      for (let i = 0; i < 2; i++) {
        me.to({ mx: 48, my: -106 }, 0.12);
        yield 0.13;
        me.to({ mx: 40, my: -112 }, 0.12);
        yield 0.14;
      }
      me.hand = 'hand-type';
    }
  }
  protected paint(p: Painter) {
    const { t } = this;
    const jolt = 1 + 3 * clamp(1 - Math.abs(t - this.wake) / 0.6);
    this.floor(p);
    const sway = wave(t, 5.2) * 4;
    p.group(410, -418, sway, 1, 1, () => {
      const on = ease(t * 1.6) * (0.92 + 0.08 * Math.sin(t * 31) * Math.sin(t * 3.1));
      p.flat([[-50, 246], [50, 246], [150, 410], [-150, 410]], [1, 0.88, 0.6], 0.1 * on);
      p.flat([[-44, 246], [44, 246], [100, 410], [-100, 410]], [1, 0.88, 0.6], 0.1 * on);
      this.put(p, 'lamp', 0, -4, 0, 1, 1, 1.1);
      p.sprite('glow', 0, 124, 0, 8, 8, { alpha: 0.34 * on, tint: [1, 0.86, 0.56] });
    });
    const shake = wave(t, 0.16) * 0.42 * jolt;
    p.group(410 + shake, -Math.abs(wave(t, 0.21)) * 0.8 * jolt, shake * 0.7, pop(t, 0.1), pop(t, 0.1), () => {
      this.put(p, 'washer', 0, 0);
      const drum = t * 210 + Math.sin(t * 2.1) * 40;
      for (let i = 0; i < 3; i++) this.put(p, 'laundry', 0, -76, drum + i * 0.001, i ? 0 : 0.86);
      this.put(p, 'glass', 0, -76);
    });
    for (let i = 0; i < 4; i++) {
      const u = (t / 3.6 + i / 4) % 1;
      const r = 4 + (i % 3) * 2.4;
      const [x, y] = [350 + i * 18 + Math.sin(u * 7 + i) * 9, -196 - u * 84];
      p.ink(Array.from({ length: 13 }, (_, j): Pt => [x + Math.cos(j * 0.5236) * r, y + Math.sin(j * 0.5236) * r]), 0.9, { alpha: during(u, 0, 1, 0.25), tint: [6, 6, 6], taper: 0 });
    }
    this.put(p, 'basket', 66, -6, 0, pop(t, 0.4) * 1.15);
    this.put(p, 'stool', SEAT, -52, 0, pop(t, 0.15), 1, pop(t, 0.15) * 0.86);
    this.show(p, this.me, 0.2);
    if (this.nap > 0) p.group(SEAT + 54, -232, 0, 1.3, 1.3, () => zzz(p, 0, 0, t - this.nap));
    burst(p, SEAT + 48, -226, (t - this.wake) / 0.6, 5, 13);
  }
}

// ── 3. 워치페이스 ────────────────────────────────────────────────────
const SKY: [Tint, Tint][] = [[[0.6, 0.77, 0.9], [0.66, 0.76, 0.6]], [[0.87, 0.6, 0.44], [0.6, 0.55, 0.44]], [[0.2, 0.22, 0.38], [0.24, 0.34, 0.36]], [[0.68, 0.62, 0.82], [0.5, 0.6, 0.52]]];
const CACTI = [2.1, 4.4, 6, 8.9, 11.3];
const DAY = 14;

class Watch extends Scene {
  private me = this.add(ME, 2, 1.14, { ...SIT, specs: 1 });
  private beats = 0;
  private won = -9;
  constructor() {
    super();
    this.me.type = 1.2;
    this.me.lap = (p) => laptop(p, { ...this.me.rest, glow: 0.8 + 0.2 * Math.sin(this.t * 1.2) });
    this.play(this.code());
  }
  private *code(): Script {
    const { me } = this;
    for (;;) {
      me.type = 1.3;
      me.to({ ...SIT, eye: 1, up: 0, smile: 0 }, 0.6);
      yield 5.6;
      me.type = 0;
      me.to({ up: 1, gx: 1, gy: -0.6, head: -13, tilt: 3 }, 0.5); // 잘 뛰나 올려다보고
      yield 2;
      this.won = this.t;
      me.hand = 'hand-fist';
      me.to({ mx: 70, my: -114, ma: -80, smile: 1, tilt: -3, head: -17 }, 0.3, 0.3);
      yield 0.45;
      for (let i = 0; i < 2; i++) {
        me.to({ my: -98 }, 0.17);
        yield 0.17;
        me.to({ my: -116 }, 0.17, 0.2);
        yield 0.2;
      }
      yield 0.5;
      me.hand = 'hand-type';
    }
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.floor(p, 4, 516);
    const k = pop(t, 0.1);
    p.group(360, -198, wave(t, 6) * 0.7, k * 0.98, k * 0.98, () => {
      this.put(p, 'strap', 0, -2);
      const u = ((t / DAY) % 1) * 4;
      const [a, b] = [SKY[Math.floor(u) % 4], SKY[(Math.floor(u) + 1) % 4]];
      const f = span(u % 1, 0.3, 1);
      const mix = (i: 0 | 1) => a[i].map((v, j) => lerp(v, b[i][j], f)) as unknown as Tint;
      const ring = (from: number, to: number, n = 40): Pt[] => Array.from({ length: n + 1 }, (_, i) => [Math.cos(lerp(from, to, i / n)) * 126, Math.sin(lerp(from, to, i / n)) * 126]);
      p.flat(ring(0, Math.PI * 2), mix(0));
      const night = clamp(1 - Math.abs(((u + 4) % 4) - 2.2) / 0.9);
      [[-60, -70], [-20, -92], [34, -78], [72, -40], [-86, -26], [8, -54]].forEach(([x, y], i) => this.put(p, 'star', x, y, 0, night * (0.5 + 0.2 * wave(t, 1.7, i * 0.3))));
      const orbit = (off: number): Pt => {
        const q = ((t / DAY + off) % 1) * Math.PI * 2;
        return [Math.sin(q) * 84, 36 - Math.cos(q) * 98];
      };
      for (const [name, off, deg] of [['sun', 0.02, t * 14], ['moon', 0.5, -10]] as const) {
        const at = orbit(off);
        if (at[1] < 90) this.put(p, name, ...at, deg);
      }
      const hill = 0.32;
      p.flat(ring(hill, Math.PI - hill), mix(1));
      const run = 118;
      const horizon: Pt[] = Array.from({ length: 24 }, (_, i) => {
        const x = lerp(-119, 119, i / 23);
        return [x, 40 + Math.sin((x + t * run) / 34) * 1.6];
      });
      p.ink(horizon, 1.3, { taper: 0 });
      for (let i = 0; i < 9; i++) {
        const x = 110 - ((t * run + i * 47) % 226);
        const y = 52 + ((i * 29) % 46);
        if (Math.abs(x) < Math.sqrt(118 * 118 - y * y) - 12) p.ink([[x, y], [x + 6 + (i % 3) * 5, y + 0.6]], 0.9, { alpha: 0.75 });
      }
      let jump = 0;
      for (const c of CACTI) {
        const d = ((t - c) % DAY + DAY) % DAY; // 공룡 자리를 지난 뒤 흐른 시간
        const s = d > DAY / 2 ? d - DAY : d;
        const x = -40 - s * run;
        if (Math.abs(x) < 118) this.put(p, 'cactus', x, 42, 0, 0.8 * clamp((116 - Math.abs(x)) / 14));
        if (Math.abs(s) < 0.36) jump = Math.max(jump, 1 - (s / 0.36) ** 2);
      }
      const q = t * 15;
      const air = jump > 0;
      p.group(-34, 32 - jump * 44, air ? lerp(-9, 4, jump) : Math.sin(q) * 2.4, 0.86, 0.86, () => {
        for (const o of [0, Math.PI]) {
          const a = air ? (o ? 0.5 : -0.6) : Math.sin(q + o) * 0.8;
          const x = o ? -2 : -14;
          p.ink([[x, -6], [x + Math.sin(a) * 8 + 2, 4], [x + Math.sin(a) * 15, 11 - Math.max(0, Math.cos(q + o)) * (air ? 0 : 6)], [x + Math.sin(a) * 15 + 7, 11 - Math.max(0, Math.cos(q + o)) * (air ? 0 : 6)]], 3, { taper: 0 });
        }
        this.put(p, 'dino', 0, 0);
      });
      this.put(p, 'watch', 0, 0);
    });
    this.show(p, this.me, 0.2);
    // 두드린 글자가 화면으로 날아갑니다.
    if (this.me.type) {
      for (let i = 0; i < 5; i++) {
        const u = (t / 1.9 + i / 5) % 1;
        const [x, y] = [lerp(150, 238, u) + Math.sin(i * 3) * 5, -126 - Math.sin(u * Math.PI * 0.8) * 44 + i * 4];
        this.put(p, (['bit-0', 'bit-1', 'bit-2', 'bit-3', 'bit-1'] as Name[])[i], x, y, u * 160 + i * 40, 1.15 * during(u, 0, 1, 0.22));
      }
    }
    burst(p, 86, -178, (t - this.won) / 0.7, 5, 13);
  }
}

// ── 4. 축제 ──────────────────────────────────────────────────────────
class Festival extends Scene {
  private me = this.add({ ...ME, top: 'varsity', sleeve: 'sleeve-varsity', patch: 'lion' }, 372, 1.06, { ...STAND, mx: 46, my: -104, ma: -84, nx: 46, ny: -88, na: -84, up: 1, smile: 1 });
  /** 한 번에 한 사람씩 번갈아 다녀갑니다. */
  private crowd = [this.add(friend('head-short', 'sage', { legs: 'slacks' }), -90, 0.92, STAND), this.add(friend('head-bun', 'lav'), -90, 0.88, STAND)];
  private glad = [-9, -9];
  private bounce = 0;
  constructor() {
    super();
    this.me.hand = this.me.farHand = 'hand-fist';
    this.me.hold = (p) => p.sprite('picket', 6, 6, -this.me.v.ma + 8, 2.3);
    this.crowd.forEach((o) => {
      o.hold = (p) => p.sprite('mini-phone', 10, -3, 12, 2);
    });
    this.play(this.shout(), this.visits());
  }
  private *shout(): Script {
    const { me } = this;
    for (;;) {
      for (let i = 0; i < 4; i++) {
        const a = i % 2;
        me.to({ hx: a ? 5 : -5, tilt: a ? 5 : -5, my: -116, ny: -100, head: -10, mx: a ? 52 : 40, nx: a ? 52 : 40 }, 0.42, 0.2);
        this.bounce = 6;
        yield 0.22;
        this.bounce = 0;
        me.to({ my: -98, ny: -82 }, 0.4);
        yield 0.36;
      }
      me.farHand = 'hand-open'; // 이리 오라고 손짓
      me.to({ hx: 0, tilt: 2, mx: 46, my: -104, nx: 58, ny: -128, na: -40, head: -4 }, 0.4);
      yield 0.3;
      for (let i = 0; i < 6; i++) {
        me.to({ na: i % 2 ? -64 : -22, nx: i % 2 ? 52 : 60 }, 0.2);
        yield 0.19;
      }
      me.farHand = 'hand-fist';
      me.to({ nx: 46, ny: -88, na: -84 }, 0.4);
      yield 0.4;
    }
  }
  private *visits(): Script {
    const [home, to] = [-90, 104];
    const read: Partial<Pose> = { ...STAND, mx: 32, my: -101, ma: -30, nx: 8, ny: -75, head: 10, up: 0 };
    yield 0.3;
    for (let i = 0; ; i = 1 - i) {
      const one = this.crowd[i];
      one.to({ ...read, smile: 0 }, 0.1);
      one.face = 1;
      one.pace = 74;
      while (one.x < to) yield 0.03;
      one.pace = 0;
      one.to({ ...read, head: 13 }, 0.4);
      yield 1.1;
      one.to({ head: -14, up: 1, gy: -1, mx: 30, my: -93 }, 0.45); // 화면과 지도를 번갈아 봅니다
      yield 1;
      one.to({ head: 11, up: 0 }, 0.35);
      yield 0.7;
      this.glad[i] = this.t;
      one.to({ up: 1, smile: 1, head: -12, nx: 30, ny: -160, na: -70 }, 0.28, 0.25);
      one.farHand = 'hand-open';
      for (let j = 0; j < 3; j++) {
        for (let u = 0; u < 1; u += 0.09) {
          one.hop = Math.sin(u * Math.PI) * 15;
          yield 0.03;
        }
        one.hop = 0;
        yield 0.06;
      }
      one.farHand = 'hand-type';
      one.to({ ...STAND, mx: 30, my: -89, ma: -20, up: 1, smile: 1 }, 0.4);
      yield 1.2;
      one.face = -1;
      yield 0.25;
      one.pace = 84;
      while (one.x > home) yield 0.03;
      one.pace = 0;
      yield 0.2;
    }
  }
  protected tick(dt: number) {
    this.me.hop += (this.bounce - this.me.hop) * (1 - Math.exp(-dt * 14));
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.floor(p);
    const k = pop(t, 0.1);
    p.group(236, 0, wave(t, 5.6) * 0.9, k, k, () => {
      this.put(p, 'phone', 0, -6);
      const hit = Math.max(0, ...this.glad.map((g) => clamp(1 - (t - g) / 0.8)));
      const up = Math.abs(wave(t, 1.9)) * 9 + hit * 16;
      p.ink([[-6, -206], [-1, -204.6], [4, -206]], 2.2, { alpha: 0.5 });
      this.put(p, 'pin', -1, -207 - up, wave(t, 1.9) * 4, 1.05);
    });
    for (let i = 0; i < 14; i++) {
      const u = (t / 5.5 + ((i * 0.618) % 1)) % 1;
      const x = ((i * 83) % 500) + Math.sin(u * 9 + i) * 14;
      this.put(p, `bit-${i % 4}` as Name, x, lerp(-396, -20, u), u * 520 + i * 60, 0.95 * during(u, 0, 1, 0.12) * ease(t));
    }
    this.show(p, this.me, 0.3);
    this.crowd.forEach((o, i) => {
      this.enter(p, o);
      burst(p, o.x + 8 * o.face, -190, (t - this.glad[i]) / 0.8, 5, 14);
    });
  }
}

// ── 5. 돕는 자리 ─────────────────────────────────────────────────────
const LOOP = 11;
class Study extends Scene {
  private you = this.add(friend('head-long', 'sage'), 4, 1.2, { ...SIT, mx: 78, my: -61, ma: 22, nx: 94, ny: -64, head: 5, tilt: 8 });
  private me = this.add(ME, 516, 1.2, { ...SIT, mx: 80, my: -66, up: 1, specs: 1 }, -1);
  private ask = -9;
  private ah = -9;
  private start = 0.6;
  private note = true;
  constructor() {
    super();
    this.you.hold = (p) => p.sprite('pencil', 9, 4, 24, 0.95);
    this.you.lap = (p) => p.sprite('book', 92, -56, -12, 1.5, 1.35);
    this.me.hand = 'hand-open';
    this.play(this.teach(), this.learn(), this.scribble());
  }
  private *scribble(): Script {
    for (let i = 0; ; i++) {
      if (this.note) doodle(this.you, 76, -62, 9, i);
      yield 0.13;
    }
  }
  private *teach(): Script {
    const { me } = this;
    yield 0.6;
    for (;;) {
      this.start = this.t;
      me.to({ up: 1, gx: 1, gy: -1, head: -20, mx: 86, my: -110, ma: -46, smile: 0, tilt: 5 }, 0.5); // 그림을 짚어 가며
      yield 0.7;
      for (const [x, y] of [[78, -116], [88, -108], [82, -118]]) {
        me.to({ mx: x, my: y, head: -18 - (x % 5) }, 0.42);
        yield 0.55;
      }
      me.to({ mx: 80, my: -70, ma: 4, head: -4, gy: 0, tilt: 8 }, 0.5);
      yield 0.9;
      yield 0.6; // 질문을 듣고 끄덕
      for (const h of [6, -5, 5, -4]) {
        me.to({ head: h }, 0.24);
        yield 0.22;
      }
      for (let i = 0; i < 6; i++) {
        me.to(i % 2 ? { mx: 92, my: -80, ma: -24, tilt: 10 } : { mx: 78, my: -90, ma: -52, tilt: 6 }, 0.34);
        yield 0.34;
      }
      me.to({ mx: 84, my: -106, ma: -46, head: -18, gy: -1 }, 0.4);
      yield 1.1;
      me.to({ smile: 1, head: -8, mx: 70, my: -112, ma: -80 }, 0.3, 0.25);
      yield 1.2;
      me.to({ mx: 80, my: -66, ma: 0, smile: 0.6, head: 0 }, 0.5);
      yield Math.max(0.1, this.start + LOOP - this.t);
    }
  }
  private *learn(): Script {
    const { you } = this;
    yield 0.6;
    for (;;) {
      this.note = false;
      you.to({ up: 1, gx: 1, gy: -1, head: -17 }, 0.45);
      yield 1.3;
      this.note = true;
      you.to({ up: 0, head: 7 }, 0.4);
      yield 1.4;
      this.note = false;
      this.ask = this.t;
      you.hand = 'hand-open';
      you.to({ up: 1, head: -6, gx: 1, gy: 0, mx: 72, my: -116, ma: -74, tilt: 6 }, 0.35, 0.2); // 손을 듭니다
      yield 1.8;
      you.hand = 'hand-type';
      you.to({ mx: 78, my: -61, ma: 22 }, 0.5);
      yield 0.9;
      for (const h of [5, -5, 5]) {
        you.to({ head: h }, 0.26);
        yield 0.26;
      }
      this.note = true;
      you.to({ up: 0, head: 8 }, 0.4);
      yield 1.2;
      this.note = false;
      this.ah = this.t;
      you.hand = 'hand-fist';
      you.to({ up: 1, smile: 1, head: -14, gy: -1, mx: 70, my: -114, ma: -80, hy: SIT.hy - 5 }, 0.22, 0.3);
      yield 0.25;
      you.to({ hy: SIT.hy }, 0.2);
      yield 1.5;
      you.hand = 'hand-type';
      you.to({ mx: 78, my: -61, ma: 22, smile: 0, up: 0, head: 6 }, 0.5);
      yield Math.max(0.1, this.start + LOOP - this.t);
    }
  }
  protected paint(p: Painter) {
    const { t } = this;
    const s = t - this.start;
    this.floor(p);
    for (let i = 0; i < 6; i++) {
      const u = (t / 7.5 + ((i * 0.618) % 1)) % 1;
      this.put(p, i % 2 ? 'leaf' : 'leaf-dry', ((i * 97 + 20) % 510) + Math.sin(u * 8 + i) * 26, lerp(-400, -14, u), Math.sin(u * 8 + i) * 44, 0.82 * during(u, 0, 1, 0.1));
    }
    const k = pop(t, 0.35);
    p.group(258, -240 + wave(t, 4.4) * 3, wave(t, 6) * 0.8, k, k, () => {
      this.put(p, 'board', 0, 0, 0, 1.06);
      const off = 1 - span(s, LOOP - 0.7, LOOP - 0.2);
      const line = (pts: Pt[], a: number, b: number, tint: Tint) => {
        const u = span(s, a, b);
        if (u < 0.02) return;
        const n = Math.max(2, Math.ceil(pts.length * u));
        p.ink(pts.slice(0, n), 2.3, { taper: 0, alpha: off });
        p.ribbon('paper', pts.slice(0, n), 1.35, { tint, alpha: off });
      };
      const node = (name: Name, x: number, y: number, at: number) => this.put(p, name, x, y, 0, pop(s, at, 0.4) * 0.98, off);
      const flat = (x0: number, x1: number, y: number): Pt[] => Array.from({ length: 10 }, (_, i) => [lerp(x0, x1, i / 9), y + Math.sin(i) * 0.4]);
      const bend = (x0: number, y0: number, x1: number, y1: number): Pt[] => Array.from({ length: 14 }, (_, i) => [lerp(x0, x1, i / 13), lerp(y0, y1, ease(i / 13))]);
      line(flat(-62, 66, -62), 0.2, 1.6, TONE.oat);
      line([...bend(-36, -62, -12, -102), ...flat(-10, 22, -102), ...bend(24, -102, 46, -62)], 1.7, 6.6, TONE.sage);
      node('node', -62, -62, 0.3);
      node('node', -36, -62, 0.7);
      node('node-sage', -8, -102, 2.9);
      node('node-sage', 20, -102, 4.6);
      node('node-clay', 6, -62, 5.3);
      node('node-ochre', 47, -62, 6.7);
      const u = span(s, 7.6, 8.1);
      if (u > 0.02) p.ink(([[56, -108], [59, -103.6], [62, -100], [67, -108], [74, -119]] as Pt[]).slice(0, Math.max(2, Math.ceil(5 * u))), 2.8, { taper: 0.2, alpha: off });
      burst(p, 47, -66, (s - 6.8) / 0.7, 5, 15);
    });
    this.show(p, this.you, 0.1);
    this.show(p, this.me, 0.2);
    const puff = (a: number, b: number) => pop(a, 0, 0.35) * (1 - span(a, b - 0.25, b));
    this.put(p, 'bubble-ask', 104, -176 + wave(t, 1.6) * 2, 4, puff(t - this.ask, 2.1) * 1.05);
    this.put(p, 'bubble-ah', 104, -176 + wave(t, 1.6) * 2, 4, puff(t - this.ah, 1.9) * 1.1);
  }
}

// ── 6. 같이 만드는 일 ─────────────────────────────────────────────────
/** 넷을 맞추면 웃는 얼굴이 되는 조각그림. 저마다 한 조각씩 들고 와 빈자리에 끼웁니다. */
const TILE = 84;
const SLOT: Pt[] = [[260 - TILE / 2, -TILE * 1.5], [260 + TILE / 2, -TILE * 1.5], [260 - TILE / 2, -TILE / 2], [260 + TILE / 2, -TILE / 2]];
const LIFT: Partial<Pose> = { ...STAND, mx: -8, my: -198, ma: -88, mk: -1, nx: 34, ny: -198, na: -88, arm: 1.2, head: -6 };
/** 걸음을 미리 떼어 두어, 앞사람이 끼우고 나면 바로 다음 사람이 도착합니다. */
const PACE = 95;
const FROM = { me: -80, low: 392 + PACE * 4.4, high: 390 + PACE * 6.7 };
const PUSH: Partial<Pose> = { ...STAND, tilt: 17, curve: 12, mx: 50, my: -54, ma: -8, nx: 50, ny: -76, na: -12, head: 2 };
class Together extends Scene {
  private me = this.add(ME, FROM.me, 0.9, LIFT);
  private low = this.add(friend('head-short', 'sage', { legs: 'slacks' }), FROM.low, 0.86, PUSH, -1);
  private high = this.add(friend('head-curl', 'blue'), FROM.high, 0.86, LIFT, -1);
  private crew = [this.me, this.high, null, this.low]; // 조각마다 들고 오는 사람
  private at = SLOT.map(([x, y]) => ({ x, y }));
  private set = [-9, -9, 0, -9]; // 끼운 때. 음수면 아직 들고 있습니다
  private whole = -9;
  private round = 0; // 새로 시작한 때
  private away = -9;
  constructor() {
    super();
    for (const o of [this.me, this.high, this.low]) {
      o.load = 1;
      o.hand = o.farHand = 'hand-open';
    }
    this.play(this.build());
  }
  /** 걸어와 멈춥니다. */
  private *come(o: Person, to: number): Script {
    o.pace = PACE;
    while ((to - o.x) * o.face > 0) yield 0.02;
    o.pace = 0;
    yield 0.25;
  }
  /** 머리 위로 들고 온 조각을 내려 끼웁니다. */
  private *fit(o: Person, i: number): Script {
    o.to({ ...STAND, tilt: 7, mx: 50, my: SLOT[i][1] / o.k + 14, ma: -10, mk: 1, nx: 50, ny: SLOT[i][1] / o.k - 12, na: -14, arm: 1.1, head: -8 }, 0.75, 0.08);
    yield 0.8;
    this.set[i] = this.t;
    o.to({ tilt: 11 }, 0.14);
    yield 0.16;
    o.to({ tilt: 2, smile: 1 }, 0.4);
    yield 0.3;
    o.to({ ...STAND, mx: 22, my: -92, ma: -30, nx: 30, ny: -90, na: -30, head: -12, smile: 1 }, 0.5);
    yield 0.3;
  }
  private *build(): Script {
    const { me, low, high } = this;
    yield 0.5;
    for (;;) {
      low.pace = high.pace = PACE;
      yield* this.come(me, 130);
      yield* this.fit(me, 0);
      yield* this.come(low, 392);
      this.set[3] = this.t;
      low.to({ tilt: 22 }, 0.12);
      me.to({ head: 6 }, 0.4);
      yield 0.2;
      low.load = 0;
      low.to({ ...STAND, smile: 1, head: -6 }, 0.45);
      yield 0.3;
      low.face = 1; // 뒤에 오는 사람에게 자리를 내줍니다
      yield 0.2;
      yield* this.come(low, 466);
      low.face = -1;
      me.to({ head: -12 }, 0.4);
      yield* this.come(high, 390);
      yield* this.fit(high, 1);
      this.whole = this.t;
      const all = [me, high, low];
      all.forEach((o, i) => o.to({ ...STAND, smile: 1, head: -14, mx: 36, my: -160, ma: -64, nx: 4, ny: -166, na: -104 }, 0.3 + i * 0.05, 0.25));
      for (let j = 0; j < 4; j++)
        for (let u = 0; u < 1; u += 0.07) {
          all.forEach((o, i) => (o.hop = Math.max(0, Math.sin((u + i * 0.1) * Math.PI)) * 17));
          yield 0.032;
        }
      all.forEach((o) => {
        o.hop = 0;
        o.load = 0;
        o.to({ ...STAND, smile: 1, head: -10 }, 0.5);
      });
      yield 2.6;
      // 다음 조각을 가지러 갑니다.
      me.face = -1;
      high.face = low.face = 1;
      yield 0.3;
      me.pace = 84;
      high.pace = low.pace = 92;
      yield 0.9;
      this.away = this.t;
      while (me.x > -80 || high.x < 640) yield 0.05;
      all.forEach((o) => {
        o.pace = 0;
        o.load = 1;
        o.face *= -1;
        o.to({ ...(o === low ? PUSH : LIFT), smile: 0 }, 0.2);
      });
      yield 0.5;
      this.set = [-9, -9, this.t, -9];
      this.round = this.t;
      this.away = -9;
      [me.x, high.x, low.x] = [FROM.me, FROM.high, FROM.low];
      yield 0.6;
    }
  }
  protected tick(dt: number) {
    this.crew.forEach((o, i) => {
      const at = this.at[i];
      let goal = { x: SLOT[i][0], y: SLOT[i][1] };
      if (o && this.set[i] < 0) {
        // 들고 있는 동안에는 두 손 사이에서 조각의 자리를 구합니다. 손이 높으면 머리 위에, 낮으면 앞에 둡니다.
        const { mx, my, nx, ny } = o.v;
        const up = ease((-(my + ny) / 2 - 150) / 42);
        goal = { x: o.x + (((mx + nx) / 2) * o.k + (1 - up) * (TILE / 2 + 7)) * o.turned, y: ((my + ny) / 2) * o.k - up * (TILE / 2 + 4) };
        if (o === this.low) goal.y = -TILE / 2;
        [at.x, at.y] = [goal.x, goal.y];
        return;
      }
      const f = 1 - Math.exp(-dt * 20);
      at.x += (goal.x - at.x) * f;
      at.y += (goal.y - at.y) * f;
    });
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.floor(p);
    this.stars(p, [92, -330], [430, -346], [40, -250], [486, -262], [186, -372], [340, -376]);
    this.enter(p, this.low);
    const joy = clamp(1 - Math.abs(t - this.whole - 0.75) / 0.85);
    const beat = this.whole > 0 ? Math.abs(Math.sin((t - this.whole) * 4.4)) * joy : 0;
    const gone = this.away > 0 ? 1 - ease((t - this.away) / 0.5) : 1;
    p.group(260, 0, wave(t, 0.7) * 2.4 * joy, gone * (1 + beat * 0.03), gone * (1 - beat * 0.05), () => {
      p.group(-260, -beat * 9, 0, 1, 1, () => {
        for (const i of [2, 3, 0, 1]) {
          const { x, y } = this.at[i];
          const press = clamp(1 - Math.abs(t - this.set[i] - 0.1) / 0.14) * (this.set[i] > 0 ? 1 : 0);
          const edge = this.crew[i] ? ease((x + 66) / 46) * ease((586 - x) / 46) : pop(t, this.round + 0.2);
          this.put(p, `piece-${i}` as Name, x, y, 0, edge * (1 + press * 0.05), 1, edge * (1 - press * 0.05));
        }
      });
    });
    this.enter(p, this.high);
    this.enter(p, this.me);
    this.set.forEach((at, i) => i !== 2 && burst(p, 260, i === 3 ? -40 : -TILE * 2 + 6, (t - at) / 0.6, 5, 14));
    const u = (t - this.whole) / 1.1;
    if (this.whole > 0 && u < 1)
      for (let i = 0; i < 12; i++) {
        const a = i * 30 * DEG;
        const [r0, r1] = [lerp(112, 138, ease(u * 1.5)), lerp(118, 166, ease(u * 1.8))];
        if (Math.sin(a) < -0.3) p.ink([[260 + Math.cos(a) * r0, -84 + Math.sin(a) * r0], [260 + Math.cos(a) * r1, -84 + Math.sin(a) * r1]], 1.6, { alpha: 1 - ease((u - 0.5) * 2), tint: [8, 7.4, 6] });
      }
  }
}

// ── 7. 만든 뒤에도 들여다보는 일 ──────────────────────────────────────
const TOP = -186;
const WOOD: Tint = [0.62, 0.42, 0.32];
class Bridge extends Scene {
  private me = this.add(ME, 268, 0.8, { ...STAND, specs: 1 });
  private user = this.add(friend('head-bob', 'clay'), -30, 0.42, STAND);
  private plank = { x: 330, y: -8, deg: 0 };
  private held = 0;
  private laid = 0;
  private ask = -9;
  private got = -9;
  private lens = 1;
  constructor() {
    super();
    this.me.hold = (p) => {
      if (this.lens > 0.5) p.sprite('lens', 8, 0, 108, 1.7); // 손잡이를 쥐고 알을 얼굴 앞에 세웁니다
    };
    this.cat = new Cat();
    this.cat.x = 74;
    this.cat.k = 0.82;
    this.play(this.build(), this.walk(), this.pet());
  }
  private *pet(): Script {
    const cat = this.cat!;
    for (;;) {
      cat.to('sit', 0.6);
      yield 3;
      cat.to({ ha: -14, hy: -3 }, 0.5);
      yield 2.4;
      cat.to({ ax: 12, ay: -21, ha: 10, eye: 0, happy: 1 }, 0.5);
      yield 0.4;
      cat.lick = 1;
      yield 2.4;
      cat.lick = 0;
      cat.to('loaf', 0.7);
      yield 3;
    }
  }
  private *walk(): Script {
    const one = this.user;
    const home = one.x;
    yield 0.8;
    for (;;) {
      one.pace = 42;
      one.to({ ...STAND, smile: 0 }, 0.3);
      while (one.x < 222) yield 0.03;
      if (this.laid < 0.98) {
        one.pace = 0;
        one.to({ head: 16, tilt: 9, up: 1, gy: 1 }, 0.4);
        this.ask = this.t;
        while (this.laid < 0.98) yield 0.05;
        yield 0.35;
        one.to({ head: -4, tilt: 2, gy: 0, smile: 1 }, 0.3);
      }
      one.pace = 50;
      while (one.x < 446) yield 0.03;
      one.pace = 0;
      this.got = this.t;
      one.to({ mx: 32, my: -156, nx: 6, ny: -164, head: -14, smile: 1 }, 0.28, 0.25);
      one.hand = one.farHand = 'hand-open';
      for (let j = 0; j < 4; j++) {
        for (let u = 0; u < 1; u += 0.1) {
          one.hop = Math.sin(u * Math.PI) * 26;
          yield 0.03;
        }
        one.hop = 0;
        yield 0.1;
      }
      one.hand = one.farHand = 'hand-type';
      one.to(STAND, 0.3);
      one.pace = 60;
      while (one.x < 580) yield 0.05;
      one.pace = 0;
      while (this.laid > 0.02) yield 0.1;
      one.x = home;
    }
  }
  private *build(): Script {
    const { me } = this;
    for (;;) {
      // 돋보기를 들고 어디서 멈추는지 지켜봅니다.
      this.lens = 1;
      me.face = -1;
      me.to({ ...STAND, mx: 40, my: -126, ma: -92, mk: 1, nx: 6, ny: -75, head: -21, up: 1, gx: 1, gy: -1, tilt: -3 }, 0.6);
      yield 1.8;
      for (let i = 0; i < 4 || this.t - this.ask > 60 || this.ask < 0; i++) {
        me.to({ mx: i % 2 ? 38 : 45, my: i % 2 ? -124 : -131, head: i % 2 ? -18 : -25 }, 0.6);
        yield 0.6;
      }
      while (this.t - this.ask > 6) yield 0.1;
      yield 1.1;
      this.lens = 0;
      me.to({ mx: 22, my: -130, ma: -50, head: 4, gx: 0.5, gy: 0 }, 0.45); // 턱을 짚고 생각하다
      yield 1.3;
      me.to({ head: -10, mx: 26, my: -96 }, 0.25);
      yield 0.3;
      me.face = 1;
      yield 0.2;
      me.hand = me.farHand = 'hand-fist';
      me.to({ hy: -42, tilt: 52, curve: 30, mx: 66, my: -14, ma: 40, nx: 92, ny: -14, na: 40, head: 2, ax: -10, bx: 14 }, 0.55); // 널빤지를 집어
      yield 0.6;
      this.held = 1;
      me.to({ ...STAND, hy: -74, tilt: 8, mx: 24, my: -94, ma: -40, nx: 52, ny: -94, na: -40, head: -6 }, 0.6);
      yield 0.55;
      me.to({ ...STAND, mx: -14, my: -212, ma: -88, mk: -1, nx: 40, ny: -212, na: -88, head: -22, gy: -1, arm: 1.3 }, 0.7, 0.1); // 빈자리에 받쳐 줍니다
      yield 0.8;
      this.laid = 1;
      const from = this.got;
      me.to({ smile: 1 }, 0.4);
      for (let i = 0; this.got === from; i++) {
        me.to({ hy: i % 2 ? -78 : -80, head: i % 2 ? -26 : -19 }, 0.5);
        yield 0.5;
      }
      yield 2.6;
      this.laid = 0;
      this.ask = -9;
      me.to({ ...STAND, mx: 24, my: -94, ma: -40, mk: 1, nx: 52, ny: -94, na: -40, arm: 1 }, 0.6);
      yield 0.5;
      me.to({ hy: -42, tilt: 52, curve: 30, mx: 66, my: -14, ma: 40, nx: 92, ny: -14, na: 40 }, 0.5);
      yield 0.5;
      this.held = 0;
      me.hand = me.farHand = 'hand-type';
    }
  }
  protected tick(dt: number) {
    const { me, plank } = this;
    const k = me.k;
    const [ax, ay, bx, by] = [me.v.mx, me.v.my, me.v.nx, me.v.ny].map((v) => v * k);
    const goal = this.laid ? { x: 290, y: TOP + 7 } : this.held ? { x: me.x + ((ax + bx) / 2) * me.turned, y: (ay + by) / 2 - 12 } : { x: 336, y: -9 };
    const f = 1 - Math.exp(-dt * (this.held ? 22 : 9));
    plank.x += (goal.x - plank.x) * f;
    plank.y += (goal.y - plank.y) * f;
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.floor(p);
    this.stars(p, [96, -350], [330, -366], [214, -318]);
    // 널빤지를 이어 만든 다리. 가운데 한 장이 비어 있습니다.
    const post = (x: number, i: number) => {
      const up = pop(t, 0.1 + i * 0.09);
      if (!up) return;
      const pts: Pt[] = [[x, 0], [x + 1, (TOP + 8) * 0.5 * up], [x, (TOP + 8) * up]];
      p.ribbon('edge', pts, 4.6, { grow: 1.4 });
      p.ribbon('paper', pts, 4.6, { tint: WOOD });
    };
    [35, 137, 239, 341, 443].forEach(post);
    [[35, 137], [341, 443]].forEach(([a, b]) => p.ink([[a + 5, TOP + 50], [(a + b) / 2, TOP + 72], [b - 5, TOP + 94]], 2, { alpha: ease(t - 0.6), tint: [4, 2.6, 2] }));
    [-16, 86, 188, 392, 494].forEach((x, i) => this.put(p, 'plank', x, TOP + 7 - 50 * (1 - ease((t - 0.3 - i * 0.1) * 3)), 0, 0.76 * ease((t - 0.3 - i * 0.1) * 3)));
    const lift = clamp(1 - (t - this.got) / 0.7);
    this.put(p, 'doc', 488, TOP - 34 - lift * 12 + wave(t, 3) * 3, wave(t, 4) * 5, pop(t, 0.9) * 1.25);
    this.put(p, 'plank', this.plank.x, this.plank.y, 0, pop(t, 0.7) * 0.76);
    p.group(0, TOP, 0, 1, 1, () => this.enter(p, this.user));
    this.show(p, this.me, 0.4);
    if (this.cat) this.cat.draw(p);
    const a = t - this.ask;
    this.put(p, 'bubble-ask', 232, TOP - 78, 4, pop(a, 0.2, 0.35) * (1 - span(a, 4.6, 5)) * 0.95);
    burst(p, 440, TOP - 92, (t - this.got) / 0.8, 5, 13);
  }
}

export const SCENES: (() => Show)[] = [() => new Game(), () => new Laundry(), () => new Watch(), () => new Festival(), () => new Study(), () => new Together(), () => new Bridge()];
