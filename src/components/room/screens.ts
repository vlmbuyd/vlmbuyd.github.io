/**
 * 벽을 채운 모니터 열다섯 대의 화면. 손가락이 글쇠를 누를 때마다 가운데 왼쪽 화면(main)의 코드가 한 글자씩 길어집니다.
 * 글자는 scripts/paint/me.py 가 한 줄씩 띠로 칠해 둔 진짜 코드입니다. 모니터가 비스듬히 매달려 있어, 화면 속 자리(0..1)를 네 모서리에 맞춰 옮겨 찍습니다.
 * - main: 내가 치는 코드. 오류가 나면 붉어지고, 배포되면 초록 불이 켜집니다.
 * - page: 지금 만드는 페이지. 코드가 쌓이는 만큼 조각이 하나씩 놓입니다.
 * - tall-l: 갈라졌다 모이는 커밋 그래프. 음악에 빠져 있을 때는 소리 막대가 됩니다.
 * - high-r: 소리의 물결. graph: 오르내리는 선. tube: 혼자 달리는 공룡. 누르면 그때 뜁니다.
 * - 나머지는 천천히 올라가는 코드와 숫자입니다. 가끔 신호가 튀어 하늘빛과 장밋빛으로 갈라집니다.
 * 코드 한 줄이 이따금 화면을 벗어나 허공으로 떠올랐다 사라집니다.
 */
import { PENCILS } from '@ds/tokens';
import { clamp, during, ease, lerp, rand, span, type Name, type Painter, type Pt, type Tint } from '@/app/about/puppet/painter';
import code from './code.json';
import quads from './screens.json';

const tint = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 250) as unknown as Tint;
export const { blue, sky, sage, ochre, rose, lavender, clay, oat } = Object.fromEntries(Object.entries(PENCILS).map(([k, v]) => [k, tint(v)])) as Record<keyof typeof PENCILS, Tint>;

/** 이 세계의 (0, 0)이 놓이는 방 그림(1800 x 1600) 속 자리와 한 칸의 크기. (0, 0)은 의자가 선 바닥입니다. */
export const [OX, OY, UNIT] = [900, 1284, 2.2];
export const at = (x: number, y: number): Pt => [(x - OX) / UNIT, (y - OY) / UNIT];
/** 화면의 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래. scripts/paint/room.py 의 SCREENS 에서 나옵니다. */
export type ScreenName = keyof typeof quads;
export const SCREENS = Object.fromEntries(Object.entries(quads).map(([k, q]) => [k, q.map(([x, y]) => at(x, y))])) as unknown as Record<ScreenName, [Pt, Pt, Pt, Pt]>;
/** 화면 속 자리를 그림의 자리로 */
export const on = (name: ScreenName, u: number, v: number): Pt => {
  const [a, b, c, d] = SCREENS[name];
  const mix = (i: 0 | 1) => lerp(lerp(a[i], b[i], u), lerp(d[i], c[i], u), v);
  return [mix(0), mix(1)];
};
const wide = (name: ScreenName) => SCREENS[name][1][0] - SCREENS[name][0][0];
const tall = (name: ScreenName) => (SCREENS[name][3][1] + SCREENS[name][2][1] - SCREENS[name][0][1] - SCREENS[name][1][1]) / 2;

