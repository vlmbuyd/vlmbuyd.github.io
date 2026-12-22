/**
 * 우아한테크코스에 다니던 등굣길. 지하철은 늘 만원이었고, 버스에서는 무릎 위에 노트북을 펴고 졸다 깨다 하며 두드렸습니다.
 * 승객은 배경과 같은 색으로만 칠하고(scripts/ink/crowd.py), 색이 있는 사람은 나 하나입니다.
 */
import { PENCILS, TOON } from '@ds/tokens';
import { clamp, ease, lerp, span, type Painter, type Pt, type Script } from '../puppet/painter';
import { laptop, lapOf, onKeys } from '../puppet/person';
import { BENCH, OUTFIT, Scene, pop, wave } from '../puppet/scenes';
import { BLACK, LAMP, SET, alpha, bit, deep, duo, glow, mix, rider, scenery, seed, type Duo, type Rider } from './set';

type Ctx = CanvasRenderingContext2D;
type One = { who: Rider; x: number; flip: number; k: number; y: number; lag: number };
const FACES: Rider[] = ['rider-1', 'rider-3', 'rider-0', 'rider-4', 'rider-2'];
const row = (xs: number[], y: number, k: number, from = 0): One[] => xs.map((x, i) => ({ who: FACES[(i + from) % 5], x, flip: (i + from) % 3 === 1 ? -1 : 1, k: k * (0.95 + seed(i, from + 3) * 0.1), y: y + seed(i, from) * 9, lag: seed(i, from + 7) }));

