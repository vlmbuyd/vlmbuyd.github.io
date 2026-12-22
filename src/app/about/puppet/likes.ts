/**
 * 개인적인 이야기에 곁들이는 작은 그림 다섯 칸. 야구, 농구, 책, 글쓰기, 만들기를 저마다 짧게 되풀이합니다.
 * 한 칸은 340 x 270 이고 바닥은 y = 252 입니다. 다섯 칸을 캔버스 하나에 나눠 그립니다.
 */
import { CAT, Cat } from './cat';
import { Springs, clamp, during, ease, lerp, type Name, type Painter, type Pt, type Script } from './painter';
import { SIT, STAND, laptop, lapOf, spark, type Pose } from './person';
import { BENCH, LIFT, ME, Scene, doodle, wave } from './scenes';

export const CELL = { w: 340, h: 270, ground: 252 };

/** 빈 벽에 공을 던지고, 튀어 오는 공을 받습니다. */
class Baseball extends Scene {
  private me = this.add(ME, 84, 0.94, { ...STAND, up: 1 });
  private held = true;
  private away = -9; // 던진 때
  private marks: number[] = [];
  constructor() {
    super();
    this.me.hold = (p) => {
      if (this.held) this.put(p, 'baseball', 13, -1, 0, 1.06);
    };
    this.play(this.pitch());
  }
  private *pitch(): Script {
    const { me } = this;
    for (let n = 0; ; n++) {
      me.hand = me.farHand = 'hand-fist';
      me.to({ ...STAND, up: 1, gx: 1, tilt: 5, mx: 27, my: -96, ma: -20, nx: 32, ny: -93, na: -20, head: 4 }, 0.5);
      yield n % 3 === 2 ? 1.5 : 0.8;
      me.to({ tilt: -11, mx: -36, my: -122, ma: 208, mk: -1, nx: 46, ny: -112, na: -14, bx: 26, by: -36, ba: -18, head: 2 }, 0.42); // 한 발을 들고 팔을 젖혔다가
      yield 0.5;
      me.to({ tilt: 15, bx: 40, by: -9, ba: 0, ax: -16, mx: 8, my: -150, ma: -60, nx: 18, ny: -84 }, 0.13);
      yield 0.1;
      me.to({ mx: 62, my: -112, ma: 10, mk: 1, head: 7 }, 0.12);
      yield 0.08;
      this.held = false;
      this.away = this.t;
      yield 0.3;
      this.marks = [...this.marks.slice(-3), this.t];
      me.hand = 'hand-open';
      me.to({ tilt: 13, mx: 56, my: -52, ma: 14, nx: 50, ny: -46, na: 20, bx: 24, ax: -10 }, 0.5); // 몸을 낮춰 받습니다
      yield 0.72;
      this.held = true;
      me.hand = 'hand-fist';
      me.to({ mx: 48, my: -58, tilt: 16 }, 0.12);
      yield 0.34;
    }
  }
  protected paint(p: Painter) {
    const { t, me } = this;
    this.floor(p, 8, 318);
    // 벽. 벽돌 몇 장과 공이 닿은 자국만 있습니다.
    const line = (pts: Pt[], w: number, alpha = 1) => p.ink(pts, w, { taper: 0.25, alpha });
    const rough = (x0: number, y0: number, x1: number, y1: number): Pt[] => Array.from({ length: 14 }, (_, i) => [lerp(x0, x1, i / 13) + Math.sin(i * 1.7 + y0) * 0.6, lerp(y0, y1, i / 13) + Math.sin(i * 2.3 + x0) * 0.5]);
    line(rough(302, 0, 304, -228), 2.2);
    line(rough(303, -228, 338, -224), 1.7);
    for (const [x, y, w] of [[304, -196, 26], [304, -170, 18], [316, -132, 22], [304, -106, 28], [306, -66, 20], [304, -40, 30]]) line(rough(x, y, x + w, y - 0.8), 1.1, 0.8);
    for (const [x, y] of [[318, -196], [314, -132], [324, -106], [316, -66]]) line(rough(x, y, x + 0.8, y + 26), 1, 0.75);
    this.show(p, me, 0);
    if (!this.held) {
      const u = t - this.away;
      const from: Pt = [me.x + 64, -118];
      let at: Pt;
      if (u < 0.3) at = [lerp(from[0], 292, u / 0.3), lerp(from[1], -104, u / 0.3) - Math.sin((u / 0.3) * Math.PI) * 5];
      else if (u < 0.68) {
        const v = (u - 0.3) / 0.38;
        at = [lerp(292, 210, v), lerp(-104, -8, v * v)];
      } else {
        const v = clamp((u - 0.68) / 0.34);
        at = [lerp(210, me.x + 66, v), lerp(-8, -50, v) - Math.sin(v * Math.PI) * 26];
      }
      this.put(p, 'baseball', ...at, u * 700, 1);
      if (u < 0.3) line([[at[0] - 34, at[1] + 1], [at[0] - 14, at[1]]], 1.2, 0.6);
    }
    const hit = this.marks.at(-1);
    if (hit) spark(p, 296, -104, (t - hit) / 0.45, 5, 12);
  }
}

