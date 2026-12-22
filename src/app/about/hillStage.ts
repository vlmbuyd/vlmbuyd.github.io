/**
 * 밤 언덕에 앉은 나와 고양이의 몸짓. hill.py 가 칠한 부위(hill-parts.webp)를 뼈대에 얹어 삼각형으로 펼칩니다.
 * 화면에 옮기는 일은 NightHill 이 맡고, 여기서는 무엇을 어디에 놓을지만 정합니다. 좌표는 그림(2400 x 1200) 기준입니다.
 * - 가끔 스스로 공을 던지고, 하늘을 가리키고, 노트북을 무릎에 올려 코딩합니다.
 * - 나에게 손을 대면 먼저 고양이 머리를 쓰다듬고, 다음부터는 다른 몸짓도 섞입니다.
 */
import atlas from './hill.json';
import { DEG, Player, Springs, clamp, ease, even, lerp, limb, pick, rand, reach, type Pt, type Script } from './puppet/painter';

type Part = keyof typeof atlas.parts;
type Act = 'pet' | 'toss' | 'point' | 'code';
type Place = { at?: Pt; rot?: number; sx?: number; sy?: number; alpha?: number; sway?: number };
export const FLOATS = 6; // 점 하나: x, y, 그림 자리 u, v, 바람, 투명도

const [WIDE, TALL] = atlas.size;
const SEAT: Pt = [1084, 966];
const CAT: Pt = [1455, 974];
const BALL: Pt = [826, 946];
const LAPTOP: Pt = [679, 958];
const WRIST = 40;

/** 꼬리의 뿌리 자리와 길이. 고양이는 0.68 배로 줄여 앉힙니다. */
const TAIL = { x: 1508, y: 952, before: 3.4, length: 290, half: 43.9 };
const JOINTS = 24;
/** 뿌리(0)에서 끝(1)까지 말려 있는 각도 */
const CURL: Pt[] = [[0, 20], [0.2, 6], [0.45, -32], [0.65, -76], [0.85, -120], [1, -160]];
const curlAt = (u: number) => {
  const i = Math.max(1, CURL.findIndex(([x]) => x >= u));
  const [[x0, a0], [x1, a1]] = [CURL[i - 1], CURL[i]];
  return lerp(a0, a1, (u - x0) / (x1 - x0)) * DEG;
};
const spin = ([x, y]: Pt, [ox, oy]: Pt, deg: number, sy = 1): Pt => {
  const [c, s] = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
  const [dx, dy] = [x - ox, (y - oy) * sy];
  return [ox + dx * c - dy * s, oy + dx * s + dy * c];
};

/** 팔을 몸 뒤에 감춰 둔 자리 */
const TUCK = { x: 1148, y: 850, a: 90 };
const TUCK_LEFT = { x: 1020, y: 850, a: 90 };

export class HillStage {
  private me = new Springs({ tilt: 0, nod: 0, up: 0, turn: 0, side: 0, rx: TUCK.x, ry: TUCK.y, ra: TUCK.a, right: 0, lx: TUCK_LEFT.x, ly: TUCK_LEFT.y, la: TUCK_LEFT.a, left: 0 });
  private cat = new Springs({ lean: 0, look: 0, up: 0, duck: 0 });
  private things = new Springs({ lx: LAPTOP[0], ly: LAPTOP[1], laptop: 1, lap: 0, bx: BALL[0], by: BALL[1] });
  private act = new Player();
  private hand: 'hand' | 'point' = 'hand';
  private air: { from: number; sec: number; high: number } | null = null;
  private spun = 0;
  private typing = false;
  private t = 0;
  private due = rand(4, 7);
  private asked = 0;
  private last: Act | null = null;

  private rest = Array.from({ length: JOINTS }, (_, i) => curlAt(i / (JOINTS - 1)));
  private angle = [...this.rest];
  private speed = this.rest.map(() => 0);
  private flicked = -10;
  private flickDue = rand(9, 17);

  private out = new Float32Array(FLOATS * 6 * 200);
  private n = 0;

  /** pointing 은 하늘을 가리키는 순간 불립니다. */
  constructor(private pointing: () => void) {}

