/**
 * 웹툰의 칸들. 이야기에서 되풀이하던 토막극(puppet/scenes.ts)을 다시 쓰거나, 그 앞뒤에 벌어진 일을 새로 그립니다.
 * 글쓴이가 이미 적은 이야기에 있는 일만 그립니다. 장마다 색은 한 계열만 쓰고, 이야기를 끄는 것은 목도리 색입니다.
 */
import { PAPER, TOON } from '@ds/tokens';
import { Cat } from '../puppet/cat';
import { clamp, during, ease, lerp, span, type Painter, type Pt, type Script } from '../puppet/painter';
import { SIT, STAND, laptop, type Person } from '../puppet/person';
import { Bridge, Festival, Game, KID, LIGHT, Laundry, ME, READ, Scene, Share, Together, Watch, burst, doodle, friend, heel, pop, wave } from '../puppet/scenes';
import { BLACK, LAMP, alpha, at, disc, duo, glow, mix, pan, seed, type Spec } from './set';

type Ctx = CanvasRenderingContext2D;

// ── 1. 초등학교 ──
/** 빈 교실에 엎드려 그리는 아이. 내려 볼수록 연습장으로 다가가고, 친구가 보러 옵니다. */
class Classroom extends Scene {
  private me = this.add({ ...ME, top: 'stripe', sleeve: 'sleeve-stripe', legs: 'skin', big: 1.02 }, 236, 1.12, KID);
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
      disc(c, 180 + seed(i, 2) * 260 + Math.sin(this.t * 0.4 + i) * 12, -20 - q * 260, 0.9 + seed(i, 3), alpha(PAPER, during(q, 0, 1, 0.3) * 0.6));
    }
  }
  protected paint(p: Painter) {
    this.enter(p, this.pal);
    this.put(p, 'pad', 236 + 100, -7, 0, 0.88);
    this.me.draw(p);
  }
}

/** 게임을 보고 웃는 얼굴들. 내려 볼수록 한 명씩 늘어납니다. */
class Faces extends Scene {
  private all = [this.add(friend('head-short', 'sage'), 196, 1.62, STAND, -1), this.add(friend('head-bob', 'ochre'), 322, 1.5, STAND, -1), this.add(friend('head-curl', 'lav'), 440, 1.66, STAND, -1)];
  private me = this.add({ ...ME, top: 'stripe', sleeve: 'sleeve-stripe' }, 46, 1.56, { ...STAND, mx: 44, my: -104, ma: -40, nx: 52, ny: -112, na: -36, smile: 1, head: -6 });
  private rise = [0, 0, 0];
  private joy = -9;
  constructor() {
    super();
    this.me.hand = this.me.farHand = 'hand-fist';
    this.me.hold = (p) => p.sprite('pad', 20, -4, -this.me.wrist - 74, 1.7);
    this.play(this.show_(), ...this.all.map((o, i) => this.laugh(o, i)));
  }
  tap = () => {
    this.joy = this.t;
  };
  private *show_(): Script {
    for (let i = 0; ; i++) {
      this.me.to({ my: i % 2 ? -108 : -101, head: i % 2 ? -9 : -4, up: i % 4 === 3 ? 0 : 1 }, 0.7);
      yield 0.8;
    }
  }
  private *laugh(o: Person, i: number): Script {
    yield i * 0.3;
    for (let n = 0; ; n++) {
      const big = this.t - this.joy < 2.2 || (n + i) % 5 === 0;
      if (big) {
        o.hand = o.farHand = 'hand-open';
        o.to({ up: 0, eye: 0, smile: 1, head: -12, mx: 26, my: -124, ma: -70, nx: 36, ny: -118, na: -66 }, 0.3, 0.25);
        for (let j = 0; j < 6; j++) {
          o.to({ tilt: j % 2 ? -4 : 3, head: j % 2 ? -14 : -5 }, 0.17);
          o.hop = j % 2 ? 9 : 0;
          yield 0.16;
        }
        o.hop = 0;
      } else {
        o.hand = o.farHand = 'hand-type';
        o.to({ ...STAND, up: 1, eye: 1.1, gx: 1, gy: 0.4, smile: 0.7, head: n % 2 ? 5 : 1, tilt: 5 }, 0.6);
        yield 1.3;
      }
    }
  }
  protected tick(dt: number) {
    this.rise = this.rise.map((v, i) => v + (+(this.u > 0.2 + i * 0.09) - v) * (1 - Math.exp(-dt * 6)));
  }
  protected paint(p: Painter) {
    this.all.forEach((o, i) => {
      p.group(0, (1 - this.rise[i]) * 260, 0, 1, 1, () => o.draw(p));
      burst(p, o.x - 8, -286 * (o.k / 1.6), (this.t - this.joy - i * 0.12) / 0.7, 5, 18);
    });
    this.me.draw(p);
  }
}

