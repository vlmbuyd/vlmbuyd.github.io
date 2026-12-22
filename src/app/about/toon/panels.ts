/**
 * 이야기의 칸들. 이야기에서 되풀이하던 토막극(puppet/scenes.ts)을 다시 쓰거나, 그 앞뒤에 벌어진 일을 새로 그립니다.
 * 글쓴이가 이미 적은 이야기에 있는 일만 그립니다. 장마다 색은 한 계열만 쓰고, 이야기를 끄는 것은 목도리 색입니다.
 */
import { PAPER, PHOTO, TOON } from '@ds/tokens';
import { Cat } from '../puppet/cat';
import { clamp, during, ease, lerp, span, type Painter, type Pt, type Script } from '../puppet/painter';
import { SIT, STAND, laptop, type Person, type Pose } from '../puppet/person';
import { Game, KID, LIGHT, Laundry, OUTFIT, Scene, Together, Watch, burst, doodle, friend, heel, pop, wave } from '../puppet/scenes';
import { Faces, Fair, Script_, Share } from './folks';
import { BUS, Bus, Clock, Pad, Phone, Route, Screen, Subway } from './ride';
import { BLACK, LAMP, alpha, at, bit, duo, glow, mix, pan, seed, star, type Bit, type Spec } from './set';

type Ctx = CanvasRenderingContext2D;

// ── 1. 초등학교 ──
/** 빈 교실에 엎드려 그리는 아이. 시간이 갈수록 연습장으로 다가가고, 친구가 보러 옵니다. */
class Classroom extends Scene {
  private me = this.add(OUTFIT.kid, 236, 1.12, KID);
  private pal = this.add(friend('head-short', 'sage', { big: 1.08 }), 640, 0.78, STAND, -1);
  constructor() {
    super();
    this.me.hold = (p) => p.sprite('pencil', 8, 3, 28, 0.92);
    this.play(this.draws(), this.kicks(), this.comes());
  }
  private *draws(): Script {
    for (let i = 0; ; i++) {
      doodle(this.me, 70, -9, 12, i);
      const look = this.pal.x < 470 && i % 50 > 34;
      this.me.to(look ? { up: 1, gx: 1, gy: -0.6, head: -22, smile: 1 } : { up: 0, head: -7, smile: 0.3 }, 0.5);
      yield 0.12;
    }
  }
  private *kicks(): Script {
    for (let i = 0; ; i++) {
      const [a, b] = [heel(i % 2 ? 30 : -14), heel(i % 2 ? -10 : 34)];
      this.me.to({ ax: a.x, ay: a.y, aa: a.a, bx: b.x, by: b.y, ba: b.a }, 0.8);
      yield i % 7 === 6 ? 1.6 : 0.74;
    }
  }
  private *comes(): Script {
    const { pal } = this;
    while (this.u < 0.4) yield 0.1;
    pal.pace = 58;
    while (pal.x > 440) yield 0.03;
    pal.pace = 0;
    pal.to({ ...STAND, tilt: 15, curve: 16, head: 13, gy: 1 }, 0.6); // 허리를 숙여 들여다보고
    yield 1.4;
    for (;;) {
      pal.hand = pal.farHand = 'hand-open';
      pal.to({ tilt: 6, head: -4, smile: 1, mx: 30, my: -122, ma: -70, nx: 40, ny: -118, na: -60 }, 0.35, 0.25);
      for (let j = 0; j < 3; j++)
        for (let q = 0; q < 1; q += 0.1) {
          pal.hop = Math.sin(q * Math.PI) * 12 * +(j < 2);
          yield 0.032;
        }
      yield 1;
      pal.hand = pal.farHand = 'hand-type';
      pal.to({ ...STAND, tilt: 15, curve: 16, head: 13, gy: 1, smile: 0.6 }, 0.6);
      yield 3.4;
    }
  }
  light(c: Ctx) {
    // 창에서 들어오는 햇살. 먼지가 천천히 떠다닙니다.
    const [x0, y0] = at(1310, 410);
    c.fillStyle = alpha(PAPER, 0.09 + 0.02 * Math.sin(this.t * 0.7));
    for (const d of [-90, 26]) {
      c.beginPath();
      c.moveTo(x0 + d, y0 - 96);
      c.lineTo(x0 + d + 92, y0 - 96);
      c.lineTo(x0 + d - 60, 24);
      c.lineTo(x0 + d - 210, 24);
      c.fill();
    }
    for (let i = 0; i < 22; i++) {
      const q = (this.t * 0.03 + seed(i)) % 1;
      bit(c, 'star-0', 180 + seed(i, 2) * 260 + Math.sin(this.t * 0.4 + i) * 12, -20 - q * 260, 0.4 + seed(i, 3) * 0.4, i * 50, during(q, 0, 1, 0.3) * 0.7);
    }
  }
  protected paint(p: Painter) {
    this.enter(p, this.pal);
    this.put(p, 'pad', 236 + 100, -7, 0, 0.88);
    this.me.draw(p);
  }
}

// ── 2. 고등학교 ──
const ROOMS = Array.from({ length: 40 }, (_, i) => i).filter((i) => i !== 38 && seed(i, 4) > 0.24);
/** 창이 하나씩 꺼지고 세탁실만 남습니다. 그 불빛을 보고 걸어갑니다. */
class Dorm extends Scene {
  private me = this.add(OUTFIT.school, 30, 0.4, { ...STAND, nx: 22, ny: -88, na: -20 });
  constructor() {
    super();
    this.me.load = 0.5;
    this.me.x = 20;
  }
  light(c: Ctx) {
    const { t, u } = this;
    const win = (i: number, a: number) => {
      if (a < 0.02) return;
      const [x, y] = at(470 + (i % 8) * 128 + 5, 300 + Math.floor(i / 8) * 148 + 5);
      bit(c, 'pane', x, y, 0.87, 0, a);
    };
    ROOMS.forEach((i) => {
      const off = 0.2 + seed(i, 9) * 0.34; // 저마다 다른 때에 꺼집니다
      const a = 1 - clamp((u - off) / 0.012);
      win(i, a * (0.62 + 0.16 * seed(i, 3)));
    });
    const on = 0.94 + 0.06 * Math.sin(t * 9) * Math.sin(t * 2.3);
    const [x, y] = at(470 + 6 * 128 + 39, 300 + 4 * 148 + 46);
    const calm = span(u, 0.3, 0.6);
    glow(c, x, y, lerp(60, 150, calm), LAMP, lerp(0.3, 0.7, calm) * on);
    win(38, on);
    c.fillStyle = alpha(LAMP, 0.2 * calm * on);
    c.beginPath();
    c.moveTo(x - 14, y + 18);
    c.lineTo(x + 14, y + 18);
    c.lineTo(x + 34, 36);
    c.lineTo(x - 60, 36);
    c.fill();
  }
  protected tick() {
    const goal = lerp(20, 408, span(this.u, 0.26, 0.74));
    this.me.pace = clamp((goal - this.me.x) * 3, 0, 62);
    if (this.me.pace < 3) this.me.pace = 0;
  }
  protected paint(p: Painter) {
    p.group(0, 20, 0, 1, 1, () => this.enter(p, this.me));
  }
}

