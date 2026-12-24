/**
 * 군대 일기의 이야기. 이미 올린 일기에 있는 일만 그립니다. 글은 page-copy.json 의 '/diary' '군대 이야기 N장 …' 에 있습니다.
 */
import { PAPER, PENCILS, TOON } from '@ds/tokens';
import { during, type Painter, type Pt, type Script } from '@/app/about/puppet/painter';
import { SIT, STAND, type Pose } from '@/app/about/puppet/person';
import { BENCH, LIGHT, Scene, burst, friend } from '@/app/about/puppet/scenes';
import { BLACK, LAMP, alpha, at, bit, duo, glow, mix, pan, seed, star, type Duo, type Spec } from '@/app/about/toon/set';
import { Drift, TO_HEART, bowl, box, bubble, cap, clamp, desk, ease, helmet, lerp, line, notebook, offHelmet, oval, pack, pen, pop, rifle, rough, soldier, solid, steam, wave, type Ctx } from './props';

const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const view = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });

// ── 1. 마지막 만찬 ──
const DULL: Partial<Pose> = { ...BENCH, tilt: 13, mx: 44, my: -58, ma: 30, nx: 50, ny: -56, na: 30, head: 17, up: 0, eye: 0.8, smile: -0.5 };
class Feast extends Scene {
  private me = this.add({ head: 'head', top: 'padding', sleeve: 'sleeve-padding', tint: [0.42, 0.5, 0.72], neck: 'crew' }, 418, 1.14, DULL, -1);
  private mom = this.add(friend('head-bob', 'clay', { legs: 'slacks' }), 172, 1.06, { ...BENCH, tilt: 9, mx: 54, my: -74, nx: 62, ny: -72, head: 2, up: 1, gx: 1 });
  private dad = this.add(friend('head-short', 'ash', { neck: 'collar', inner: [1, 1, 1], legs: 'slacks' }), 66, 1.24, { ...STAND, mx: 44, my: -118, ma: -40, nx: 52, ny: -116, na: -40, up: 1, gx: 1 });
  private shot = -9;
  private asked = false;
  constructor() {
    super();
    this.dad.hold = (p) => p.sprite('mini-phone', 6, -9, 10, 1.7, 2.3);
    this.play(this.eats(), this.films(), this.cooks());
  }
  tap = () => {
    this.asked = true;
  };
  done = () => this.shot > 0;
  target = () => (this.t > 2.4 && !this.asked ? { x: 122, y: -156, r: 27 } : null);
  private *films(): Script {
    const { dad } = this;
    for (let i = 0; !this.asked && this.t < 7.5; i++) {
      dad.to({ mx: 44 + (i % 2) * 4, my: -118 - (i % 2) * 3, tilt: i % 3 ? 3 : 8, head: i % 2 ? 4 : -2, smile: 0.8 }, 0.7);
      yield 0.7;
    }
    this.asked = true;
    this.shot = this.t;
    dad.to({ smile: 1, head: -4 }, 0.3);
  }
  private *eats(): Script {
    const { me } = this;
    while (this.shot < 0) {
      me.to(DULL, 0.8);
      yield 0.4;
    }
    me.to({ ...DULL, up: 1, gx: 1, gy: -0.3, head: -2, tilt: 6, smile: 0.6, brow: 0.7 }, 0.4); // 마지못해 웃어 보이고
    yield 1.7;
    me.to(DULL, 1);
  }
  private *cooks(): Script {
    const { mom } = this;
    for (let i = 0; ; i++) {
      mom.to(i % 4 < 2 ? { mx: 84, my: -92, ma: 30, up: 0, head: 9, smile: 0.4 } : { mx: 60, my: -76, ma: 6, up: 1, gx: 1, gy: -0.2, head: -1, smile: 0.7 }, 0.8);
      yield 1.1;
    }
  }
  light(c: Ctx) {
    const [x, y] = [292, -300];
    c.strokeStyle = BLACK;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x, -432);
    c.lineTo(x, y);
    c.stroke();
    rough(c, [[x - 11, y - 3], [x + 11, y - 3], [x + 27, y + 15], [x - 27, y + 15]], mix(TOON.fall[0], BLACK, 0.25));
    glow(c, x, y + 26, 190, LAMP, 0.9);
    bit(c, 'bulb', x, y + 14, 1.1);
  }
  over(c: Ctx) {
    const k = pop(this.t, 1.1, 0.5) * (this.shot > 0 ? 1 - span(this.t - this.shot, 1.8, 2.1) : 1);
    bubble(c, 158, -262 + wave(this.t, 2.6) * 2, 104, 42, k, -1, () => pen(c, '웃어 봐!', 0, 1, 27, { color: BLACK }));
    const s = this.t - this.shot;
    if (this.shot > 0 && s < 0.7) {
      c.fillStyle = alpha(PAPER, 0.78 * (1 - s / 0.7) ** 2);
      c.fillRect(-900, -900, 2400, 1500);
    }
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.put(p, 'stool', 172, -38.5, 0, 1, 1, 0.64);
    this.put(p, 'stool', 418, -38.5, 0, 1, 1, 0.64);
    this.dad.draw(p);
    this.mom.draw(p);
    desk(p, 214, 372, -80, [0.7, 0.47, 0.34]);
    // 불판과 고기
    solid(p, [[262, -80], [326, -80], [319, -92], [269, -92]], [0.32, 0.33, 0.36], 1.2);
    solid(p, oval(294, -93, 38, 6), [0.45, 0.45, 0.48], 1.3);
    for (let i = 0; i < 5; i++) solid(p, oval(272 + i * 11, -96 - (i % 2) * 1.6, 7, 2.8, 10), i % 2 ? [0.72, 0.36, 0.3] : [0.84, 0.5, 0.42], 0.8);
    bowl(p, 238, -80, 0.8, [0.98, 0.95, 0.88], [0.98, 0.97, 0.93]);
    bowl(p, 350, -80, 0.8, [0.98, 0.95, 0.88], [0.98, 0.97, 0.93]);
    steam(p, 294, -106, t, 0.5, 4);
    this.me.draw(p);
    burst(p, 126, -170, (t - this.shot) / 0.6, 7, 17, LIGHT);
  }
}