  get busy() {
    return this.act.busy || this.t - this.flicked < 0.75;
  }
  /** 노트북이 제자리에 있을 때만 사과가 빛납니다. */
  get away() {
    return this.things.v.laptop < 0.98 || Math.hypot(this.things.v.lx - LAPTOP[0], this.things.v.ly - LAPTOP[1]) > 3;
  }
  flick() {
    if (this.t - this.flicked > 0.7) this.flicked = this.t;
  }
  /** 나에게 손을 대면 부릅니다. 처음은 늘 쓰다듬기입니다. */
  ask() {
    if (this.act.busy) return;
    this.play((['pet', 'point', 'pet', 'toss', 'code'] as const)[this.asked++ % 5]);
  }
  play(name: Act) {
    this.last = name;
    this.act.run({ pet: () => this.pet(), toss: () => this.toss(), point: () => this.point(), code: () => this.code() }[name]());
  }

  // ── 몸짓 ──
  private away_(sec = 0.7) {
    this.me.to({ rx: TUCK.x, ry: TUCK.y, ra: TUCK.a, lx: TUCK_LEFT.x, ly: TUCK_LEFT.y, la: TUCK_LEFT.a }, sec);
  }
  private *home(sec = 0.8): Script {
    this.away_(sec);
    this.me.to({ tilt: 0, nod: 0, up: 0, turn: 0 }, sec);
    this.cat.to({ lean: 0, look: 0, up: 0, duck: 0 }, sec);
    yield sec;
    this.me.set({ right: 0, left: 0 });
    this.due = rand(9, 14);
  }
  private *pet(): Script {
    const { me, cat } = this;
    this.hand = 'hand';
    me.set({ right: 1 });
    me.to({ turn: 1, nod: 4 }, 0.5);
    cat.to({ look: -7 }, 0.6);
    yield 0.35;
    me.to({ rx: 1330, ry: 640, ra: -30, tilt: 2 }, 0.6);
    yield 0.45;
    me.to({ rx: 1392, ry: 648, ra: 12, tilt: 4, nod: 9 }, 0.5);
    yield 0.45;
    cat.to({ duck: 1, lean: -3, look: -4 }, 0.5);
    for (let i = 0; i < 5; i++) {
      me.to({ rx: 1412, ry: 668, ra: 26 }, 0.5);
      cat.to({ duck: 1.25, look: -8, lean: -4 }, 0.5);
      yield 0.55;
      me.to({ rx: 1386, ry: 650, ra: 6 }, 0.5);
      cat.to({ duck: 0.7, look: 1, lean: -2.6 }, 0.55);
      yield 0.5;
      if (i === 3) this.flick();
    }
    me.to({ rx: 1330, ry: 640, ra: -20 }, 0.4);
    yield 0.3;
    yield* this.home(0.9);
  }
  private *toss(): Script {
    const { me, cat, things } = this;
    me.set({ left: 1 });
    me.to({ lx: 850, ly: 905, la: 120, tilt: -3, nod: -5 }, 0.6);
    cat.to({ look: -9 }, 0.7);
    yield 0.65;
    const up: Pt = [868, 760];
    me.to({ lx: up[0], ly: up[1], la: 200, tilt: -1 }, 0.5);
    things.to({ bx: up[0] - 34, by: up[1] - 38 }, 0.42);
    yield 0.65;
    for (let i = 0; i < 4; i++) {
      const high = [230, 330, 290, 400][i];
      const sec = Math.sqrt(high / 330);
      me.to({ ly: up[1] + 34 }, 0.24);
      things.to({ by: up[1] - 4 }, 0.24);
      yield 0.24;
      me.to({ ly: up[1] - 40 }, 0.16);
      things.set({ by: up[1] - 38 });
      this.air = { from: this.t, sec, high };
      me.to({ up: 1, nod: -7 }, sec * 0.5);
      cat.to({ up: 1, look: -13 }, sec * 0.5);
      yield sec * 0.55;
      me.to({ ly: up[1], up: 0.1, nod: -4 }, sec * 0.45);
      cat.to({ up: 0.1, look: -8 }, sec * 0.45);
      yield sec * 0.45;
      this.air = null;
      me.to({ ly: up[1] + 22 }, 0.12);
      things.to({ by: up[1] - 16 }, 0.12);
      yield 0.14;
      me.to({ ly: up[1] }, 0.3);
      things.to({ by: up[1] - 38 }, 0.3);
      yield 0.34;
    }
    me.to({ lx: 850, ly: 905, la: 120, tilt: -3 }, 0.6);
    things.to({ bx: BALL[0], by: BALL[1] }, 0.6);
    yield 0.65;
    yield* this.home();
  }
  private *point(): Script {
    const { me, cat } = this;
    this.hand = 'point';
    me.set({ right: 1 });
    me.to({ up: 1, nod: 7 }, 0.6);
    yield 0.4;
    me.to({ rx: 1330, ry: 560, ra: -40 }, 0.45);
    yield 0.26;
    me.to({ rx: 1318, ry: 420, ra: -58, tilt: 2 }, 0.55);
    yield 0.4;
    this.pointing();
    cat.to({ up: 1.1, look: 9 }, 0.7);
    yield 1;
    for (const [x, y, a] of [[1336, 432, -48], [1304, 410, -64], [1322, 420, -56]]) {
      me.to({ rx: x, ry: y, ra: a }, 0.6);
      yield 0.65;
    }
    cat.to({ look: 4 }, 0.8);
    yield 1.4;
    me.to({ rx: 1330, ry: 600, ra: -10 }, 0.4);
    yield 0.24;
    yield* this.home(1);
  }
  private *code(): Script {
    const { me, cat, things } = this;
    // 왼손을 뻗어 노트북을 몸 앞으로 가져옵니다.
    me.set({ left: 1 });
    me.to({ lx: 782, ly: 900, la: 150, tilt: -4, nod: -7 }, 0.7);
    yield 0.75;
    me.to({ lx: 1000, ly: 850, la: 120, tilt: 0, nod: 0 }, 0.8);
    things.to({ lx: 900, ly: 900 }, 0.8);
    yield 0.35;
    things.to({ lx: 1080, ly: 880 }, 0.7);
    yield 0.65;
    // 옆으로 돌아앉아 무릎에 올립니다.
    me.to({ turn: 1, side: 1 }, 0.6);
    cat.to({ look: -9 }, 0.7);
    this.typing = true;
    yield 0.2;
    things.set({ laptop: 0 });
    me.set({ left: 0 });
    things.to({ lap: 1 }, 0.4);
    yield 1.4;
    for (const nod of [9, 6, 11, 7]) {
      me.to({ nod }, 0.8);
      cat.to({ look: nod > 8 ? -10 : -6, up: nod > 8 ? 0 : 0.3 }, 1);
      yield 1.8;
    }
    me.to({ nod: 0 }, 0.5);
    yield 0.4;
    // 다시 뒤돌아 앉아 옆에 내려놓습니다.
    things.to({ lap: 0 }, 0.35);
    me.to({ turn: 0, side: 0 }, 0.6);
    yield 0.35;
    this.typing = false;
    things.set({ laptop: 1 });
    me.set({ left: 1, lx: 1000, ly: 850, la: 120 });
    things.to({ lx: 900, ly: 900 }, 0.6);
    me.to({ lx: 900, ly: 860, la: 150, tilt: -3, nod: -5 }, 0.6);
    yield 0.4;
    things.to({ lx: LAPTOP[0], ly: LAPTOP[1] }, 0.6);
    me.to({ lx: 782, ly: 900 }, 0.6);
    yield 0.75;
    yield* this.home();
  }