/** 달리고, 멈추고, 사람들이 더 밀려 들어오고, 다시 달립니다. */
export class Subway extends Scene {
  private me = this.add(OUTFIT.commute, 262, 1.5, { hx: 0, hy: -76, tilt: 1, curve: 6, tall: 71, wb: 18.5, wm: 17.5, wt: 17.5, hem: 11, rx: 0, ry: 0, thigh: 36, shin: 33, far: 1, ax: -4, ay: -9, bx: 7, by: -9, mx: 20, my: -118, ma: -92, nx: 26, ny: -120, na: -92, up: 1, over: 1, head: 2 });
  private far = row([-20, 46, 112, 178, 330, 400, 468, 540], -112, 1.4);
  private near = row([20, 118, 196, 338, 420, 508], -98, 1.58, 2);
  private more = row([640, 690, 742], -90, 1.62, 4);
  private go = 0; // 지나온 길
  private speed = 1;
  private lean = 0;
  private leanSpeed = 0;
  private push = 0;
  constructor() {
    super();
    this.me.bag = 1;
    this.me.hand = this.me.farHand = 'hand-fist'; // 가방끈을 두 손으로 붙듭니다
    this.play(this.rides());
  }
  private *rides(): Script {
    const { me } = this;
    for (;;) {
      const s = this.stop;
      if (s < 0.05) me.to({ up: 1, gx: -0.4, gy: 0.5, head: 3 + wave(this.t, 3) * 2, brow: 0, wow: 0, smile: 0, tilt: 1 }, 0.6);
      else if (this.push < 0.15) me.to({ up: 1, gx: 1, gy: 0, head: -3, brow: 0.8 }, 0.4);
      else if (this.push < 0.96) me.to({ up: 1, gx: 1, wow: 0.9, brow: 1, head: -10, tilt: -7 }, 0.25, 0.2);
      else me.to({ up: 0, eye: 0.2, wow: 0, brow: -0.6, smile: -0.5, head: 5, tilt: -2 }, 0.6);
      yield 0.12;
    }
  }
  /** 역에 선 정도 */
  private get stop() {
    return span(this.u, 0.26, 0.4) * (1 - span(this.u, 0.7, 0.86));
  }
  protected tick(dt: number) {
    const was = this.speed;
    this.speed += (1 - this.stop - this.speed) * (1 - Math.exp(-dt * 2.4));
    this.go += this.speed * dt;
    // 속도가 바뀌면 모두가 한쪽으로 쏠렸다가 돌아옵니다.
    const pull = ((this.speed - was) / Math.max(dt, 0.001)) * -11;
    this.leanSpeed += ((pull - this.lean) * 34 - this.leanSpeed * 6.4) * dt;
    this.lean = clamp(this.lean + this.leanSpeed * dt, -11, 11);
    this.push += (span(this.u, 0.42, 0.56) - this.push) * (1 - Math.exp(-dt * 5));
  }
  private sway(lag: number) {
    return this.lean * (0.8 + lag * 0.5) + (Math.sin(this.t * 5.3 + lag * 6) * 0.5 + Math.sin(this.t * 2.1 + lag * 3) * 0.7) * (0.3 + this.speed);
  }
  private crowd(c: Ctx, all: One[], wash: readonly [string, number] | undefined, squeeze: number) {
    for (const o of all) {
      const deg = this.sway(o.lag);
      const bob = Math.abs(Math.sin(this.t * 6 + o.lag * 9)) * 1.1 * this.speed;
      rider(c, o.who, o.x - squeeze * (0.3 + clamp((o.x - 60) / 480)) * 26, o.y - bob, o.k, deg, { flip: o.flip, squash: 1 - squeeze * 0.07, wash });
    }
  }
  under(c: Ctx) {
    // 창밖. 굴속 불빛이 지나가다가 역에 들어서면 환해집니다.
    const lit = this.stop;
    c.fillStyle = mix(deep(TOON.wash, 0.5), TOON.day[1], lit * 0.8);
    c.fillRect(-60, -340, 640, 220);
    c.fillStyle = alpha(LAMP, 0.75 * (1 - lit));
    for (let i = 0; i < 4; i++) {
      const x = 620 - (((this.go * 620 + i * 190) % 760) + 760) % 760;
      const w = 10 + 74 * this.speed;
      c.fillRect(x, -300 + (i % 2) * 5, w, 5);
      c.fillRect(x + 40, -218, w * 0.7, 3);
    }
  }
  light(c: Ctx) {
    this.crowd(c, this.far, [mix(TOON.wash[0], TOON.wash[1], 0.4), 0.56], this.push);
    // 손잡이
    const ink = deep(TOON.wash, 0.24);
    for (let i = 0; i < 8; i++) {
      const [x, y] = [-14 + i * 78, -335];
      const a = ((this.sway(seed(i)) * 1.7 + 2) * Math.PI) / 180;
      const [ex, ey] = [x - Math.sin(a) * 30, y + Math.cos(a) * 30];
      c.strokeStyle = ink;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(ex, ey);
      c.stroke();
      c.lineWidth = 3.8;
      c.beginPath();
      c.ellipse(ex - Math.sin(a) * 9, ey + 9, 8.6, 9.6, a, 0, 7);
      c.stroke();
    }
    this.crowd(c, this.near, [TOON.wash[0], 0.2], this.push);
  }
  over(c: Ctx) {
    // 나를 밀며 들어오는 사람들과, 화면 바로 앞을 가린 어깨들
    const x = lerp(0, -208, this.push);
    for (const o of this.more) rider(c, o.who, o.x + x, o.y + 6, o.k, this.sway(o.lag) - (1 - Math.abs(this.push * 2 - 1)) * 7, { flip: -1, wash: [TOON.wash[0], 0.12] });
    const dark = [deep(TOON.wash, 0.34), 0.66] as const;
    const bump = Math.sin(this.push * Math.PI) * 14;
    rider(c, 'rider-6', 44 - bump * 0.4, 74, 2.25, this.sway(0.2) * 0.8, { wash: dark });
    rider(c, 'rider-5', 402 - bump, 92, 2.3, this.sway(0.7) * 0.8, { wash: dark });
    rider(c, 'rider-6', 556 - bump, 60, 2.1, this.sway(0.5) * 0.8, { wash: dark, flip: -1 });
  }
  protected paint(p: Painter) {
    const deg = this.sway(0.35) * 0.9;
    p.group(262 - this.push * 13, 0, deg, 1 - this.push * 0.05, 1 + this.push * 0.02, () => p.group(-262, 0, 0, 1, 1, () => this.me.draw(p)));
  }
}