// ── 2. 벚꽃 길 ──
class Blossom extends Scene {
  private crew = [214, 96, -26].map((x, i) => this.add(soldier(i === 1 ? 'head' : i ? 'head-curl' : 'head-short'), x, 1.12, { ...STAND, mx: 14, my: -92, ma: -70 }));
  private me = this.crew[1];
  private wind = new Drift(120, { x: -120, y: -440, w: 780, h: 480 }, 26, 20);
  private felt = -9;
  constructor() {
    super();
    for (const o of this.crew) {
      o.pace = 25;
      o.load = 0.6;
    }
    this.play(this.looks());
  }
  rub = (x: number, y: number, dx: number, dy: number) => {
    const n = this.wind.push(x, y, dx, dy);
    if (n) this.felt = this.t;
    return n;
  };
  target = () => (this.t > 2 && this.felt < 0 ? { x: 250, y: -250, r: 30, path: [[190, -262], [250, -286], [318, -262], [376, -280]] as Pt[] } : null);
  private *looks(): Script {
    const { me } = this;
    for (;;) {
      const up = this.t - this.felt < 2.4 || this.t % 6 > 3;
      me.to(up ? { head: -21, up: 1, gx: 0.8, gy: -1, smile: 0.7 } : { head: 1, up: 1, gx: 1, gy: 0, smile: 0 }, 0.9);
      yield 0.3;
    }
  }
  protected tick(dt: number) {
    this.wind.step(dt, this.t);
  }
  under(c: Ctx) {
    // 무대 그림의 꽃송이 뒤에 분홍을 깔아 비치게 합니다.
    for (const [px, k] of [[130, 1.05], [600, 0.8], [1080, 0.86], [1530, 1.1]]) {
      const [x, y] = at(px, 960 - 600 * k);
      glow(c, x, y, 190 * k, mix(PENCILS.rose, PAPER, 0.3), 0.7);
      c.fillStyle = mix(PENCILS.rose, PAPER, 0.42);
      for (let i = 0; i < 19; i++) {
        const j = (i * 7) % 19;
        const [q, a] = [((j + 0.5) / 19) ** 0.5, j * 2.4];
        c.beginPath();
        c.ellipse(x + (Math.cos(a) * 250 * k * q) / 2.6, y - (Math.sin(a) * 150 * k * q) / 2.6, 42 * k, 27 * k, 0, 0, 7);
        c.fill();
      }
    }
  }
  light(c: Ctx) {
    this.wind.draw(c, false, mix(PENCILS.rose, PAPER, 0.55), 'petal');
  }
  over(c: Ctx) {
    this.wind.draw(c, true, mix(PENCILS.rose, PAPER, 0.4), 'petal');
  }
  protected paint(p: Painter) {
    for (const o of this.crew) {
      rifle(p, o);
      o.draw(p);
      helmet(p, o);
    }
  }
}