// ── 2. 고등학교 ──
const ROOMS = Array.from({ length: 40 }, (_, i) => i).filter((i) => i !== 38 && seed(i, 4) > 0.24);
/** 창이 하나씩 꺼지고 세탁실만 남습니다. 그 불빛을 보고 걸어갑니다. */
class Dorm extends Scene {
  private me = this.add({ ...ME, top: 'uniform', sleeve: 'sleeve-uniform', legs: 'slacks' }, 30, 0.4, { ...STAND, nx: 22, ny: -88, na: -20 });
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
      c.fillStyle = alpha(LAMP, a);
      c.fillRect(x, y, 26, 31.6);
      c.fillStyle = alpha(BLACK, a);
      c.fillRect(x + 12.4, y, 1.4, 31.6);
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
  private me = this.add(ME, 196, 1.06, SIT);
  constructor() {
    super();
    this.cat = new Cat();
    [this.cat.x, this.cat.k, this.cat.face, this.cat.turned] = [96, 0.9, 1, 1];
    this.me.type = 1.3;
    this.me.lap = (p) => laptop(p, { ...this.me.rest, glow: 0.9 });
    this.play(this.code(), this.naps());
  }
  /** 0 에서 3 까지, 세 번의 낮과 밤 */
  private get days() {
    return this.u * 3.4 + this.t * 0.012;
  }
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
    for (let i = 0; i < 24; i++) disc(c, x0 + seed(i) * w, y0 + seed(i, 2) * h * 0.8, 0.8 + seed(i, 3), alpha(PAPER, (this.dark - 0.5) * 2 * (0.6 + 0.4 * Math.sin(this.t * 2 + i))));
    for (const [off, color] of [[0, PAPER], [0.5, LAMP]] as const) {
      const a = (this.days + off) * Math.PI * 2 - Math.PI / 2;
      const [x, y] = [x0 + w / 2 + Math.cos(a) * w * 0.44, y1 - 20 + Math.sin(a) * h * 0.82];
      glow(c, x, y, 70, color, 0.5);
      disc(c, x, y, off ? 15 : 12, color);
      if (!off) disc(c, x + 5, y - 3, 10.5, top);
    }
    c.restore();
  }
  protected paint(p: Painter) {
    const n = Math.floor(this.u * 15);
    for (let i = 0; i < n; i++) this.put(p, 'doc', 402 + seed(i, 5) * 22 + (i % 3) * 34, -7 - Math.floor(i / 3) * 5, 78 + seed(i, 6) * 24, pop(this.u * 15, i, 0.8) * 0.8);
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
const HOOKS: Pt[] = [[-60, -330], [70, -392], [200, -346], [330, -400], [470, -350], [590, -404]];
class Fair extends Festival {
  light(c: Ctx) {
    // 줄전구. 내려 볼수록 왼쪽부터 켜집니다.
    HOOKS.slice(1).forEach((b, i) => {
      const a = HOOKS[i];
      const on = (n: number): Pt => [lerp(a[0], b[0], n), lerp(a[1], b[1], n) + Math.sin(n * Math.PI) * 26];
      c.strokeStyle = BLACK;
      c.lineWidth = 1.3;
      c.beginPath();
      for (let n = 0; n <= 1.001; n += 0.1) c.lineTo(...on(n));
      c.stroke();
      for (let k = 0; k < 6; k++) {
        const [x, y] = on((k + 0.5) / 6);
        const lit = ease((this.u * 3.4 - 0.4 - (i * 6 + k) / 30) * 5) * (0.86 + 0.14 * Math.sin(this.t * 3 + i * 5 + k * 2));
        glow(c, x, y + 5, 26, LAMP, 0.6 * lit);
        disc(c, x, y + 5, 3.4, BLACK);
        disc(c, x, y + 5, 2.5, mix(BLACK, PAPER, 0.2 + 0.8 * lit));
      }
    });
  }
}

type Tiny = { x: number; y: number; k: number; lit: number; at: number; tone: number; hop: number };
/** 들판을 가득 메운 사람들. 휴대폰 불빛이 하나씩 켜지고, 손을 가까이 대면 먼저 켜집니다. */
class Lights extends Scene {
  private me = this.add({ ...ME, top: 'varsity', sleeve: 'sleeve-varsity', patch: 'lion' }, 116, 1.7, { ...STAND, mx: 14, my: -92, ma: 20, head: -4 });
  private folk: Tiny[] = [];
  constructor() {
    super();
    for (let r = 0; r < 16; r++) {
      const far = r / 15;
      const y = -244 + 372 * far ** 1.6;
      const k = lerp(0.3, 1.9, far ** 1.4);
      const n = Math.round(lerp(40, 7, far ** 0.8));
      for (let i = 0; i < n; i++) {
        const id = r * 50 + i;
        const x = -40 + ((i + 0.5 + (seed(id) - 0.5) * 0.7) / n) * 600;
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
  hover = (x: number, y: number) => {
    for (const f of this.folk) if (!f.hop && Math.hypot(f.x - x, (f.y - 12 * f.k - y) * 1.3) < 34) [f.lit, f.hop] = [1, 0.001];
  };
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
    c.fillRect(-300, -250, 1200, 600);
    for (const f of this.folk) {
      const { k } = f;
      const y = f.y - Math.sin(clamp(f.hop) * Math.PI) * 9 * k + Math.sin(this.t * 1.7 + f.x) * 0.5 * k;
      const body = mix(TOON.deep[1], [TOON.joy[0], TOON.green[1], TOON.stage[1], TOON.dusk[1]][Math.floor(f.tone * 4)], 0.18 + f.lit * 0.6);
      // 발끝이 좁은 작은 사람. 고개를 숙여 화면을 봅니다.
      c.fillStyle = body;
      c.strokeStyle = BLACK;
      c.lineWidth = 0.9 * k;
      c.beginPath();
      c.moveTo(f.x - 5.4 * k, y);
      c.quadraticCurveTo(f.x - 8 * k, y - 19 * k, f.x, y - 20 * k);
      c.quadraticCurveTo(f.x + 8 * k, y - 19 * k, f.x + 5.4 * k, y);
      c.closePath();
      c.fill();
      c.stroke();
      disc(c, f.x, y - 25 * k, 6.6 * k, BLACK);
      disc(c, f.x + 1.6 * k, y - 23.6 * k, 4.6 * k, mix(TOON.stage[0], PAPER, f.lit));
      if (f.lit > 0.02) {
        glow(c, f.x + 5 * k, y - 14 * k, 20 * k, LAMP, 0.6 * f.lit);
        c.fillStyle = mix(BLACK, PAPER, f.lit);
        c.fillRect(f.x + 3.6 * k, y - 17 * k, 3.6 * k, 5.6 * k);
      }
    }
  }
  protected paint(p: Painter) {
    p.group(0, 116, 0, 1, 1, () => this.me.draw(p));
  }
}

// ── 5. 파트장 ──
/** 같은 나무 아래, 같은 워크북. 첫 칸에서는 왼쪽에 앉아 배우고, 다음 칸에서는 오른쪽에 앉아 알려 줍니다. */
class Workbook extends Scene {
  private left: Person;
  private right: Person;
  private ask = -9;
  private ah = -9;
  constructor(private lead: boolean) {
    super();
    const other = lead ? friend('head-bob', 'clay') : friend('head-long', 'sage');
    this.left = this.add(lead ? other : ME, 96, 1.16, { ...SIT, mx: 78, my: -61, ma: 22, nx: 94, ny: -64, head: 5, tilt: 8 });
    this.right = this.add(lead ? ME : other, 446, 1.16, { ...SIT, mx: 80, my: -66, up: 1 }, -1);
    this.left.hold = (p) => p.sprite('pencil', 9, 4, 24, 0.95);
    this.left.lap = (p) => p.sprite('book', 92, -56, -12, 1.5, 1.35);
    this.right.hand = 'hand-open';
    this.play(this.learn(), this.teach());
  }
  tap = () => {
    this.ask = this.t;
    this.ah = this.t + 1.5;
  };
  private *learn(): Script {
    const { left } = this;
    for (let i = 0; ; i++) {
      const s = this.t - this.ask;
      if (s < 1.4) {
        left.hand = 'hand-open';
        left.to({ up: 1, head: -6, gx: 1, gy: 0, mx: 72, my: -116, ma: -74, smile: 0 }, 0.35, 0.2);
      } else if (s < 3.4) {
        left.hand = 'hand-fist';
        left.to({ up: 1, head: -12, smile: 1, mx: 70, my: -112, ma: -80 }, 0.3, 0.25);
      } else {
        left.hand = 'hand-type';
        if (i % 40 < 30) {
          left.to({ up: 0, head: 7, smile: 0 }, 0.4);
          doodle(left, 76, -62, 9, i);
        } else left.to({ up: 1, gx: 1, gy: -0.2, head: -6 }, 0.4);
        if (s > 9) this.tap();
      }
      yield 0.13;
    }
  }
  private *teach(): Script {
    const { right } = this;
    for (let i = 0; ; i++) {
      const s = this.t - this.ask;
      if (s < 1.2) right.to({ head: i % 2 ? 6 : -3, gx: 1, gy: 0, mx: 80, my: -68, ma: 4 }, 0.3);
      else if (s < 3.6) right.to(i % 2 ? { mx: 92, my: -80, ma: -24, tilt: 10, smile: 1 } : { mx: 76, my: -94, ma: -56, tilt: 5, smile: 1 }, 0.36);
      else right.to(i % 6 < 3 ? { mx: 94, my: -66, ma: 10, tilt: 12, head: 8, up: 0, smile: 0.4 } : { mx: 78, my: -78, ma: -20, tilt: 6, head: -2, up: 1, smile: 0.4 }, 0.6);
      yield s < 3.6 ? 0.36 : 0.6;
    }
  }
  protected paint(p: Painter) {
    const { t } = this;
    this.left.draw(p);
    this.right.draw(p);
    for (let i = 0; i < 7; i++) {
      const q = (t / 8 + seed(i)) % 1;
      this.put(p, this.lead ? 'leaf-dry' : 'leaf', 20 + seed(i, 2) * 500 + Math.sin(q * 8 + i) * 26, lerp(-400, -6, q), Math.sin(q * 8 + i) * 44, 0.76 * during(q, 0, 1, 0.1));
    }
    const puff = (a: number, b: number) => pop(a, 0, 0.35) * (1 - span(a, b - 0.25, b));
    this.put(p, 'bubble-ask', 196, -196 + wave(t, 1.6) * 2, 4, puff(t - this.ask, 1.5) * 1.05);
    this.put(p, 'bubble-ah', 196, -196 + wave(t, 1.6) * 2, 4, puff(t - this.ah, 1.8) * 1.1);
  }
}

// ── 6. 나누는 자리 ──
/** 대본을 쥔 떨리는 손. 누르면(또는 한참 내려오면) 대본을 내려놓고, 그제야 색이 돌아옵니다. */
class Script_ extends Scene {
  private me = this.add(ME, 150, 2, READ);
  private fell = -1;
  color = 0;
  constructor() {
    super();
    this.me.hand = this.me.farHand = 'hand-fist';
    this.me.hold = (p) => {
      if (this.fell < 0) p.sprite('doc', 12, -6, -this.me.v.ma - 6 + Math.sin(this.t * 41) * 4, 2.3);
    };
    this.play(this.stand());
  }
  tap = () => {
    if (this.fell < 0) this.fell = this.t;
  };
  target = () => (this.fell < 0 && this.u > 0.24 ? { x: 236, y: -224, r: 60 } : null);
  private *stand(): Script {
    const { me } = this;
    for (let i = 0; this.fell < 0; i++) {
      me.to({ mx: 30 + (i % 2) * 1.8, my: -104 - (i % 3) * 1.4, nx: 38 + ((i + 1) % 2) * 1.6, head: 20 + (i % 2) * 1.6, eye: i % 24 < 3 ? 0.2 : 0.9, neck: 1.5 }, 0.08, 0);
      if (this.u > 0.7) this.tap();
      yield 0.09;
    }
    me.hand = me.farHand = 'hand-open';
    me.to({ mx: 44, my: -84, ma: -10, nx: 46, ny: -88, na: -20, head: 8, neck: 0.5, up: 1, gy: 0.6, gx: 1 }, 0.4);
    yield 0.8;
    me.to({ ...STAND, head: 0, eye: 0, up: 0, tall: 74, neck: 0 }, 0.8); // 숨을 한 번 고르고
    yield 1.2;
    for (;;) {
      me.to({ head: -8, up: 1, eye: 1, gx: 1, gy: -0.2, smile: 1, tall: 71, mx: 52, my: -108, ma: -36, nx: 30, ny: -82, na: 10 }, 0.7);
      yield 1.6;
      me.to({ mx: 44, my: -96, ma: -18, nx: 50, ny: -106, na: -40, head: -3 }, 0.6);
      yield 1.3;
    }
  }
  protected tick(dt: number) {
    this.color += (+(this.fell > 0) - this.color) * (1 - Math.exp(-dt * 1.8));
  }
  light(c: Ctx) {
    // 어둠 속의 눈들. 대본을 내려놓으면 따뜻한 불빛으로 바뀝니다.
    for (let i = 0; i < 26; i++) {
      const [x, y] = [270 + seed(i) * 400, -120 - seed(i, 2) * 270];
      const k = 0.7 + seed(i, 3) * 0.7;
      const open = Math.min(1, Math.abs(((this.t * 0.4 + seed(i, 4) * 4) % 4) - 2) * 9);
      const a = (1 - this.color) * 0.75;
      for (const d of [-5, 5]) {
        c.fillStyle = alpha(PAPER, a);
        c.beginPath();
        c.ellipse(x + d * k, y, 3.6 * k, Math.max(0.3, 4.6 * k * open), 0, 0, Math.PI * 2);
        c.fill();
        if (open > 0.5) disc(c, x + (d - 1.3) * k, y + 0.5, 1.7 * k, alpha(BLACK, a));
      }
      glow(c, x, y, 26 * k, LAMP, this.color * 0.6 * (0.8 + 0.2 * Math.sin(this.t * 2 + i)));
      disc(c, x, y, 2 * k, alpha(PAPER, this.color));
    }
    glow(c, 240, -300, 300, LAMP, this.color * 0.4);
  }
  protected paint(p: Painter) {
    this.me.draw(p);
    const f = this.t - this.fell;
    if (this.fell > 0 && f < 3) {
      const q = f / 2.2;
      p.sprite('doc', 246 + Math.sin(f * 4) * 46 * (1 - q * 0.5) + q * 60, lerp(-226, 40, ease(q)), Math.sin(f * 4 + 1) * 32, 4.2);
    }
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
    this.warm += (this.done / 3 - this.warm) * (1 - Math.exp(-dt * 2.2));
  }
  light(c: Ctx) {
    glow(c, 260, -90, 330, LAMP, 0.1 + 0.5 * this.warm ** 2);
    for (let i = 0; i < 40; i++) disc(c, -40 + seed(i) * 600, -400 + seed(i, 2) * 300, 0.8 + seed(i, 3) * 1.6, alpha(PAPER, this.warm * (0.5 + 0.4 * Math.sin(this.t * 1.6 + i))));
    c.fillStyle = alpha(BLACK, 0.32);
    c.fillRect(-300, -3, 1200, 200);
  }
}

/** 몇 시간씩 이어지는 이야기. 달이 하늘을 건너가는 동안 말풍선이 오갑니다. */
class Talk extends Scene {
  private me = this.add(ME, 124, 1.02, { ...SIT, mx: 74, my: -46, nx: 78, ny: -48 });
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
    for (let i = 0; i < 90; i++) disc(c, -60 + seed(i) * 640, -430 + seed(i, 2) * 320, 0.6 + seed(i, 3) * 1.4, alpha(PAPER, 0.35 + 0.5 * Math.abs(Math.sin(this.t * 0.9 + i))));
    const a = lerp(Math.PI * 1.1, Math.PI * 1.92, clamp(this.u * 1.05));
    const [x, y] = [260 + Math.cos(a) * 250, -110 + Math.sin(a) * 250];
    glow(c, x, y, 120, PAPER, 0.4);
    disc(c, x, y, 17, PAPER);
    disc(c, x + 7, y - 5, 15, mix(TOON.town[0], TOON.town[1], 0.2));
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
      disc(c, x, y + 6, 4.2, BLACK);
      disc(c, x, y + 6, 3.1, LAMP);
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
      c.fillStyle = PAPER;
      c.strokeStyle = BLACK;
      c.lineWidth = 2.6;
      c.lineJoin = 'round';
      const left = kind ? -w / 2 : -w * 0.3;
      c.beginPath();
      c.moveTo(left + 13, -h);
      c.quadraticCurveTo(left + w / 2, -h - 3, left + w - 12, -h + 1);
      c.quadraticCurveTo(left + w + 2, -h, left + w, -h / 2);
      c.quadraticCurveTo(left + w + 1, -1, left + w - 14, 0);
      c.lineTo(8, 1);
      c.lineTo(-3, 13);
      c.lineTo(-4, 1);
      c.quadraticCurveTo(left - 2, 2, left, -h / 2);
      c.quadraticCurveTo(left - 1, -h - 1, left + 13, -h);
      c.closePath();
      c.fill();
      c.stroke();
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
class Dawn extends Bridge {
  under(c: Ctx) {
    const y = lerp(-90, -262, ease(this.u * 1.2));
    glow(c, 330, y, 260, LAMP, 0.7);
    disc(c, 330, y, 34, mix(LAMP, PAPER, 0.5));
  }
  light(c: Ctx) {
    for (let i = 0; i < 16; i++) {
      const w = (6 + seed(i) * 22) * (0.7 + 0.3 * Math.sin(this.t * 2 + i));
      c.fillStyle = alpha(PAPER, 0.34);
      c.fillRect(330 - w + (seed(i, 2) - 0.5) * 24, -86 + i * 5, w * 2, 1.6);
    }
  }
}

/** 그때 그 자리. 연습장에 긋던 선이 바닥을 건너 지금 내 노트북까지 이어집니다. */
class Twice extends Scene {
  private kid = this.add({ ...ME, top: 'stripe', sleeve: 'sleeve-stripe', legs: 'skin', big: 1.02 }, 88, 1.0, KID);
  private me = this.add(ME, 492, 1.06, SIT, -1);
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
    // 연필 끝에서 나온 실
    const pts: Pt[] = Array.from({ length: 60 }, (_, i) => {
      const n = (i / 59) * this.line;
      const loop = during(n, 0.3, 0.62, 0.12);
      return [lerp(168, 380, n) + Math.sin((n - 0.3) * 19.6) * 22 * loop, -3 - 13 * loop * (1 - Math.cos((n - 0.3) * 19.6)) - Math.sin(n * 9) * 3 - 34 * ease((n - 0.86) / 0.14)];
    });
    if (this.line > 0.02) {
      p.ink(pts, 3.2, { taper: 0.1 });
      p.ribbon('paper', pts, 2, { tint: [0.9, 0.72, 0.42] });
    }
    this.put(p, 'pad', 178, -7, 0, 0.8);
    this.cat!.draw(p);
    this.kid.draw(p);
    this.me.draw(p);
    burst(p, 414, -212, (this.t - this.met) / 0.8, 5, 14, LIGHT);
  }
}

// ── 이야기 다음 ──
/** 실의 끝. 이야기를 이어 온 실이 여기서 뭉치가 되고, 고양이가 그 뭉치를 가지고 놉니다. */
class YarnBall extends Scene {
  private x = 212;
  private v = 0;
  private turn = 0;
  constructor() {
    super();
    this.cat = new Cat();
    [this.cat.x, this.cat.k, this.cat.face, this.cat.turned] = [318, 2, -1, -1];
    this.play(this.plays());
  }
  tap = () => {
    this.v = this.v > 0 ? 260 : -260;
    this.cat!.flick();
  };
  private *plays(): Script {
    const cat = this.cat!;
    for (let i = 0; ; i++) {
      cat.to('sit', 0.7);
      yield 2.2;
      cat.to('crouch', 0.5);
      yield 0.5;
      cat.wiggle = 0.9; // 엉덩이를 씰룩이다가
      yield 0.8;
      cat.wiggle = 0;
      cat.to('bat', 0.22, 0.2);
      yield 0.26;
      cat.to('crouch', 0.16);
      yield 0.08;
      this.v = -210 - (i % 3) * 40; // 툭
      yield 1.5;
      cat.to(i % 2 ? 'loaf' : 'sit', 0.9);
      yield 2.4;
    }
  }
  protected tick(dt: number) {
    // 실이 팽팽해지면 뭉치가 되돌아옵니다.
    this.v += ((212 - this.x) * 7 - this.v * 1.5) * dt;
    this.x += this.v * dt;
    this.turn += (this.v / 30) * dt;
    this.cat!.prey = [this.x, -30];
  }
  light(c: Ctx) {
    const { x } = this;
    const yarn = (path: Path2D, w = 1) => {
      for (const [color, width, dash] of [[BLACK, 13 * w, []], [LAMP, 9.4 * w, []], [mix(BLACK, LAMP, 0.42), 7.4 * w, [1.7, 8.4]]] as const) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.lineCap = dash.length ? 'butt' : 'round';
        c.setLineDash(dash as unknown as number[]);
        c.stroke(path);
      }
      c.setLineDash([]);
    };
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const tail = new Path2D();
    const loose = clamp((x - 60) / 160);
    tail.moveTo(260, -400);
    tail.lineTo(260, -296);
    tail.bezierCurveTo(260, -240, 330 - 30 * loose, -190, 262, -150);
    tail.bezierCurveTo(190, -108, 110, -150 + 20 * loose, lerp(60, 118, loose), -70);
    tail.bezierCurveTo(lerp(50, 122, loose), -30, x - 70, -5, x - 6, -6);
    yarn(tail);
    c.save();
    c.translate(x, -31);
    c.rotate(this.turn);
    disc(c, 0, 0, 34, BLACK);
    disc(c, 0, 0, 31, mix(LAMP, BLACK, 0.22));
    c.beginPath();
    c.arc(0, 0, 31.4, 0, Math.PI * 2);
    c.clip();
    // 감긴 결. 방향이 다른 세 다발이 겹칩니다.
    for (const [deg, n] of [[0.2, 7], [2.2, 5], [1.2, 4]]) {
      c.save();
      c.rotate(deg);
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * 8.6 + (n === 7 ? 0 : 9);
        const p = new Path2D();
        p.moveTo(-36, o + 5);
        p.quadraticCurveTo(0, o - 9, 36, o + 5);
        yarn(p, 0.82);
      }
      c.restore();
    }
    c.restore();
  }
  protected paint(p: Painter) {
    this.cat!.draw(p);
  }
}

const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
/** 칸 이름은 public/about/toon/still-이름.webp 와 Toon.tsx 의 짜임에서 함께 씁니다. */
export const PANELS: Record<string, Spec> = {
  classroom: { make: () => new Classroom(), set: 'classroom', sky: TOON.noon, cam: (u) => pan(box(262, -200, 600, 420), box(330, -96, 380, 240), ease((u - 0.1) / 0.6)) },
  game: { make: () => new Game(true), open: true, cam: () => box(262, -196, 500, 424) },
  faces: { make: () => new Faces(), sky: TOON.joy, cam: (u) => box(258 + (u - 0.5) * 30, -208, 520, 262) },
  dorm: { make: () => new Dorm(), set: 'dorm', sky: TOON.late, cam: (u) => pan(box(290, -300, 300, 300), box(310, -120, 330, 300), ease((u - 0.12) / 0.55)) },
  laundry: { make: () => new Laundry(), set: 'laundry', sky: TOON.wash, cam: (u) => pan(box(276, -190, 560, 400), box(290, -150, 440, 310), ease(u * 1.2)) },
  nights: { make: () => new Nights(), set: 'myroom', sky: (s) => duo(TOON.dusk, TOON.deep, 0.25 + 0.6 * (s as Nights).dark), cam: (u) => box(lerp(240, 280, u), -186, lerp(560, 510, u), 390) },
  watch: { make: () => new Watch(), open: true, cam: () => box(352, -198, 300, 400) },
  festival: { make: () => new Fair(), set: 'festival', sky: TOON.fair, cam: (u) => box(lerp(250, 322, u), -190, 480, 400) },
  lights: { make: () => new Lights(), set: 'festival', place: { x: -52, y: -646, k: 0.94 }, sky: TOON.late, cam: (u) => pan(box(232, -120, 430, 500), box(258, -146, 500, 600), ease(u * 1.1)) },
  learning: { make: () => new Workbook(false), set: 'campus', sky: TOON.green, cam: () => box(270, -140, 460, 330) },
  leading: { make: () => new Workbook(true), set: 'campus', sky: TOON.fall, cam: () => box(270, -140, 460, 330) },
  script: { make: () => new Script_(), sky: (s) => duo(TOON.grey, TOON.stage, (s as Script_).color), cam: (u) => box(lerp(290, 330, u), -262, 480, lerp(330, 310, u)) },
  share: { make: () => new Share(true), set: 'hall', sky: TOON.stage, cam: (u) => box(lerp(270, 300, u), -200, 560, 420) },
  puzzle: { make: () => new Puzzle(), sky: (s) => duo(TOON.grey, TOON.town, (s as Puzzle).warm), cam: () => box(260, -140, 500, 330) },
  talk: { make: () => new Talk(), set: 'night', sky: TOON.town, cam: (u) => box(270, lerp(-190, -160, u), 580, 380) },
  bridge: { make: () => new Dawn(), set: 'dawn', sky: TOON.dawn, cam: (u) => box(250, -180, lerp(560, 520, u), 370) },
  yarn: { make: () => new YarnBall(), open: true, cam: () => box(260, -145, 420, 330) },
  twice: { make: () => new Twice(), set: 'classroom', sky: (s) => duo(TOON.noon, TOON.dusk, 0.15 + 0.5 * s.u), cam: (u) => pan(box(270, -120, 590, 330), box(290, -150, 600, 390), ease(u)) },
};