const LINES = code as [number, number][]; // 들여쓴 칸, 글자 수
const LAST = LINES.length - 6; // 뒤의 여섯 줄은 숫자
const TALL = 28 / 10.2; // 글자 한 칸에 견준 줄의 높이
const ROWS = 12;
/** 천천히 흐르는 화면. 글자 크기, 빠르기(초당 줄), 물들이는 빛, 숫자만 나오는지 */
const FLOW: Partial<Record<ScreenName, { cw: number; pace: number; c: Tint; numbers?: boolean; seed: number }>> = {
  big: { cw: 1.55, pace: 0.42, c: [1, 1, 1.04], seed: 3 },
  left: { cw: 1.42, pace: 0.3, c: [0.72, 0.92, 1.1], seed: 11 },
  right: { cw: 1.42, pace: 0.36, c: [1.1, 0.8, 1.02], seed: 23 },
  'tall-r': { cw: 1.3, pace: 0.9, c: [0.86, 0.74, 1.12], numbers: true, seed: 5 },
  'mid-l': { cw: 1.35, pace: 0.24, c: [1.04, 0.7, 0.98], seed: 31 },
  'mid-r': { cw: 1.35, pace: 0.27, c: [0.7, 0.86, 1.1], seed: 17 },
  'high-l': { cw: 1.35, pace: 0.7, c: [0.56, 0.86, 1.16], numbers: true, seed: 9 },
  'top-l': { cw: 1.3, pace: 0.2, c: [0.8, 0.74, 1.06], seed: 41 },
  'top-r': { cw: 1.3, pace: 0.5, c: [1.02, 0.62, 0.9], numbers: true, seed: 2 },
};
const CYAN: Tint = [0.2, 0.75, 1];
const PINK: Tint = [1, 0.24, 0.6];
const STAR: Tint = [9, 8.6, 7];
const hash = (n: number) => {
  const v = Math.sin(n * 91.7 + 3.1) * 43758.5453;
  return v - Math.floor(v);
};

/** 만드는 페이지의 조각. 자리와 크기(0..1), 색 순서 */
const BLOCKS: [number, number, number, number, number][] = [
  [0.07, 0.07, 0.86, 0.09, 0], [0.07, 0.21, 0.5, 0.32, 1], [0.63, 0.22, 0.3, 0.05, 2], [0.63, 0.32, 0.24, 0.035, 3], [0.63, 0.39, 0.27, 0.035, 3], [0.63, 0.47, 0.13, 0.065, 4],
  [0.07, 0.6, 0.26, 0.24, 2], [0.37, 0.6, 0.26, 0.24, 5], [0.67, 0.6, 0.26, 0.24, 4], [0.07, 0.89, 0.6, 0.035, 3],
];
const THEMES: Tint[][] = [[lavender, blue, oat, oat, ochre, sage], [sky, clay, oat, oat, rose, blue], [sage, ochre, oat, oat, blue, rose]];

type Row = { i: number; n: number }; // 몇 번째 줄이고 몇 글자까지 쳤는지
type Loose = { i: number; from: Pt; to: Pt; cw: number; tilt: number; at: number; life: number; c: Tint };

export class Screens {
  private t = 0;
  private rows: Row[] = [];
  private next = 0;
  private slide = 0; // 줄이 하나 늘 때 위로 밀리는 정도
  private commits: { lane: number; c: Tint; at: number }[] = [];
  private branch = 0;
  private hop = -1;
  private far = 0; // 공룡이 달린 거리
  private cacti = [0.9, 1.7, 2.35];
  bug = 0; // 붉은 정도
  bugOn = false;
  won = -99; // 배포에 성공한 때
  music = 0;
  musicOn = false;
  dim = 0;
  /** 고양이가 밟고 있으면 엉뚱한 줄이 찍힙니다. */
  mash = false;
  private built = 0; // 다음에 바뀔 조각의 순서
  private parts = BLOCKS.map(() => ({ at: -9, theme: 0 })); // 조각이 놓인 때와 빛깔
  private theme = 1;
  private keys: { x: number; y: number; at: number }[] = [];
  private loose: Loose[] = [];
  private release = 4;
  private torn = { name: 'big' as ScreenName, at: 6 }; // 신호가 튀는 화면과 때