/** 몇 번 튀기다가 한 골을 넣습니다. */
class Basketball extends Scene {
  private me = this.add(ME, 78, 0.94, { ...STAND, up: 1 });
  private mode: 'dribble' | 'hold' | 'shot' | 'back' = 'dribble';
  private since = 0;
  private net = new Springs({ sway: 0 });
  private scored = -9;
  constructor() {
    super();
    this.me.hand = this.me.farHand = 'hand-open';
    this.play(this.game());
  }
  private set(mode: Basketball['mode']) {
    this.mode = mode;
    this.since = this.t;
  }
  private *game(): Script {
    const { me } = this;
    const beat = 0.46;
    for (;;) {
      this.set('dribble');
      for (let i = 0; i < 6; i++) {
        me.to({ ...STAND, up: 1, gx: 1, gy: i > 3 ? -0.8 : 0.2, tilt: 13, mx: 44, my: -58, ma: 34, nx: 24, ny: -76, na: 10, bx: 22, ax: -10, head: i > 3 ? -8 : 4 }, beat * 0.4);
        yield beat * 0.5;
        me.to({ my: -74, ma: 20 }, beat * 0.4);
        yield beat * 0.5;
      }
      this.set('hold');
      me.to({ tilt: 7, mx: 34, my: -92, ma: -40, nx: 40, ny: -92, na: -40, head: -10, gy: -1, hy: -68 }, 0.28);
      yield 0.42;
      me.to({ ...LIFT, arm: 1, mx: 58, my: -186, ma: -62, nx: 64, ny: -178, na: -62, head: -14, tilt: 2, hy: STAND.hy }, 0.22);
      for (let u = 0; u < 1; u += 0.09) {
        me.hop = Math.sin(u * Math.PI) * 24;
        if (this.mode === 'hold' && u > 0.42) this.set('shot');
        yield 0.034;
      }
      me.hop = 0;
      yield 0.5;
      this.scored = this.t;
      this.net.to({ sway: 1 }, 0.1);
      yield 0.12;
      this.net.to({ sway: 0 }, 0.5, 0.6);
      me.hand = 'hand-fist';
      me.to({ ...STAND, smile: 1, up: 1, mx: 24, my: -140, ma: -70, head: -12 }, 0.28, 0.25);
      yield 0.22;
      me.to({ my: -122 }, 0.16);
      yield 0.18;
      this.set('back');
      me.hand = 'hand-open';
      me.to({ ...STAND, smile: 0.5, tilt: 14, mx: 46, my: -56, ma: 30, nx: 40, ny: -60, na: 26, head: 6 }, 0.6);
      yield 1.05;
      me.to({ smile: 0 }, 0.4);
    }
  }
  protected tick(dt: number) {
    this.net.step(dt);
  }
  protected paint(p: Painter) {
    const { t, me } = this;
    const u = t - this.since;
    this.floor(p, 8, 326);
    let at: Pt = [0, 0];
    const RIM: Pt = [262, -196];
    if (this.mode === 'dribble') {
      const q = (u / 0.46) % 1;
      at = [me.x + 54, -12 - Math.abs(Math.cos(q * Math.PI)) * 46];
    } else if (this.mode === 'hold') at = [me.x + (me.v.mx + me.v.nx) * 0.5 * me.k + 7, (me.v.my + me.v.ny) * 0.5 * me.k - 14 - me.hop];
    else if (this.mode === 'shot') {
      const v = u / 0.72;
      if (v < 1) at = [lerp(me.x + 60, RIM[0], v), lerp(-206, RIM[1], v) - Math.sin(v * Math.PI) * 30];
      else at = [RIM[0] - (v - 1) * 6, Math.min(-12, RIM[1] + (v - 1) ** 2 * 260 + (v - 1) * 60)];
    } else {
      const v = clamp(u / 1);
      const hop = Math.abs(Math.cos(v * Math.PI * 2.5)) * 58 * (1 - v * 0.35);
      at = [lerp(RIM[0] - 8, me.x + 54, v), -12 - hop];
    }
    const back = (y: number) => this.put(p, 'hoop', 292, y, 0, 1);
    back(0);
    this.show(p, me, 0);
    this.put(p, 'basketball', ...at, t * (this.mode === 'shot' ? -300 : 160), 1);
    // 그물은 공보다 앞에 그려, 공이 그물 속을 지나 보입니다.
    const s = this.net.v.sway;
    const rope = (a: number, b: number) => p.ink([[RIM[0] + a, RIM[1] + 4], [RIM[0] + lerp(a, b, 0.5) + s * 2, RIM[1] + 18 + s * 6], [RIM[0] + b + s * 3, RIM[1] + 33 + s * 9]], 1.1, { taper: 0 });
    for (const [a, b] of [[-19, -5], [-8, -11], [-8, 5], [4, -5], [4, 11], [17, 5], [-19, -11], [17, 11]]) rope(a, b);
    p.ink([[RIM[0] - 20, RIM[1] + 3], [RIM[0], RIM[1] + 5.5], [RIM[0] + 18, RIM[1] + 3]], 2.6, { taper: 0 });
    spark(p, RIM[0], RIM[1] - 10, (t - this.scored) / 0.5, 5, 18);
  }
}

