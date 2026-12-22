/**
 * 사람이 많이 나오는 칸들. 카메라가 그 자리에 있는 사람의 눈높이에 섭니다.
 * 연습장 너머로 몰려드는 친구들, 축제의 인파, 떨리는 무대에서 본 객석, 객석에서 본 무대.
 * 사람은 scripts/ink/fans.py 의 앞모습과 뒷모습이고, 나만 관절 인형으로 움직입니다.
 */
import { PAPER, TOON } from '@ds/tokens';
import { clamp, ease, lerp, span, type Painter, type Pt, type Script } from '../puppet/painter';
import { STAND } from '../puppet/person';
import { LIGHT, OUTFIT, READ, Scene, burst, pop, wave } from '../puppet/scenes';
import { BLACK, LAMP, alpha, bit, deep, fan, glow, mix, seed, type Fan } from './set';

type Ctx = CanvasRenderingContext2D;
type Mood = 'mood-look' | 'mood-laugh' | 'mood-wow' | 'mood-calm';

const SHOULDER: Pt = [21, -57];
/** 앞이나 뒤를 보고 선 사람 하나. 오른팔은 어깨에서 돌아가므로, 내린 자세에서 그대로 손을 들었다가 내립니다. up 은 든 정도입니다. */
function stand(c: Ctx, who: Fan, x: number, y: number, k: number, deg: number, { mood, up = 0, wave: sway = 0, phone = 0, wash, a = 1 }: { mood?: Mood; up?: number; wave?: number; phone?: number; wash?: readonly [string, number]; a?: number } = {}) {
  fan(c, who, x, y, k, deg, { wash, a });
  if (mood) fan(c, mood, x, y, k, deg, { a: a * (wash ? 1 - wash[1] * 0.5 : 1) });
  const r = (deg * Math.PI) / 180;
  const [sx, sy] = [SHOULDER[0] * k, SHOULDER[1] * k];
  const turn = deg + lerp(177, 12, ease(up)) + sway * up;
  const [px, py] = [x + sx * Math.cos(r) - sy * Math.sin(r), y + sx * Math.sin(r) + sy * Math.cos(r)];
  if (phone > 0.02) {
    const q = (turn * Math.PI) / 180;
    fan(c, 'lit-phone', px + (Math.sin(q) * 86 + Math.cos(q) * 6) * k, py - (Math.cos(q) * 86 - Math.sin(q) * 6) * k, k * 0.95 * Math.min(1, phone * 1.4), turn - 6, { a });
  }
  fan(c, `arm-${who.slice(-1)}` as Fan, px, py, k, turn, { wash, a });
}