  constructor() {
    for (let i = 0; i < 520; i++) this.type();
    for (let i = 0; i < 9; i++) this.commit();
    this.slide = 0;
    this.keys = [];
    for (const c of this.commits) c.at = -9;
    for (const p of this.parts) p.at = -9;
  }
  /** 한 글자 */
  type() {
    const row = this.rows[this.rows.length - 1];
    this.keys.push({ x: Math.floor(rand(0, 17)), y: Math.floor(rand(0, 4)), at: this.t });
    if (this.keys.length > 8) this.keys.shift();
    if (row && row.n < LINES[row.i][1]) return void row.n++;
    const i = this.mash ? LAST + Math.floor(rand(0, 6)) : this.next;
    if (!this.mash) this.next = (this.next + 1) % LAST;
    this.rows.push({ i, n: 0 });
    if (this.rows.length > ROWS) {
      this.rows.shift();
      this.slide = 1;
    }
    if (Math.random() < 0.3) this.commit();
    this.parts[this.built++] = { at: this.t, theme: this.theme };
    if (this.built < BLOCKS.length) return;
    this.built = 0;
    this.theme = (this.theme + 1) % THEMES.length;
  }
  commit() {
    if (Math.random() < 0.4) this.branch = 1 - this.branch;
    this.commits.push({ lane: this.branch, c: this.branch ? rose : blue, at: this.t });
    if (this.commits.length > 9) this.commits.shift();
  }
  jump() {
    if (this.hop < 0) this.hop = 0;
  }
  /** 화면에 있던 코드 한 줄을 허공으로 띄웁니다. */
  float(name: ScreenName = (['main', 'big', 'left', 'right', 'mid-l', 'mid-r'] as const)[Math.floor(rand(0, 6))], life = rand(8, 11)) {
    const from = on(name, rand(0.08, 0.4), rand(0.15, 0.7));
    const side = Math.sign(from[0]) || 1;
    this.loose.push({ i: Math.random() < 0.3 ? LAST + Math.floor(rand(0, 6)) : Math.floor(rand(0, LAST - 4)), from, to: [from[0] + side * rand(6, 40), from[1] - rand(60, 120)], cw: rand(2, 2.7), tilt: rand(-5, 5), at: this.t, life, c: Math.random() < 0.5 ? CYAN : PINK });
    if (this.loose.length > 9) this.loose.shift();
  }

  step(dt: number) {
    this.t += dt;
    const glide = (v: number, to: number, f: number) => v + (to - v) * (1 - Math.exp(-dt * f));
    this.slide = glide(this.slide, 0, 9);
    this.bug = glide(this.bug, +this.bugOn, 4);
    this.music = glide(this.music, +this.musicOn, 2.4);
    this.far += dt * 0.42;
    if ((this.release -= dt) < 0) {
      this.release = rand(6, 11);
      this.float();
    }
    if (this.t > this.torn.at + 0.5) this.torn = { name: (Object.keys(FLOW) as ScreenName[])[Math.floor(rand(0, 9))], at: this.t + rand(2.5, 7) };
    this.loose = this.loose.filter((l) => this.t - l.at < l.life);
    for (let i = 0; i < this.cacti.length; i++) {
      const x = this.cacti[i] - this.far;
      if (x < 0.36 && x > 0.3 && this.hop < 0) this.hop = 0; // 스스로 뛰어넘습니다
      if (x < -0.1) this.cacti[i] = Math.max(...this.cacti) + rand(0.55, 1.05);
    }
    if (this.hop >= 0 && (this.hop += dt / 0.7) >= 1) this.hop = -1;
  }