// ── 갈아타는 길 ──
const LINE = [PENCILS.blue, PENCILS.sage, PENCILS.clay, PENCILS.ochre];
const STOPS: Pt[] = [[20, -40], [168, -84], [306, -34], [446, -88], [600, -46]];
const way = (n: number): Pt => {
  const q = clamp(n) * 4;
  const i = Math.min(3, Math.floor(q));
  const e = q - i;
  const [a, b] = [STOPS[i], STOPS[i + 1]];
  return [lerp(a[0], b[0], e), lerp(a[1], b[1], ease(e))];
};
/** 노선도. 역을 지날 때마다 선의 색이 바뀌고, 마지막에는 버스로 갈아탑니다. */
export class Route extends Scene {
  private get far() {
    // 역마다 잠깐 섭니다
    const q = clamp(this.u * 1.12) * 4;
    const i = Math.min(3, Math.floor(q));
    return (i + ease((q - i - 0.14) / 0.72)) / 4;
  }
  light(c: Ctx) {
    const { far } = this;
    c.lineCap = c.lineJoin = 'round';
    const draw = (from: number, to: number, color: string, w: number, a: number) => {
      if (to <= from) return;
      // 색연필로 여러 번 겹쳐 그은 선
      for (let j = 0; j < 4; j++) {
        c.strokeStyle = alpha(color, a);
        c.lineWidth = w * (0.34 + seed(j, 2) * 0.3);
        c.beginPath();
        for (let n = from; n <= to + 0.0001; n += 0.006) {
          const [x, y] = way(Math.min(n, to));
          c.lineTo(x + Math.sin(n * 70 + j * 2) * 0.7, y + (j - 1.5) * w * 0.2 + Math.sin(n * 46 + j * 5) * 0.8);
        }
        c.stroke();
      }
    };
    draw(0, 1, BLACK, 5, 0.1);
    for (let i = 0; i < 4; i++) draw(i / 4, Math.min(far, (i + 1) / 4), LINE[i], 13, 0.7);
    STOPS.forEach(([x, y], i) => {
      const on = span(far * 4, i - 0.1, i + 0.06);
      rider(c, 'node', x, y, 1.25 + 0.5 * on + 0.5 * Math.sin(on * Math.PI));
    });
    const [x, y] = way(far);
    const [bx, by] = way(far + 0.01);
    const moving = clamp(Math.abs(bx - x) + Math.abs(by - y));
    rider(c, far > 0.752 ? 'coach' : 'metro', x, y - 12 - Math.abs(Math.sin(this.t * 11)) * 1.4 * moving, 1.05, Math.atan2(by - y, bx - x || 1) * 40);
  }
  protected paint() {}
}