// ── 3. 대학교 ──
/** 창밖으로 며칠이 지나갑니다. 종이가 쌓이고, 고양이는 자고, 나는 두드립니다. */
class Nights extends Scene {
  private me = this.add(OUTFIT.nights[0], 196, 1.06, SIT);
  constructor() {
    super();
    this.cat = new Cat();
    [this.cat.x, this.cat.k, this.cat.face, this.cat.turned] = [96, 0.9, 1, 1];
    this.me.type = 1.3;
    this.me.lap = (p) => laptop(p, { ...this.me.rest, glow: 0.9 });
    this.play(this.code(), this.naps());
  }
  private pushed = 0; // 독자가 밀어 넘긴 날
  private seen = 0;
  /** 0 에서 3 까지, 세 번의 낮과 밤. 창밖을 옆으로 밀면 그만큼 빨리 지나갑니다. */
  private get days() {
    return this.u * 3.4 + this.t * 0.012 + this.seen;
  }
  rub = (_x: number, y: number, dx: number) => {
    if (y > -40 || !dx) return false;
    this.pushed += Math.abs(dx) / 240;
    return true;
  };
  target = () => {
    if (this.pushed || this.t < 1.6) return null;
    const [[x0, y], [x1]] = [at(700, 380), at(1190, 380)];
    return { x: x0, y, r: 30, path: [[x0, y + 6], [(x0 + x1) / 2, y - 7], [x1, y + 3]] as Pt[] };
  };
  get dark() {
    return 0.5 + 0.5 * Math.cos(this.days * Math.PI * 2);
  }
  private *code(): Script {
    const { me } = this;
    for (;;) {
      me.type = 1.4;
      me.to({ ...SIT, up: 0, eye: 1, smile: 0 }, 0.6);
      yield 4.4;
      me.type = 0;
      if (this.u > 0.5) {
        me.hand = 'hand-fist';
        me.to({ mx: 70, my: -114, ma: -80, smile: 1, tilt: -3, head: -17, up: 1, gx: 1, gy: -0.6 }, 0.3, 0.3); // 됐다
        yield 1.5;
      } else {
        me.hand = 'hand-fist';
        me.to({ mx: 66, my: -124, ma: -110, up: 0, eye: 0, head: 6 }, 0.4); // 눈을 비빕니다
        for (let i = 0; i < 6; i++) {
          yield 0.18;
          me.to({ mx: i % 2 ? 66 : 70 }, 0.16);
        }
      }
      me.hand = 'hand-type';
    }
  }
  private *naps(): Script {
    const cat = this.cat!;
    cat.to('sleep', 0.1);
    for (;;) {
      yield 7;
      cat.flick();
      cat.to('stretch', 0.9);
      yield 1.6;
      cat.to('sleep', 1.4);
    }
  }
  under(c: Ctx) {
    const [x0, y0] = at(560, 96);
    const [x1, y1] = at(1330, 630);
    const [w, h] = [x1 - x0, y1 - y0];
    const g = c.createLinearGradient(0, y0, 0, y1);
    const dusk = clamp(1 - Math.abs(this.dark - 0.5) * 3.4);
    const [top, low] = duo(duo(TOON.day, TOON.deep, ease((this.dark - 0.2) / 0.6)), TOON.dusk, dusk * 0.75);
    g.addColorStop(0, top);
    g.addColorStop(1, low);
    c.fillStyle = g;
    c.fillRect(x0, y0, w, h);
    c.save();
    c.beginPath();
    c.rect(x0, y0, w, h);
    c.clip();
    for (let i = 0; i < 24; i++) star(c, i, x0 + seed(i) * w, y0 + seed(i, 2) * h * 0.8, 0.9 + seed(i, 3), (this.dark - 0.5) * 2 * (0.6 + 0.4 * Math.sin(this.t * 2 + i)));
    for (const [off, color] of [[0, PAPER], [0.5, LAMP]] as const) {
      const a = (this.days + off) * Math.PI * 2 - Math.PI / 2;
      const [x, y] = [x0 + w / 2 + Math.cos(a) * w * 0.44, y1 - 20 + Math.sin(a) * h * 0.82];
      glow(c, x, y, 70, color, 0.5);
      bit(c, off ? 'sun' : 'moon', x, y, off ? 0.5 : 0.82, off ? this.t * 3 : -12);
    }
    c.restore();
  }
  protected tick(dt: number) {
    this.seen += (this.pushed - this.seen) * (1 - Math.exp(-dt * 6));
    // 밤이 가장 깊을 때 하루가 넘어가고, 그때마다 다른 옷을 입고 있습니다.
    this.me.wear = OUTFIT.nights[Math.floor(this.days) % OUTFIT.nights.length];
  }
  protected paint(p: Painter) {
    const work = this.u + this.seen / 3.4;
    const n = Math.min(22, Math.floor(work * 15));
    for (let i = 0; i < n; i++) this.put(p, 'doc', 402 + seed(i, 5) * 22 + (i % 3) * 34, -7 - Math.floor(i / 3) * 5, 78 + seed(i, 6) * 24, pop(work * 15, i, 0.8) * 0.8);
    this.cat!.draw(p);
    this.me.draw(p);
    if (this.me.type)
      for (let i = 0; i < 4; i++) {
        const q = (this.t / 2.1 + i / 4) % 1;
        this.put(p, `bit-${i}` as 'bit-0', lerp(330, 396, q) + Math.sin(i * 3) * 6, -84 - q * 70, q * 160 + i * 40, 1.05 * during(q, 0, 1, 0.25));
      }
  }
}

