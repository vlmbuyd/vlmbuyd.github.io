/**
 * 이야기 여덟 장의 장면. 저마다 그 이야기에서 벌어진 일을 10초 남짓한 토막극으로 되풀이합니다.
 * 좌표는 520 x 420 그림이고, 바닥(y = 402)을 0으로 삼아 위쪽이 음수입니다. 물건은 여기 크기에 맞춰 2.2배로 찍습니다.
 */
import { Cat } from './cat';
import { DEG, Player, clamp, during, ease, lerp, span, type Name, type Painter, type Pt, type Script, type Tint } from './painter';
import { Person, SIT, STAND, laptop, spark, zzz, type Pose, type Wear } from './person';
import type { Show } from './run';

export const VIEW = { w: 520, h: 420, ground: 402 };
const Q = 2.2;
const TONE: Record<'clay' | 'sage' | 'blue' | 'lav' | 'ochre' | 'sky' | 'oat' | 'ash' | 'navy' | 'moss' | 'brick', Tint> = { ash: [0.72, 0.73, 0.76], navy: [0.42, 0.5, 0.72], moss: [0.55, 0.62, 0.45], brick: [0.86, 0.5, 0.42], clay: [0.83, 0.62, 0.5], sage: [0.67, 0.78, 0.65], blue: [0.6, 0.69, 0.95], lav: [0.75, 0.69, 0.88], ochre: [0.9, 0.75, 0.5], sky: [0.65, 0.8, 0.92], oat: [0.92, 0.87, 0.78] };
export const ME: Wear = { head: 'head', scarf: true };
export const friend = (head: Name, tone: keyof typeof TONE, more: Partial<Wear> = {}): Wear => ({ head, top: 'cloth', sleeve: 'sleeve-cloth', tint: TONE[tone], ...more });

const suit = (top: 'hood' | 'check' | 'padding' | 'denim' | 'cloth', tone: keyof typeof TONE, more: Partial<Wear> = {}): Wear => ({ head: 'head', top, sleeve: `sleeve-${top}`, tint: TONE[tone], ...more });
/** 장면마다 갈아입는 옷. 표지의 검은 스웨터(ME)는 지금의 나에게만 입힙니다. */
export const OUTFIT = {
  kid: { head: 'head', top: 'stripe', sleeve: 'sleeve-stripe', legs: 'skin', big: 1.02 },
  school: { ...ME, top: 'uniform', sleeve: 'sleeve-uniform', legs: 'slacks' },
  /** 새벽 세탁실에서도 교복 차림입니다. 목도리를 풀어 깃과 넥타이가 보입니다. */
  dorm: { head: 'head', top: 'uniform', sleeve: 'sleeve-uniform', legs: 'slacks', neck: 'collar', tie: true, inner: [1, 1, 1] },
  nights: [suit('hood', 'sage', { neck: 'hoodie' }), suit('cloth', 'lav', { legs: 'slacks' }), suit('check', 'ochre', { neck: 'collar' }), suit('hood', 'brick', { neck: 'hoodie' })],
  varsity: { ...ME, top: 'varsity', sleeve: 'sleeve-varsity', patch: 'lion' },
  learner: suit('check', 'brick', { neck: 'collar', inner: [1, 1, 1] }),
  leader: suit('denim', 'blue', { neck: 'hoodie', inner: TONE.oat }),
  commute: suit('padding', 'navy', { scarf: true, bag: [0.9, 1, 1.05] }),
  script: { head: 'head', top: 'cloth', sleeve: 'sleeve-cloth', legs: 'slacks', neck: 'collar' },
  speaker: suit('cloth', 'sky', { neck: 'collar', inner: [1, 1, 1] }),
  puzzle: suit('hood', 'ochre', { neck: 'hoodie' }),
  roof: suit('denim', 'navy', { scarf: true }),
  /** 사용자와 마주 앉은 자리 */
  beside: suit('check', 'sage', { neck: 'collar', inner: [1, 1, 1] }),
  now: ME,
} satisfies Record<string, Wear | Wear[]>;