// ── 연습장 너머의 친구들 ──
type Kid = { who: Fan; x: number; y: number; k: number; from: Pt; at: number; mood: Mood; hop: number; tilt: number; goal: number; big: number; arm: number };
/** 내 눈으로 본 장면. 연습장을 들어 보이면 친구들이 하나둘 얼굴을 들이밀고, 그림을 보며 웃습니다. */
export class Faces extends Scene {
  private kids: Kid[] = [
    { who: 'fan-3', x: 92, y: 48, k: 1.14, from: [-90, 40], at: 0.3 },
    { who: 'fan-4', x: 428, y: 44, k: 1.14, from: [90, 40], at: 0.4 },
    { who: 'fan-0', x: 178, y: 66, k: 1.42, from: [-40, 190], at: 0.02 },
    { who: 'fan-2', x: 346, y: 70, k: 1.42, from: [60, 190], at: 0.14 },
    { who: 'fan-1', x: 262, y: 52, k: 1.36, from: [0, 210], at: 0.22 },
    { who: 'fan-5', x: 30, y: 98, k: 1.55, from: [-150, 30], at: 0.52 },
  ].map((o) => ({ ...o, mood: 'mood-look', hop: 0, tilt: 0, goal: 0, big: 0, arm: 0 })) as Kid[];
  private joy = -9;
  private lift = 0;
  constructor() {
    super();
    this.play(this.looks(), ...this.kids.map((o, i) => this.reacts(o, i)));
  }
  tap = () => {
    this.joy = this.t;
  };
  private *looks(): Script {
    yield 4.6;
    for (;;) {
      this.joy = this.t; // 말판 끝에 숨겨 둔 괴물을 보고 다 같이 웃습니다
      yield 5.4;
    }
  }
  private *reacts(o: Kid, i: number): Script {
    while (this.u < o.at) yield 0.05;
    o.mood = 'mood-wow';
    yield 0.9;
    for (let n = 0; ; n++) {
      const since = this.t - this.joy - i * 0.09;
      if (since > 0 && since < 2.6) {
        o.mood = 'mood-laugh';
        o.hop = 1 - since / 3.4;
        o.goal = (n % 2 ? -1 : 1) * 5 * o.hop;
        yield 0.17;
      } else {
        o.hop = 0;
        o.mood = (n + i) % 5 === 0 ? 'mood-wow' : 'mood-look';
        o.goal = ((n + i) % 3 - 1) * 4 + (260 - o.x) * 0.018;
        yield 0.9 + seed(i, n % 9) * 0.9;
      }
    }
  }
  protected tick(dt: number) {
    for (const o of this.kids) {
      o.tilt += (o.goal - o.tilt) * (1 - Math.exp(-dt * (o.hop ? 14 : 4.5)));
      o.arm += (+(o.hop > 0 && (o.who === 'fan-2' || o.who === 'fan-4')) - o.arm) * (1 - Math.exp(-dt * 9)); // 신이 난 친구 둘은 손까지 듭니다
      if (this.u >= o.at) o.big = Math.min(1, o.big + dt / 0.75);
    }
    this.lift += (span(this.u, 0, 0.08) - this.lift) * (1 - Math.exp(-dt * 6));
  }
  light(c: Ctx) {
    glow(c, 260, -90, 330, PAPER, 0.3);
    for (const o of this.kids) {
      if (o.big <= 0) continue;
      const q = 1 - (1 - o.big) ** 3 * Math.cos(o.big * 7); // 불쑥 나왔다가 제자리에 앉습니다
      const bob = -Math.abs(Math.sin(this.t * 9 + o.x)) * 7 * o.hop + wave(this.t, 3.6, o.x * 0.01) * 0.9;
      const [x, y] = [o.x + o.from[0] * (1 - q), o.y + o.from[1] * (1 - q) + bob];
      const wash = [TOON.joy[1], o.k > 1.2 ? 0.05 : 0.2] as const;
      stand(c, o.who, x, y, o.k, o.tilt, { wash, mood: o.mood, up: o.arm, wave: Math.sin(this.t * 13) * 9 });
    }
  }
  over(c: Ctx) {
    // 내가 들어 보이는 연습장
    const nudge = Math.max(0, 1 - (this.t - this.joy) / 1.6);
    fan(c, 'showing', 258, lerp(150, 40, this.lift) + wave(this.t, 2.6) * 1.6 - Math.abs(Math.sin(this.t * 8)) * 4 * nudge, 1.12, wave(this.t, 3.4) * 1.2 + Math.sin(this.t * 15) * 1.4 * nudge);
  }
  protected paint(p: Painter) {
    const s = this.t - this.joy;
    for (const o of this.kids) if (o.big >= 1 && o.k > 1.2) burst(p, o.x, o.y - 158 * o.k, (s - o.x / 900) / 0.7, 5, 16, LIGHT);
  }
}