// ── 4. 처음 만난 사용자 ──
type Tiny = { x: number; y: number; k: number; lit: number; at: number; tone: number; hop: number };
/** 들판을 가득 메운 사람들. 휴대폰 불빛이 하나씩 켜지고, 손을 가까이 대면 먼저 켜집니다. */
class Lights extends Scene {
  private me = this.add(OUTFIT.varsity, 116, 1.7, { ...STAND, mx: 14, my: -92, ma: 20, head: -4 });
  private folk: Tiny[] = [];
  constructor() {
    super();
    for (let r = 0; r < 16; r++) {
      const far = r / 15;
      const y = -244 + 372 * far ** 1.6;
      const k = lerp(0.3, 1.9, far ** 1.4);
      const n = Math.round(lerp(40, 7, far ** 0.8) * 1.75);
      for (let i = 0; i < n; i++) {
        const id = r * 90 + i;
        const x = -270 + ((i + 0.5 + (seed(id) - 0.5) * 0.7) / n) * 1050; // 넓은 화면에서도 끝까지 가득합니다
        if (r > 6 && x < 216) continue;
        this.folk.push({ x, y: y + (seed(id, 2) - 0.5) * 8 * k, k: k * (0.9 + seed(id, 3) * 0.2), lit: 0, at: 0.16 + seed(id, 4) * 0.46, tone: seed(id, 5), hop: 0 });
      }
    }
    this.play(this.watch());
  }
  private *watch(): Script {
    const { me } = this;
    for (;;) {
      me.to({ head: -8, gx: 1, gy: -0.2, smile: this.u > 0.45 ? 1 : 0.2, up: 1 }, 0.9);
      yield 2.4;
      me.to({ head: 2, gy: 0.3 }, 0.9);
      yield 2;
      if (this.u > 0.5) {
        me.hand = 'hand-open';
        me.to({ mx: 22, my: -100, ma: -150, head: -5, up: 0, eye: 0 }, 0.7); // 가슴에 손을 얹습니다
        yield 2.2;
        me.hand = 'hand-type';
        me.to({ mx: 14, my: -92, ma: 20, eye: 1 }, 0.7);
      }
    }
  }
  private swept = false;
  rub = (x: number, y: number) => {
    let n = 0;
    for (const f of this.folk)
      if (!f.hop && Math.hypot(f.x - x, (f.y - 12 * f.k - y) * 1.3) < 34) {
        n += +(f.lit < 0.5);
        [f.lit, f.hop] = [1, 0.001];
      }
    this.swept ||= n > 0;
    return n > 0;
  };
  target = () => (this.swept || this.t < 1.4 || this.u > 0.5 ? null : { x: 240, y: -120, r: 30, path: [[246, -70], [300, -128], [352, -96], [410, -150]] as Pt[] });
  tap = (x = 330, y = -110) => {
    for (const f of this.folk) if (Math.hypot(f.x - x, f.y - y) < 110) [f.lit, f.hop] = [1, 0.001];
  };
  protected tick(dt: number) {
    for (const f of this.folk) {
      if (this.u > f.at) f.lit += (1 - f.lit) * (1 - Math.exp(-dt * 5));
      if (f.hop) f.hop = f.hop > 1 ? 0 : f.hop + dt * 2.6;
    }
  }
  light(c: Ctx) {
    c.fillStyle = TOON.deep[0];
    c.fillRect(-900, -250, 2400, 600);
    for (const f of this.folk) {
      const { k } = f;
      const y = f.y - Math.sin(clamp(f.hop) * Math.PI) * 9 * k + Math.sin(this.t * 1.7 + f.x) * 0.5 * k;
      const lean = Math.sin(this.t * 1.1 + f.x * 0.3) * 1.6;
      if (f.lit < 0.98) bit(c, 'folk-off', f.x, y, k, lean);
      if (f.lit < 0.02) continue;
      bit(c, `folk-${Math.floor(f.tone * 5)}` as Bit, f.x, y, k, lean, f.lit);
      if (k > 0.5) glow(c, f.x + 6 * k, y - 14 * k, 19 * k, LAMP, 0.5 * f.lit);
    }
  }
  protected paint(p: Painter) {
    p.group(0, 116, 0, 1, 1, () => this.me.draw(p));
  }
}