/** 책을 읽다가 고개를 들고 한참 곱씹습니다. 고양이는 발치에서 잡니다. */
class Reading extends Scene {
  private me = this.add(ME, 40, 1.14, { ...SIT, up: 0 });
  private leaf = -9;
  private muse = -9;
  constructor() {
    super();
    this.me.lap = (p) => this.book(p);
    this.cat = new Cat();
    this.cat.x = 268;
    this.cat.face = -1;
    this.cat.s.set(CAT.sleep);
    this.play(this.read(), this.nap());
  }
  /** 책등을 앞으로 두고 펴 든 책. 가까운 표지가 이쪽을 봅니다. */
  private book(p: Painter) {
    const { x, y } = lapOf(this.me.v);
    const at = (u: number, v: number): Pt => [x + 24 - 34 * u + 13 * v, y - 6 + 7 * u - 44 * v];
    const line = (pts: Pt[], w: number, alpha = 1) => p.ink(pts, w, { taper: 0.1, alpha });
    p.flat([at(0.02, 1.1), at(0.9, 1.12), at(1.09, 0.98), at(1.07, 0.06), at(0, 0)], [0.98, 0.96, 0.91]);
    line([at(0.02, 1.08), at(0.46, 1.13), at(0.9, 1.12), at(1.08, 0.98), at(1.07, 0.06)], 0.9);
    p.flat([at(0, 0), at(0, 1.03), at(1, 1), at(1, 0)], [0.56, 0.65, 0.93]);
    for (let i = 0; i < 9; i++) line([at(0.08 + i * 0.1, 0.06), at(0.1 + i * 0.1, 0.34 + (i % 3) * 0.1)], 0.6, 0.4);
    line([at(0, 0), at(0, 0.5), at(0, 1.03), at(0, 1.03), at(0.5, 1.02), at(1, 1), at(1, 1), at(1, 0.5), at(1, 0), at(1, 0), at(0.5, 0), at(0, 0)], 1.25);
    line([at(0.12, 0.02), at(0.12, 1)], 0.6);
    line([at(0.34, 0.76), at(0.78, 0.75)], 1.2);
    line([at(0.42, 0.65), at(0.7, 0.645)], 0.8);
  }
  /** 두 손이 책을 쥘 자리 */
  private grip(): Partial<Pose> {
    const { x, y } = lapOf({ ...SIT, up: 0 });
    return { mx: x - 9, my: y - 4, ma: -34, mk: 1, nx: x + 2, ny: y - 6, na: -30, nk: 1 };
  }
  private *read(): Script {
    const { me } = this;
    const hold: Partial<Pose> = { ...SIT, up: 0, eye: 1, smile: 0, tilt: 8, head: 9, ...this.grip() };
    const [gx, gy] = [hold.mx!, hold.my!];
    for (;;) {
      me.to(hold, 0.7);
      yield 2.6;
      me.to({ mx: gx + 6, my: gy - 48, ma: -40 }, 0.35); // 한 장 넘기고
      yield 0.36;
      this.leaf = this.t;
      me.to({ mx: gx - 14, my: gy - 26 }, 0.4);
      yield 0.5;
      me.to(hold, 0.4);
      yield 2.4;
      this.muse = this.t;
      me.to({ up: 1, gx: 0.6, gy: -1, head: -15, tilt: 1 }, 0.9);
      yield 1.6;
      me.to({ eye: 0, smile: 0.6 }, 0.5);
      yield 1.8;
    }
  }
  private *nap(): Script {
    const cat = this.cat!;
    for (;;) {
      cat.to({ hy: -1.2 }, 1.1);
      yield 1.2;
      cat.to({ hy: 0.2 }, 1.2);
      yield 1.2;
    }
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.floor(p, 8, 326);
    this.show(p, this.me, 0);
    const u = (t - this.leaf) / 0.42;
    if (u > 0 && u < 1) {
      const { x, y } = lapOf(this.me.v);
      const k = this.me.k;
      const a = lerp(0.5, Math.PI - 0.1, ease(u));
      const top: Pt = [this.me.x + (x + 36) * k, (y - 52) * k];
      p.ink([top, [top[0] + Math.cos(a) * 18, top[1] - Math.sin(a) * 15], [top[0] + Math.cos(a) * 34, top[1] - Math.sin(a) * 17 + 5]], 1, { taper: 0.1 });
    }
    this.cat!.draw(p);
    // 책에서 떠오른 별이 머리맡에 잠시 머뭅니다.
    const m = t - this.muse;
    for (let i = 0; i < 3; i++) {
      const on = during(m, 0.3 + i * 0.35, 3.6, 0.5);
      this.put(p, 'star', [150, 182, 162][i], [-190, -214, -236][i] - ease(m / 3) * 6, wave(t, 4, i * 0.3) * 14, on * [0.5, 0.72, 0.44][i], on);
    }
  }
}