// ── 축제의 인파 ──
const HOOKS: Pt[] = [[-60, -196], [70, -214], [200, -198], [330, -218], [470, -200], [590, -216]];
type Walker = { x: number; y: number; k: number; v: number; who: number; seen: number; lag: number };
const walkers = (n: number, y: number, k: number, v: number, from: number): Walker[] =>
  Array.from({ length: n }, (_, i) => ({ x: -40 + ((i + seed(i, from) * 0.5) / n) * 640, y: y + seed(i, from + 1) * 8, k: k * (0.92 + seed(i, from + 2) * 0.16), v: v * (0.7 + seed(i, from + 4) * 0.6), who: Math.floor(seed(i, from + 5) * 6), seen: -9, lag: seed(i, from + 6) }));
/** 사람들 사이를 헤치며 피켓을 들고 걷습니다. 지나친 사람마다 고개를 돌려 휴대폰을 들어 QR 을 찍습니다. */
export class Fair extends Scene {
  private me = this.add(OUTFIT.varsity, 110, 1.22, { ...STAND, mx: 26, my: -96, ma: -60, nx: 30, ny: -114, na: -70, smile: 0.6, up: 1 });
  private far = walkers(9, -52, 0.62, -7, 11);
  private mid = walkers(7, -8, 0.94, 11, 31);
  private near = walkers(4, 172, 1.7, -13, 51);
  constructor() {
    super();
    const { me } = this;
    me.hand = me.farHand = 'hand-fist';
    me.load = 0.9;
    me.hold = (p) => p.sprite('picket', 6, 6, -me.v.ma + 6 + wave(this.t, 1.3) * 3.5, 2.5);
    this.play(this.walks());
  }
  private *walks(): Script {
    const { me } = this;
    for (let i = 0; ; i++) {
      me.pace = me.x < 330 ? 34 : 0;
      me.to({ mx: 26, my: -98, ma: -70, nx: 30, ny: -116, na: -80, head: -2, gx: 1, gy: 0, smile: 0.5, eye: 1 }, 0.5);
      yield 2.4;
      me.pace = 0;
      me.to({ mx: 24, my: -112, ma: -72, nx: 28, ny: -130, na: -80, head: -9, smile: 1, tilt: -2, eye: i % 2 ? 1 : 0, up: i % 2 }, 0.4, 0.22); // 더 높이 들어 보입니다
      for (let j = 0; j < 2; j++)
        for (let q = 0; q < 1; q += 0.1) {
          me.hop = Math.sin(q * Math.PI) * 9;
          yield 0.03;
        }
      me.hop = 0;
      yield 0.9;
    }
  }
  tap = (x = this.me.x + 60) => {
    for (const o of [...this.mid, ...this.far]) if (Math.abs(o.x - x) < 90) o.seen = this.t;
  };
  protected tick(dt: number) {
    for (const o of [...this.far, ...this.mid, ...this.near]) {
      const still = this.t - o.seen < 3.4;
      o.x += o.v * dt * (still ? 0.05 : 1);
      if (o.x > 610) o.x -= 680;
      if (o.x < -70) o.x += 680;
      if (!still && this.t - o.seen > 9 && Math.abs(o.x - this.me.x - 40) < 46 && this.u > 0.14) {
        o.seen = this.t;
          }
    }
  }
  private stroll(c: Ctx, all: Walker[], back: boolean, wash: readonly [string, number]) {
    for (const o of all) {
      const bob = -Math.abs(Math.sin(this.t * 3.2 + o.lag * 9)) * 3.4 * o.k;
      const deg = Math.sin(this.t * 3.2 + o.lag * 9) * 1.5;
      const seen = span(this.t - o.seen, 0, 0.35) * (1 - span(this.t - o.seen, 3, 3.4));
      const y = o.y + bob;
      if (back) {
        stand(c, `back-${o.who % 4}` as Fan, o.x, y, o.k, deg, { wash });
        continue;
      }
      stand(c, `fan-${o.who}` as Fan, o.x, y, o.k, deg, { wash, mood: seen > 0.5 ? 'mood-laugh' : 'mood-look', up: seen, phone: seen });
      glow(c, o.x + 34 * o.k, y - 142 * o.k, 34 * o.k, LAMP, 0.5 * seen);
    }
  }
  light(c: Ctx) {
    // 줄전구. 시간이 갈수록 왼쪽부터 켜집니다.
    HOOKS.slice(1).forEach((b, i) => {
      const a = HOOKS[i];
      const on = (n: number): Pt => [lerp(a[0], b[0], n), lerp(a[1], b[1], n) + Math.sin(n * Math.PI) * 13];
      c.strokeStyle = BLACK;
      c.lineWidth = 1.3;
      c.beginPath();
      for (let n = 0; n <= 1.001; n += 0.1) c.lineTo(...on(n));
      c.stroke();
      for (let k = 0; k < 6; k++) {
        const [x, y] = on((k + 0.5) / 6);
        const lit = ease((this.u * 3.4 - 0.4 - (i * 6 + k) / 30) * 5) * (0.86 + 0.14 * Math.sin(this.t * 3 + i * 5 + k * 2));
        glow(c, x, y + 5, 26, LAMP, 0.6 * lit);
        const swing = wave(this.t, 3.4, i * 0.3 + k * 0.1) * 5;
        bit(c, 'bulb-off', x, y + 4, 0.8, swing);
        bit(c, 'bulb', x, y + 4, 0.8, swing, lit);
      }
    });
    this.stroll(c, this.far, false, [mix(TOON.fair[0], TOON.fair[1], 0.72), 0.58]);
    this.stroll(c, this.mid, false, [mix(TOON.fair[0], TOON.fair[1], 0.6), 0.26]);
  }
  over(c: Ctx) {
    this.stroll(c, this.near, true, [deep(TOON.fair, 0.3), 0.9]);
  }
  protected paint(p: Painter) {
    this.me.draw(p);
  }
}

