/**
 * 취준 일기의 이야기. 이미 올린 일기에 있는 일만 그립니다. 글은 page-copy.json 의 '/diary' '취준 이야기 N장 …' 에 있습니다.
 * 지금 쓰는 중인 책이라 마지막 장은 끝맺지 않고 열어 둡니다. 새 장을 더할 때는 마지막 장 앞에 넣습니다.
 */
import { PAPER, PENCILS, TOON } from '@ds/tokens';
import { Cat } from '@/app/about/puppet/cat';
import { during, type Painter, type Pt, type Script, type Tint } from '@/app/about/puppet/painter';
import { SIT, STAND, type Pose } from '@/app/about/puppet/person';
import { BENCH, LIGHT, OUTFIT, Scene, burst, doodle, friend } from '@/app/about/puppet/scenes';
import { BLACK, LAMP, alpha, at, bit, duo, glow, mix, pan, seed, star, type Duo, type Spec } from '@/app/about/toon/set';
import { box, bubble, clamp, desk, ease, lerp, line, oval, pen, pop, rough, solid, steam, wave, type Ctx } from './props';

const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const view = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
/** 창밖(myroom)의 하늘 */
const outside = (c: Ctx, [top, low]: Duo) => {
  const [[x0, y0], [x1, y1]] = [at(560, 96), at(1330, 630)];
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, top);
  g.addColorStop(1, low);
  c.fillStyle = g;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
};

// ── 1. 쌓여 가는 할 일 ──
const TODO = ['코딩 테스트', '이력서', '기업 리스트', '공부', '운동'];
const HUG: Partial<Pose> = { ...SIT, tilt: 13, curve: 34, ax: 82, ay: -9, bx: 92, by: -9, mx: 74, my: -46, nx: 82, ny: -50, head: 20, neck: 3, up: 0, eye: 0.7, smile: -0.4 };
class Pile extends Scene {
  private me = this.add(OUTFIT.nights[1], 90, 1.16, HUG);
  private n = 0; // 쌓인 묶음
  private taken = -9;
  constructor() {
    super();
    this.play(this.stacks(), this.stares());
  }
  tap = () => {
    if (this.taken < 0 && this.n > 5) this.taken = this.t;
  };
  done = () => this.taken > 0 && this.t - this.taken > 3.4;
  target = () => (this.taken < 0 && this.n > 7 ? { x: 340, y: this.top - 10, r: 40 } : null);
  private get top() {
    return -8 - Math.min(this.n, 10) * 25;
  }
  private *stacks(): Script {
    yield 0.6;
    while (this.n < 10) {
      this.n += 0.1;
      yield lerp(0.06, 0.025, this.n / 10);
    }
    for (let s = 0; s < 4.6 && this.taken < 0; s += 0.1) yield 0.1;
    this.tap();
  }
  private *stares(): Script {
    const { me } = this;
    while (this.taken < 0) {
      me.to(this.t % 5 < 2.2 && this.n > 3 ? { ...HUG, up: 1, gx: 1, gy: -0.8, head: lerp(4, -20, this.n / 10), eye: 1 } : HUG, 0.9);
      yield 0.4;
    }
    me.hand = me.farHand = 'hand-open';
    me.to({ ...SIT, up: 1, gx: 1, gy: -0.6, head: -12, mx: 82, my: -84, ma: -30, nx: 92, ny: -88, na: -20, eye: 1, smile: 0 }, 0.6);
    yield 1.3;
    me.hand = me.farHand = 'hand-type';
    me.hold = (p) => p.sprite('pencil', 9, 4, 26, 1);
    me.to({ ...SIT, tilt: 13, curve: 28, up: 0, head: 14, mx: 78, my: -62, ma: 10, nx: 100, ny: -60, smile: 0.3 }, 0.6);
    yield 0.6;
    for (let i = 0; ; i++) {
      doodle(me, 76, -62, 10, i);
      yield 0.13;
    }
  }
  under(c: Ctx) {
    outside(c, duo(TOON.dusk, TOON.late, 0.55));
    for (let i = 0; i < 16; i++) star(c, i, 160 + seed(i) * 290, -390 + seed(i, 2) * 150, 0.9 + seed(i, 3), 0.6 + 0.3 * Math.sin(this.t + i));
  }
  light(c: Ctx) {
    const near = this.taken > 0 ? span(this.t - this.taken, 0.6, 2) : 0;
    glow(c, 170, -110, 200, LAMP, 0.2 + 0.6 * near);
  }
  over(c: Ctx) {
    const lean = Math.sin(this.t * 1.3) * 0.8 * (this.n / 10);
    const gone = this.taken > 0 ? ease((this.t - this.taken) / 1.1) : 0;
    for (let i = 0; i < 10; i++) {
      if (this.n < i) break;
      const drop = clamp((this.n - i) * 1.6);
      const last = i === 9;
      let [x, y, deg] = [340 + (seed(i, 3) - 0.5) * 26 + lean * i * 0.9, -22 - i * 25 - (1 - ease(drop)) * 170, (seed(i, 4) - 0.5) * 8 + lean * 0.5];
      if (last && gone) [x, y, deg] = [lerp(x, 196, gone), lerp(y, -78, gone) - Math.sin(gone * Math.PI) * 40, lerp(deg, -7, gone)];
      c.save();
      c.globalAlpha = Math.min(1, drop * 3);
      c.translate(x, y);
      c.rotate((deg * Math.PI) / 180);
      const w = (last && gone ? lerp(1, 0.68, gone) : 1) * (54 + seed(i, 5) * 12);
      const tone = [PENCILS.ochre, PENCILS.sky, PENCILS.sage, PENCILS.rose, PENCILS.oat][(i * 2) % 5];
      for (let q = 2; q >= 0; q--) rough(c, [[-w + q, -11 + q * 7], [w - q * 2, -11.500 + q * 7], [w - q, -4 + q * 7], [-w + q * 2, -4 + q * 7]], q ? mix(PAPER, tone, 0.18) : mix(PAPER, tone, 0.62), 1.4);
      if (i % 2 || last) pen(c, TODO[Math.floor(i / 2) % 5], 0, -1, 17, { color: BLACK });
      c.restore();
    }
  }
  protected paint(p: Painter) {
    this.me.draw(p);
  }
}