// ── 5. 파트장 ──
/** 두 무릎을 접고 바닥에 앉은 자세 */
const CROSS: Partial<Pose> = { ...SIT, rx: 13, ry: -14, ax: 62.2, ay: -14, aa: 0, bx: 80, by: -7.6, ba: 0, thigh: 52, shin: 36, far: 1.14, fold: 1 };
/** 두 사람 사이 말풍선의 자리 */
const BUB = { x: 226, y: -212 };
/** 같은 나무 아래, 같은 워크북. 무릎을 맞대고 앉아 책 한 권을 함께 들여다봅니다. 첫 칸에서는 왼쪽에서 배우고, 다음 칸에서는 오른쪽에서 짚어 줍니다. */
class Workbook extends Scene {
  private left: Person;
  private right: Person;
  private ask = -9;
  private ah = -9;
  constructor(private lead: boolean) {
    super();
    const other = lead ? friend('head-bob', 'clay') : friend('head-long', 'sage');
    this.left = this.add(lead ? other : OUTFIT.learner, 96, 1.3, { ...CROSS, tilt: 13, curve: 28, mx: 70, my: -52, ma: 18, nx: 98, ny: -50, na: -10, head: 12 });
    this.right = this.add(lead ? OUTFIT.leader : other, 398, 1.3, { ...CROSS, tilt: 17, curve: 26, mx: 92, my: -54, ma: 10, nx: 66, ny: -40, head: 12, up: 0 }, -1);
    this.left.hold = (p) => p.sprite('pencil', 9, 4, 24, 0.95);
    this.right.lap = (p) => this.book(p);
    this.play(this.learn(), this.teach());
  }
  /** 두 사람의 무릎에 걸쳐 펼친 워크북. 둘의 손은 이 위에 놓입니다. */
  private book(p: Painter) {
    const m = 114;
    const lift = wave(this.t, 5) * 0.5;
    const side = (f: number): Pt[] => [[m, -35], [m + f * 13, -38.5 - lift], [m + f * 44, -36 - lift], [m + f * 31, -65 - lift], [m + f * 10, -68 - lift], [m, -64]];
    const cover: Pt[] = [[m - 47, -34], [m, -32.5], [m + 47, -34], [m + 33, -66.5], [m - 33, -66.5], [m - 47, -34]];
    p.flat(cover, [0.36, 0.46, 0.74]);
    p.ribbon('line', cover, 1.1);
    for (const f of [-1, 1]) {
      const page = side(f);
      p.flat(page, [0.98, 0.96, 0.9]);
      p.ribbon('line', [...page, page[0]], 1);
      for (let i = 0; i < 4; i++) {
        const y = -42 - i * 5.6 - lift;
        const near = m + f * (8 - i * 0.6);
        const wide = (i === 3 ? 13 : 24) - i * 1.6;
        if (f < 0 && i < 2) continue; // 이쪽 아래에는 그림이 있습니다
        p.ribbon('line', [[near, y - 1.2], [near + f * wide * 0.5, y - 1.4], [near + f * wide, y]], 0.65, { alpha: 0.6 });
      }
    }
    p.flat([[m - 32, -48.500], [m - 15, -50.500], [m - 13.500, -57], [m - 29, -55]], [0.62, 0.74, 0.6]);
  }
  /** 물어볼 말이 두 조각으로 나뉘어 있습니다. 끌어다 맞추거나 누르면 이어지고, 그제야 묻습니다. 알려 주는 자리에서는 처음부터 한 조각입니다. */
  private half: { x: number; y: number; deg: number } | null = null;
  private go = false;
  private joined = -9;
  rub = (x: number, y: number, dx: number, dy: number, pressed: boolean) => {
    const h = this.half;
    if (!h || this.go || !pressed || Math.hypot(x - dx - BUB.x - 30 - h.x, y - dy - BUB.y - h.y) > 74) return false;
    [h.x, h.y] = [h.x + dx, h.y + dy];
    h.deg *= 0.96;
    if (Math.hypot(h.x, h.y) < 26) this.go = true;
    return true;
  };
  target = () => {
    const h = this.half;
    if (!h || this.go || this.t < 0.9) return null;
    const from: Pt = [BUB.x + 30 + h.x, BUB.y + h.y];
    return { x: from[0], y: from[1], r: 40, path: [from, [BUB.x + 46 + h.x * 0.5, BUB.y + h.y * 0.5 - 8], [BUB.x + 34, BUB.y]] as Pt[] };
  };
  tap = () => {
    if (this.half) {
      this.go = true;
      return;
    }
    this.ask = this.t;
    this.ah = this.t + 1.7;
  };
  protected tick(dt: number) {
    const h = this.half;
    if (!h) return;
    if (!this.go && this.t > (this.tame ? 0.6 : 7)) this.go = true;
    if (!this.go) return;
    const f = Math.exp(-dt * 13);
    [h.x, h.y, h.deg] = [h.x * f, h.y * f, h.deg * f];
    if (Math.hypot(h.x, h.y) < 1.4) {
      this.half = null;
      this.joined = this.t;
      this.tap();
    }
  }
  over(c: Ctx) {
    const hand = getComputedStyle(document.body).getPropertyValue('--font-hand');
    const h = this.half;
    const s = this.t - this.joined;
    if (!h && s > 1.7) return;
    const k = h ? pop(this.t, 0.3, 0.5) : (1 + Math.max(0, 0.16 - s) * 1.1) * (1 - span(s, 1.45, 1.7));
    if (k < 0.02) return;
    /** 말풍선 반쪽. 왼쪽 조각의 볼록한 자리가 오른쪽 조각의 오목한 자리에 들어갑니다. */
    const piece = (side: 0 | 1) => {
      const shell = () => {
        c.moveTo(12, -47);
        if (side) {
          c.bezierCurveTo(40, -49, 60, -34, 58, -13);
          c.bezierCurveTo(56, 9, 36, 20, 12, 19);
        } else {
          c.bezierCurveTo(-16, -48, -36, -33, -34, -12);
          c.bezierCurveTo(-33, 2, -27, 10, -17, 15);
          c.quadraticCurveTo(-20, 27, -31, 35);
          c.quadraticCurveTo(-9, 33, 1, 19);
          c.lineTo(12, 19);
        }
      };
      const seam = () => {
        c.lineTo(12.5, -7);
        c.bezierCurveTo(10, 0, 30, 2, 29, -13);
        c.bezierCurveTo(29, -28, 9, -27, 12, -19);
        c.lineTo(12, -47);
      };
      c.beginPath();
      shell();
      seam();
      c.fillStyle = PHOTO.white;
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = BLACK;
      c.font = `54px ${hand}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('?', 14, -13);
      c.restore();
      c.strokeStyle = BLACK;
      c.lineCap = c.lineJoin = 'round';
      for (const [w, o] of [[3, 0], [1.4, 1]]) {
        c.save();
        c.translate(o, -o * 0.7);
        c.lineWidth = w;
        c.beginPath();
        shell();
        if (h) seam();
        c.stroke();
        c.restore();
      }
    };
    for (const side of [0, 1] as const) {
      c.save();
      c.translate(BUB.x, BUB.y + wave(this.t, 1.8) * 2);
      c.scale(k, k);
      if (h && side) {
        c.translate(h.x, h.y + wave(this.t, 2.3) * 3);
        c.rotate((h.deg * Math.PI) / 180);
      } else if (h) c.rotate(-0.06);
      piece(side);
      c.restore();
    }
  }
  private *learn(): Script {
    const { left } = this;
    if (!this.lead) this.half = { x: 100, y: -12, deg: 17 };
    for (let i = 0; ; i++) {
      const s = this.t - this.ask;
      if (s < 1.6) {
        left.to({ up: 1, head: -5, gx: 1, gy: -0.3, mx: 80, my: -50, ma: 26, smile: 0, tilt: 8, brow: 0.5 }, 0.4, 0.15); // 짚은 자리에서 고개를 들고
      } else if (s < 3.8) {
        left.to({ up: s < 2.2 ? 1 : 0, head: 4 + Math.sin(s * 9) * 6, smile: 1, tilt: 12, brow: -0.6, mx: 72, my: -56 }, 0.25, 0.2); // 끄덕이며
      } else {
        if (i % 44 < 32) {
          left.to({ up: 0, head: 13, smile: 0.2, tilt: 14, brow: 0 }, 0.6);
          doodle(left, 78, -51, 8, i);
        } else left.to({ up: 1, gx: 1, gy: 0.2, head: 2, tilt: 10 }, 0.5);
        if (s > 9 && !this.half) this.tap();
      }
      yield 0.13;
    }
  }
  private *teach(): Script {
    const { right } = this;
    for (let i = 0; ; i++) {
      const s = this.t - this.ask;
      if (s < 1.3) right.to({ up: 1, head: i % 2 ? 6 : 0, gx: 1, gy: 0, mx: 74, my: -52, ma: 10, tilt: 12, smile: 0.3 }, 0.35);
      else if (s < 4) right.to({ up: 0, head: 14, mx: i % 2 ? 104 : 92, my: i % 2 ? -50 : -54, ma: 16, tilt: 22, smile: 0.8 }, 0.34); // 책의 한 줄을 짚어 갑니다
      else right.to(i % 7 < 4 ? { up: 0, head: 13, mx: 84, my: -48, ma: 12, tilt: 18, smile: 0.4 } : { up: 1, gx: 1, gy: 0.2, head: 2, mx: 72, my: -56, ma: 0, tilt: 12, smile: 0.6 }, 0.7);
      yield s < 4 ? 0.4 : 0.6;
    }
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.right.draw(p);
    this.left.draw(p);
    for (let i = 0; i < 7; i++) {
      const q = (t / 8 + seed(i)) % 1;
      this.put(p, this.lead ? 'leaf-dry' : 'leaf', 20 + seed(i, 2) * 500 + Math.sin(q * 8 + i) * 26, lerp(-400, -6, q), Math.sin(q * 8 + i) * 44, 0.76 * during(q, 0, 1, 0.1));
    }
    const puff = (a: number, b: number) => pop(a, 0, 0.35) * (1 - span(a, b - 0.25, b));
    if (this.t - this.joined > 1.7) this.put(p, 'bubble-ask', 214, -196 + wave(t, 1.6) * 2, 4, puff(t - this.ask, 1.7) * 1.1);
    this.put(p, 'bubble-ah', 214, -196 + wave(t, 1.6) * 2, 4, puff(t - this.ah, 1.9) * 1.15);
  }
}

// ── 7. 지금 ──
/** 빈 종이에서 시작해 조각을 맞출수록 색이 차오릅니다. */
class Puzzle extends Together {
  warm = 0;
  constructor() {
    super(true);
  }
  protected tick(dt: number) {
    super.tick(dt);
    this.warm += (this.placed / 3 - this.warm) * (1 - Math.exp(-dt * 2.2));
  }
  light(c: Ctx) {
    glow(c, 260, -90, 330, LAMP, 0.1 + 0.5 * this.warm ** 2);
    for (let i = 0; i < 40; i++) star(c, i, -40 + seed(i) * 600, -400 + seed(i, 2) * 300, 1 + seed(i, 3) * 1.6, this.warm * (0.5 + 0.4 * Math.sin(this.t * 1.6 + i)));
    c.fillStyle = alpha(BLACK, 0.32);
    c.fillRect(-300, -3, 1200, 200);
  }
}

/** 몇 시간씩 이어지는 이야기. 달이 하늘을 건너가는 동안 말풍선이 오갑니다. */
class Talk extends Scene {
  private me = this.add(OUTFIT.roof, 124, 1.02, { ...SIT, mx: 74, my: -46, nx: 78, ny: -48 });
  private low = this.add(friend('head-short', 'sage', { legs: 'slacks' }), 500, 0.98, { ...SIT, mx: 74, my: -46, nx: 78, ny: -48 }, -1);
  private high = this.add(friend('head-curl', 'blue'), 298, 0.98, { ...STAND }, -1);
  private say: { who: number; at: number; kind: number }[] = [{ who: 0, at: 0.4, kind: 0 }];
  constructor() {
    super();
    this.cat = new Cat();
    [this.cat.x, this.cat.k] = [58, 0.92];
    this.play(this.turns());
  }
  tap = () => this.speak(Math.floor(this.t * 7) % 3);
  private speak(who: number, kind = 1 + (Math.floor(this.t * 3) % 3)) {
    this.say = [...this.say.filter((s) => this.t - s.at < 3 && s.who !== who), { who, at: this.t, kind }];
    const all = [this.me, this.low, this.high];
    const o = all[who];
    o.hand = 'hand-open';
    if (o === this.high) o.face = Math.random() < 0.5 ? 1 : -1;
    o.to(o === this.high ? { mx: 42, my: -112, ma: -40, head: -3, smile: 0.7 } : { mx: 84, my: -96, ma: -40, head: -6, up: 1, gx: 1, gy: -0.3, smile: 0.7, tilt: 3 }, 0.4, 0.2);
    all.forEach((q, i) => {
      if (i === who) return;
      q.hand = 'hand-type';
      q.to(q === this.high ? { ...STAND, head: 4, smile: 0.3, gy: 0.5 } : { ...SIT, mx: 74, my: -46, ma: 10, nx: 78, ny: -48, up: 1, gx: 1, gy: -0.3, head: i ? -5 : 2, smile: 0.4 }, 0.6);
    });
  }
  private *turns(): Script {
    yield 0.4;
    this.speak(0, 0);
    yield 3.4;
    for (let i = 1; ; i++) {
      this.speak([1, 2, 0, 2, 1, 0][i % 6]);
      yield 0.8;
      const o = [this.me, this.low][i % 2];
      for (const h of [4, -6, 4]) {
        o.to({ head: h }, 0.24);
        yield 0.24;
      }
      yield 0.7;
      if (i % 9 === 8) {
        this.speak(0, 0);
        yield 3;
      }
    }
  }
  under(c: Ctx) {
    for (let i = 0; i < 90; i++) star(c, i, -60 + seed(i) * 640, -430 + seed(i, 2) * 320, 0.8 + seed(i, 3) * 1.4, 0.35 + 0.5 * Math.abs(Math.sin(this.t * 0.9 + i)));
    const a = lerp(Math.PI * 1.1, Math.PI * 1.92, clamp(this.u * 1.05));
    const [x, y] = [260 + Math.cos(a) * 250, -110 + Math.sin(a) * 250];
    glow(c, x, y, 120, PAPER, 0.4);
    bit(c, 'moon', x, y, 1.15, -14 + this.u * 16);
  }
  light(c: Ctx) {
    const [a, b]: Pt[] = [[-25, -303], [548, -315]];
    c.strokeStyle = BLACK;
    c.lineWidth = 1.4;
    const on = (n: number): Pt => [lerp(a[0], b[0], n), lerp(a[1], b[1], n) + Math.sin(n * Math.PI) * 54 + wave(this.t, 6, n) * 1.6];
    c.beginPath();
    for (let n = 0; n <= 1.001; n += 0.05) c.lineTo(...on(n));
    c.stroke();
    for (let i = 0; i < 12; i++) {
      const [x, y] = on((i + 0.5) / 12);
      glow(c, x, y + 6, 40, LAMP, 0.42);
      bit(c, 'bulb', x, y + 5, 0.95, wave(this.t, 4, i * 0.13) * 6, 0.86 + 0.14 * Math.sin(this.t * 3 + i * 2));
    }
  }
  over(c: Ctx) {
    // 말풍선. 첫 마디만 글로 적고 나머지는 낙서로 둡니다.
    for (const { who, at: from, kind } of this.say) {
      const s = this.t - from;
      const k = pop(s, 0, 0.4) * (1 - span(s, 2.6, 2.9));
      if (k < 0.02) continue;
      const [x, y] = [[142, -188], [476, -180], [300, -216]][who];
      const [w, h] = kind ? [64, 42] : [158, 48];
      c.save();
      c.translate(x, y + wave(this.t, 2.4) * 1.5);
      c.scale(k, k);
      bit(c, kind ? 'say-s' : 'say', 0, 0, kind ? 0.92 : 0.98);
      const left = kind ? -w / 2 : -w * 0.3;
      c.strokeStyle = BLACK;
      c.lineJoin = 'round';
      if (kind) c.translate(7, 0);
      c.fillStyle = BLACK;
      c.lineCap = 'round';
      if (!kind) {
        c.font = `27px ${getComputedStyle(document.body).getPropertyValue('--font-hand')}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('10분만 뺏어도 돼?'.slice(0, Math.max(0, Math.floor((s - 0.3) * 14))), left + w / 2, -h / 2 + 1);
      } else {
        c.lineWidth = 2.4;
        c.beginPath();
        if (kind === 1) for (let i = 0; i < 3; i++) (c.moveTo(-19, -31 + i * 9), c.lineTo(-19 + (i === 1 ? 24 : 37) * clamp(s * 2 - i * 0.4), -31 + i * 9 + Math.sin(i) * 1.5));
        if (kind === 2) for (let i = 0; i <= 14; i++) c.lineTo(-20 + i * 2.9, -21 + Math.sin(i * 1.1) * 9 * clamp(s * 2));
        if (kind === 3) c.arc(0, -21, 11, -1.4, -1.4 + 6.2 * clamp(s * 2));
        c.stroke();
      }
      c.restore();
    }
  }
  protected paint(p: Painter) {
    this.high.draw(p);
    this.cat!.draw(p);
    this.me.draw(p);
    this.low.draw(p);
  }
}