/** 톡 튀어나오며 자리에 섭니다. */
export const pop = (t: number, at = 0, sec = 0.55) => {
  const u = clamp((t - at) / sec) - 1;
  return t <= at ? 0 : 1 + 2.4 * u ** 3 + 1.4 * u ** 2;
};
export const wave = (t: number, sec: number, off = 0) => Math.sin((t / sec + off) * Math.PI * 2);

/** 어두운 배경 위에서 보이도록 밝게 뻗는 선 */
export const LIGHT: Tint = [9, 8.2, 6.4];
export const burst = (p: Painter, x: number, y: number, u: number, n = 5, r = 9, tint: Tint = LIGHT) => spark(p, x, y, u, n, r, { tint, w: 1.3 });

/** path 가 있으면 누르는 대신 그 길을 따라 문지르거나 긋는 자리입니다. above 는 아래에 얼굴이 있어 안내 글을 위에 둘 때 켭니다. */
export type Target = { x: number; y: number; r: number; path?: Pt[]; above?: boolean };

export abstract class Scene implements Show {
  t = 0;
  /** 웹툰 칸에서는 바닥과 별을 무대 그림이 대신합니다. */
  bare = false;
  /** 이야기 칸이 흘러간 정도(0에서 1). 몇몇 장면은 이 값을 따라 움직입니다. */
  u = 0;
  /** 독자가 칸을 누를 때. 자리를 모르면(키보드) 비워 둡니다. */
  tap?(x?: number, y?: number): void;
  /** 글이 그림 위에 얹힐 때, 이 자리부터 오른쪽은 비워 둡니다. */
  clear = Infinity;
  /** 손끝(누른 채, 마우스는 누르지 않아도)이 칸 위를 지나갈 때. dx, dy 는 움직인 만큼이고, 무언가 바뀌었으면 true 를 돌려줍니다. */
  rub?(x: number, y: number, dx: number, dy: number, pressed: boolean): boolean;
  /** 장면 소리의 크기(0에서 1) */
  air?(): number;
  /** 독자가 이 칸에서 할 일을 다 마쳤는지 */
  done?(): boolean;
  /** 지금 누르면 이야기가 움직이는 자리 */
  target?(): Target | null;
  /** 무대 그림의 뒤와 앞, 인물의 앞에 까는 빛 */
  under?(c: CanvasRenderingContext2D): void;
  light?(c: CanvasRenderingContext2D): void;
  over?(c: CanvasRenderingContext2D): void;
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
  draw(p: Painter, ground = VIEW.ground) {
    p.group(0, ground, 0, 1, 1, () => this.paint(p));
  }
  protected put(p: Painter, name: Name, x: number, y: number, deg = 0, k = 1, alpha = 1, ky = k) {
    if (k > 0.01) p.sprite(name, x, y, deg, Q * k, Q * ky, { alpha });
  }
  protected floor(p: Painter, from = 4, to = 516) {
    if (this.bare) return;
    const on = ease(this.t * 1.4);
    const line = (a: number, b: number, y: number, w: number) => p.ink(Array.from({ length: 30 }, (_, i): Pt => [lerp(a, a + (b - a) * on, i / 29), y + Math.sin(i * 0.9 + a) * 0.7]), w, { taper: 0.6 });
    line(from, to, 0, 1.5);
    line(lerp(from, to, 0.2), lerp(from, to, 0.62), 6.5, 1);
  }
  protected stars(p: Painter, ...all: Pt[]) {
    if (this.bare) return;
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

export const doodle = (one: Person, x: number, y: number, wide: number, i: number) => one.to({ mx: x + Math.abs(((i * 0.37) % 2) - 1) * wide, my: y - (i % 2) * 1.6 }, 0.13);

// ── 1. 연습장에 그린 게임 ─────────────────────────────────────────────
/** 엎드려 무릎을 굽혔을 때의 발. 무릎은 바닥에 있고, 발바닥이 하늘을 보고, 발끝은 뒤로 넘어갑니다. */
const KNEE: Pt = [-31, -8];
export const heel = (deg: number) => ({ x: KNEE[0] + Math.sin(deg * DEG) * 30, y: KNEE[1] - Math.cos(deg * DEG) * 30, a: deg - 142 });
const [HEEL_A, HEEL_B] = [heel(-8), heel(24)];
export const KID: Partial<Pose> = { hx: 0, hy: -13, tilt: 74, curve: -46, tall: 54, hem: 8, wb: 12.5, wm: 12.6, wt: 12, rx: 1, ry: 2.6, thigh: 32.5, shin: 30, far: 1, ax: HEEL_A.x, ay: HEEL_A.y, aa: HEEL_A.a, ak: 1, bx: HEEL_B.x, by: HEEL_B.y, ba: HEEL_B.a, bk: 1, mx: 74, my: -9, ma: 30, nx: 64, ny: -6, na: 10, nk: -1, arm: 0.78, head: -10, over: 1 };
const ROAD: [number, number, number][] = [[268, -78, -6], [318, -96, -22], [366, -122, -32], [408, -162, -52], [428, -212, -80], [414, -262, -120], [372, -294, -158], [320, -304, -184]];
const FLOOR: Partial<Pose> = { ...SIT, mx: 74, my: -46, ma: 20, nx: 78, ny: -48, eye: 1, up: 1 };

const ME_X = 98;
export class Game extends Scene {
  private me = this.add(OUTFIT.kid, ME_X, 1.42, KID);
  private pal = this.add(friend('head-short', 'sage', { big: 1.12 }), 492, 0.86, FLOOR, -1);
  private at = -1; // 괴물이 선 칸
  private from = 0;
  private jump = 0;
  private rolled = 0;
  private win = -9;
  private asked = false; // 독자가 주사위를 눌렀는지
  private waiting = false;
  /** play 면 독자가 주사위를 굴립니다. 한참 누르지 않으면 스스로 굴러갑니다. */
  constructor(private play_ = false) {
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
        if (this.play_) {
          this.waiting = true;
          for (let s = 0; s < 6 && !this.asked; s += 0.04) yield 0.04;
          this.waiting = this.asked = false;
        }
        this.rolled = this.t;
        yield 0.62;
        const n = this.play_ ? (this.at ? 3 : 4) : this.at === 0 || this.at === 4 ? 1 : 2; // 독자는 두 번만 굴려도 끝까지 갑니다
        for (let i = 0; i < n; i++) {
          this.from = this.at++;
          this.jump = 0;
          yield 0.44;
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
  tap = () => {
    this.asked = this.waiting;
  };
  done = () => this.win > 0;
  target = () => (this.play_ && this.waiting ? { x: 331, y: -17, r: 30 } : null);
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
      burst(p, ex, ey - 78, (t - this.win) / 0.9, 7, 24, this.play_ ? [1, 1, 1] : LIGHT);
    }
  }
}

// ── 2. 새벽의 세탁실 ─────────────────────────────────────────────────
export const BENCH: Partial<Pose> = { hx: 0, hy: -48, tilt: 9, curve: 26, tall: 70, wb: 20, wm: 20, wt: 19, rx: 7, ry: -2, thigh: 46, shin: 40, far: 1.02, ax: 50, ay: -9, bx: 60, by: -9, mx: 48, my: -68, ma: 24, nx: 62, ny: -66, na: 8, head: 6 };

const SEAT = 186;
export class Laundry extends Scene {
  private me = this.add(OUTFIT.dorm, SEAT, 1.2, BENCH);
  private nap = -1;
  private nod = false; // 꾸벅거리기 시작했는지
  private wake = -9;
  private busy = 1;
  constructor() {
    super();
    this.me.hold = (p) => p.sprite('pencil', 9, 4, 24, 0.95);
    this.me.lap = (p) => p.sprite('book', 60, -58, -9, 2, 2.05);
    this.play(this.study(), this.write());
  }
  /** 세탁기를 두드리면 덜컹거리고, 졸던 내가 화들짝 깹니다. */
  tap = () => {
    this.wake = this.t;
    this.nap = -1;
    this.nod = false;
    this.me.to({ head: -14, tilt: 0, eye: 1, up: 1 }, 0.2, 0.3);
  };
  target = () => (this.nod ? { x: 410, y: -76, r: 58 } : null);
  private *write(): Script {
    for (let i = 0; ; i++) {
      if (this.busy) doodle(this.me, 45, -68, 10, i);
      yield 0.13;
    }
  }
  /** 졸음에 빠져듭니다. 세탁기를 두드리면 그 자리에서 깹니다. */
  private *doze(): Script {
    const { me } = this;
    const steps: [Partial<Pose>, number, number][] = [[{ head: 14, eye: 0.3 }, 1.1, 1], [{ head: 2, eye: 0.7 }, 0.45, 0.6], [{ head: 25, tilt: 15, eye: 0 }, 1.6, 1.3], [{ head: 29, tilt: 17 }, 1.3, 1.6], [{ head: 26, tilt: 15 }, 1.2, 1.5]];
    this.nod = true;
    for (const [i, [pose, secs, wait]] of steps.entries()) {
      if (i === 3) this.nap = this.t;
      me.to(pose, secs);
      for (let s = 0; s < wait; s += 0.05) {
        if (!this.nod) return;
        yield 0.05;
      }
    }
  }
  private *study(): Script {
    const { me } = this;
    for (;;) {
      this.busy = 1;
      me.to({ ...BENCH, eye: 1, up: 0, yawn: 0 }, 0.6);
      yield 2.6;
      this.busy = 0;
      yield* this.doze();
      if (this.nod) this.wake = this.t; // 두드리지 않으면 세탁기가 덜컹거리는 소리에 깹니다
      this.nap = -1;
      this.nod = false;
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
    this.put(p, 'stool', SEAT - 1, -38.5, 0, pop(t, 0.15), 1, pop(t, 0.15) * 0.65);
    this.show(p, this.me, 0.2);
    if (this.nap > 0) p.group(SEAT + 54, -232, 0, 1.3, 1.3, () => zzz(p, 0, 0, t - this.nap));
    burst(p, SEAT + 48, -226, (t - this.wake) / 0.6, 5, 13);
  }
}

// ── 3. 워치페이스 ────────────────────────────────────────────────────
const SKY: [Tint, Tint][] = [[[0.6, 0.77, 0.9], [0.66, 0.76, 0.6]], [[0.87, 0.6, 0.44], [0.6, 0.55, 0.44]], [[0.2, 0.22, 0.38], [0.24, 0.34, 0.36]], [[0.68, 0.62, 0.82], [0.5, 0.6, 0.52]]];
const CACTI = [2.1, 4.4, 6, 8.9, 11.3];
const DAY = 14;

export class Watch extends Scene {
  private me = this.add(ME, 2, 1.14, { ...SIT });
  private beats = 0;
  private won = -9;
  constructor() {
    super();
    this.me.type = 1.2;
    this.me.lap = (p) => laptop(p, { ...this.me.rest, glow: 0.8 + 0.2 * Math.sin(this.t * 1.2) });
    this.play(this.code());
  }
  private leapt = -9;
  tap = () => {
    if (this.t - this.leapt > 0.6) this.leapt = this.t;
  };
  target = () => (this.leapt < 0 ? { x: 322, y: -178, r: 46 } : null);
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
      jump = Math.max(jump, 1 - ((t - this.leapt - 0.36) / 0.36) ** 2);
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
    if (this.bare) return; // 웹툰에서는 시계만 크게 보입니다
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

/** 두 손으로 종이를 들고 내려다보는 자세 */
export const READ: Partial<Pose> = { ...STAND, mx: 30, my: -104, ma: -84, mk: 1, nx: 38, ny: -106, na: -84, head: 22, up: 0, eye: 0.8, smile: 0 };

// ── 7. 같이 만드는 일 ─────────────────────────────────────────────────
/** 넷을 맞추면 웃는 얼굴이 되는 조각그림. 저마다 한 조각씩 들고 와 빈자리에 끼웁니다. */
const TILE = 84;
const SLOT: Pt[] = [[260 - TILE / 2, -TILE * 1.5], [260 + TILE / 2, -TILE * 1.5], [260 - TILE / 2, -TILE / 2], [260 + TILE / 2, -TILE / 2]];
export const LIFT: Partial<Pose> = { ...STAND, mx: -8, my: -198, ma: -88, mk: -1, nx: 34, ny: -198, na: -88, arm: 1.2, head: -6 };
/** 걸음을 미리 떼어 두어, 앞사람이 끼우고 나면 바로 다음 사람이 도착합니다. */
const PACE = 95;
const FROM = { me: -80, low: 392 + PACE * 4.4, high: 390 + PACE * 6.7 };
const PUSH: Partial<Pose> = { ...STAND, tilt: 17, curve: 12, mx: 50, my: -54, ma: -8, nx: 50, ny: -76, na: -12, head: 2 };
export class Together extends Scene {
  private me = this.add(OUTFIT.puzzle, FROM.me, 0.9, LIFT);
  private low = this.add(friend('head-short', 'sage', { legs: 'slacks' }), FROM.low, 0.86, PUSH, -1);
  private high = this.add(friend('head-curl', 'blue'), FROM.high, 0.86, LIFT, -1);
  private crew = [this.me, this.high, null, this.low]; // 조각마다 들고 오는 사람
  private at = SLOT.map(([x, y]) => ({ x, y }));
  private set = [-9, -9, 0, -9]; // 끼운 때. 음수면 아직 들고 있습니다
  private whole = -9;
  private round = 0; // 새로 시작한 때
  private away = -9;
  private asked = false;
  private turn = 0; // 몇 번째 사람까지 차례가 왔는지
  private slot = -1; // 독자가 누르기를 기다리는 자리
  /** play 면 독자가 조각을 끼웁니다. 한참 누르지 않으면 스스로 끼워집니다. */
  constructor(private play_ = false) {
    super();
    for (const o of [this.me, this.high, this.low]) {
      o.load = 1;
      o.hand = o.farHand = 'hand-open';
    }
    this.play(this.build());
  }
  /** 조각을 다 맞췄는지 */
  done = () => this.whole > 0;
  /** 맞춘 조각의 수 */
  get placed() {
    return this.away > 0 ? 0 : this.set.filter((s, i) => i !== 2 && s > 0).length;
  }
  tap = () => {
    this.asked = this.slot >= 0;
  };
  target = () => (this.slot >= 0 ? { x: SLOT[this.slot][0], y: SLOT[this.slot][1], r: 40 } : null);
  private *wait(i: number): Script {
    if (!this.play_) return;
    this.slot = i;
    for (let s = 0; s < 3.4 && !this.asked; s += 0.04) yield 0.04;
    this.slot = -1;
    this.asked = false;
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
      this.turn = 0;
      yield* this.come(me, 130);
      yield* this.wait(0);
      yield* this.fit(me, 0);
      this.turn = 1;
      yield* this.come(low, this.play_ ? 416 : 392);
      if (this.play_) yield* this.come(low, 392); // 가운데 조각은 친구가 알아서 끼웁니다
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
      this.turn = 2;
      yield* this.come(high, 390);
      yield* this.wait(1);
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
    // 독자를 기다리는 동안 뒷사람은 제 차례 앞에서 멈춥니다.
    if (this.play_ && this.turn < 1 && this.low.x < 456) this.low.pace = 0;
    if (this.play_ && this.turn < 2 && this.high.x < 548) this.high.pace = 0;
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