  // ── 시간 ──
  advance(seconds: number) {
    for (let left = Math.min(seconds, 0.1); left > 0; left -= 1 / 240) this.step(1 / 240);
  }
  private step(dt: number) {
    this.t += dt;
    if (!this.act.busy) {
      this.due -= dt;
      if (this.due < 0) this.play(pick((['toss', 'point', 'code', 'pet'] as const).filter((a) => a !== this.last)));
    }
    if ((this.flickDue -= dt) < 0) {
      this.flick();
      this.flickDue = rand(9, 17);
    }
    this.act.step(dt);
    for (const s of [this.me, this.cat, this.things]) s.step(dt);
    if (this.air) this.spun += dt * 260;
    for (let i = 0; i < JOINTS; i++) {
      const u = i / (JOINTS - 1);
      const t = this.t - this.flicked - u * 0.07; // 뿌리에서 끝으로 늦게 전해집니다
      let to = this.rest[i] + Math.sin(this.t * 1.05 - u * 1.6) * 0.17 * u + Math.sin(this.t * 0.43) * 0.08 * u;
      if (t > 0 && t < 0.13) to = (-96 - 34 * u) * DEG;
      else if (t >= 0.13 && t < 0.34) to = (-24 + 58 * u) * DEG;
      else if (t >= 0.34 && t < 0.46) to = (-70 - 60 * u) * DEG;
      const w = 30 - 9 * u;
      this.speed[i] += ((to - this.angle[i]) * w * w - 2 * (t < 0.5 ? 0.5 : 0.34) * w * this.speed[i]) * dt;
      this.angle[i] += this.speed[i] * dt;
    }
  }