// ── 버스 ──
const SEAT = 204;
/** 버스 안의 빛깔. 동트는 창밖보다 한 톤 어둡습니다. */
export const BUS: Duo = duo(TOON.late, TOON.dawn, 0.42);
/** 잠을 몇 번이나 쫓았는지 화면(Screen)과 박자를 맞춥니다. 0에서 1로 졸다가 번쩍 깹니다. */
const NAP = 6.4;
const drowsy = (t: number) => {
  const q = (t % NAP) / NAP;
  return q < 0.3 ? 0 : q < 0.8 ? ease((q - 0.3) / 0.5) : 0;
};
const jolt = (t: number) => {
  const q = t % NAP;
  return t > NAP * 0.8 ? clamp(1 - (q - NAP * 0.8) / 0.5) * +(q > NAP * 0.8) : 0;
};
export class Bus extends Scene {
  private me = this.add(OUTFIT.commute, SEAT, 1.5, { ...BENCH });
  private rest = lapOf({ ...this.me.v, ...BENCH } as never);
  constructor() {
    super();
    const { me } = this;
    me.lap = (p) => laptop(p, { ...me.rest, glow: 1, k: 0.96 });
    me.to({ ...BENCH, ...onKeys(this.rest) }, 0.01);
    this.play(this.types());
  }
  private *types(): Script {
    const { me } = this;
    for (let i = 0; ; i++) {
      const d = drowsy(this.t);
      const j = jolt(this.t);
      const keys = onKeys(me.rest);
      if (j > 0) {
        me.type = 0;
        me.to({ ...BENCH, ...keys, head: -12, tilt: 1, eye: 1.1, up: 1, gx: 1, gy: 0.2, wow: 0.8, brow: 1 }, 0.14, 0.3);
      } else if (d > 0) {
        // 고개가 조금씩 떨어지다 한 번씩 되돌아옵니다
        const nod = d * 25 - (i % 9 < 2 ? 7 : 0) * (1 - d);
        me.type = 1.2 * (1 - d) ** 2;
        me.to({ ...BENCH, ...keys, head: 6 + nod, tilt: 9 + d * 7, eye: 0.7 - d * 0.8, up: 0, wow: 0, brow: 0.2 * d }, 0.4);
      } else {
        me.type = 1.5;
        me.to({ ...BENCH, ...keys, head: 6, eye: 1, up: 0, wow: 0, brow: -0.7 }, 0.4);
      }
      yield 0.12;
    }
  }
  private get shake() {
    return Math.sin(this.t * 13) * 0.5 + Math.sin(this.t * 3.1) * 0.7;
  }
  under(c: Ctx) {
    const go = this.t * 60;
    const y0 = 164 / 2.6 + SET.y;
    const y1 = 652 / 2.6 + SET.y;
    c.save();
    c.beginPath();
    for (const [a, b] of [[-200, 590], [630, 1240], [1280, 1720]]) c.rect(a / 2.6 + SET.x, y0, (b - a) / 2.6, y1 - y0);
    c.clip();
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, TOON.dawn[0]);
    g.addColorStop(1, TOON.dawn[1]);
    c.fillStyle = g;
    c.fillRect(-160, y0, 780, y1 - y0);
    c.translate(0, this.shake);
    glow(c, 420 - this.u * 90, -236, 150, LAMP, 0.8);
    bit(c, 'sun', 420 - this.u * 90, -236, 0.62, this.t * 2);
    scenery(c, 0, -160, -318, 780, 142, go * 0.35, 0.7);
    scenery(c, 1, -160, -384, 780, 214, go * 3.4);
    c.restore();
    // 커튼과 의자는 창밖이 비치지 않게 벽 색으로 먼저 메웁니다.
    const path = (pts: number[][]) => {
      c.beginPath();
      pts.forEach(([x, y]) => c.lineTo(x / 2.6 + SET.x, y / 2.6 + SET.y));
      c.fill();
    };
    c.fillStyle = BUS[0];
    for (const x of [-20, 640, 1290]) path([[x, 162], [x + 74, 162], [x + 68, 260], [x + 58, 350], [x + 36, 430], [x + 58, 520], [x + 66, 640], [x + 6, 644], [x + 2, 400]]);
    c.fillStyle = mix(BUS[0], BUS[1], 0.5);
    for (const x of [120, 560, 1000, 1440]) path([[x + 6, 510], [x + 58, 504], [x + 78, 560], [x + 90, 760], [x + 94, 930], [x + 60, 988], [x + 18, 984], [x - 2, 700]]);
  }
  over(c: Ctx) {
    // 앞자리에 앉은 사람들의 뒷모습이 화면 앞을 어둡게 감쌉니다.
    const dark = [deep(BUS, 0.4), 0.72] as const;
    rider(c, 'rider-5', 6, 118, 2.3, this.shake * 0.8, { wash: dark });
    rider(c, 'rider-6', 520, 96, 2.2, this.shake * 0.9 - 4 - drowsy(this.t + 2) * 5, { wash: dark });
    const d = drowsy(this.t);
    if (d > 0.45) {
      c.font = `${22 + d * 8}px ${getComputedStyle(document.body).getPropertyValue('--font-hand')}`;
      c.fillStyle = alpha(BLACK, (d - 0.45) * 1.4);
      c.fillText('z', 300 + Math.sin(this.t * 2) * 3, -232 - d * 14);
      c.fillText('z', 316 + Math.sin(this.t * 2 + 1) * 3, -250 - d * 18);
    }
  }
  protected paint(p: Painter) {
    p.group(0, -6 + this.shake * 0.9, 0, 1, 1, () => this.me.draw(p));
  }
}