  /** 화면 위 (u, v)에서 시작하는 코드 한 줄. shown 은 앞에서부터 보이는 글자 수입니다. */
  private line(p: Painter, name: ScreenName, i: number, u: number, v: number, cw: number, { shown = 999, alpha = 1, c, tear = 0 }: { shown?: number; alpha?: number; c?: Tint; tear?: number } = {}) {
    const [indent, len] = LINES[i];
    const W = wide(name);
    const u0 = u + (indent * cw) / W;
    const n = Math.min(len, shown, Math.floor(((0.965 - u0) * W) / cw));
    if (n < 1 || alpha < 0.02) return;
    const ends = (d: number): Pt[] => [on(name, u0 + d, v), on(name, u0 + d + (n * cw) / W, v)];
    const look = { from: 0, to: n / len, alpha };
    const band = `code-${i}` as Name;
    if (tear > 0.02) {
      p.shine = true;
      p.ribbon(band, ends(-0.03 * tear), (cw * TALL) / 2, { ...look, tint: [0.2, 0.9, 1.3], alpha: alpha * 0.8 });
      p.ribbon(band, ends(0.035 * tear), (cw * TALL) / 2, { ...look, tint: [1.3, 0.3, 0.8], alpha: alpha * 0.8 });
      p.shine = false;
    }
    p.ribbon(band, ends(0), (cw * TALL) / 2, { ...look, tint: c });
  }