// ── 3. 밤새 걸은 길 ──
const CAN = '할 수 있다';
class March extends Scene {
  private crew = Array.from({ length: 7 }, (_, i) => this.add(soldier(i === 3 ? 'head' : (['head-short', 'head-curl', 'head-short'] as const)[i % 3]), 420 - i * 104, i === 3 ? 1.06 : 0.98, { ...STAND, tilt: 13, head: 7, mx: 18, my: -100, ma: -100, nx: 24, ny: -100, na: -90, up: 0 }));
  private me = this.crew[3];
  private says: { x: number; y: number; at: number; size: number; deg: number }[] = [];
  private n = 0;
  private cheer = -9;
  constructor() {
    super();
    for (const o of this.crew) {
      o.pace = 23;
      o.load = 1;
    }
    this.play(this.mutters());
  }
  private say() {
    const i = this.n++;
    this.says.push({ x: this.me.x + [30, 132, -18, 84, 180, 8][i % 6] + seed(i, 2) * 14, y: -204 - [0, 26, 14, 50, 8, 62][i % 6], at: this.t, size: 20 + seed(i, 4) * 13, deg: (seed(i, 5) - 0.5) * 10 });
    this.says = this.says.slice(-26);
  }
  private *mutters(): Script {
    yield 1.6;
    for (;;) {
      this.say();
      yield lerp(1.7, 0.55, this.u);
    }
  }
  tap = () => {
    this.cheer = this.t;
    for (let i = 0; i < 3; i++) this.say();
    this.me.to({ tilt: 5, head: -6, up: 1, gx: 1, gy: -0.3 }, 0.5);
  };
  target = () => (this.t > 2.4 && this.cheer < 0 ? { x: this.me.x + 8, y: -112, r: 50 } : null);
  get dawn() {
    return span(this.u, 0.62, 1);
  }
  protected tick() {
    if (this.t - this.cheer > 2.2) this.me.to({ tilt: 13, head: 8, up: 0 }, 1.4);
  }
  under(c: Ctx) {
    for (let i = 0; i < 110; i++) star(c, i, -200 + seed(i) * 900, -430 + seed(i, 2) * 290, 0.7 + seed(i, 3) * 1.3, (0.4 + 0.45 * Math.abs(Math.sin(this.t * 0.8 + i))) * (1 - this.dawn * 0.9));
    const x = lerp(150, 330, this.u);
    glow(c, x, -330, 110, PAPER, 0.4 * (1 - this.dawn * 0.6));
    bit(c, 'moon', x, -330, 1, -14, 1 - this.dawn * 0.6);
  }
  light(c: Ctx) {
    for (const s of this.says) {
      const q = (this.t - s.at) / 6;
      if (q < 1) pen(c, CAN, s.x, s.y - q * 90, s.size, { a: during(q, 0, 1, 0.24) * 0.9, deg: s.deg, color: mix(PAPER, LAMP, 0.35) });
    }
  }
  over(c: Ctx) {
    this.crew.forEach((o, i) => i % 3 === 0 && glow(c, o.x + 66, -16, 62, LAMP, 0.55 * (1 - this.dawn * 0.7)));
  }
  protected paint(p: Painter) {
    for (const o of this.crew) {
      pack(p, o);
      o.draw(p);
      helmet(p, o);
    }
  }
}

/** 부식으로 나온 초코바 */
const COLD: Partial<Pose> = { ...SIT, tilt: 15, curve: 34, mx: 62, my: -70, ma: -30, nx: 70, ny: -58, na: -10, head: 12, neck: 4, up: 0 };
class Choco extends Scene {
  private pals = [this.add(soldier('head-short'), 24, 0.98, { ...COLD, eye: 0 }), this.add(soldier('head-curl'), 500, 0.98, { ...COLD, eye: 0, head: 22 }, -1)];
  private me = this.add(soldier(), 206, 1.24, COLD);
  private left = 4; // 남은 초코바
  private bitten = -9;
  private want = 0;
  constructor() {
    super();
    this.me.s.set({ mx: 90, my: -72 });
    this.me.hold = (p) =>
      p.group(6, -8, 12, 1, 1, () => {
        for (let i = 0; i < this.left; i++) solid(p, box(-6, -9 - i * 6.5, 12, 6.5), [0.42, 0.27, 0.2], 1);
        solid(p, [[-8, -7], [-4, -11], [0, -7], [4, -11], [8, -7], [7, 10], [-7, 10]], [0.86, 0.5, 0.38], 1.1);
      });
    this.play(this.eats(), this.shivers());
  }
  tap = () => {
    this.want = Math.min(this.left, this.want + 2);
  };
  done = () => this.left < 1;
  target = () => (this.t > 1.4 && this.left > 0 && !this.want ? { x: 292, y: -98, r: 32 } : null);
  private *shivers(): Script {
    for (let i = 0; ; i++) {
      for (const o of [...this.pals, ...(this.left > 2 ? [this.me] : [])]) o.to({ hx: 33 + (i % 2) * 0.9 }, 0.07);
      yield i % 26 > 17 ? 0.5 : 0.07;
    }
  }
  private *eats(): Script {
    const { me } = this;
    while (this.left > 0) {
      for (let s = 0; s < 3.4 && !this.want; s += 0.1) yield 0.1;
      this.want = Math.max(0, this.want - 1);
      me.to({ mx: 82, my: -102, ma: -44, head: 5, up: 1, gx: 1 }, 0.35);
      yield 0.42;
      this.left--;
      this.bitten = this.t;
      me.to({ mx: 88, my: -76, ma: -20, head: -3, eye: 0, smile: 0.9 }, 0.5);
      for (let i = 0; i < 4; i++) {
        me.to({ head: i % 2 ? -5 : 0 }, 0.14);
        yield 0.16;
      }
      me.to({ eye: 1, up: 0, head: 8 }, 0.4);
      yield 0.2;
    }
    me.to({ up: 1, gx: 0.8, gy: -0.8, head: -14, tilt: 7, smile: 0.8 }, 0.9);
  }
  under(c: Ctx) {
    const q = ease(this.u);
    glow(c, 350, -222 - q * 24, 230, LAMP, 0.8);
    bit(c, 'sun', 350, -222 - q * 24, 0.8, this.t * 2, q);
  }
  protected paint(p: Painter) {
    for (const o of this.pals) {
      pack(p, o);
      o.draw(p);
      helmet(p, o);
    }
    // 벗어 둔 군장과 방탄모
    solid(p, box(120, -66, 52, 64), [0.42, 0.49, 0.34], 1.6);
    solid(p, oval(146, -72, 30, 10), [0.55, 0.62, 0.44], 1.4);
    line(p, [[120, -44], [172, -43]], 1.1);
    offHelmet(p, 146, -78, 0.92);
    this.me.draw(p);
    burst(p, 292, -150, (this.t - this.bitten) / 0.6, 5, 11, LIGHT);
  }
}