/** 늦은 밤 불을 켜고 그날의 생각을 적습니다. */
class Writing extends Scene {
  private me = this.add(ME, 118, 1.06, BENCH);
  private pen = true;
  constructor() {
    super();
    this.me.hold = (p) => p.sprite('pencil', 9, 4, 24, 0.95);
    this.me.lap = (p) => p.sprite('book', 58, -57, -6, 1.5, 1.35);
    this.cat = new Cat();
    this.cat.x = 262;
    this.cat.k = 0.95;
    this.cat.face = -1;
    this.play(this.scribble(), this.think(), this.look());
  }
  private *scribble(): Script {
    for (let i = 0; ; i++) {
      if (this.pen) doodle(this.me, 45, -68, 11, i);
      yield 0.14;
    }
  }
  private *think(): Script {
    const { me } = this;
    for (;;) {
      this.pen = true;
      me.to({ up: 0, head: 9, tilt: 10, eye: 1 }, 0.6);
      yield 4.2;
      this.pen = false;
      me.to({ up: 1, gx: 1, gy: -0.9, head: -12, tilt: 4, mx: 40, my: -84, ma: -40 }, 0.7);
      yield 2.2;
      me.to({ eye: 0, head: -4 }, 0.4);
      yield 0.7;
    }
  }
  private *look(): Script {
    const cat = this.cat!;
    for (;;) {
      cat.to('sit', 0.6);
      cat.to({ pitch: -0.2 }, 0.6);
      yield 4;
      cat.to({ pitch: -1, ha: 6 }, 0.6); // 달을 올려다봅니다
      yield 2.6;
      cat.to({ eye: 0, happy: 1 }, 0.4);
      yield 1.2;
      cat.to({ eye: 1, happy: 0, ha: 0 }, 0.3);
    }
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.floor(p, 8, 326);
    this.put(p, 'moon', 268, -204 + wave(t, 7) * 2, -8 + wave(t, 9) * 3, 1.05);
    for (const [x, y, k, i] of [[222, -230, 0.42, 0], [304, -164, 0.36, 1], [206, -176, 0.3, 2]]) this.put(p, 'star', x, y, wave(t, 5, i * 0.3) * 12, k * (0.85 + 0.2 * wave(t, 2.4, i * 0.4)));
    this.put(p, 'stool', 118, -46, 0, 0.92, 1, 0.76);
    this.show(p, this.me, 0);
    this.cat!.draw(p);
  }
}