const CODE = Array.from({ length: 9 }, (_, i) => ({ in: [0, 1, 2, 2, 1, 1, 2, 3, 2][i], parts: Array.from({ length: 1 + Math.floor(seed(i, 2) * 3) }, (_, j) => ({ w: 26 + seed(i, j + 5) * 54, c: [PENCILS.blue, PENCILS.lavender, PENCILS.sage, PENCILS.ochre, PENCILS.clay][Math.floor(seed(i, j + 9) * 5)] })) }));
/** 노트북 화면. 졸면 한 글자가 끝없이 눌리고, 깨면 부리나케 지웁니다. */
export class Screen extends Scene {
  private slip = 0;
  protected tick(dt: number) {
    const d = drowsy(this.t);
    if (d > 0.35) this.slip = Math.min(46, this.slip + dt * 15);
    else if (this.slip) this.slip = Math.max(0, this.slip - dt * 42);
  }
  light(c: Ctx) {
    c.fillStyle = deep(TOON.deep, 0.55);
    c.fillRect(-20, -20, 340, 260);
    c.lineCap = 'round';
    const typed = this.t * 7;
    CODE.forEach((l, i) => {
      let x = 26 + l.in * 18;
      for (const [j, q] of l.parts.entries()) {
        const w = q.w * clamp(typed - i * 1.6 - j * 0.6);
        if (w > 1)
          for (let s = 0; s < 3; s++) {
            c.strokeStyle = alpha(q.c, 0.6);
            c.lineWidth = 5;
            c.beginPath();
            c.moveTo(x, 24 + i * 15 + s * 1.6);
            c.lineTo(x + w, 23.6 + i * 15 + s * 1.6 + Math.sin(i + j + s));
            c.stroke();
          }
        x += q.w + 12;
      }
    });
    c.font = `21px ${getComputedStyle(document.body).getPropertyValue('--font-hand')}`;
    c.fillStyle = TOON.day[1];
    const n = Math.floor(this.slip);
    for (let i = 0; i <= n; i += 22) c.fillText('a'.repeat(Math.min(22, n - i)), 26, 178 + (i / 22) * 21);
    const cx = 27 + (n % 22) * c.measureText('a').width;
    if (n || this.t % 1 < 0.6) c.fillRect(cx, 162 + Math.floor(n / 22) * 21, 2.4, 19);
  }
  protected paint() {}
}

// ── 글 없이 지나가는 작은 컷 ──
/** 위에서 내려다본 연습장. 연필이 지나가면 괴물과 말판이 생겨납니다. */
export class Pad extends Scene {
  private readonly path: Pt[][] = [
    Array.from({ length: 30 }, (_, i): Pt => [-78 + Math.cos(i / 4.6 - 1.4) * 27, 4 + Math.sin(i / 4.6 - 1.4) * 26]),
    [[-98, -14], [-106, -42], [-86, -24]],
    [[-70, -24], [-52, -44], [-57, -15]],
    [[-90, -2], [-87, 3]],
    [[-68, -2], [-65, 3]],
    Array.from({ length: 9 }, (_, i): Pt => [-92 + i * 3.6, 13 + Math.sin((i / 8) * Math.PI) * 6]),
    ...[0, 1, 2, 3, 4].map((i): Pt[] => {
      const [x, y, r] = [24 + i * 24, 34 - i * 15, 9];
      return [[x - r, y - r], [x + r, y - r + 1], [x + r - 1, y + r], [x - r, y + r - 1], [x - r, y - r]];
    }),
    [[126, -46], [127, -76], [143, -68], [127, -60]],
  ];
  private get tip() {
    const q = clamp(this.u * 1.25) * this.path.length;
    const i = Math.min(this.path.length - 1, Math.floor(q));
    return { i, e: i === this.path.length - 1 && q >= this.path.length ? 1 : q - i };
  }
  light(c: Ctx) {
    rider(c, 'page', 0, 0, 1);
    const { i, e } = this.tip;
    c.lineJoin = c.lineCap = 'round';
    let hand: Pt = [0, 0];
    this.path.forEach((l, j) => {
      if (j > i) return;
      const go = (j < i ? 1 : ease(e * 1.25)) * (l.length - 1);
      const color = j < 6 ? PENCILS.lavender : j < 11 ? [PENCILS.blue, PENCILS.clay, PENCILS.sage, PENCILS.ochre, PENCILS.blue][j - 6] : PENCILS.clay;
      if (j === 0 && i > 0) {
        c.fillStyle = alpha(PENCILS.lavender, 0.45 * clamp(i + e - 1));
        c.beginPath();
        l.forEach(([x, y]) => c.lineTo(x, y));
        c.fill();
      }
      for (const [w, ink] of [[4.6, alpha(color, 0.8)], [1.7, BLACK]] as const) {
        c.strokeStyle = ink;
        c.lineWidth = w;
        c.beginPath();
        l.forEach(([x, y], n) => n <= go && c.lineTo(x, y));
        const n = Math.floor(go);
        if (n < l.length - 1) c.lineTo((hand = [lerp(l[n][0], l[n + 1][0], go - n), lerp(l[n][1], l[n + 1][1], go - n)])[0], hand[1]);
        else hand = l[l.length - 1];
        c.stroke();
      }
    });
    const [x, y] = [hand[0] + wave(this.t, 0.5) * 0.7, hand[1]];
    const away = span(this.u, 0.82, 0.95) * 90;
    rider(c, 'stub', x + 38 + away, y - 34 + away * 0.7, 1, -42);
    rider(c, 'grip', x + 20 + away, y - 8 + away * 0.7, 1.05, -8);
  }
  protected paint() {}
}