// ── 4. 왼쪽 가슴의 작은 노트 ──
/** 문득 떠오르는 생각들. 하나하나가 낙서입니다. */
const THOUGHTS: Pt[][] = [
  Array.from({ length: 26 }, (_, i): Pt => [Math.cos(i * 0.62) * (2 + i * 0.5), Math.sin(i * 0.62) * (2 + i * 0.5)]),
  [[-13, 12], [-13, -3], [0, -15], [13, -3], [13, 12], [-13, 12]],
  [[-9, -8], [-3, -15], [7, -13], [8, -4], [0, 2], [0, 8]],
  [[-15, 4], [-8, -8], [-1, 4], [6, -8], [14, 4]],
  [[0, -14], [4, -4], [14, -3], [6, 3], [9, 13], [0, 7], [-9, 13], [-6, 3], [-14, -3], [-4, -4], [0, -14]],
];
const WRITE: Partial<Pose> = { ...BENCH, tilt: 14, mx: 58, my: -86, ma: 10, nx: 74, ny: -82, na: 0, head: 14, up: 0 };
class Cctv extends Scene {
  private me = this.add(soldier(), 214, 1.18, { ...BENCH, mx: 58, my: -78, nx: 70, ny: -78, up: 1, gx: 0.8, gy: -0.7, head: -9 });
  private caught = -9;
  private kept = -9;
  constructor() {
    super();
    this.play(this.watch(), this.writes());
  }
  tap = () => {
    if (this.caught < 0) this.caught = this.t;
  };
  done = () => this.kept > 0 && this.t - this.kept > 2;
  target = () => (this.t > 3.2 && this.caught < 0 ? { x: 300, y: -232, r: 52 } : null);
  private *watch(): Script {
    const { me } = this;
    for (let i = 0; this.caught < 0; i++) {
      me.to([{ head: -9, gx: 1, gy: -0.8, eye: 1 }, { head: -3, gx: 0.4, gy: -0.5 }, { head: -14, gx: 0.2, gy: -1 }][i % 3], 1.2);
      yield 1.5;
      if (this.t > 8) this.tap();
    }
  }
  private *writes(): Script {
    const { me } = this;
    while (this.caught < 0) yield 0.1;
    me.to(WRITE, 0.5);
    me.hold = (p) => p.sprite('pencil', 9, 4, 28, 1);
    yield 0.6;
    for (let i = 0; i < 24; i++) {
      me.to({ mx: 58 + (i % 6) * 1.7, my: -86 - (i % 2) * 1.6 }, 0.1);
      yield 0.12;
    }
    me.hold = (p) => notebook(p, 8, -2, 14, 0.9);
    me.to({ ...TO_HEART }, 0.8);
    yield 0.9;
    this.kept = this.t;
    me.hold = null;
    me.hand = 'hand-open';
    yield 1.6;
    me.to({ up: 1, gx: 0.8, gy: -0.7, head: -7, eye: 1 }, 0.9);
  }
  under(c: Ctx) {
    // 여섯 화면. 정문, 연병장, 복도가 저마다 조용합니다.
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 3; i++) {
        const n = j * 3 + i;
        const [x, y] = at(344 + i * 340, 160 + j * 274);
        const [w, h] = [112, 84];
        c.save();
        c.translate(x, y);
        c.beginPath();
        c.rect(0, 0, w, h);
        c.clip();
        c.fillStyle = mix(TOON.wash[1], TOON.day[1], 0.3 + 0.03 * Math.sin(this.t * 7 + n * 3));
        c.fillRect(0, 0, w, h);
        c.fillStyle = alpha(TOON.wash[0], 0.55);
        c.fillRect(0, 56, w, 30);
        c.strokeStyle = alpha(BLACK, 0.75);
        c.lineWidth = 1.8;
        c.lineCap = 'round';
        const draw = (pts: Pt[]) => (c.beginPath(), pts.forEach(([a, b]) => c.lineTo(a, b)), c.stroke());
        draw([[0, 56], [50, 54.500], [w, 56]]);
        if (n % 3 === 0) (draw([[18, 56], [18, 24], [44, 24], [44, 56]]), draw([[70, 56], [70, 24], [96, 24], [96, 56]]), draw([[44, 44], [70, 44]]));
        if (n % 3 === 1) (draw([[22, 56], [22, 30], [92, 30], [92, 56]]), draw([[16, 30], [28, 18], [86, 18], [98, 30]]), draw([[50, 56], [50, 40], [62, 40], [62, 56]]));
        if (n % 3 === 2) (draw([[8, 82], [42, 40], [70, 40], [106, 82]]), draw([[42, 40], [42, 10]]), draw([[70, 40], [70, 10]]));
        if (n === 4 || n === 0) {
          const q = ((this.t * 0.05 + n * 0.3) % 1.3) * 140 - 10;
          draw([[q, 74], [q + 0.5, 60]]);
          c.fillStyle = BLACK;
          c.beginPath();
          c.arc(q, 57, 3.6, 0, 7);
          c.fill();
        }
        c.fillStyle = alpha(PAPER, 0.16);
        c.fillRect(0, ((this.t * 24 + n * 30) % 110) - 12, w, 8);
        c.restore();
      }
  }
  light(c: Ctx) {
    glow(c, 262, -240, 270, mix(TOON.day[1], PAPER, 0.4), 0.46);
  }
  over(c: Ctx) {
    const home: Pt = [312, -100];
    THOUGHTS.forEach((pts, i) => {
      const born = 0.8 + i * 0.6;
      const gone = this.caught > 0 ? ease((this.t - this.caught - i * 0.12) / 0.8) : 0;
      const k = pop(this.t, born, 0.6) * (1 - gone * 0.86);
      if (k < 0.02 || gone > 0.99) return;
      const [x, y] = [[236, -230], [282, -262], [334, -252], [366, -214], [300, -212]][i];
      c.save();
      c.translate(lerp(x + wave(this.t, 4 + i * 0.6, i * 0.2) * 5, home[0], gone), lerp(y + wave(this.t, 3.4, i * 0.3) * 4, home[1], gone) - Math.sin(gone * Math.PI) * 26);
      c.rotate(wave(this.t, 5, i * 0.21) * 0.12 + gone * 2);
      c.scale(k * 1.15, k * 1.15);
      c.lineCap = c.lineJoin = 'round';
      for (const [color, w] of [[BLACK, 6.6], [mix(PAPER, LAMP, 0.3), 3]] as const) {
        c.strokeStyle = color;
        c.lineWidth = w;
        c.beginPath();
        pts.forEach(([a, b]) => c.lineTo(a, b));
        if (i === 2) (c.moveTo(0, 13.500), c.lineTo(0.5, 14));
        c.stroke();
      }
      c.restore();
    });
    if (this.kept > 0) glow(c, 246, -112, 60, LAMP, 0.9 * during(this.t - this.kept, 0, 3, 0.6));
  }
  protected paint(p: Painter) {
    this.put(p, 'stool', 214, -38.5, 0, 1, 1, 0.64);
    this.me.draw(p);
    desk(p, 268, 440, -84, [0.55, 0.5, 0.48]);
    if (this.caught < 0 || this.t - this.caught < 0.4) p.group(300, -86, 0, 1, 0.5, () => notebook(p, 0, -6, 84, 1));
    else if (this.kept < 0 && this.t - this.caught < 3.6) p.group(306, -88, 0, 1, 0.55, () => notebook(p, 0, -6, 84, 1.1, 4));
    solid(p, [[372, -84], [390, -84], [388, -101], [374, -101]], [0.98, 0.95, 0.88], 1.2);
    line(p, [[390, -98], [396, -96], [395, -89], [389, -88]], 1.2);
    steam(p, 381, -106, this.t, 0.3, 2);
  }
}