// ── 떨리는 무대에서 본 객석 ──
type Seat = { x: number; y: number; k: number; who: Fan; lag: number };
const SEATS: Seat[] = [4, 3, 2, 1, 0].flatMap((r) => {
  const k = [1.24, 1.02, 0.83, 0.68, 0.56][r];
  const gap = 80 * k;
  return Array.from({ length: Math.ceil(620 / gap) }, (_, i) => ({ x: 262 - r * 5 + (i + (r % 2) * 0.5) * gap + (seed(i, r) - 0.5) * 9, y: [58, -28, -98, -156, -204][r] + seed(i, r + 9) * 6, k, who: `fan-${(i * 2 + r * 3 + (i % 5 === 4 ? 1 : 0)) % 5}` as Fan, lag: seed(i, r + 20) }));
});
/** 대본을 쥔 떨리는 손. 손을 천천히 쓸어 주면 떨림이 가라앉아 대본을 내려놓고, 어둠 속의 눈들이 평범한 얼굴로 바뀝니다. */
export class Script_ extends Scene {
  private me = this.add(OUTFIT.script, 166, 1.84, READ);
  private fell = -1;
  color = 0;
  constructor() {
    super();
    this.me.hand = this.me.farHand = 'hand-fist';
    this.me.hold = (p) => {
      if (this.fell < 0) p.sprite('doc', 12, -6, -this.me.v.ma - 6 + Math.sin(this.t * 41) * 4 * (1 - this.ease_), 2.3);
    };
    this.play(this.stand());
  }
  private calm = 0; // 떨림이 가라앉은 정도
  private ease_ = 0;
  tap = () => {
    this.calm = Math.min(1, this.calm + 0.5);
  };
  rub = (x: number, y: number, dx: number, dy: number) => {
    if (this.fell > 0 || Math.hypot(x - this.me.x - 70, y + 200) > 120) return false;
    this.calm = Math.min(1, this.calm + Math.hypot(dx, dy) / 620);
    return true;
  };
  done = () => this.color > 0.97;
  air = () => 1 - Math.max(this.ease_ * 0.6, this.color);
  target = () => (this.fell < 0 && !this.calm && this.t > 2.4 ? { x: this.me.x + 86, y: -206, r: 56, path: [[204, -186], [262, -214], [214, -196], [272, -226]] as Pt[] } : null);
  private *stand(): Script {
    const { me } = this;
    for (let i = 0; this.fell < 0; i++) {
      const q = 1 - this.ease_;
      me.to({ mx: 30 + (i % 2) * 1.8 * q, my: -104 - (i % 3) * 1.4 * q, nx: 38 + ((i + 1) % 2) * 1.6 * q, head: 20 - 8 * this.ease_ + (i % 2) * 1.6 * q, eye: i % 24 < 3 ? 0.2 : 0.9, neck: 1.5 }, 0.08 + 0.3 * this.ease_, 0);
      if (this.u > (this.tame ? 0.4 : 0.66)) this.calm = Math.min(1, this.calm + 0.03);
      if (this.ease_ > 0.96) this.fell = this.t;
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
    this.ease_ += (this.calm - this.ease_) * (1 - Math.exp(-dt * 5));
    this.color += (Math.max(+(this.fell > 0), this.ease_ * 0.12) - this.color) * (1 - Math.exp(-dt * 1.8));
  }
  light(c: Ctx) {
    glow(c, 330, -330, 380, LAMP, this.color * 0.5);
    const dark = [mix(TOON.grey[0], BLACK, 0.52), 0.94] as const;
    const warm = [TOON.stage[0], 0.16] as const;
    for (const o of SEATS) {
      if (o.x > this.clear + 20) continue; // 글이 놓인 자리는 비워 둡니다
      const on = ease(clamp(this.color * 1.7 - o.lag * 0.7)); // 자리마다 조금씩 다르게 불이 닿습니다
      const y = o.y + wave(this.t, 4, o.lag) * 0.8 * o.k;
      const deg = wave(this.t, 5, o.lag * 2) * 1.4;
      if (on < 0.99) stand(c, o.who, o.x, y, o.k, deg, { wash: dark });
      if (on > 0.01) stand(c, o.who, o.x, y, o.k, deg, { wash: warm, a: on, mood: (this.t * 0.35 + o.lag * 7) % 3 < 1 ? 'mood-laugh' : 'mood-look' });
      const open = ((this.t * 0.4 + o.lag * 4) % 4) < 3.75; // 이따금 깜박입니다
      bit(c, open ? 'eyes' : 'eyes-shut', o.x + Math.sin((deg * Math.PI) / 180) * 104 * o.k, y - 104 * o.k, 1.32 * o.k, 0, (1 - on) * 0.92);
      this.chair(c, o, on);
    }
  }
  /** 앞줄 의자의 등받이. 앉은 사람의 아랫몸을 가려 줍니다. */
  private chair(c: Ctx, { x, y, k, lag }: Seat, on: number) {
    const [w, top] = [38 * k, y - 26 * k];
    c.fillStyle = mix(mix(TOON.grey[0], BLACK, 0.6), mix(TOON.stage[0], BLACK, 0.34), on);
    c.strokeStyle = mix(BLACK, TOON.stage[0], 0.2 * on);
    c.lineWidth = 2.2 * k;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x - w, top + 240);
    c.lineTo(x - w + 1, top + 9 * k);
    c.quadraticCurveTo(x - w + 1, top + lag * 2, x - w + 11 * k, top);
    c.quadraticCurveTo(x, top - 3 * k, x + w - 11 * k, top + 1);
    c.quadraticCurveTo(x + w - 1, top + 1, x + w - 1, top + 10 * k);
    c.lineTo(x + w, top + 240);
    c.fill();
    c.stroke();
    c.lineWidth = 1.2 * k;
    for (let i = 0; i < 5; i++) {
      const at = x - w * 0.8 + i * 3.4 * k;
      c.beginPath();
      c.moveTo(at, top + (12 + seed(i, lag * 50) * 8) * k);
      c.lineTo(at + 1, top + (38 + seed(i, lag * 90) * 26) * k);
      c.stroke();
    }
  }
  protected paint(p: Painter) {
    this.me.draw(p);
    const f = this.t - this.fell;
    if (this.fell > 0 && f < 3) {
      const q = f / 2.2;
      p.sprite('doc', this.me.x + 96 + Math.sin(f * 4) * 46 * (1 - q * 0.5) + q * 60, lerp(-208, 90, ease(q)), Math.sin(f * 4 + 1) * 32, 3.9);
    }
  }
}