const SEG: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd' };
const BAR: Record<string, [number, number, number]> = { a: [0, -20, 90], b: [9, -10, 0], c: [9, 10, 0], d: [0, 20, 90], e: [-9, 10, 0], f: [-9, -10, 0], g: [0, 0, 90] };
/** 머리맡의 전자시계. 한 시에서 네 시 반까지 넘어갑니다. */
export class Clock extends Scene {
  light(c: Ctx) {
    const min = 60 + Math.floor((ease(this.u * 1.1) * 210) / 10) * 10;
    const text = `0${Math.floor(min / 60)}${Math.floor((min % 60) / 10)}0`;
    glow(c, 0, 0, 110, LAMP, 0.3);
    rider(c, 'clock', 0, 0, 1);
    [...text].forEach((n, i) => {
      const x = [-37, -14, 14, 37][i];
      for (const s of SEG[n]) {
        const [dx, dy, deg] = BAR[s];
        rider(c, 'seg', x + dx * 0.86, -1 + dy * 0.86, 0.86, deg);
      }
    });
    if (this.t % 1 < 0.62) for (const y of [-7, 6]) rider(c, 'seg', 0, y, 0.26);
  }
  protected paint() {}
}

/** 축제 화면을 들여다보는 손. 지도에 핀이 꽂히고 공연 시각이 줄줄이 나타납니다. */
export class Phone extends Scene {
  light(c: Ctx) {
    const y0 = wave(this.t, 3.4) * 1.6;
    c.save();
    c.translate(0, y0);
    glow(c, 0, -20, 120, LAMP, 0.55);
    rider(c, 'grab', 0, 0, 1);
    c.beginPath();
    c.rect(-32, -79, 64, 138);
    c.clip();
    c.fillStyle = alpha(PENCILS.sage, 0.5);
    c.fillRect(-32, -66, 64, 58);
    c.strokeStyle = alpha(BLACK, 0.3);
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-34, -28);
    c.quadraticCurveTo(-6, -50, 34, -34);
    c.moveTo(-6, -68);
    c.quadraticCurveTo(-2, -34, 10, -6);
    c.stroke();
    [[-19, -40, PENCILS.clay], [6, -52, PENCILS.blue], [18, -24, PENCILS.ochre], [-8, -18, PENCILS.lavender]].forEach(([x, y, tone], i) => {
      const k = pop(this.u * 10, 1 + i * 0.9, 0.7);
      if (k < 0.02) return;
      c.save();
      c.translate(x as number, y as number);
      c.scale(k, k);
      c.fillStyle = tone as string;
      c.strokeStyle = BLACK;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-11, -13, -6, -20, 0, -20);
      c.bezierCurveTo(6, -20, 11, -13, 0, 0);
      c.fill();
      c.stroke();
      c.restore();
    });
    for (let i = 0; i < 4; i++) {
      const a = span(this.u, 0.34 + i * 0.09, 0.44 + i * 0.09);
      c.globalAlpha = a;
      c.fillStyle = [PENCILS.clay, PENCILS.blue, PENCILS.ochre, PENCILS.lavender][i];
      c.fillRect(-27, 0 + i * 14 + (1 - a) * 8, 13, 8);
      c.fillStyle = alpha(BLACK, 0.55);
      c.fillRect(-9, 1 + i * 14 + (1 - a) * 8, 30 - (i % 2) * 9, 2.6);
      c.fillRect(-9, 6 + i * 14 + (1 - a) * 8, 18, 1.8);
    }
    c.globalAlpha = 1;
    c.restore();
  }
  protected paint() {}
}