// ── 5. 오랜만에 본 엄마 ──
class Leave extends Scene {
  private me = this.add(soldier('head', { bag: [0.7, 0.76, 0.56] }), 106, 1.3, { ...STAND, up: 1 });
  private mom = this.add(friend('head-bun', 'clay', { legs: 'slacks', scarf: false, neck: 'crew' }), 452, 0.86, { ...STAND, up: 1, gx: 1, gy: -0.4, head: -8 }, -1);
  private met = -9;
  private hi = false;
  constructor() {
    super();
    this.me.bag = 1;
    this.play(this.comes(), this.waits());
  }
  tap = () => {
    this.hi = true;
  };
  done = () => this.met > 0 && this.t - this.met > 4;
  target = () => (this.me.x > 230 && !this.hi ? { x: this.me.x + 28, y: -150, r: 46 } : null);
  private get train() {
    const s = this.t;
    return s < 2.2 ? 720 * (1 - ease(s / 2.2)) ** 1.6 : -900 * clamp((s - 6.5) / 5) ** 2.4;
  }
  private *comes(): Script {
    const { me } = this;
    while (this.t < 2.9) yield 0.05;
    me.pace = 42;
    while (me.x < 248) yield 0.03;
    me.pace = 0;
    me.to({ ...STAND, up: 1, gx: 1, gy: 0.4, head: 3 }, 0.6); // 무덤덤하게 바라보다가
    for (let s = 0; s < 4 && !this.hi; s += 0.1) yield 0.1;
    this.hi = true;
    this.met = this.t;
    me.farHand = 'hand-open';
    for (let i = 0; i < 5; i++) {
      me.to({ nx: 46 + (i % 2) * 10, ny: -132, na: -70 - (i % 2) * 24, head: 0, smile: 0.35 }, 0.26);
      yield 0.28;
    }
    me.farHand = 'hand-type';
    me.to({ ...STAND, gx: 1, gy: 1, head: 12, up: 1, smile: 0.2 }, 0.8);
    yield 0.8;
    me.to({ head: 16, tilt: 5, gy: 1 }, 1.4);
  }
  private *waits(): Script {
    const { mom } = this;
    while (this.met < 0) {
      mom.to({ head: -10, gy: -0.6 }, 0.8);
      yield 0.4;
    }
    yield 0.35;
    mom.hand = 'hand-open';
    mom.pace = 40;
    for (let i = 0; i < 9; i++) {
      mom.to({ mx: 40 + (i % 2) * 12, my: -136, ma: -60 - (i % 2) * 24, smile: 1, head: -12 }, 0.2);
      if (mom.x < 346) mom.pace = 0;
      yield 0.24;
    }
    mom.pace = 0;
    mom.to({ ...STAND, up: 1, gx: 1, gy: -1, head: -20, smile: 1, mx: 26, my: -84, nx: 32, ny: -84 }, 0.6);
  }
  light(c: Ctx) {
    // 승강장에 들어왔다가 떠나는 기차
    const x = this.train;
    c.save();
    c.translate(x, 0);
    const body = mix(PAPER, TOON.day[0], 0.28);
    for (const n of [-1, 0, 1]) {
      const a = 40 + n * 560;
      rough(c, [[a - 276, -252], [a + 276, -252], [a + 280, -238], [a + 280, -34], [a - 280, -34], [a - 280, -238]], body, 2);
      c.fillStyle = mix(TOON.town[1], TOON.day[0], 0.2);
      c.fillRect(a - 279, -92, 558, 15);
      for (let i = 0; i < 6; i++) if (i !== 3) rough(c, [[a - 252 + i * 88, -206], [a - 186 + i * 88, -206], [a - 186 + i * 88, -136], [a - 252 + i * 88, -136]], mix(TOON.town[0], TOON.day[0], 0.45), 1.7);
      const open = n ? 0 : ease((this.t - 2.2) / 0.5) * (1 - ease((this.t - 5.4) / 0.6));
      rough(c, [[a + 4, -214], [a + 74, -214], [a + 74, -38], [a + 4, -38]], mix(TOON.town[0], BLACK, 0.3), 1.8);
      for (const f of [0, 1]) {
        const w = 35 * (1 - open * 0.86);
        const l = f ? a + 74 - w : a + 4;
        rough(c, [[l, -214], [l + w, -214], [l + w, -38], [l, -38]], mix(body, TOON.day[0], 0.3), 1.6);
      }
    }
    c.restore();
  }
  protected paint(p: Painter) {
    if (this.t > 2.7) p.group(0, 0, 0, 1, 1, () => this.show(p, this.me, 2.7));
    if (this.t > 2.7) cap(p, this.me);
    this.mom.draw(p);
  }
}