/** 노트북에서 흩어져 나온 조각이 모여, 어릴 적 연습장에 그리던 괴물이 됩니다. */
class Making extends Scene {
  private me = this.add(ME, 22, 1.06, { ...SIT });
  private born = -9;
  private hop = 0;
  private gone = 0;
  constructor() {
    super();
    this.me.type = 1.2;
    this.me.lap = (p) => laptop(p, { ...lapOf(this.me.v), glow: 0.8 + 0.2 * Math.sin(this.t * 1.2) });
    this.play(this.build());
  }
  private *build(): Script {
    const { me } = this;
    for (;;) {
      me.hand = 'hand-type';
      me.type = 1.25;
      me.to({ ...SIT, up: 0, eye: 1, smile: 0 }, 0.6);
      yield 3.6;
      this.born = this.t;
      this.gone = 0;
      me.type = 0;
      me.to({ up: 1, gx: 1, gy: 0.2, head: -6, smile: 1 }, 0.35);
      yield 0.7;
      me.hand = 'hand-open';
      me.to({ mx: 92, my: -100, ma: -58, tilt: 0, head: -7 }, 0.35, 0.2);
      for (let i = 0; i < 4; i++) {
        for (let u = 0; u < 1; u += 0.08) {
          this.hop = Math.sin(u * Math.PI) * (i % 2 ? 26 : 38);
          yield 0.034;
        }
        this.hop = 0;
        me.to({ mx: i % 2 ? 94 : 84, my: i % 2 ? -98 : -106 }, 0.2);
        yield 0.1;
      }
      yield 0.8;
      this.gone = this.t;
      yield 0.4;
      this.born = -9;
    }
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.floor(p, 8, 326);
    this.show(p, this.me, 0);
    const AT: Pt = [280, -5];
    if (this.born < 0 && this.me.type)
      for (let i = 0; i < 6; i++) {
        const u = (t / 1.7 + i / 6) % 1;
        this.put(p, (['bit-0', 'bit-1', 'bit-2', 'bit-3', 'bit-1', 'bit-0'] as Name[])[i], lerp(150, AT[0], u) + Math.sin(i * 3) * 6, lerp(-96, AT[1], u) - Math.sin(u * Math.PI) * 66 + Math.sin(i * 5) * 5, u * 200 + i * 40, 1.1 * during(u, 0, 1, 0.2));
      }
    if (this.born > 0) {
      const u = clamp((t - this.born) / 0.5);
      const k = (1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2) * (this.gone ? 1 - ease((t - this.gone) / 0.35) : 1);
      const press = this.hop < 4 ? 1 - this.hop / 4 : 0;
      this.put(p, 'monster', AT[0], AT[1] - this.hop, wave(t, 1.2) * 5, k * (1 + press * 0.05), 1, k * (1 - press * 0.07));
      spark(p, AT[0], AT[1] - 40, (t - this.born) / 0.6, 7, 20);
    }
  }
}

const CAST = [Baseball, Basketball, Reading, Writing, Making];
export type Spot = { x: number; y: number; k: number; on: boolean };
/** 다섯 칸을 한 캔버스에. 화면에 보이는 칸만 움직이고 그립니다. */
export class Likes {
  private cells = CAST.map((C) => new C());
  constructor(private spots: () => Spot[]) {}
  private now: Spot[] = [];
  /** 멈춘 그림을 뽑을 때 한 칸을 처음부터 정한 시간까지 돌려 둡니다. */
  pose(i: number, seconds: number) {
    this.cells[i] = new CAST[i]();
    for (let t = 0; t < seconds; t += 1 / 120) this.cells[i].step(1 / 120);
  }
  step(dt: number) {
    this.cells.forEach((c, i) => (this.now[i]?.on ?? true) && c.step(dt));
  }
  draw(p: Painter) {
    this.now = this.spots();
    this.now.forEach(({ x, y, k, on }, i) => on && p.group(x, y, 0, k, k, () => this.cells[i].draw(p, CELL.ground)));
  }
}