// ── 8. 프로덕트 엔지니어 ──
const DECK = -34;
const [SHORE, FAR] = [136, 316]; // 끊긴 자리의 양쪽 끝
/** 길이 끊겨 멈춰 선 사람을 보고, 쭈그려 앉아 색연필로 선을 긋습니다. 선은 다리가 되고 사람들이 건너옵니다. */
class Dawn extends Scene {
  private me = this.add(OUTFIT.bridge, 396, 1.12, { ...STAND, head: 2 }, -1);
  private first = this.add(friend('head-curl', 'lav'), -20, 1.04, STAND);
  private more = [this.add(friend('head-bob', 'clay', { legs: 'slacks' }), -230, 1.02, STAND), this.add(friend('head-short', 'blue'), -330, 1.04, STAND)];
  private line = 0;
  private want = 0;
  private stuck = -9;
  private asked = false;
  private safe = -9;
  constructor() {
    super();
    this.cat = new Cat();
    [this.cat.x, this.cat.k, this.cat.face, this.cat.turned] = [456, 0.9, -1, -1];
    this.play(this.crosses(), this.draws(), this.follows());
  }
  private drawn = 0; // 독자가 손끝으로 그은 만큼
  private from = 0; // 긋기 시작한 자리
  private left = false; // 왼쪽 끝에서 긋기 시작했는지
  private get ready() {
    return this.stuck > 0 && !this.want && this.line < 0.62;
  }
  tap = () => {
    this.asked = true;
  };
  /** 끊긴 자리를 손끝으로 이으면 그대로 바닥이 되고, 나는 뒤따라가 난간을 그립니다. */
  rub = (x: number, y: number, dx: number, _dy: number, pressed: boolean) => {
    if (!pressed || !this.ready || this.tame || Math.abs(y - DECK) > 70 || x < SHORE - 50 || x > FAR + 50) return false;
    if (!this.drawn) {
      this.from = x - dx;
      this.left = Math.abs(dx) > 0.01 ? dx > 0 : x < (SHORE + FAR) / 2;
    }
    const far = (this.left ? x - this.from : this.from - x) / (FAR - SHORE - 34);
    if (far <= this.drawn) return false;
    this.drawn = clamp(far);
    return true;
  };
  done = () => this.safe > 0;
  target = () => (!this.asked && !this.drawn && this.stuck > 0 && this.t - this.stuck > 1 ? { x: SHORE, y: DECK, r: 44, path: [[SHORE - 4, DECK], [(SHORE + FAR) / 2, DECK + 7], [FAR + 4, DECK]] as Pt[] } : null);
  private *walk(o: Person, x: number, pace: number): Script {
    o.face = x > o.x ? 1 : -1;
    o.pace = pace;
    while ((x - o.x) * o.face > 2) yield 0.03;
    o.pace = 0;
  }
  private *crosses(): Script {
    const { first } = this;
    first.to({ ...STAND, up: 1, smile: 0.2 }, 0.1);
    yield* this.walk(first, SHORE - 30, 58);
    first.to({ ...STAND, tilt: 8, head: 16, gy: 1, up: 1 }, 0.4); // 끊긴 자리를 내려다봅니다
    yield 0.7;
    this.stuck = this.t;
    while (this.line < 0.98) {
      first.to(this.want ? { ...STAND, head: 10, gy: 0.6, smile: 0.4, tilt: 5 } : { ...STAND, head: wave(this.t, 2.6) * 8 + 4, gx: 1, gy: 0, tilt: 0 }, 0.5);
      yield 0.25;
    }
    yield 0.4;
    first.to({ ...STAND, head: 9, gy: 1, smile: 0.4 }, 0.4);
    yield* this.walk(first, SHORE + 26, 34); // 조심조심 디뎌 보고
    yield 0.3;
    first.to({ ...STAND, head: -2, smile: 1, gy: 0 }, 0.4);
    yield* this.walk(first, FAR, 74);
    this.safe = this.t;
    first.hand = first.farHand = 'hand-open';
    first.to({ mx: 32, my: -150, nx: 8, ny: -158, head: -12, smile: 1 }, 0.28, 0.25);
    for (let j = 0; j < 3; j++) {
      for (let q = 0; q < 1; q += 0.1) {
        first.hop = Math.sin(q * Math.PI) * 18;
        yield 0.03;
      }
      first.hop = 0;
      yield 0.08;
    }
    first.hand = first.farHand = 'hand-type';
    first.to({ ...STAND, smile: 1 }, 0.4);
    yield 0.6;
    yield* this.walk(first, 640, 66);
  }
  private *draws(): Script {
    const { me } = this;
    while (this.stuck < 0) {
      me.to({ head: this.t % 3 < 1.5 ? 0 : 6, up: 1, gx: 1, gy: 0.2 }, 0.5);
      yield 0.2;
    }
    me.to({ ...STAND, head: 8, tilt: 5, gy: 0.4, brow: 0.5 }, 0.5);
    const patience = this.tame ? 1.4 : 7;
    for (let s = 0; s < patience && !this.asked && this.drawn < 0.97; s += 0.05) {
      if (this.drawn) s = Math.min(s, patience - 2.4); // 긋는 동안에는 조금 더 기다립니다
      yield 0.05;
    }
    this.asked = true;
    me.to({ ...STAND, brow: 0 }, 0.3);
    yield* this.walk(me, FAR + 50, 70);
    me.hand = 'hand-type';
    me.hold = (p) => p.sprite('pencil', 9, 4, 30, 1.25);
    const down: Partial<Pose> = { ...STAND, hy: -45, tilt: 38, curve: 28, head: 12, up: 0, ax: -12, bx: 16, nx: 26, ny: -40, na: 20, smile: 0.4 };
    me.to({ ...down, mx: 58, my: -22, ma: 34 }, 0.6);
    yield 0.7;
    this.want = 1;
    for (let i = 0; this.line < 0.97; i++) {
      me.to({ mx: 58 + (i % 2) * 9, my: -20 - (i % 2) * 4, tilt: 38 + (i % 2) * 2 }, 0.13);
      yield 0.12;
    }
    yield 0.2;
    me.hold = null;
    me.to({ ...STAND, smile: 0.6, head: 2 }, 0.6); // 일어나 자리를 비켜 줍니다
    yield 0.4;
    me.face = 1;
    yield* this.walk(me, 418, 62);
    me.face = -1;
    while (this.safe < 0) yield 0.1;
    me.to({ head: -4, smile: 1, mx: 36, my: -108, ma: -56 }, 0.35, 0.2);
    me.hand = 'hand-open';
    yield 1.6;
    me.hand = 'hand-type';
    me.to({ ...STAND, smile: 0.8 }, 0.5);
  }
  /** 뒤이어 오는 사람들은 멈추지 않고 건넙니다. */
  private *follows(): Script {
    while (this.safe < 0) yield 0.1;
    for (const o of this.more) {
      o.to({ ...STAND, smile: 0.7, up: 1 }, 0.1);
      o.pace = 68;
      yield 0.3;
    }
  }
  protected tick(dt: number) {
    this.line = Math.min(1, Math.max(this.line, this.line + (Math.min(0.62, this.drawn * 0.62) - this.line) * (1 - Math.exp(-dt * 16))) + this.want * dt * 0.42);
  }
  under(c: Ctx) {
    const y = lerp(-90, -262, ease(this.u * 1.2));
    glow(c, 330, y, 260, LAMP, 0.7);
    bit(c, 'sun', 330, y, 1.05, this.t * 2);
  }
  light(c: Ctx) {
    // 다리 아래까지 물이 이어집니다.
    c.fillStyle = mix(TOON.dawn[1], TOON.dawn[0], 0.3);
    c.fillRect(-300, 1, 1200, 200);
    for (let i = 0; i < 34; i++) {
      const k = (0.35 + seed(i) * 0.6) * (0.75 + 0.25 * Math.sin(this.t * 1.6 + i));
      const y = i < 16 ? -86 + i * 5 : 4 + (i - 16) * 5;
      bit(c, (['glint-0', 'glint-1', 'glint-2'] as const)[i % 3], 330 + (seed(i, 2) - 0.5) * (30 + i * 9), y, k, 0, 0.4 + 0.3 * Math.sin(this.t * 2 + i * 1.7));
    }
  }
  protected paint(p: Painter) {
    const WOOD: [number, number, number] = [0.62, 0.42, 0.32];
    for (const x of [SHORE - 216, SHORE - 114, SHORE - 12, FAR + 12, FAR + 114, FAR + 216]) {
      const pts: Pt[] = [[x, 90], [x + 1, 30], [x, DECK + 6]];
      p.ribbon('edge', pts, 5, { grow: 1.3 });
      p.ribbon('paper', pts, 5, { tint: WOOD });
    }
    for (const x of [SHORE - 255, SHORE - 153, SHORE - 51, FAR + 51, FAR + 153, FAR + 255]) this.put(p, 'plank', x, DECK + 7, 0, 0.76);
    // 색연필로 그은 다리. 바닥이 먼저 이어지고, 난간이 따라 그려집니다.
    if (this.line > 0.01) {
      const sag = (n: number) => Math.sin(n * Math.PI) * 9;
      const run = (upTo: number, lift: number, wob: number): Pt[] => Array.from({ length: 40 }, (_, i) => {
        const n = (i / 39) * upTo;
        return [this.left && !lift ? lerp(SHORE - 1, FAR - 1, n) : lerp(FAR - 1, SHORE - 1, n), DECK + 3 - lift + sag(n) * (lift ? 1.2 : 1) + Math.sin(n * 23 + wob) * 0.9];
      });
      const deck = clamp(this.line / 0.62);
      const rail = clamp((this.line - 0.5) / 0.5);
      if (rail > 0.02) {
        for (let i = 0; i <= 6; i++) {
          const n = i / 6;
          if (n > rail + 0.02) continue;
          const x = lerp(FAR - 4, SHORE + 2, n);
          p.ribbon('cord', [[x, DECK + sag(n)], [x + 0.8, DECK - 22 + sag(n)], [x, DECK - 42 + sag(n)]], 1.9);
        }
        p.ribbon('cord', run(rail, 42, 2), 2.1);
      }
      p.ribbon('edge', run(deck, 0, 0), 4.6, { grow: 1 });
      p.ribbon('cord', run(deck, 0, 0), 4.6);
    }
    p.group(0, DECK, 0, 1, 1, () => {
      for (const o of this.more) p.group(0, this.dip(o.x), 0, 1, 1, () => o.draw(p));
      p.group(0, this.dip(this.first.x), 0, 1, 1, () => this.first.draw(p));
      this.cat!.draw(p);
      this.me.draw(p);
      const s = this.t - this.stuck;
      if (this.stuck > 0) this.put(p, 'bubble-ask', this.first.x + 26, -186 + wave(this.t, 1.6) * 2, 4, pop(s, 0.1, 0.35) * (1 - span(this.line, 0.1, 0.3)) * 1.15);
      burst(p, this.first.x + 6, -196, (this.t - this.safe) / 0.8, 5, 14, LIGHT);
    });
  }
  /** 그린 다리는 가운데가 살짝 처집니다. */
  private dip(x: number) {
    return Math.sin(clamp((x - SHORE) / (FAR - SHORE)) * Math.PI) * 9;
  }
}