// ── 6. 첫 제설 ──
const COLS = 132;
const X0 = -190;
const STEP = 7;
class Snow extends Scene {
  private me = this.add(soldier('head', { neck: undefined, scarf: false }), 150, 1.14, { ...STAND, tilt: 17, curve: 18, mx: 52, my: -68, ma: 30, nx: 40, ny: -84, na: 30, head: 10, up: 0 });
  private flakes = new Drift(170, { x: -190, y: -440, w: 900, h: 470 }, 44, 9);
  private deep = Array.from({ length: COLS }, (_, i) => 19 + Math.sin(i * 0.5) * 2 + seed(i, 6) * 3);
  private pushed = false;
  private tired = false;
  constructor() {
    super();
    this.play(this.works());
  }
  private plough(x: number, dx: number, wide = 24) {
    let took = 0;
    for (let i = 0; i < COLS; i++) {
      const d = Math.abs(X0 + i * STEP - x);
      if (d > wide || this.deep[i] < 2) continue;
      const cut = this.deep[i] * 0.55 * (1 - d / wide);
      this.deep[i] -= cut;
      took += cut;
    }
    // 밀어낸 눈은 앞쪽에 쌓입니다.
    const to = Math.round((x + Math.sign(dx) * (wide + 14) - X0) / STEP);
    for (let j = -2; j <= 2; j++) if (this.deep[to + j] !== undefined) this.deep[to + j] = Math.min(44, this.deep[to + j] + took * 0.13);
    return took > 1;
  }
  rub = (x: number, y: number, dx: number) => {
    if (y < -90 || !dx) return false;
    const n = this.plough(x, dx, 34);
    this.pushed ||= n;
    return n;
  };
  target = () => (this.t > 1.6 && !this.pushed ? { x: 330, y: -10, r: 30, path: [[270, -8], [340, -13], [420, -7]] as Pt[] } : null);
  private *works(): Script {
    const { me } = this;
    for (let i = 0; i < 3; i++) {
      me.face = 1;
      me.pace = 46;
      while (me.x < 262) yield 0.03;
      me.pace = 0;
      me.to({ tilt: 4, head: -4, mx: 40, my: -84, nx: 32, ny: -96, up: 1, gx: 1, gy: -0.4 }, 0.6);
      yield 0.9;
      me.face = -1;
      me.to({ tilt: 2, head: 4 }, 0.4);
      yield 0.9; // 뒤돌아보면 또 쌓여 있습니다
      me.pace = 60;
      while (me.x > 150) yield 0.03;
      me.pace = 0;
      me.face = 1;
      me.to({ tilt: 17, mx: 52, my: -68, nx: 40, ny: -84, head: 10, up: 0 }, 0.4);
      yield 0.3;
    }
    this.tired = true;
    me.to({ tilt: 6, head: -16, up: 1, gx: 0.6, gy: -1 }, 0.8);
  }
  protected tick(dt: number) {
    this.flakes.step(dt, this.t);
    if (this.me.pace > 0 && this.me.face > 0 && !this.tired) this.plough(this.me.x + 104, 1);
    this.deep = this.deep.map((h, i) => {
      const mean = ((this.deep[i - 1] ?? h) + (this.deep[i + 1] ?? h)) / 2;
      return h + (mean - h) * dt * 1.1 + (20 + seed(i, 6) * 3 - h) * dt * 0.2;
    });
  }
  light(c: Ctx) {
    const white = mix(PAPER, TOON.day[0], 0.12);
    const [a, b, d, e] = [at(290, 566), at(356, 496), at(1334, 496), at(1402, 566)];
    rough(c, [a, [a[0] + 9, a[1] - 14], [b[0], b[1] - 7], [(b[0] + d[0]) / 2, b[1] - 11], [d[0], d[1] - 6], [e[0] - 8, e[1] - 13], e, [e[0] - 60, e[1] - 6], [(a[0] + e[0]) / 2, a[1] - 9], [a[0] + 60, a[1] - 5]], white, 1.5);
    c.fillStyle = alpha(PAPER, 0.62);
    c.fillRect(-900, at(0, 956)[1], 2400, 200);
    const [x, y] = at(1424, 462);
    glow(c, x, y + 10, 110, LAMP, 0.75);
    this.flakes.draw(c, false, PAPER, 'snow', 0.8);
  }
  over(c: Ctx) {
    const top = this.deep.map((h, i): Pt => [X0 + i * STEP, 9 - h]);
    c.beginPath();
    top.forEach(([x, y]) => c.lineTo(x, y));
    c.lineTo(X0 + COLS * STEP, 240);
    c.lineTo(X0, 240);
    c.fillStyle = mix(PAPER, TOON.day[0], 0.08);
    c.fill();
    c.strokeStyle = BLACK;
    c.lineWidth = 1.7;
    c.beginPath();
    top.forEach(([x, y]) => c.lineTo(x, y));
    c.stroke();
    c.strokeStyle = alpha(TOON.day[0], 0.6);
    for (let i = 0; i < 22; i++) {
      const [x, y] = [X0 + seed(i, 11) * 900, 16 + seed(i, 12) * 34];
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 10 + seed(i, 13) * 22, y + 0.8);
      c.stroke();
    }
    this.flakes.draw(c, true, PAPER, 'snow');
  }
  protected paint(p: Painter) {
    const { me } = this;
    me.draw(p);
    cap(p, me);
    // 넉가래. 두 손에서 앞쪽 바닥으로 뻗습니다.
    const f = Math.sign(me.turned) || 1;
    const bent = clamp((me.v.tilt - 3) / 13);
    const grip: Pt = [me.x + f * me.k * me.v.nx, me.v.ny * me.k + 2];
    const end: Pt = [me.x + f * lerp(66, 108, bent), -8];
    p.ribbon('edge', [grip, end], 2.6, { grow: 0.9 });
    p.ribbon('paper', [grip, end], 2.6, { tint: [0.76, 0.56, 0.4] });
    solid(p, [[end[0] - f * 6, -32], [end[0] + f * 9, -30], [end[0] + f * 15, 2], [end[0] - f * 3, 2]], [0.62, 0.72, 0.8], 1.5);
  }
}