// ── 2. 방향 ──
/** 별을 이어 가면 화살표가 됩니다. */
const WAY: Pt[] = [[176, -236], [232, -262], [292, -258], [352, -294], [408, -312], [460, -340]];
class Heading extends Scene {
  private pal = this.add(friend('head-short', 'moss', { legs: 'slacks', neck: 'collar', inner: [1, 1, 1] }), 74, 1.08, { ...SIT, up: 1, gx: 1, gy: -0.4, head: -8, mx: 72, my: -48, nx: 82, ny: -50 });
  private me = this.add(OUTFIT.roof, 300, 1.08, { ...SIT, up: 1, gx: 1, gy: -0.4, head: -4, mx: 72, my: -48, nx: 82, ny: -50 });
  private lit = 0; // 이은 별의 수
  private shown = 0;
  private met = -9;
  private touched = false;
  constructor() {
    super();
    this.play(this.talks(), this.alone());
  }
  rub = (x: number, y: number) => {
    const next = WAY[this.lit];
    if (!next || Math.hypot(next[0] - x, next[1] - y) > 42) return false;
    this.touched = true;
    this.join();
    return true;
  };
  private join() {
    this.lit = Math.min(WAY.length, this.lit + 1);
    if (this.lit === WAY.length && this.met < 0) this.met = this.t;
  }
  done = () => this.met > 0 && this.t - this.met > 3;
  target = () => (this.t > 4.6 && !this.touched && this.lit < 1 ? { x: 300, y: -270, r: 30, path: WAY } : null);
  private *alone(): Script {
    for (let s = 0; s < 8 || (this.touched && s < 12 && this.met < 0); s += 0.1) yield 0.1;
    while (this.lit < WAY.length) {
      this.join();
      yield 0.3;
    }
  }
  private *talks(): Script {
    const { me, pal } = this;
    yield 0.8;
    me.face = -1;
    me.to({ gy: 0, head: 0, brow: 0.6 }, 0.5); // 왜 나를 높게 봐 주는지 묻습니다
    yield 1.8;
    pal.hand = 'hand-open';
    while (this.met < 0) {
      pal.to({ mx: 88, my: -112, ma: -50 - 6 * wave(this.t, 2), up: 1, gx: 1, gy: -0.9, head: -17, smile: 0.7 }, 0.7);
      if (this.lit) {
        me.face = 1;
        me.to({ up: 1, gx: 1, gy: -1, head: -17, brow: 0.4 }, 0.6);
      }
      yield 0.2;
    }
    me.face = 1;
    me.to({ up: 1, gx: 1, gy: -1, head: -20, smile: 1, brow: 0, tilt: 0 }, 0.7);
    pal.hand = 'hand-type';
    pal.to({ ...SIT, mx: 72, my: -48, nx: 82, ny: -50, up: 1, gx: 1, gy: -0.6, head: -10, smile: 0.9 }, 0.9);
  }
  protected tick(dt: number) {
    this.shown += (this.lit - this.shown) * (1 - Math.exp(-dt * 6));
  }
  under(c: Ctx) {
    for (let i = 0; i < 100; i++) star(c, i, -200 + seed(i) * 900, -430 + seed(i, 2) * 300, 0.8 + seed(i, 3) * 1.3, 0.3 + 0.4 * Math.abs(Math.sin(this.t * 0.8 + i)));
    glow(c, 460, -340, 130, LAMP, 0.7 * (this.met > 0 ? span(this.t - this.met, 0, 1.4) : 0));
  }
  light(c: Ctx) {
    // 이은 길
    const n = clamp(this.shown - 1, 0, WAY.length - 1);
    if (n > 0.02) {
      const i = Math.min(WAY.length - 2, Math.floor(n));
      const pts = [...WAY.slice(0, i + 1), [lerp(WAY[i][0], WAY[i + 1][0], n - i), lerp(WAY[i][1], WAY[i + 1][1], n - i)] as Pt];
      c.lineCap = c.lineJoin = 'round';
      for (const [w, a] of [[7, 0.2], [2.6, 0.95]]) {
        c.strokeStyle = alpha(LAMP, a);
        c.lineWidth = w;
        c.beginPath();
        pts.forEach(([x, y]) => c.lineTo(x, y));
        c.stroke();
      }
    }
    const s = this.t - this.met;
    if (this.met > 0) {
      const [x, y] = WAY[5];
      c.strokeStyle = LAMP;
      c.lineWidth = 3;
      for (const d of [[-31, 3], [-13, 27]]) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + d[0] * ease(s * 2), y + d[1] * ease(s * 2));
        c.stroke();
      }
    }
    WAY.forEach(([x, y], i) => {
      const on = i < this.lit;
      bit(c, 'star-1', x, y, (on ? 2.1 : 1.3) * (1 + 0.1 * Math.sin(this.t * 3 + i)), this.t * (on ? 9 : 2) + i * 30, on ? 1 : 0.75);
      if (on) glow(c, x, y, 30, LAMP, 0.6);
    });
  }
  over(c: Ctx) {
    const s = this.t - 1.2;
    bubble(c, 282, -190, 62, 46, pop(s, 0, 0.4) * (this.lit ? 0 : 1 - span(s, 3.4, 3.8)), 1, () => pen(c, '왜?', 0, 2, 27, { color: BLACK }));
  }
  protected paint(p: Painter) {
    // 등 뒤에 쌓아 둔 것들. 형은 여기를 보지 않습니다.
    for (let i = 0; i < 6; i++) solid(p, box(-34 + (i % 2) * 6, -14 - i * 13, 62 - (i % 3) * 6, 12), ([[0.62, 0.7, 0.86], [0.86, 0.72, 0.5], [0.66, 0.74, 0.62]] as Tint[])[i % 3], 1.2);
    this.pal.draw(p);
    this.me.draw(p);
  }
}

