/**
 * 책상 위 모니터 다섯 대의 화면. 손가락이 글쇠를 누를 때마다 왼쪽 큰 화면의 코드가 한 글자씩 길어집니다.
 * 글자는 읽히는 글이 아니라 색연필로 그은 도막입니다. 모니터는 비스듬히 놓여 있어, 화면 속 자리(0..1)를 네 모서리에 맞춰 옮겨 찍습니다.
 * - 왼쪽 큰 화면(main): 코드 편집기. 오류가 나면 붉어지고, 배포되면 초록 불이 켜집니다.
 * - 오른쪽 큰 화면(side): 지금 만드는 페이지. 코드가 쌓이는 만큼 조각이 하나씩 놓입니다.
 * - 가운데 작은 화면(low): 터미널
 * - 세워 둔 화면(tall): 갈라졌다 모이는 커밋 그래프. 음악에 빠져 있을 때는 소리 막대가 됩니다.
 * - 낡은 브라운관(tube): 혼자 달리는 공룡. 누르면 그때 뜁니다.
 */
import { PENCILS } from '@ds/tokens';
import { clamp, ease, lerp, rand, type Painter, type Pt, type Tint } from '@/app/about/puppet/painter';

const tint = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 250) as unknown as Tint;
export const { blue, sky, sage, ochre, rose, lavender, clay, oat } = Object.fromEntries(Object.entries(PENCILS).map(([k, v]) => [k, tint(v)])) as Record<keyof typeof PENCILS, Tint>;

/** 책상 위 세계의 (0, 0)이 놓이는 방 그림(2400 x 1500) 속 자리와 한 칸의 크기 */
export const [OX, OY, UNIT] = [1320, 1262, 2.6];
export const at = (x: number, y: number): Pt => [(x - OX) / UNIT, (y - OY) / UNIT];
/** 화면의 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래. scripts/paint/room.py 의 SCREENS 와 같은 값입니다. */
export const SCREENS = {
  main: [at(884, 632), at(1184, 660), at(1184, 838), at(884, 852)],
  side: [at(1462, 660), at(1762, 632), at(1762, 852), at(1462, 838)],
  low: [at(1226, 726), at(1420, 726), at(1420, 846), at(1226, 846)],
  tall: [at(722, 520), at(846, 540), at(846, 800), at(722, 812)],
  tube: [at(1806, 700), at(1942, 690), at(1942, 806), at(1806, 802)],
} as const satisfies Record<string, readonly Pt[]>;
export type ScreenName = keyof typeof SCREENS;
/** 화면 속 자리를 그림의 자리로 */
export const on = (name: ScreenName, u: number, v: number): Pt => {
  const [a, b, c, d] = SCREENS[name];
  const mix = (i: 0 | 1) => lerp(lerp(a[i], b[i], u), lerp(d[i], c[i], u), v);
  return [mix(0), mix(1)];
};

const STAR: Tint = [9, 8.6, 7];
type Token = { x: number; w: number; c: Tint };
const HEADS = [lavender, lavender, blue, rose];
const REST = [oat, sky, oat, ochre, sage, oat, clay];
const ROWS = 10;
const CHAR = 0.0125;

/** 만드는 페이지의 조각. 자리와 크기(0..1), 색 순서 */
const BLOCKS: [number, number, number, number, number][] = [
  [0.07, 0.07, 0.86, 0.09, 0], [0.07, 0.21, 0.5, 0.32, 1], [0.63, 0.22, 0.3, 0.05, 2], [0.63, 0.32, 0.24, 0.035, 3], [0.63, 0.39, 0.27, 0.035, 3], [0.63, 0.47, 0.13, 0.065, 4],
  [0.07, 0.6, 0.26, 0.24, 2], [0.37, 0.6, 0.26, 0.24, 5], [0.67, 0.6, 0.26, 0.24, 4], [0.07, 0.89, 0.6, 0.035, 3],
];
const THEMES: Tint[][] = [[lavender, blue, oat, oat, ochre, sage], [sky, clay, oat, oat, rose, blue], [sage, ochre, oat, oat, blue, rose]];