// ── 7. 따라오겠다는 말 ──
/** 두 무릎을 접고 바닥에 앉은 자세 */
const CROSS: Partial<Pose> = { ...SIT, rx: 13, ry: -14, ax: 62.2, ay: -14, bx: 80, by: -7.6, thigh: 52, shin: 36, far: 1.14, fold: 1, mx: 62, my: -40, ma: 10, nx: 72, ny: -40 };
class Trust extends Scene {
  private low = this.add(soldier('head-short'), 92, 1.14, { ...CROSS, up: 1, gx: 1, gy: -0.6, head: -8 });
  private me = this.add(soldier(), 330, 1.2, { ...CROSS, up: 1, gx: 1, gy: -0.7, head: -12 });
  constructor() {
    super();
    this.play(this.talk());
  }
  private *talk(): Script {
    const { low, me } = this;
    yield 2;
    low.to({ head: 2, gy: 0, tilt: 10, smile: 0.6 }, 0.7);
    yield 1.6;
    me.face = -1; // 돌아보고
    me.to({ head: -2, gx: 1, gy: 0, brow: 0.6 }, 0.5);
    yield 2.4;
    me.to({ smile: 0.8, brow: 0, head: 8 }, 0.6);
    for (const h of [12, 4, 10]) {
      me.to({ head: h }, 0.3);
      yield 0.32;
    }
    yield 1;
    me.face = 1;
    me.hand = 'hand-open';
    me.to({ mx: 36, my: -62, ma: -160, head: -16, up: 1, gx: 0.8, gy: -1, smile: 0.5, tilt: 2 }, 1.1); // 가슴에 손을 얹고 하늘을 봅니다
    low.to({ head: -14, gy: -1, smile: 0.8, tilt: 4 }, 1.2);
  }
  get night() {
    return span(this.t, 1.5, 10);
  }
  under(c: Ctx) {
    for (let i = 0; i < 120; i++) star(c, i, -200 + seed(i) * 900, -430 + seed(i, 2) * 250, 0.8 + seed(i, 3) * 1.5, clamp(this.night * 2.4 - seed(i, 5) * 1.3) * (0.55 + 0.4 * Math.sin(this.t * 1.1 + i)));
  }
  light(c: Ctx) {
    [0, 1, 2, 4, 5, 6].forEach((i) => {
      const [x, y] = at(372 + i * 140 + 46, 700);
      const on = seed(i, 8) > 0.3 ? 1 : 0;
      c.fillStyle = alpha(LAMP, 0.72 * on);
      c.fillRect(x - 16, y - 21, 14, 42);
      c.fillRect(x + 2, y - 21, 14, 42);
      glow(c, x, y, 50, LAMP, 0.4 * on);
    });
    const [x, y] = at(1424, 462);
    glow(c, x, y + 10, 120, LAMP, 0.7);
  }
  over(c: Ctx) {
    const k = pop(this.t, 3, 0.5) * (1 - span(this.t, 8.4, 8.8));
    bubble(c, 206, -238 + wave(this.t, 2.8) * 1.6, 196, 70, k, -1, () => {
      const n = Math.floor((this.t - 3.2) * 15);
      pen(c, '만약 전쟁이 나면'.slice(0, Math.max(0, n)), 0, -14, 25, { color: BLACK });
      pen(c, '따라가겠습니다.'.slice(0, Math.max(0, n - 9)), 0, 15, 25, { color: BLACK });
    });
  }
  protected paint(p: Painter) {
    this.low.draw(p);
    cap(p, this.low);
    this.me.draw(p);
    cap(p, this.me);
  }
}