// ── 3. 커피챗 ──
class Coffee extends Scene {
  private pro = this.add(friend('head-short', 'navy', { legs: 'slacks', neck: 'collar', inner: [1, 1, 1] }), 432, 1.16, { ...BENCH, tilt: 7, mx: 58, my: -104, ma: -20, nx: 64, ny: -84, up: 1, gx: 1, head: 0 }, -1);
  private me = this.add(OUTFIT.beside, 106, 1.16, { ...BENCH, tilt: 11, mx: 56, my: -112, ma: -50, nx: 74, ny: -86, head: 9, up: 0 });
  private down = -9;
  private asked = false;
  private who = -1;
  private said = 0;
  private n = 0;
  constructor() {
    super();
    this.pro.hold = (p) => {
      solid(p, [[-1, -13], [17, -13], [15, 5], [1, 5]], [0.98, 0.95, 0.88], 1.2);
      line(p, [[17, -9], [22, -7], [21, 0], [16, 1]], 1.1);
    };
    this.play(this.talks());
  }
  tap = () => {
    this.asked = true;
  };
  done = () => this.down > 0 && this.t - this.down > 7;
  target = () => (this.t > 2.2 && !this.asked ? { x: 186, y: -118, r: 34 } : null);
  private *talks(): Script {
    const { me, pro } = this;
    for (let i = 0; !this.asked && this.t < 7; i++) {
      me.to({ up: i % 5 === 4 ? 1 : 0, head: i % 5 === 4 ? 0 : 10 + (i % 2) * 3, brow: 0.5 }, 0.5);
      pro.to({ mx: i % 6 < 2 ? 50 : 60, my: i % 6 < 2 ? -128 : -100, ma: -20, head: i % 6 < 2 ? -6 : 2, smile: 0.5 }, 0.6);
      yield 0.5;
    }
    this.asked = true;
    this.down = this.t;
    me.to({ mx: 70, my: -88, ma: 0, up: 1, gx: 1, gy: 0, head: -3, smile: 0.6, brow: 0, tilt: 8 }, 0.5);
    yield 1;
    me.hand = 'hand-open';
    for (let i = 0; ; i++) {
      this.who = i % 2;
      this.said = this.t;
      this.n = i;
      const [a, b] = this.who ? [pro, me] : [me, pro];
      a.to({ ...(a === me ? { mx: 74, my: -112, ma: -44 } : { mx: 56, my: -100, ma: -20 }), head: -5, smile: 0.9, tilt: 13 }, 0.4);
      b.to({ ...(b === me ? { mx: 66, my: -88, ma: 0 } : { mx: 60, my: -100 }), head: 2, smile: 0.6, tilt: 9 }, 0.5);
      yield 0.5;
      for (const h of [8, 0, 7]) {
        b.to({ head: h }, 0.2);
        yield 0.24;
      }
      yield 0.5;
    }
  }
  light(c: Ctx) {
    glow(c, 270, -230, 250, LAMP, 0.4 + (this.down > 0 ? 0.3 * span(this.t - this.down, 0, 1.4) : 0));
  }
  over(c: Ctx) {
    // 질문을 잔뜩 적은 긴 종이. 내려놓으면 도르르 말립니다.
    const s = this.down > 0 ? this.t - this.down : 0;
    const roll = ease(s / 0.8);
    const long = lerp(152, 17, roll) * pop(this.t, 0.2, 0.7);
    const [x, y] = [lerp(182, 226, roll), lerp(-152, -106, roll)];
    const sway = (q: number) => Math.sin(this.t * 1.4 + q * 2.6) * 4 * q * (1 - roll);
    const side = (d: number): Pt[] => Array.from({ length: 13 }, (_, i) => [x + d + sway(i / 12), y + (long * i) / 12]);
    rough(c, [...side(-19), ...side(19).reverse()], mix(PAPER, LAMP, 0.08), 1.7);
    if (roll < 0.5)
      for (let i = 0; i < 9; i++) {
        const q = (i + 0.7) / 9.6;
        c.strokeStyle = alpha(BLACK, 0.62);
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(x - 13 + sway(q), y + long * q);
        c.lineTo(x + 6 - (i % 3) * 4 + sway(q), y + long * q + 0.6);
        c.stroke();
        pen(c, '?', x + 13 + sway(q), y + long * q, 14, { color: BLACK });
      }
    if (this.who < 0) return;
    const k = pop(this.t - this.said, 0, 0.4);
    const why = this.who === 0;
    bubble(c, why ? 176 : 360, -236 + wave(this.t, 2.2) * 2, 76, 52, k * (1 + Math.min(4, this.n) * 0.04), why ? -1 : 1, () => {
      if (why) return pen(c, '왜?', 0, 2, 33, { color: BLACK });
      c.strokeStyle = BLACK;
      c.lineWidth = 3;
      c.lineCap = 'round';
      const q = clamp((this.t - this.said) * 1.6);
      if (this.n % 4 === 1) for (let i = 0; i < 2; i++) (c.beginPath(), c.moveTo(-24, -7 + i * 14), c.lineTo(-24 + (i ? 32 : 47) * q, -6 + i * 14), c.stroke());
      else {
        c.beginPath();
        for (let i = 0; i <= 16 * q; i++) c.lineTo(-24 + i * 3, Math.sin(i * 1.1) * 9);
        c.stroke();
      }
    });
  }
  protected paint(p: Painter) {
    for (const x of [106, 432]) this.put(p, 'stool', x, -38.5, 0, 1, 1, 0.64);
    this.pro.draw(p);
    desk(p, 196, 352, -88, [0.72, 0.5, 0.38]);
    solid(p, [[254, -88], [274, -88], [271, -106], [257, -106]], [0.98, 0.95, 0.88], 1.2);
    line(p, [[274, -102], [280, -100], [279, -93], [273, -92]], 1.2);
    steam(p, 265, -112, this.t, 0.4, 2);
    this.me.draw(p);
  }
}