export class Screens {
  private t = 0;
  private rows: Token[][] = [];
  private depth = 0;
  private plan: { len: number; c: Tint }[] = [];
  private slide = 0; // 줄이 하나 늘 때 위로 밀리는 정도
  private commits: { lane: number; c: Tint; at: number }[] = [];
  private branch = 0;
  private hop = -1;
  private far = 0; // 공룡이 달린 거리
  private cacti = [0.9, 1.7, 2.35];
  bug = 0; // 붉은 정도
  bugOn = false;
  won = -9; // 배포에 성공한 때
  music = 0;
  musicOn = false;
  dim = 0;
  /** 고양이가 밟고 있으면 엉뚱한 글자가 찍힙니다. */
  mash = false;
  private built = 0; // 다음에 바뀔 조각의 순서
  private parts = BLOCKS.map(() => ({ at: -9, theme: 0 })); // 조각이 놓인 때와 빛깔
  private theme = 1;
  private logs: { w: number[]; c: Tint; at: number }[] = [];
  private load = 0;

  constructor() {
    this.start();
    for (let i = 0; i < 260; i++) this.type();
    for (let i = 0; i < 9; i++) this.commit();
    for (let i = 0; i < 6; i++) this.log();
    this.t = 0;
    this.slide = 0;
    for (const c of this.commits) c.at = -9;
  }
  private start() {
    const r = Math.random();
    if (r < 0.36 && this.depth < 4) this.depth++;
    else if (r > 0.66 && this.depth > 0) this.depth--;
    this.plan = [{ len: Math.round(rand(3, 8)), c: HEADS[Math.floor(rand(0, 4))] }];
    for (let i = 0; i < Math.round(rand(1, 5)); i++) this.plan.push({ len: Math.round(rand(3, 11)), c: REST[Math.floor(rand(0, 7))] });
    this.rows.push([]);
    if (this.rows.length > ROWS) {
      this.rows.shift();
      this.slide = 1;
    }
  }
  /** 한 글자 */
  type() {
    const row = this.rows[this.rows.length - 1];
    const now = row[row.length - 1];
    if (now && now.w < this.plan[0].len * CHAR) {
      now.w += CHAR;
      return;
    }
    if (now) this.plan.shift();
    const x = now ? now.x + now.w + 0.03 : 0.13 + this.depth * 0.055;
    if (!this.plan.length || x > 0.86) {
      this.start();
      if (Math.random() < 0.3) this.commit();
      this.grow();
      return;
    }
    row.push({ x, w: CHAR, c: this.mash ? clay : this.plan[0].c });
  }
  commit() {
    if (Math.random() < 0.4) this.branch = 1 - this.branch;
    this.commits.push({ lane: this.branch, c: this.branch ? rose : blue, at: this.t });
    if (this.commits.length > 9) this.commits.shift();
  }
  /** 코드 한 줄이 끝날 때마다 만드는 페이지의 조각이 하나씩 새 빛깔로 바뀝니다. */
  private grow() {
    this.log();
    this.parts[this.built++] = { at: this.t, theme: this.theme };
    if (this.built < BLOCKS.length) return;
    this.built = 0;
    this.theme = (this.theme + 1) % THEMES.length;
  }
  private log() {
    this.logs.push({ w: Array.from({ length: Math.round(rand(1, 4)) }, () => rand(0.06, 0.22)), c: REST[Math.floor(rand(0, 7))], at: this.t });
    if (this.logs.length > 6) this.logs.shift();
  }
  jump() {
    if (this.hop < 0) this.hop = 0;
  }
  /** 자판을 치는 자리. 고양이가 앞발로 노립니다. */
  get caret(): Pt {
    const row = this.rows[this.rows.length - 1];
    const now = row[row.length - 1];
    return on('main', now ? now.x + now.w + 0.02 : 0.13 + this.depth * 0.055, this.line(this.rows.length - 1));
  }
  private line = (i: number) => 0.1 + (i + this.slide) * 0.086;

  step(dt: number) {
    this.t += dt;
    const glide = (v: number, to: number, f: number) => v + (to - v) * (1 - Math.exp(-dt * f));
    this.slide = glide(this.slide, 0, 12);
    this.bug = glide(this.bug, +this.bugOn, 7);
    this.music = glide(this.music, +this.musicOn, 4);
    this.far += dt * 0.52;
    this.load = (this.load + dt * 0.11) % 1.25;
    for (let i = 0; i < this.cacti.length; i++) {
      const x = this.cacti[i] - this.far;
      if (x < 0.36 && x > 0.3 && this.hop < 0) this.hop = 0; // 스스로 뛰어넘습니다
      if (x < -0.1) this.cacti[i] = Math.max(...this.cacti) + rand(0.55, 1.05);
    }
    if (this.hop >= 0 && (this.hop += dt / 0.62) >= 1) this.hop = -1;
  }