  draw(p: Painter) {
    this.keyboard(p);
    for (const name of Object.keys(FLOW) as ScreenName[]) this.flow(p, name);
    this.code(p);
    this.page(p);
    this.graph(p);
    this.wave(p);
    this.chart(p);
    this.game(p);
    if (this.dim > 0.01) for (const q of Object.values(SCREENS)) p.flat(q, [0.03, 0.03, 0.12], this.dim * 0.72);
  }
  private flow(p: Painter, name: ScreenName) {
    const { cw, pace, c, numbers, seed } = FLOW[name]!;
    const pitch = (cw * TALL * 1.06) / tall(name);
    const y = this.t * pace;
    const first = Math.floor(y);
    const tear = name === this.torn.name ? during(this.t, this.torn.at, this.torn.at + 0.42, 0.06) : 0;
    for (let k = 0; k * pitch < 1.02; k++) {
      const n = first + k + seed * 7;
      const v = 0.05 + (k - (y - first) + 0.5) * pitch;
      const edge = clamp((v - 0.035) / 0.07) * clamp((0.965 - v) / 0.07);
      if (edge <= 0) continue;
      const i = numbers ? LAST + (n % 6) : (n * 1 + (Math.floor(n / 9) % 4) * 5) % LAST;
      const dim = 0.5 + 0.42 * hash(n * 1.7 + seed);
      const slip = tear ? (hash(n + Math.floor(this.t * 18)) - 0.5) * 0.08 * tear : 0;
      this.line(p, name, i, 0.045 + slip, v, cw, { alpha: edge * dim, c, tear });
      if (numbers && LINES[i][1] * cw < wide(name) * 0.9) this.line(p, name, LAST + ((n + 2) % 6), 0.045 + ((LINES[i][1] + 2) * cw) / wide(name) + slip, v, cw, { alpha: edge * dim * 0.8, c, tear });
    }
  }
  private code(p: Painter) {
    const cw = 1.62;
    const last = this.rows.length - 1;
    const row = (i: number) => 0.085 + (i + this.slide) * 0.0755;
    if (this.bug > 0.01) p.flat(SCREENS.main, [0.62, 0.1, 0.18], this.bug * (0.3 + 0.05 * Math.sin(this.t * 3)));
    this.rows.forEach(({ i, n }, k) => {
      const v = row(k);
      if (v > 0.96) return;
      const alpha = k === 0 ? 1 - this.slide * 0.9 : 1;
      const [a, b] = [on('main', 0.03, v), on('main', 0.045, v)];
      p.ribbon('paper', [a, b], 0.5, { tint: lavender, alpha: 0.35 * alpha });
      this.line(p, 'main', i, 0.075, v, cw, { shown: n, alpha, c: this.bug > 0.3 && k === last - 1 ? [1.5, 0.6, 0.6] : undefined });
    });
    const now = this.rows[last];
    if ((this.t * 1.1) % 1 < 0.62 && now) {
      const [x, y] = on('main', Math.min(0.96, 0.075 + ((LINES[now.i][0] + now.n + 0.4) * cw) / wide('main')), row(last));
      p.ribbon('paper', [[x, y - 2.1], [x, y + 2.1]], 0.55, { tint: oat });
    }
    if (this.bug > 0.05) {
      // 오류가 난 줄 밑에 물결
      const v = row(last - 1) + 0.034;
      p.ribbon('paper', Array.from({ length: 34 }, (_, i): Pt => {
        const q = on('main', 0.1 + (i / 33) * 0.55, v);
        return [q[0], q[1] + (i % 2 ? 0.7 : -0.7)];
      }), 0.42, { tint: [1.1, 0.5, 0.5], alpha: this.bug });
    }
    const s = this.t - this.won;
    if (s < 4.6) {
      const [x, y] = on('main', 0.5, 0.5);
      const show = ease(s / 0.5) * (1 - ease((s - 3.9) / 0.7));
      p.flat(SCREENS.main, [0.05, 0.14, 0.13], 0.7 * show);
      const k = lerp(0.8, 1, ease(s / 0.7)) * show;
      p.blob('paper', x, y, 13 * k + 0.05, undefined, { tint: sage });
      p.ink([[x - 6 * k, y + 0.4 * k], [x - 1.8 * k, y + 4.6 * k], [x + 6.4 * k, y - 4.8 * k]], 1.8 * k + 0.02, { taper: 0.2 });
    }
  }
  /** 누른 글쇠가 자판 위에서 잠깐 밝아집니다. */
  private keyboard(p: Painter) {
    const [a, b, c, d] = [at(814, 966), at(990, 966), at(998, 1000), at(805, 1000)];
    p.shine = true;
    for (const { x, y, at: born } of this.keys) {
      const lit = 1 - ease((this.t - born) / 0.5);
      if (lit < 0.02) continue;
      const q = (u: number, v: number): Pt => [lerp(lerp(a[0], b[0], u), lerp(d[0], c[0], u), v), lerp(a[1], c[1], v)];
      p.flat([q(x / 17, y / 4), q((x + 0.85) / 17, y / 4), q((x + 0.85) / 17, (y + 0.8) / 4), q(x / 17, (y + 0.8) / 4)], x % 3 ? CYAN : PINK, 0.75 * lit);
    }
    p.shine = false;
  }
  /** 만드는 중인 페이지 */
  private page(p: Painter) {
    BLOCKS.forEach(([x, y, w, h, c], i) => {
      const { at: born, theme } = this.parts[i];
      const s = ease((this.t - born) / 0.7);
      const k = lerp(0.86, 1, s);
      const [cx, cy] = [x + w / 2, y + h / 2];
      const spot = (u: number, v: number) => on('page', cx + (u - 0.5) * w * k, cy + (v - 0.5) * h * k);
      const [a, b, l, r] = [spot(0.5, 0), spot(0.5, 1), spot(0, 0.5), spot(1, 0.5)];
      if (h > w * 0.4) p.ribbon('paper', [a, on('page', cx, cy), b], Math.hypot(r[0] - l[0], r[1] - l[1]) / 2, { tint: THEMES[theme][c], alpha: 0.78 * s });
      else p.ribbon('paper', [l, on('page', cx, cy), r], Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, { tint: THEMES[theme][c], alpha: (c === 3 ? 0.45 : 0.78) * s });
    });
  }
  private dash(p: Painter, name: ScreenName, u: number, v: number, w: number, c: Tint, thick = 1, alpha = 1) {
    p.ribbon('paper', [on(name, u, v), on(name, u + w, v)], thick, { tint: c, alpha });
  }
  private graph(p: Painter) {
    const m = this.music;
    if (m > 0.03) {
      for (let i = 0; i < 7; i++) {
        const u = 0.12 + i * 0.127;
        const h = (0.08 + 0.42 * Math.abs(Math.sin(this.t * (1.5 + (i % 4) * 0.34) + i * 1.3)) * (0.6 + 0.4 * Math.sin(this.t * 1.7 + i))) * m;
        p.ribbon('paper', [on('tall-l', u, 0.8), on('tall-l', u, 0.8 - h)], 1.8, { tint: [lavender, blue, rose, sky][i % 4], alpha: m * 0.85 });
      }
    }
    if (m > 0.97) return;
    const alpha = (1 - m) * 0.85;
    const spot = (i: number): Pt => on('tall-l', 0.16 + this.commits[i].lane * 0.2, 0.09 + i * 0.1);
    this.commits.forEach((c, i) => {
      const grown = ease((this.t - c.at) / 0.7);
      if (i) p.ribbon('paper', [spot(i - 1), spot(i)], 0.6, { tint: c.c, alpha: alpha * grown });
      this.dash(p, 'tall-l', 0.5, 0.09 + i * 0.1, (0.14 + ((i * 7 + Math.round(c.at * 3 + 40)) % 5) * 0.06) * grown, i % 3 ? oat : sage, 0.8, 0.7 * alpha);
    });
    this.commits.forEach((c, i) => {
      const [x, y] = spot(i);
      p.blob('paper', x, y, 1.8 * ease((this.t - c.at) / 0.6) + 0.05, undefined, { tint: c.c, alpha });
    });
  }
  /** 소리의 물결 세 겹 */
  private wave(p: Painter) {
    const loud = lerp(0.35, 1, this.music);
    for (const [k, c] of [[0, sky], [1, lavender], [2, rose]] as const)
      p.ribbon('paper', Array.from({ length: 26 }, (_, i): Pt => {
        const u = i / 25;
        return on('high-r', 0.05 + u * 0.9, 0.5 + Math.sin(u * (7 + k * 3) + this.t * (0.9 + k * 0.35)) * Math.sin(u * Math.PI) * (0.1 + 0.2 * Math.abs(Math.sin(u * 5 - this.t * 0.6 + k))) * loud);
      }), 0.7, { tint: c, alpha: 0.75 });
  }
  /** 오르내리는 선 */
  private chart(p: Painter) {
    for (let i = 1; i < 4; i++) this.dash(p, 'graph', 0.08, i * 0.24, 0.84, lavender, 0.3, 0.3);
    const y = (u: number) => 0.62 - 0.26 * u + 0.11 * Math.sin(u * 9 + this.t * 0.35) + 0.05 * Math.sin(u * 23 - this.t * 0.5);
    const pts = Array.from({ length: 24 }, (_, i) => on('graph', 0.08 + (i / 23) * 0.84, y(i / 23)));
    p.ribbon('paper', pts, 0.75, { tint: ochre, alpha: 0.9 });
    p.blob('paper', ...pts[23], 1.4 + 0.3 * Math.sin(this.t * 2), undefined, { tint: ochre });
  }
  private game(p: Painter) {
    const ground = 0.76;
    const K = 0.76; // 작은 화면에 맞춘 크기
    const dash = (u: number, v: number, w: number, c: Tint, thick: number, alpha = 1) => this.dash(p, 'tube', u, v, w, c, thick, alpha);
    for (const [x, y, k] of [[0.18, 0.2, 0.3], [0.46, 0.13, 0.24], [0.63, 0.3, 0.2]]) p.dot(...on('tube', x, y), k * (2.4 + Math.sin(this.t * 1.6 + x * 20)), undefined, { tint: STAR });
    for (let i = 0; i < 4; i++) dash(0.7 + i * 0.055, 0.12, 0.034, oat, 0.6, 0.8);
    p.ribbon('paper', Array.from({ length: 16 }, (_, i): Pt => {
      const q = on('tube', 0.03 + (i / 15) * 0.94, ground);
      return [q[0], q[1] + Math.sin(i * 1.6 + this.far * 30) * 0.2];
    }), 0.5, { tint: oat });
    for (let i = 0; i < 6; i++) {
      const u = (((i * 0.171 - this.far) % 1) + 1) % 1;
      if (u < 0.9 && u > 0.04) dash(u, ground + 0.08 + (i % 3) * 0.05, 0.03 + (i % 2) * 0.03, oat, 0.45, 0.5);
    }
    for (const c of this.cacti) {
      const u = c - this.far;
      if (u < 0.05 || u > 0.95) continue;
      const [x, y] = on('tube', u, ground);
      const k = K * clamp((0.95 - u) / 0.06) * clamp((u - 0.05) / 0.05);
      p.ribbon('paper', [[x, y], [x, y - 10 * k]], 1.1, { tint: sage });
      p.ribbon('paper', [[x, y - 4 * k], [x + 3.4 * K, y - 4.4 * k], [x + 3.6 * K, y - 7.6 * k]], 0.7, { tint: sage });
      p.ribbon('paper', [[x, y - 5 * k], [x - 3.2 * K, y - 5.4 * k], [x - 3.4 * K, y - 8 * k]], 0.7, { tint: sage });
    }
    const up = this.hop < 0 ? 0 : Math.sin(this.hop * Math.PI);
    const [x, y] = on('tube', 0.22, ground);
    p.group(x, y - up * 14 - 0.4, up * -5, K, K, () => {
      const limbs = (pts: Pt[], w: number) => p.ribbon('paper', pts, w, { tint: oat });
      const q = this.t * 13;
      for (const o of [0, Math.PI]) {
        const a = up ? (o ? 0.5 : -0.5) : Math.sin(q + o) * 0.7;
        const f = o ? 1.6 : -1;
        limbs([[f, -4], [f + a * 2, -1.8], [f + a * 3.4, up ? -0.6 : -Math.max(0, Math.cos(q + o)) * 1.6]], 0.8);
      }
      limbs([[-8, -8.6], [-5, -6.4], [-1, -6]], 1.2);
      limbs([[-3, -6], [0.6, -7], [3, -10], [3.6, -13]], 2.6);
      limbs([[2.4, -14.4], [8.2, -14.4]], 2.4);
      limbs([[4, -8.6], [6.6, -8.2]], 0.7);
      p.dot(4.8, -15, 0.6);
    });
  }