// ── 4. 기반 다지기 ──
class Basis extends Scene {
  private me = this.add({ head: 'head', top: 'cloth', sleeve: 'sleeve-cloth', tint: [0.9, 0.75, 0.5], legs: 'slacks', neck: 'crew' }, 252, 1.2, { ...STAND, up: 1, gx: 1 });
  private go = 0;
  private want = 46;
  private speed = 0;
  private taps = 0;
  private hit = -9;
  tap = () => {
    this.taps++;
    this.hit = this.t;
    this.want = Math.min(175, this.want + 52);
  };
  done = () => this.taps > 1 && this.t - this.hit > 2.6;
  target = () => (this.t > 1.8 && this.taps < 1 ? { x: 356, y: -146, r: 26 } : null);
  protected tick(dt: number) {
    if (this.t > 7) this.want = Math.max(this.want, 130);
    if (this.t - this.hit > 5) this.want = Math.max(this.t > 7 ? 120 : 46, this.want - dt * 10); // 지치지 않을 만큼으로 돌아옵니다
    this.speed += (this.want * span(this.t, 0.4, 1.4) - this.speed) * (1 - Math.exp(-dt * 2));
    this.go += this.speed * dt;
    const { me } = this;
    me.pace = this.speed > 6 ? this.speed : 0;
    me.x = 252 + Math.sin(this.t * 0.9) * 4;
    const run = clamp((this.speed - 80) / 80);
    me.to({ tilt: lerp(2, 7, run), smile: lerp(0.1, 0.7, run), head: lerp(0, -5, run), brow: run * -0.4 }, 0.5);
  }
  under(c: Ctx) {
    glow(c, 420, -300, 260, LAMP, 0.7);
  }
  light(c: Ctx) {
    glow(c, 440, -250, 230, LAMP, 0.4);
  }
  over(c: Ctx) {
    if (this.speed > 100)
      for (let i = 0; i < 4; i++) {
        const q = (this.t * 1.1 + i / 4) % 1;
        c.fillStyle = alpha(PAPER, 0.9 * (1 - q));
        c.beginPath();
        c.ellipse(238 - q * 52 - i * 4, -206 + q * q * 70 - seed(i, 2) * 24, 2.6, 3.8, 0.6, 0, 7);
        c.fill();
      }
  }
  protected paint(p: Painter) {
    // 러닝머신
    const grey: Tint = [0.52, 0.54, 0.6];
    solid(p, [[160, -10], [372, -10], [376, 8], [156, 8]], grey, 1.7);
    solid(p, [[168, -14], [364, -14], [366, -7], [166, -7]], [0.3, 0.3, 0.34], 1.3);
    for (let i = 0; i < 7; i++) {
      const x = 362 - ((this.go + i * 28) % 194);
      line(p, [[x, -12.500], [x - 5, -8]], 1.1, 0.8, [6, 6, 6]);
    }
    p.group(0, -13, 0, 1, 1, () => this.me.draw(p));
    solid(p, [[350, -10], [359, -10], [372, -138], [363, -139]], grey, 1.5);
    solid(p, [[342, -138], [384, -158], [390, -147], [348, -127]], [0.34, 0.36, 0.42], 1.6);
    solid(p, [[350, -138], [376, -151], [379, -146], [353, -133]], [0.98, 0.78, 0.42], 0.9);
    burst(p, 358, -156, (this.t - this.hit) / 0.5, 6, 14, LIGHT);
  }
}