  // ── 펼치기 ──
  private point_(x: number, y: number, u: number, v: number, sway: number, alpha: number) {
    if (this.n + FLOATS > this.out.length) return;
    this.out.set([x, y, u / WIDE, v / TALL, sway, alpha], this.n);
    this.n += FLOATS;
  }
  private quad(p: [Pt, Pt, Pt, Pt], [u0, v0, u1, v1]: number[], alpha = 1, sway: Pt = [0, 0]) {
    const uv = [[u0, v0], [u1, v0], [u0, v1], [u1, v1]];
    for (const i of [0, 1, 2, 2, 1, 3]) this.point_(p[i][0], p[i][1], uv[i][0], uv[i][1], sway[i >> 1], alpha);
  }
  /** 부위 하나를 축에 맞춰 놓습니다. */
  private part(name: Part, { at, rot = 0, sx = 1, sy = 1, alpha = 1, sway = 0 }: Place = {}) {
    if (alpha < 0.01) return;
    const [x, y, w, h, px, py, X, Y] = atlas.parts[name];
    const [ox, oy] = at ?? [X, Y];
    const [c, s] = [Math.cos(rot * DEG), Math.sin(rot * DEG)];
    const to = (u: number, v: number): Pt => {
      const [dx, dy] = [(u - px) * sx, (v - py) * sy];
      return [ox + dx * c - dy * s, oy + dx * s + dy * c];
    };
    this.quad([to(0, 0), to(w, 0), to(0, h), to(w, h)], [x, y, x + w, y + h], alpha, [sway * 0.25, sway]);
  }
  /** 길게 편 부위를 줄을 따라 휘어 놓습니다. pts 는 그림의 왼쪽 끝부터 오른쪽 끝까지입니다. */
  private strip(name: Part, pts: Pt[], half: number, flip = 1) {
    const [x, y, w, h] = atlas.parts[name];
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const edge = pts.map((p, i): [Pt, Pt] => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [(-(b[1] - a[1]) / d) * half * flip, ((b[0] - a[0]) / d) * half * flip];
      return [[p[0] - nx, p[1] - ny], [p[0] + nx, p[1] + ny]];
    });
    for (let i = 1; i < pts.length; i++) {
      const [u0, u1] = [x + (w * len[i - 1]) / len[pts.length - 1], x + (w * len[i]) / len[pts.length - 1]];
      this.quad([edge[i - 1][0], edge[i][0], edge[i - 1][1], edge[i][1]], [u0, y, u1, y + h]);
    }
  }
  /** 어깨에서 손까지. 팔꿈치는 아래로 굽고, 손목은 팔뚝에서 조금만 꺾입니다. */
  private arm(from: Pt, to: Pt, deg: number, bend: number, hand: 'hand' | 'point', length = 158, flip = 1) {
    const { joint, end } = reach(from, to, length, length, bend);
    const path = even(limb(from, joint, end, 0.4), 18);
    const d = Math.hypot(path[1][0] - path[0][0], path[1][1] - path[0][1]) || 1;
    const start: Pt = [path[0][0] - ((path[1][0] - path[0][0]) / d) * 30, path[0][1] - ((path[1][1] - path[0][1]) / d) * 30];
    const fore = Math.atan2(end[1] - joint[1], end[0] - joint[0]) / DEG;
    const turn = fore + clamp(((((deg - fore) % 360) + 540) % 360) - 180, -WRIST, WRIST);
    this.part(hand, { at: [end[0] - Math.cos(fore * DEG) * 7, end[1] - Math.sin(fore * DEG) * 7], rot: turn, sy: flip });
    this.strip('sleeve', [start, ...path], 37, flip);
  }

  /** 지금 모습을 뒤에서 앞으로 쌓은 삼각형 */
  mesh() {
    this.n = 0;
    const { v: me } = this.me;
    const { v: cat } = this.cat;
    const { v: it } = this.things;
    const breath = Math.sin(this.t * 1.5);
    const purr = Math.sin(this.t * 1.7 + 1);

    // 고양이
    const gap = TAIL.length / (JOINTS - 1);
    let [x, y] = [TAIL.x - TAIL.before, TAIL.y];
    this.strip('tail', this.angle.map((a): Pt => {
      const p: Pt = [x, y];
      x += Math.cos(a) * gap;
      y += Math.sin(a) * gap;
      return p;
    }), TAIL.half);
    const puff = 1 + 0.006 * purr;
    this.part('cat', { at: CAT, rot: cat.lean, sy: puff });
    const neck = spin([1453, 780], CAT, cat.lean, puff);
    const startled = Math.max(0, 1 - (this.t - this.flicked) / 0.75);
    this.part('cathead', { at: [neck[0], neck[1] + cat.duck * 7 + cat.up * 7], rot: cat.look + startled * Math.sin(this.t * 58) * 1.6, sx: 1 + cat.duck * 0.015, sy: 1 - cat.duck * 0.035 - cat.up * 0.05 });
    this.part('catband', { at: [neck[0], neck[1] + 3], rot: cat.lean + cat.look * 0.4 });

    // 나
    const lift = 1 + 0.005 * breath;
    const on = (p: Pt) => spin(p, SEAT, me.tilt, lift);
    const side = ease((me.side - 0.3) / 0.4);
    this.part('laptop', { at: [it.lx, it.ly], alpha: it.laptop });
    if (me.right > 0.5) this.arm(on([1168, 664]), [me.rx, me.ry], me.ra, 1, this.hand);
    if (me.left > 0.5) this.arm(on([1000, 664]), [me.lx, me.ly], me.la, -1, 'hand', 158, -1);
    const tap = (at: number) => (this.typing ? Math.max(0, Math.sin(this.t * 13 + at) * Math.sin(this.t * 3.1 + at * 2)) * 9 : 0);
    if (side > 0.01) {
      if (side > 0.9) this.arm(on([1104, 660]), [1212, 806 - tap(2)], 24, 1, 'hand', 124);
      this.part('side', { rot: me.tilt, sx: lerp(0.8, 1, side), sy: lift, alpha: side });
    }
    this.part('body', { rot: me.tilt, sx: lerp(1, 0.78, ease(me.side)), sy: lift, alpha: 1 - ease((me.side - 0.45) / 0.4) });
    if (it.lap > 0.01) this.part('lap', { at: [1262, 850 + (1 - it.lap) * 26], rot: 4, alpha: ease(it.lap) });
    if (side > 0.9) this.arm(on([1078, 668]), [1180, 822 - tap(0)], 22, 1, 'hand', 124);
    const fly = this.air ? (() => {
      const u = clamp((this.t - this.air.from) / this.air.sec);
      return 4 * this.air.high * u * (1 - u);
    })() : 0;
    this.part('ball', { at: [it.bx, it.by - fly], rot: this.spun });

    const top = on([1084, 484]);
    const turn = me.turn;
    const face = ease((turn - 0.35) / 0.3);
    const head: Place = { at: [top[0], top[1] + me.up * 9], rot: me.tilt + me.nod + breath * 0.25, sy: 1 - me.up * 0.05 };
    this.part('head', { ...head, sx: lerp(1, 0.82, clamp(turn * 1.6)), alpha: 1 - ease((turn - 0.5) / 0.25), sway: 1 });
    this.part('profile', { ...head, sx: lerp(0.8, 1, clamp(turn * 1.6 - 0.6)), alpha: face, sway: 0.5 });

    // 목도리 자락은 뿌리를 잡고 바람에 물결칩니다.
    const root = on([1150, 548]);
    const [fx, fy, fw, fh, px, py] = atlas.parts.flow;
    const COLS = 16;
    const wave = (u: number): Pt => [Math.sin(this.t * 1.9 - u * 3) * 5 * u, (Math.sin(this.t * 2.3 - u * 4.6) * 15 + Math.sin(this.t * 1.1 - u * 2) * 12) * u ** 1.3];
    for (let i = 0; i < COLS; i++) {
      const [a, b] = [i / COLS, (i + 1) / COLS];
      const at = (u: number, v: number): Pt => {
        const [wx, wy] = wave(u);
        return spin([root[0] + u * fw - px + wx, root[1] + v * fh - py + wy], root, me.tilt);
      };
      this.quad([at(a, 0), at(b, 0), at(a, 1), at(b, 1)], [fx + a * fw, fy, fx + b * fw, fy + fh]);
    }
    this.part('scarf', { at: on([1084, 530]), rot: me.tilt + me.nod * 0.25, sx: lerp(1, 0.94, me.turn) });
    return this.out.subarray(0, this.n);
  }
}