/** 그때 그 자리. 연습장에 긋던 색연필 선이 바닥을 건너 지금 내 노트북까지 이어집니다. */
class Twice extends Scene {
  private kid = this.add(OUTFIT.kid, 88, 1.0, KID);
  private me = this.add(OUTFIT.now, 492, 1.06, SIT, -1);
  private line = 0;
  private met = -9;
  constructor() {
    super();
    this.kid.hold = (p) => p.sprite('pencil', 8, 3, 28, 0.92);
    this.me.type = 1;
    this.me.lap = (p) => laptop(p, { ...this.me.rest, glow: 0.8 });
    this.cat = new Cat();
    [this.cat.x, this.cat.k, this.cat.face, this.cat.turned] = [322, 0.92, -1, -1];
    this.play(this.draws(), this.kicks(), this.works());
  }
  private *draws(): Script {
    for (let i = 0; ; i++) {
      if (this.met > 0 && i % 60 > 26) this.kid.to({ up: 1, gx: 1, gy: -0.7, head: -24, smile: 1 }, 0.5);
      else {
        doodle(this.kid, 70, -9, 12, i);
        this.kid.to({ up: 0, head: -7, smile: 0.4 }, 0.5);
      }
      yield 0.12;
    }
  }
  private *kicks(): Script {
    for (let i = 0; ; i++) {
      const [a, b] = [heel(i % 2 ? 30 : -14), heel(i % 2 ? -10 : 34)];
      this.kid.to({ ax: a.x, ay: a.y, aa: a.a, bx: b.x, by: b.y, ba: b.a }, 0.8);
      yield i % 7 === 6 ? 1.6 : 0.74;
    }
  }
  private *works(): Script {
    const { me } = this;
    while (this.met < 0) yield 0.1;
    for (;;) {
      me.type = 0;
      me.to({ up: 1, gx: 1, gy: 0.3, head: 2, smile: 1, tilt: 3 }, 0.7); // 그 아이를 건너다봅니다
      yield 3.4;
      me.type = 1.2;
      me.to({ ...SIT, up: 0, smile: 0.7 }, 0.7);
      yield 4;
    }
  }
  protected tick(dt: number) {
    this.line += (span(this.u, 0.26, 0.58) - this.line) * (1 - Math.exp(-dt * 5));
    if (this.line > 0.96 && this.met < 0) this.met = this.t;
  }
  light(c: Ctx) {
    glow(c, 330, -30, 260, LAMP, 0.34 * this.line);
  }
  protected paint(p: Painter) {
    // 연필 끝에서 나온 선
    const pts: Pt[] = Array.from({ length: 60 }, (_, i) => {
      const n = (i / 59) * this.line;
      const loop = during(n, 0.3, 0.62, 0.12);
      return [lerp(168, 380, n) + Math.sin((n - 0.3) * 19.6) * 22 * loop, -3 - 13 * loop * (1 - Math.cos((n - 0.3) * 19.6)) - Math.sin(n * 9) * 3 - 34 * ease((n - 0.86) / 0.14)];
    });
    if (this.line > 0.02) {
      p.ribbon('line', pts, 2.6, { tint: [8.6, 6.8, 4.2] });
    }
    this.put(p, 'pad', 178, -7, 0, 0.8);
    this.cat!.draw(p);
    this.kid.draw(p);
    this.me.draw(p);
    burst(p, 414, -212, (this.t - this.met) / 0.8, 5, 14, LIGHT);
  }
}