// ── 5. 아직 쓰는 중 ──
/** 벽에 붙는 일기 한 장의 자리. myroom 의 왼쪽 벽입니다. */
const PINS: Pt[] = [[-6, -322], [44, -338], [-22, -262], [32, -272], [84, -300], [6, -204], [60, -212]];
class Writing extends Scene {
  private me = this.add(OUTFIT.now, 186, 1.12, { ...SIT, tilt: 13, curve: 28, mx: 78, my: -62, ma: 14, nx: 96, ny: -62, head: 13, up: 0 });
  private flown: number[] = [];
  constructor() {
    super();
    this.me.hold = (p) => p.sprite('pencil', 9, 4, 26, 1);
    this.cat = new Cat();
    [this.cat.x, this.cat.k, this.cat.face, this.cat.turned] = [388, 0.94, -1, -1];
    this.cat.to('sleep', 0.1);
    this.play(this.writes(), this.turns());
  }
  private send() {
    if (this.flown.length < PINS.length) this.flown.push(this.t);
  }
  tap = () => this.send();
  target = () => (this.t > 2.4 && this.flown.length < 2 ? { x: 292, y: -74, r: 30 } : null);
  private *turns(): Script {
    yield 4;
    for (;;) {
      this.send();
      yield 2.4;
    }
  }
  private *writes(): Script {
    const { me } = this;
    for (let i = 0; ; i++) {
      const s = this.t - (this.flown.at(-1) ?? -9);
      if (s < 1.2) me.to({ up: 1, gx: -0.4, gy: -0.9, head: -14, smile: 0.8 }, 0.5);
      else {
        doodle(me, 76, -62, 11, i);
        me.to({ up: 0, head: 13, smile: 0.3 }, 0.5);
      }
      yield 0.13;
    }
  }
  get dawn() {
    return span(this.t, 3, 13);
  }
  under(c: Ctx) {
    outside(c, duo(TOON.late, TOON.dawn, this.dawn));
    for (let i = 0; i < 22; i++) star(c, i, 160 + seed(i) * 290, -390 + seed(i, 2) * 160, 0.9 + seed(i, 3), (1 - this.dawn) * (0.6 + 0.3 * Math.sin(this.t + i)));
    glow(c, 400, -214 - this.dawn * 30, 100, LAMP, 0.9 * this.dawn);
  }
  light(c: Ctx) {
    glow(c, 236, -90, 230, LAMP, 0.62);
  }
  over(c: Ctx) {
    this.flown.forEach((t, i) => {
      const q = ease((this.t - t) / 1.5);
      const [x, y] = [lerp(292, PINS[i][0], q), lerp(-78, PINS[i][1], q) - Math.sin(q * Math.PI) * 34];
      const deg = lerp(-8, (seed(i, 3) - 0.5) * 12, q) + Math.sin(q * Math.PI * 2) * 26;
      c.save();
      c.translate(x, y);
      c.rotate((deg * Math.PI) / 180);
      const k = lerp(0.6, 1, q);
      c.scale(k * (1 - 0.4 * Math.sin(q * Math.PI)), k);
      rough(c, [[-21, -26], [21, -27], [22, 26], [-21, 27]], mix(PAPER, [PENCILS.ochre, PENCILS.sky, PENCILS.rose, PENCILS.sage][i % 4], 0.24), 1.6);
      c.strokeStyle = alpha(BLACK, 0.55);
      c.lineWidth = 1.8;
      c.lineCap = 'round';
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.moveTo(-14, -14 + j * 8);
        c.lineTo(j === 4 ? 0 : 12 - ((i + j) % 3) * 4, -14.500 + j * 8);
        c.stroke();
      }
      c.fillStyle = alpha(PENCILS.ochre, 0.85 * q);
      c.fillRect(-8, -31, 16, 8);
      c.restore();
    });
  }
  protected paint(p: Painter) {
    this.cat!.draw(p);
    this.me.draw(p);
    // 무릎에 펼친 일기장
    const { rest, x, k } = this.me;
    p.group(x + rest.x * k + 2, rest.y * k - 3, -6, 1.1, 1.1, () => {
      solid(p, [[-46, 1], [-4, 4], [38, 1], [40, 6], [-4, 9], [-48, 6]], [0.8, 0.5, 0.38], 1.3);
      solid(p, [[-44, 0], [-24, -4], [-4, 2], [-4, 6], [-44, 4]], [0.98, 0.96, 0.9], 1.1);
      solid(p, [[36, 0], [16, -4], [-4, 2], [-4, 6], [36, 4]], [0.98, 0.96, 0.9], 1.1);
    });
  }
}