const NIGHT: Duo = duo(TOON.late, TOON.deep, 0.4);
export const PANELS: Record<string, Spec> = {
  feast: { make: () => new Feast(), set: 'diner', sky: TOON.fall, cam: (u) => pan(view(246, -170, 560, 400), view(262, -156, 470, 350), ease(u * 1.2)) },
  blossom: { make: () => new Blossom(), set: 'cherry', sky: TOON.day, cam: (u) => view(lerp(220, 300, ease(u)), -196, lerp(520, 470, u), 400) },
  march: { make: () => new March(), set: 'ridge', sky: (s) => duo(NIGHT, TOON.dawn, (s as March).dawn), cam: (u) => view(lerp(230, 290, ease(u)), -186, 500, 400), light: { dim: 0.6 } },
  choco: { make: () => new Choco(), set: 'ridge', sky: TOON.dawn, cam: (u) => pan(view(262, -150, 520, 370), view(270, -122, 400, 290), ease(u * 1.2)) },
  cctv: { make: () => new Cctv(), set: 'guardroom', sky: TOON.wash, cam: (u) => pan(view(270, -196, 540, 420), view(284, -166, 440, 350), ease(u * 1.1)) },
  leave: { make: () => new Leave(), set: 'platform', sky: TOON.day, cam: (u) => pan(view(256, -190, 580, 400), view(302, -136, 430, 310), ease((u - 0.25) / 0.5)) },
  snow: { make: () => new Snow(), set: 'yard', sky: duo(TOON.grey, TOON.day, 0.62), cam: (u) => view(lerp(236, 262, u), -166, lerp(560, 500, ease(u)), 390) },
  trust: { make: () => new Trust(), set: 'yard', sky: (s) => duo(TOON.dusk, TOON.deep, 0.16 + 0.8 * (s as Trust).night), cam: (u) => pan(view(280, -150, 460, 340), view(286, -196, 540, 420), ease(u)) },
};
