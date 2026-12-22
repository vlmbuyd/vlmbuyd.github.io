/**
 * 책상 위 모니터 셋의 화면. 손가락이 글쇠를 누를 때마다 가운데 화면의 코드가 한 글자씩 길어집니다.
 * 글자는 읽히는 글이 아니라 색연필로 그은 도막입니다. 모니터는 비스듬히 놓여 있어, 화면 속 자리(0..1)를 네 모서리에 맞춰 옮겨 찍습니다.
 * - 가운데(main): 코드 편집기. 오류가 나면 붉어지고, 배포되면 초록 불이 켜집니다.
 * - 옆(side): 혼자 달리는 공룡. 누르면 그때 뜁니다.
 * - 위(top): 갈라졌다 모이는 커밋 그래프. 음악을 들을 때는 소리 막대가 됩니다.
 */
import { PENCILS } from '@ds/tokens';
import { clamp, ease, lerp, rand, type Painter, type Pt, type Tint } from '@/app/about/puppet/painter';

const tint = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 250) as unknown as Tint;
export const { blue, sky, sage, ochre, rose, lavender, clay, oat } = Object.fromEntries(Object.entries(PENCILS).map(([k, v]) => [k, tint(v)])) as Record<keyof typeof PENCILS, Tint>;

/** 화면의 왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래. scripts/ink/desk.py 의 SCREENS 와 같은 값입니다. */
export const SCREENS = {
  main: [[94, -152], [180, -160], [180, -99], [94, -101]],
  side: [[192, -146], [272, -153], [272, -96], [192, -98]],
  top: [[202, -213], [276, -221], [276, -172], [202, -168]],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;
export type ScreenName = keyof typeof SCREENS;
/** 화면 속 자리를 그림의 자리로 */
export const on = (name: ScreenName, u: number, v: number): Pt => {
  const [a, b, c, d] = SCREENS[name];
  const at = (i: 0 | 1) => lerp(lerp(a[i], b[i], u), lerp(d[i], c[i], u), v);
  return [at(0), at(1)];
};

type Token = { x: number; w: number; c: Tint };
const HEADS = [lavender, lavender, blue, rose];
const REST = [oat, sky, oat, ochre, sage, oat, clay];
const ROWS = 9;
const CHAR = 0.0135;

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

  constructor() {
    this.start();
    for (let i = 0; i < 260; i++) this.type();
    for (let i = 0; i < 9; i++) this.commit();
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
      return;
    }
    row.push({ x, w: CHAR, c: this.mash ? clay : this.plan[0].c });
  }
  commit() {
    if (Math.random() < 0.4) this.branch = 1 - this.branch;
    this.commits.push({ lane: this.branch, c: this.branch ? rose : blue, at: this.t });
    if (this.commits.length > 9) this.commits.shift();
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
  private line = (i: number) => 0.13 + (i + this.slide) * 0.092;

  step(dt: number) {
    this.t += dt;
    const glide = (v: number, to: number, f: number) => v + (to - v) * (1 - Math.exp(-dt * f));
    this.slide = glide(this.slide, 0, 12);
    this.bug = glide(this.bug, +this.bugOn, 7);
    this.music = glide(this.music, +this.musicOn, 4);
    this.far += dt * 0.52;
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
    else if (name === 'side') this.game(p, dash);
    else this.graph(p, dash);
    if (this.dim > 0.01) p.flat(SCREENS[name].map((q): Pt => [q[0], q[1]]), [0.03, 0.04, 0.08], this.dim * 0.55);
  }
  private code(p: Painter, dash: Dash) {
    const last = this.rows.length - 1;
    if (this.bug > 0.01) p.flat(SCREENS.main.map((q): Pt => [q[0], q[1]]), [0.72, 0.2, 0.14], this.bug * (0.42 + 0.12 * Math.sin(this.t * 7)));
    this.rows.forEach((row, i) => {
      const v = this.line(i);
      if (v > 0.93) return;
      const alpha = i === 0 ? 1 - this.slide * 0.8 : 1;
      dash(0.045, v, 0.028, oat, 0.8, 0.34 * alpha);
      for (const { x, w, c } of row) dash(x, v, w, this.bug > 0.4 && i === last - 1 ? clay : c, 1.55, alpha);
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
      p.flat(SCREENS.main.map((q): Pt => [q[0], q[1]]), [0.13, 0.24, 0.2], 0.72 * show);
      const u = clamp(s / 0.5) - 1;
      p.sprite('check', x, y, -5, (1 + 2.4 * u ** 3 + 1.4 * u ** 2) * 1.35 * show + 0.001);
    }
  }
  private game(p: Painter, dash: Dash) {
    const ground = 0.74;
    for (const [x, y, k] of [[0.18, 0.2, 0.34], [0.46, 0.13, 0.26], [0.63, 0.3, 0.22]]) p.sprite('star', ...on('side', x, y), 0, k * (0.85 + 0.2 * Math.sin(this.t * 1.6 + x * 20)));
    for (let i = 0; i < 4; i++) dash(0.7 + i * 0.055, 0.12, 0.034, oat, 0.9, 0.8);
    p.ribbon('paper', Array.from({ length: 16 }, (_, i): Pt => {
      const q = on('side', 0.03 + (i / 15) * 0.94, ground);
      return [q[0], q[1] + Math.sin(i * 1.6 + this.far * 30) * 0.24];
    }), 0.6, { tint: oat });
    for (let i = 0; i < 6; i++) {
      const u = (((i * 0.171 - this.far) % 1) + 1) % 1;
      if (u < 0.9 && u > 0.04) dash(u, ground + 0.08 + (i % 3) * 0.05, 0.03 + (i % 2) * 0.03, oat, 0.5, 0.5);
    }
    for (const c of this.cacti) {
      const u = c - this.far;
      if (u < 0.05 || u > 0.95) continue;
      const [x, y] = on('side', u, ground);
      const k = clamp((0.95 - u) / 0.06) * clamp((u - 0.05) / 0.05);
      p.ribbon('paper', [[x, y], [x, y - 10 * k]], 1.5, { tint: sage });
      p.ribbon('paper', [[x, y - 4 * k], [x + 3.4, y - 4.4 * k], [x + 3.6, y - 7.6 * k]], 0.95, { tint: sage });
      p.ribbon('paper', [[x, y - 5 * k], [x - 3.2, y - 5.4 * k], [x - 3.4, y - 8 * k]], 0.95, { tint: sage });
    }
    const up = this.hop < 0 ? 0 : Math.sin(this.hop * Math.PI);
    const [x, y] = on('side', 0.22, ground);
    p.group(x, y - up * 17 - 0.4, up * -5, 1, 1, () => {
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
      for (let i = 0; i < 13; i++) {
        const u = 0.12 + i * 0.063;
        const h = (0.1 + 0.52 * Math.abs(Math.sin(this.t * (3.1 + (i % 4) * 0.7) + i * 1.3)) * (0.5 + 0.5 * Math.abs(Math.sin(this.t * 5.2)))) * m;
        p.ribbon('paper', [on('top', u, 0.82), on('top', u, 0.82 - h)], 1.35, { tint: [lavender, blue, rose, sky][i % 4], alpha: m });
      }
    }
    if (m > 0.97) return;
    const alpha = 1 - m;
    const at = (i: number): Pt => on('top', 0.12 + this.commits[i].lane * 0.11, 0.14 + i * 0.09);
    this.commits.forEach((c, i) => {
      const grown = ease((this.t - c.at) / 0.4);
      if (i) p.ribbon('paper', [at(i - 1), at(i)], 0.6, { tint: c.c, alpha: alpha * grown });
      dash(0.36, 0.14 + i * 0.09, (0.2 + ((i * 7 + Math.round(c.at * 3 + 40)) % 5) * 0.07) * grown, i % 3 ? oat : sage, 1.1, 0.8 * alpha);
    });
    this.commits.forEach((c, i) => {
      const [x, y] = at(i);
      p.blob('paper', x, y, 1.9 * ease((this.t - c.at) / 0.4) + 0.05, undefined, { tint: c.c, alpha });
    });
  }
}
type Dash = (u: number, v: number, w: number, c: Tint, thick?: number, alpha?: number) => void;