/** 칸 이름은 tales.ts 의 짜임, public/about/toon/still-이름.webp 와 함께 씁니다. */
export const PANELS: Record<string, Spec> = {
  pile: { make: () => new Pile(), set: 'myroom', sky: duo(TOON.grey, TOON.dusk, 0.35), cam: (u) => view(lerp(252, 246, u), -166, lerp(480, 440, ease(u)), 380) },
  heading: { make: () => new Heading(), set: 'night', sky: TOON.town, cam: (u) => view(262, lerp(-190, -196, u), lerp(560, 530, ease(u)), 410) },
  coffee: { make: () => new Coffee(), set: 'table', sky: TOON.fall, cam: (u) => pan(view(266, -156, 540, 380), view(270, -156, 470, 350), ease(u)) },
  basis: { make: () => new Basis(), set: 'gym', sky: duo(TOON.day, TOON.dawn, 0.4), cam: (u) => view(lerp(232, 252, u), -156, lerp(500, 440, ease(u)), 370) },
  writing: { make: () => new Writing(), set: 'myroom', sky: (s) => duo(TOON.dusk, TOON.noon, (s as Writing).dawn * 0.75), cam: (u) => view(lerp(236, 214, u), lerp(-168, -178, u), lerp(480, 520, ease(u)), 400) },
};