const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
/** 칸 이름은 public/about/toon/still-이름.webp 와 toon/pages.ts 의 짜임에서 함께 씁니다. */
export const PANELS: Record<string, Spec> = {
  pad: { make: () => new Pad(), sky: TOON.page, cam: (u) => box(lerp(-34, 14, ease(u)), 0, 226, 150), brush: 0.04 },
  clock: { make: () => new Clock(), sky: TOON.late, cam: () => box(0, 2, 156, 106) },
  phone: { make: () => new Phone(), sky: TOON.joy, cam: () => box(0, -12, 104, 190) },
  subway: { make: () => new Subway(), set: 'subway', sky: TOON.wash, cam: (u) => box(262, lerp(-240, -230, u), lerp(480, 420, ease(u * 1.1)), 270), light: { dim: 0.42 } },
  route: { make: () => new Route(), open: true, cam: () => box(320, -68, 676, 142) },
  bus: { make: () => new Bus(), set: 'bus', sky: BUS, cam: (u) => box(lerp(268, 250, u), -186, lerp(460, 410, ease(u)), 330) },
  screen: { make: () => new Screen(), sky: TOON.deep, cam: () => box(146, 108, 270, 196) },
  classroom: { make: () => new Classroom(), set: 'classroom', sky: TOON.noon, cam: (u) => pan(box(262, -200, 600, 420), box(330, -96, 380, 240), ease((u - 0.1) / 0.6)) },
  game: { make: () => new Game(true), open: true, cam: () => box(262, -196, 500, 424) },
  faces: { make: () => new Faces(), sky: TOON.joy, cam: (u) => box(254, lerp(-54, -60, u), lerp(440, 476, ease(u)), 244) },
  dorm: { make: () => new Dorm(), set: 'dorm', sky: TOON.late, cam: (u) => pan(box(290, -300, 300, 300), box(310, -120, 330, 300), ease((u - 0.12) / 0.55)) },
  laundry: { make: () => new Laundry(), set: 'laundry', sky: TOON.wash, cam: (u) => pan(box(276, -190, 560, 400), box(290, -150, 440, 310), ease(u * 1.2)) },
  nights: { make: () => new Nights(), set: 'myroom', sky: (s) => duo(TOON.dusk, TOON.deep, 0.25 + 0.6 * (s as Nights).dark), cam: (u) => box(lerp(240, 280, u), -186, lerp(560, 510, u), 390) },
  watch: { make: () => new Watch(), open: true, cam: () => box(352, -198, 300, 400) },
  festival: { make: () => new Fair(), set: 'festival', sky: TOON.fair, cam: (u) => box(lerp(200, 310, ease(u)), lerp(-172, -168, u), 440, lerp(350, 334, ease(u))) },
  lights: { make: () => new Lights(), set: 'festival', place: { x: -52, y: -646, k: 0.94 }, sky: TOON.late, cam: (u) => pan(box(232, -120, 430, 500), box(258, -146, 500, 600), ease(u * 1.1)) },
  learning: { make: () => new Workbook(false), set: 'campus', sky: TOON.green, cam: (u) => box(258, -128, lerp(440, 416, ease(u)), 306) },
  leading: { make: () => new Workbook(true), set: 'campus', sky: TOON.fall, cam: (u) => box(258, -128, lerp(440, 416, ease(u)), 306) },
  script: { make: () => new Script_(), sky: (s) => duo(TOON.grey, TOON.stage, (s as Script_).color), cam: (u) => box(lerp(286, 292, u), -210, 480, lerp(372, 350, u)) },
  share: { make: () => new Share(), set: 'hall', sky: TOON.stage, cam: (u) => box(lerp(236, 246, u), lerp(-150, -146, u), lerp(470, 430, ease(u)), 400) },
  puzzle: { make: () => new Puzzle(), sky: (s) => duo(TOON.grey, TOON.town, (s as Puzzle).warm), cam: () => box(260, -140, 500, 330) },
  talk: { make: () => new Talk(), set: 'night', sky: TOON.town, cam: (u) => box(270, lerp(-190, -160, u), 580, 380) },
  bridge: { make: () => new Dawn(), set: 'dawn', sky: TOON.dawn, cam: (u) => box(lerp(236, 250, u), -150, lerp(480, 450, ease(u)), 340) },
  twice: { make: () => new Twice(), set: 'classroom', sky: (s) => duo(TOON.noon, TOON.dusk, 0.15 + 0.5 * s.u), cam: (u) => pan(box(270, -120, 590, 330), box(290, -150, 600, 390), ease(u)) },
};