  draw(p: Painter, name: ScreenName) {
    const dash = (u: number, v: number, w: number, c: Tint, thick = 1.5, alpha = 1) => {
      const [a, b] = [on(name, u, v), on(name, u + w, v)];
      p.ribbon('paper', [a, [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5) + Math.sin(u * 40 + v * 9) * 0.18], b], thick, { tint: c, alpha });
    };
    if (name === 'main') this.code(p, dash);
    else if (name === 'side') this.page(p);
    else if (name === 'low') this.shell(p, dash);
    else if (name === 'tube') this.game(p, dash);
    else this.graph(p, dash);
    if (this.dim > 0.01) p.flat([...SCREENS[name]], [0.05, 0.06, 0.24], this.dim * 0.66);
  }
  private code(p: Painter, dash: Dash) {
    const last = this.rows.length - 1;
    if (this.bug > 0.01) p.flat([...SCREENS.main], [0.72, 0.2, 0.14], this.bug * (0.42 + 0.12 * Math.sin(this.t * 7)));
    this.rows.forEach((row, i) => {
      const v = this.line(i);
      if (v > 0.93) return;
      const alpha = i === 0 ? 1 - this.slide * 0.8 : 1;
      dash(0.045, v, 0.026, oat, 1, 0.34 * alpha);
      for (const { x, w, c } of row) dash(x, v, w, this.bug > 0.4 && i === last - 1 ? clay : c, 1.95, alpha);
    });
    if ((this.t * 1.7) % 1 < 0.6) {
      const [x, y] = this.caret;
      p.ribbon('paper', [[x, y - 2.6], [x, y + 2.6]], 0.65, { tint: oat });
    }
    if (this.bug > 0.05) {
      // 오류가 난 줄 밑에 물결
      const v = this.line(last - 1) + 0.052;
      p.ribbon('paper', Array.from({ length: 34 }, (_, i): Pt => {
        const q = on('main', 0.16 + (i / 33) * 0.5, v);
        return [q[0], q[1] + (i % 2 ? 0.9 : -0.9)];
      }), 0.6, { tint: [1.1, 0.62, 0.5], alpha: this.bug });
    }
    const s = this.t - this.won;
    if (s < 4.2) {
      const [x, y] = on('main', 0.5, 0.5);
      const show = ease(s / 0.25) * (1 - ease((s - 3.8) / 0.4));
      p.flat([...SCREENS.main], [0.13, 0.24, 0.2], 0.72 * show);
      const u = clamp(s / 0.5) - 1;
      const k = (1 + 2.4 * u ** 3 + 1.4 * u ** 2) * show;
      p.blob('paper', x, y, 17 * k + 0.05, undefined, { tint: sage });
      p.ink([[x - 7.5 * k, y + 0.5 * k], [x - 2.2 * k, y + 5.8 * k], [x + 8 * k, y - 6 * k]], 2.2 * k + 0.02, { taper: 0.2 });
    }
  }
  /** 만드는 중인 페이지 */
  private page(p: Painter) {
    BLOCKS.forEach(([x, y, w, h, c], i) => {
      const { at: born, theme } = this.parts[i];
      const s = clamp((this.t - born) / 0.45);
      const k = 1 + 1.7 * (s - 1) ** 3 + 0.7 * (s - 1) ** 2; // 톡 하고 놓입니다
      const [cx, cy] = [x + w / 2, y + h / 2];
      const at = (u: number, v: number) => on('side', cx + (u - 0.5) * w * k, cy + (v - 0.5) * h * k);
      const [a, b, l, r] = [at(0.5, 0), at(0.5, 1), at(0, 0.5), at(1, 0.5)];
      if (h > w * 0.4) p.ribbon('paper', [a, on('side', cx, cy), b], Math.hypot(r[0] - l[0], r[1] - l[1]) / 2, { tint: THEMES[theme][c], alpha: 0.95 * s });
      else p.ribbon('paper', [l, on('side', cx, cy), r], Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, { tint: THEMES[theme][c], alpha: (c === 3 ? 0.6 : 0.95) * s });
    });
  }
  private shell(p: Painter, dash: Dash) {
    this.logs.forEach(({ w, c, at }, i) => {
      const v = 0.12 + i * 0.125;
      let x = 0.14;
      dash(0.06, v, 0.025, sage, 1.3);
      w.forEach((q, j) => {
        dash(x, v, q * ease((this.t - at) / 0.3), j ? oat : c, 1.3, 0.9);
        x += q + 0.04;
      });
    });
    dash(0.06, 0.9, 0.86, oat, 1.2, 0.2);
    dash(0.06, 0.9, 0.86 * clamp(this.load) + 0.004, sage, 1.2);
  }
  private game(p: Painter, dash: Dash) {
    const ground = 0.76;
    const K = 0.68; // 작은 화면에 맞춘 크기
    for (const [x, y, k] of [[0.18, 0.2, 0.34], [0.46, 0.13, 0.26], [0.63, 0.3, 0.22]]) p.dot(...on('tube', x, y), k * (2.4 + Math.sin(this.t * 1.6 + x * 20)), undefined, { tint: STAR });
    for (let i = 0; i < 4; i++) dash(0.7 + i * 0.055, 0.12, 0.034, oat, 0.7, 0.8);
    p.ribbon('paper', Array.from({ length: 16 }, (_, i): Pt => {
      const q = on('tube', 0.03 + (i / 15) * 0.94, ground);
      return [q[0], q[1] + Math.sin(i * 1.6 + this.far * 30) * 0.24];
    }), 0.6, { tint: oat });
    for (let i = 0; i < 6; i++) {
      const u = (((i * 0.171 - this.far) % 1) + 1) % 1;
      if (u < 0.9 && u > 0.04) dash(u, ground + 0.08 + (i % 3) * 0.05, 0.03 + (i % 2) * 0.03, oat, 0.5, 0.5);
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
    p.group(x, y - up * 13 - 0.4, up * -5, K, K, () => {
      const at = (pts: Pt[], w: number) => p.ribbon('paper', pts, w, { tint: oat });
      const q = this.t * 16;
      for (const o of [0, Math.PI]) {
        const a = up ? (o ? 0.5 : -0.5) : Math.sin(q + o) * 0.7;
        const f = o ? 1.6 : -1;
        at([[f, -4], [f + a * 2, -1.8], [f + a * 3.4, up ? -0.6 : -Math.max(0, Math.cos(q + o)) * 1.6]], 0.8);
      }
      at([[-8, -8.6], [-5, -6.4], [-1, -6]], 1.2);
      at([[-3, -6], [0.6, -7], [3, -10], [3.6, -13]], 2.6);
      at([[2.4, -14.4], [8.2, -14.4]], 2.4);
      at([[4, -8.6], [6.6, -8.2]], 0.7);
      p.dot(4.8, -15, 0.6);
    });
  }
  private graph(p: Painter, dash: Dash) {
    const m = this.music;
    if (m > 0.03) {
      for (let i = 0; i < 7; i++) {
        const u = 0.12 + i * 0.127;
        const h = (0.1 + 0.52 * Math.abs(Math.sin(this.t * (3.1 + (i % 4) * 0.7) + i * 1.3)) * (0.5 + 0.5 * Math.abs(Math.sin(this.t * 5.2)))) * m;
        p.ribbon('paper', [on('tall', u, 0.82), on('tall', u, 0.82 - h)], 2.1, { tint: [lavender, blue, rose, sky][i % 4], alpha: m });
      }
    }
    if (m > 0.97) return;
    const alpha = 1 - m;
    const spot = (i: number): Pt => on('tall', 0.16 + this.commits[i].lane * 0.2, 0.09 + i * 0.1);
    this.commits.forEach((c, i) => {
      const grown = ease((this.t - c.at) / 0.4);
      if (i) p.ribbon('paper', [spot(i - 1), spot(i)], 0.8, { tint: c.c, alpha: alpha * grown });
      dash(0.5, 0.09 + i * 0.1, (0.14 + ((i * 7 + Math.round(c.at * 3 + 40)) % 5) * 0.06) * grown, i % 3 ? oat : sage, 1.1, 0.8 * alpha);
    });
    this.commits.forEach((c, i) => {
      const [x, y] = spot(i);
      p.blob('paper', x, y, 2.3 * ease((this.t - c.at) / 0.4) + 0.05, undefined, { tint: c.c, alpha });
    });
  }
}
type Dash = (u: number, v: number, w: number, c: Tint, thick?: number, alpha?: number) => void;