  /** 허공에 떠오른 코드. 화면을 떠나 천천히 커지다 흩어집니다. */
  adrift(p: Painter) {
    p.shine = true;
    for (const { i, from, to, cw, tilt, at: born, life, c } of this.loose) {
      const u = (this.t - born) / life;
      const go = ease(u);
      const k = lerp(1.5, cw, span(u, 0, 0.5));
      const a = during(u, 0, 1, 0.24) * 0.78;
      const [x, y] = [lerp(from[0], to[0], go) + Math.sin(this.t * 0.6 + i) * 3 * go, lerp(from[1], to[1], go) + Math.sin(this.t * 0.8 + i * 2) * 2 * go];
      const len = Math.min(LINES[i][1], 38);
      const L = len * k;
      const turn = (tilt * go * Math.PI) / 180;
      const pts = (dx: number, dy: number): Pt[] => Array.from({ length: 9 }, (_, j): Pt => {
        const q = (j / 8) * L;
        const bow = Math.sin(j * 0.7 + this.t * 0.7 + i) * 1.4 * go; // 물에 뜬 듯 조금 일렁입니다
        return [x + dx + q * Math.cos(turn) - bow * Math.sin(turn), y + dy + q * Math.sin(turn) + bow];
      });
      const look = { to: len / LINES[i][1] };
      const fade = (s: number) => a * clamp((1 - s) * 5 + 0.1) * clamp(s * 9 + 0.3);
      p.ribbon(`code-${i}` as Name, pts(-0.7, 0.2), (k * TALL) / 2, { ...look, tint: [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8], alpha: (s) => fade(s) * 0.7 });
      p.ribbon(`code-${i}` as Name, pts(0, 0), (k * TALL) / 2, { ...look, alpha: fade });
    }
    p.shine = false;
  }
}