// ── 객석에서 본 무대 ──
type Head = { x: number; y: number; k: number; who: number; hand: number; lag: number };
const ROWS: Head[] = [0, 1].flatMap((r) => Array.from({ length: [8, 6][r] }, (_, i) => ({ x: -34 + r * 24 + i * [84, 112][r], y: [78, 158][r] + seed(i, r + 3) * 8, k: [0.94, 1.36][r], who: (i * 3 + r) % 4, hand: 0, lag: seed(i, r + 6) })));
/** 나는 멀리 무대 위에 작게 서 있고, 어둑한 객석에서 손이 하나씩 올라옵니다. 묻고 답할 때마다 화면의 그림이 늘어납니다. */
export class Share extends Scene {
  private me = this.add(OUTFIT.speaker, 118, 1.06, { ...STAND, mx: 44, my: -92, ma: -20 });
  private asking = -1;
  private drawn = 0.5;
  private lines = 1;
  constructor() {
    super();
    this.me.hand = this.me.farHand = 'hand-open';
    this.play(this.talks());
  }
  tap = (x = 300) => {
    let best = ROWS.length - 1;
    ROWS.forEach((o, i) => {
      if (Math.abs(o.x - x) < Math.abs(ROWS[best].x - x)) best = i;
    });
    this.asking = best;
  };
  private *talks(): Script {
    const { me } = this;
    yield 0.4;
    const order = [2, 9, 5, 11, 3, 6, 12, 1];
    for (let i = 0; ; i++) {
      // 화면을 짚으며 이야기하고
      this.lines = Math.min(5, this.lines + 1);
      me.face = 1;
      me.to({ mx: 58, my: -122, ma: -46, nx: 22, ny: -76, head: -8, gy: -0.4, smile: 0.5, up: 1 }, 0.5, 0.18);
      yield 1.5;
      me.to({ mx: 48, my: -96, ma: -10, nx: 40, ny: -92, na: -20, head: 0, gy: 0.3 }, 0.5);
      yield 0.9;
      // 손을 든 사람의 말을 듣고
      if (this.asking < 0) this.asking = order[i % order.length];
      const o = ROWS[this.asking];
      yield 0.4;
      me.to({ ...STAND, mx: 30, my: -84, ma: -40, nx: 26, ny: -80, tilt: 7, head: 7, gx: 1, gy: 0.8, smile: 0.4 }, 0.5);
      yield 1.5;
      // 고개를 끄덕인 뒤 답합니다
      for (const h of [12, 2, 10]) {
        me.to({ head: h }, 0.2);
        yield 0.2;
      }
      this.asking = -1;
      me.pace = o.x > 280 ? 40 : -40;
      me.to({ mx: 52, my: -104, ma: -30, nx: 46, ny: -96, na: -30, head: -2, smile: 1, tilt: 1 }, 0.4, 0.2);
      yield 0.8;
      me.pace = 0;
      yield 0.6;
    }
  }
  protected tick(dt: number) {
    ROWS.forEach((o, i) => (o.hand += (+(i === this.asking || (this.u > 0.55 && i === (this.asking + 5) % ROWS.length && this.asking >= 0)) - o.hand) * (1 - Math.exp(-dt * 8))));
    this.drawn += (this.lines - this.drawn) * (1 - Math.exp(-dt * 2.6));
    this.me.x = clamp(this.me.x, 104, 168);
  }
  light(c: Ctx) {
    // 무대 화면. 이야기한 만큼 표와 선이 그려집니다.
    glow(c, 238, -270, 250, PAPER, 0.42);
    c.save();
    c.beginPath();
    c.rect(77, -363, 319, 177);
    c.clip();
    c.fillStyle = alpha(PAPER, 0.78);
    c.fillRect(70, -370, 340, 190);
    const stroke = (pts: Pt[], n: number, color: string, w = 4) => {
      if (n <= 0) return;
      c.strokeStyle = color;
      c.lineWidth = w;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      const far = clamp(n) * (pts.length - 1);
      pts.forEach(([x, y], i) => {
        if (i <= far) c.lineTo(x + Math.sin(i * 2.3) * 0.7, y + Math.sin(i * 1.7) * 0.7);
        else if (i - 1 < far) c.lineTo(lerp(pts[i - 1][0], x, far - i + 1), lerp(pts[i - 1][1], y, far - i + 1));
      });
      c.stroke();
    };
    const frame = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w / 2, y - 1], [x + w, y], [x + w, y + h], [x + w / 2, y + h + 1], [x, y + h], [x, y]];
    const n = this.drawn;
    stroke([[104, -338], [160, -339], [212, -337]], n * 1.6, BLACK, 6);
    [[104, -302, TOON.town[1]], [204, -302, TOON.dusk[1]], [304, -302, TOON.noon[1]]].forEach(([x, y, color], i) => {
      const q = clamp(n - 0.8 - i * 0.9);
      if (q <= 0) return;
      c.fillStyle = alpha(color as string, 0.55 * q);
      c.fillRect((x as number) + 2, (y as number) + 2, 62, 38);
      stroke(frame(x as number, y as number, 64, 42), q, BLACK, 3);
      if (i) stroke([[(x as number) - 34, -281], [(x as number) - 18, -281], [(x as number) - 5, -281], [(x as number) - 12, -287], [(x as number) - 5, -281], [(x as number) - 12, -275]], q * 1.4, BLACK, 3);
    });
    for (let i = 0; i < 3; i++) stroke([[104 + i * 100, -238], [136 + i * 100, -239], [160 + i * 100 - i * 6, -238]], n - 1.6 - i * 0.8, alpha(BLACK, 0.55), 4);
    stroke([[104, -212], [150, -216], [196, -206], [242, -218], [288, -205], [366, -215]], (n - 3.4) / 1.6, TOON.fair[1], 5);
    c.restore();
    c.fillStyle = alpha(LAMP, 0.12 + 0.02 * Math.sin(this.t * 1.7));
    for (const x of [24, 238]) {
      c.beginPath();
      c.moveTo(x - 14, -380);
      c.lineTo(x + 14, -380);
      c.lineTo(this.me.x + 84, 8);
      c.lineTo(this.me.x - 84, 8);
      c.fill();
    }
    glow(c, this.me.x, -40, 130, LAMP, 0.28);
  }
  over(c: Ctx) {
    const far = [deep(TOON.stage, 0.6), 0.62] as const;
    const near = [deep(TOON.stage, 0.36), 0.8] as const;
    for (const o of ROWS) {
      const wash = o.k > 1 ? near : far;
      const deg = wave(this.t, 5, o.lag * 3) * 1.6;
      stand(c, `back-${o.who}` as Fan, o.x, o.y + wave(this.t, 4, o.lag) * 1.2, o.k, deg, { wash, up: o.hand, wave: wave(this.t, 1.3) * 4 });
    }
  }
  protected paint(p: Painter) {
    this.me.draw(p);
    const o = this.asking >= 0 ? ROWS[this.asking] : null;
    if (o) this.put(p, 'bubble-ask', o.x + 40 * o.k, o.y - 176 * o.k + wave(this.t, 1.6) * 2, 4, pop(o.hand, 0.5, 0.5) * 1.2);
  }
}
