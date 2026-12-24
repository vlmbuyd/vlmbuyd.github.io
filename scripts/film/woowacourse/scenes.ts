/**
 * 우테코 영상의 장면. 잘하는 척하며 질문을 삼키던 사람이 모른다고 말할 수 있게 되기까지를 한 줄기로 잇습니다.
 * - 이미 올린 회고(content/posts/journal)와 일기에 있는 일만 그립니다. 자막은 page-copy.json 의 '/diary' '우테코 영상 N장 자막' 입니다.
 * - 줄기는 물음표 쪽지(kit.ts 의 mark)입니다. swallow 에서 삼키고, ask 에서 꺼내고, booth 에서 챙겨 갑니다. swallow 와 ask 는 일부러 같은 구도입니다.
 * - 마지막 장(Land)에서는 앞의 장면들이 지나온 길로 다시 나옵니다. 장면을 바꾸면 그 길의 물건(KEPT)도 함께 바꿉니다.
 * - 모든 움직임은 장면이 시작한 뒤의 시간(this.t)과 스프링으로만 정합니다. 뚝 끊기는 계단식 움직임(Math.floor)은 쓰지 않습니다.
 */
import { PAPER, TOON } from '@ds/tokens';
import { during, type Painter, type Pt, type Script, type Tint } from '@/app/about/puppet/painter';
import { SIT, STAND, laptop, type Person, type Pose } from '@/app/about/puppet/person';
import { LIGHT, OUTFIT, burst, friend } from '@/app/about/puppet/scenes';
import { BLACK, LAMP, alpha, at, bit, duo, mix, seed, star } from '@/app/about/toon/set';
import { box, bubble, clamp, cloud, desk, ease, lerp, line, oval, pen, pop, rough, solid, wave, type Ctx } from '@/app/diary/story/props';
import type { Shot } from './film';
import { Take, arc, belly, chips, cuts, glow, keys, mark, mouth, silk, span, sparks, tail, track, way, write } from './kit';
import { planet, type PlanetPose } from './planet';

/** 화면에 쓰는 손글씨. 글꼴을 미리 받아 둡니다. */
export const WORDS = '헤맨 만큼 내 땅우테코에 들어온 뒤 처음으로개발이 재밌다는 생각이 들었어10분만 뺏어도 돼?꿀꺽쿵똑이런 서비스예요!제 생각에는… 멱등성은요';

// ── 0. 첫머리 ──
class Title extends Take {
  private go = (q: number): Pt => way([[-420, 40], [-120, -130], [210, -40], [520, -210]], q);
  under(c: Ctx) {
    const { t } = this;
    for (let i = 0; i < 240; i++) {
      const z = 0.3 + seed(i, 3) * 1.3;
      star(c, i, -480 + seed(i) * 960 - t * 3 * z, -290 + seed(i, 2) * 580 + t * 1.6 * z, 0.6 + z * 1.1, 0.4 + 0.45 * Math.sin(t * 1.3 + i));
    }
    glow(c, 0, -20, 330, TOON.dawn[0], 0.7);
  }
  over(c: Ctx) {
    const { t } = this;
    // 행성이가 별빛 꼬리를 그으며 지나간 자리에 제목이 써집니다.
    const q = (t - 0.7) / 2.9;
    const words = silk(t, 1.5, 3.3);
    const off = 1 - silk(t, 5.1, 5.9);
    c.save();
    c.globalAlpha = off;
    write(c, '헤맨 만큼 내 땅', 0, 44, 62, words, PAPER, 330);
    c.restore();
    if (q > 0 && q < 1.35) {
      tail(c, (b) => this.go(Math.max(0, q - b * 0.26)), 34, 15, LAMP, 0.6);
      const [x, y] = this.go(Math.min(1, q));
      planet(c, 'fly-body', x, y, 124, { deg: -14 + wave(t, 1.6) * 4 });
    }
    // 뒤에 남은 물음표 하나. 이 쪽지가 다음 장면의 물감이 됩니다.
    const k = pop(t, 2.2, 0.9);
    const pull = silk(t, 4.7, 6.6);
    const [mx, my] = [0, lerp(-66, 0, pull)];
    glow(c, mx, my, 120 * k, LAMP, 0.7 * k);
    mark(c, mx, my + wave(t, 3.2) * 3, k * lerp(1.7, 2.6, pull), wave(t, 4.4) * 7 + 360 * silk(t, 2.2, 3.4));
    sparks(c, mx, my, (t - 2.5) / 0.9, 10, 90, 1.7);
  }
  protected paint() {}
}

// ── 1. 물감 한 방울 ──
const DROP: Pt = [300, -262];
const LET = 5.2; // 방울이 떨어지기 시작하는 때
class Drop extends Take {
  me = this.add(OUTFIT.puzzle, 176, 1.12, { ...SIT, head: 13, up: 0, smile: -0.2 });
  constructor() {
    super();
    this.me.type = 0.8;
    this.me.lap = (p) => laptop(p, { ...this.me.rest, glow: 0.8 });
    this.play(this.studies());
  }
  private get hit() {
    return this.t - LET - 0.6;
  }
  private *studies(): Script {
    const { me } = this;
    yield 3.1;
    me.type = 0.3;
    me.to({ head: 17, tilt: 9 }, 0.9); // 한숨처럼 고개를 떨굽니다
    yield 1.1;
    me.type = 0;
    yield 1.65;
    me.to({ up: 1, gx: 1, gy: -0.1, head: -5, brow: 0.9, tilt: 1, smile: 0 }, 0.4);
    yield 1.1;
    me.to({ gy: -0.9, head: -18, smile: 0.9, brow: 0, tilt: -1 }, 1.2);
  }
  under(c: Ctx) {
    const [[x0, y0], [x1, y1]] = [at(560, 96), at(1330, 630)];
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, TOON.dawn[0]);
    g.addColorStop(1, TOON.dawn[1]);
    c.fillStyle = g;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    glow(c, 330, -218, 110, LAMP, 0.8);
    c.save();
    c.beginPath();
    c.rect(164, -420, 284, 300); // 커튼 사이
    c.clip();
    for (let i = 0; i < 4; i++) cloud(c, 190 + ((i * 97 + this.t * (4 + i)) % 330), -330 + (i % 3) * 34, 11 + i * 2, mix(TOON.dawn[1], PAPER, 0.6), 0.55, i);
    const peek = silk(this.t, 1.6, 2.8) * (1 - silk(this.t, 6.2, 6.9));
    if (peek > 0) planet(c, 'sitting', lerp(500, 436, peek), -236 + wave(this.t, 2.6) * 3, 104, { deg: lerp(20, -14, peek) + wave(this.t, 3.4) * 3 });
    const q = (this.hit - 1.6) / 4;
    if (q > 0 && q < 1.4) {
      const go = (n: number) => way([[90, -250], [230, -330], [360, -286], [540, -350]], n);
      tail(c, (b) => go(Math.max(0, q - b * 0.24)), 30, 13, PAPER, 0.7);
      planet(c, 'fly-body', ...go(Math.min(1, q)), 112, { deg: -8 + Math.sin(q * 5) * 9 });
    }
    c.restore();
  }
  over(c: Ctx) {
    // 물감이 번진 자리만 빼고 세상의 색을 걷어 냅니다. 번지는 가장자리는 물처럼 일렁입니다.
    const s = this.hit;
    const [cx, cy] = [DROP[0], -8];
    const edge = (k: number) => {
      for (let i = 0; i <= 90; i++) {
        const n = (i / 90) * Math.PI * 2;
        const r = k * (1 + 0.08 * Math.sin(n * 5 + this.t * 0.5) + 0.045 * Math.sin(n * 11 - this.t * 0.8) + 0.02 * Math.sin(n * 23 + 1));
        c[i ? 'lineTo' : 'moveTo'](cx - Math.cos(n) * r, cy + Math.sin(n) * r * 0.86);
      }
    };
    const r = s < 0 ? 0 : 720 * silk(s, 0, 2.6);
    if (r < 700) {
      c.save();
      c.globalCompositeOperation = 'saturation';
      c.fillStyle = TOON.grey[0];
      for (const [q, a] of [[1, 0.5], [0.94, 0.7], [0.87, 0.96]]) {
        c.globalAlpha = a;
        c.beginPath();
        c.rect(-1200, -1200, 3000, 2400);
        if (r) edge(r * q);
        c.fill('evenodd');
      }
      c.restore();
      if (r) {
        c.save();
        c.beginPath();
        edge(r);
        edge(r * 0.9);
        c.fillStyle = alpha(LAMP, 0.55 * (1 - span(s, 1.2, 2.4)));
        c.fill('evenodd');
        c.restore();
      }
    }
    // 유튜브와 넷플릭스를 지운 자리
    for (const i of [0, 1]) {
      const q = silk(this.t, 2 + i * 0.6, 3.5 + i * 0.6);
      const k = pop(this.t, 1 + i * 0.25, 0.5);
      if (q >= 1 || !k) continue;
      c.save();
      c.globalAlpha = 1 - q;
      c.translate(96 - i * 46 + Math.sin(q * 5) * 9, -170 - q * 90 + wave(this.t, 2.4, i * 0.4) * 2.4);
      c.rotate((i - 0.5) * q * 2);
      c.scale(k * (1 - q * 0.4) * 1.25, k * (1 - q * 0.4) * 1.25);
      rough(c, [[-15, -13], [-12, -16], [12, -16], [15, -13], [15, 13], [12, 16], [-12, 16], [-15, 13]], i ? TOON.grey[1] : TOON.grey[0], 1.8);
      if (i) pen(c, 'N', 0, 1, 25);
      else rough(c, [[-5, -7], [8, 0], [-5, 7]], PAPER, 0);
      c.restore();
    }
    const fall = clamp((this.t - LET) / 0.6);
    if (fall < 1) {
      const swell = silk(this.t, 0, LET); // 떨어지기 직전까지 조금씩 무거워집니다
      const [x, y] = [DROP[0], lerp(DROP[1] + wave(this.t, 2.6) * 2.4 + swell * 7, -12, fall ** 2.2)];
      const k = 1 + 0.12 * swell;
      glow(c, x, y, 66, LAMP, 0.6);
      c.save();
      c.translate(x, y);
      c.scale(k * (1 - fall * 0.2), k * (1 + fall * 0.4 + 0.06 * wave(this.t, 1.3)));
      const pts: Pt[] = Array.from({ length: 34 }, (_, i) => {
        const a = (i / 34) * Math.PI * 2;
        return [Math.sin(a) * 11.5 * (1 - 0.5 * Math.max(0, Math.cos(a)) ** 1.6), 6 - Math.cos(a) * (Math.cos(a) > 0 ? 24 : 12)];
      });
      rough(c, pts, LAMP, 1.7);
      c.fillStyle = alpha(PAPER, 0.85);
      c.beginPath();
      c.ellipse(-4, 8, 2, 4.4, 0.4, 0, 7);
      c.fill();
      c.restore();
    }
    if (s > 0 && s < 1.3)
      for (let i = 0; i < 22; i++) {
        const q = s / (0.55 + seed(i, 4) * 0.7);
        if (q > 1) continue;
        c.fillStyle = LAMP;
        c.beginPath();
        c.arc(cx + (i - 10.5) * 11 * q, cy - Math.sin(q * Math.PI) * (20 + seed(i, 5) * 74), (2 + seed(i, 6) * 4) * (1 - q * 0.6), 0, 7);
        c.fill();
      }
    if (s > 0) {
      c.fillStyle = alpha(LAMP, 0.9 * (1 - span(s, 2.4, 4)));
      c.beginPath();
      c.ellipse(cx, cy + 4, 44 * ease(s / 0.6), 7.5 * ease(s / 0.6), 0, 0, 7);
      c.fill();
    }
  }
  protected paint(p: Painter) {
    this.me.draw(p);
  }
}

// ── 2. 잘하는 척 ──
class BigShadow extends Take {
  me = this.add(OUTFIT.leader, 188, 1.06, { ...STAND, up: 1, gx: 1, head: 2 });
  private lampAt = keys([0, 90], [3.2, 128], [4.8, 126], [8.4, 14]);
  constructor() {
    super();
    this.play(this.acts());
  }
  get lamp() {
    return this.lampAt(this.t);
  }
  /** 그림자가 부푼 정도 */
  private get big() {
    return clamp((this.lamp - 14) / 114);
  }
  private *acts(): Script {
    const { me } = this;
    yield 1.2;
    me.hand = me.farHand = 'hand-fist';
    me.to({ mx: 22, my: -92, ma: 150, mk: -1, nx: 6, ny: -92, na: 150, head: -10, tilt: -5, smile: 0.9, gy: -0.5 }, 1); // 허리에 손을 얹고 으쓱합니다
    yield 2;
    for (let i = 0; i < 2; i++) {
      me.to({ head: -14, tall: 73 }, 0.45);
      yield 0.5;
      me.to({ head: -9, tall: 71 }, 0.45);
      yield 0.5;
    }
    me.to({ head: -2, gy: 0, smile: 0.3, brow: 0.5 }, 0.8);
    yield 1;
    me.hand = me.farHand = 'hand-type';
    me.to({ ...STAND, up: 1, gx: 1, head: 9, tilt: 6, smile: -0.4, brow: 0.3, neck: 3 }, 1.6); // 불빛이 물러나며 어깨가 내려앉습니다
    yield 2.3;
    me.to({ up: 1, gy: 0, head: 0, neck: 0, tilt: 2, brow: 0, smile: 0 }, 0.9);
    yield 0.7;
    me.hand = 'hand-open';
    me.to({ mx: 52, my: -116, ma: -70, smile: 0.6 }, 1); // 제 크기가 된 그림자와 손을 맞댑니다
  }
  light(c: Ctx) {
    const { lamp, big: n } = this;
    c.save();
    const g = c.createLinearGradient(lamp, 0, 560, 0);
    g.addColorStop(0, alpha(LAMP, 0.5));
    g.addColorStop(1, alpha(LAMP, 0.1));
    c.fillStyle = g;
    for (const d of [0, 14]) {
      c.globalAlpha = d ? 0.5 : 1;
      c.beginPath();
      c.moveTo(lamp + 14, -100);
      c.lineTo(640, -470 + (1 - n) * 150 - d);
      c.lineTo(640, 40 + d);
      c.lineTo(lamp + 14, -74);
      c.fill();
    }
    c.restore();
    glow(c, 380, -150, 260, LAMP, 0.9);
    // 불빛을 타고 흘러가 그림자를 부풀리는, 내가 쓰지 않은 코드들
    c.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const q = (this.t * (0.2 + seed(i, 41) * 0.12) + seed(i, 42)) % 1;
      const a = during(q, 0.04, 0.96, 0.18) * silk(this.t, 0.6, 1.8) * silk(n, 0.25, 0.75);
      if (a < 0.02) continue;
      const side = seed(i, 43) * 2 - 1;
      const x = lerp(lamp + 30, 400, q);
      const y = lerp(-88, -168 + side * 150, q ** 1.1);
      const wide = (8 + seed(i, 44) * 26) * (0.4 + q);
      c.lineWidth = 1.4 + q * 2.6;
      c.strokeStyle = alpha([PAPER, TOON.fair[1], TOON.town[1]][i % 3], a * 0.75);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + wide, y + side * wide * 0.3);
      if (i % 2) (c.moveTo(x + wide * 1.3, y + side * wide * 0.39), c.lineTo(x + wide * 1.8, y + side * wide * 0.54));
      c.stroke();
    }
    glow(c, lamp + 12, -88, 60, LAMP, 0.9);
  }
  over(c: Ctx) {
    const { t, lamp } = this;
    // 조명을 뒤에서 살살 끌고 가는 행성이
    const pull = during(t, 4.4, 9.4, 0.7);
    const come = silk(t, 3.4, 4.8);
    const x = lerp(-140, lamp - 60, come);
    if (come > 0) {
      planet(c, 'sitting', x, -104 + wave(t, 1.7) * 3 * (1 + pull), 88, { flip: -1, deg: -10 * pull + wave(t, 2.2) * 3, tall: 1 - 0.05 * pull * (1 + wave(t, 0.8)) });
    }
    const [mx, my] = mouth(this.me);
    const k = pop(t, 10.2, 0.7);
    glow(c, mx + 6, my - 82, 60 * k, LAMP, 0.7 * k);
    mark(c, mx + 6, my - 82 + wave(t, 2.6) * 3, k, wave(t, 3) * 8);
  }
  protected paint(p: Painter) {
    const { t, big: n, me } = this;
    // 벽에 비친 그림자. 몸짓이 나와 똑같이 움직이고, 불빛이 가까울수록 망토를 두른 거인이 됩니다.
    const k = lerp(1.03, 1.86, n) * (1 + wave(t, 3.4) * 0.004);
    p.wash = [0.05, 0.04, 0.08]; // 겹친 자리가 비쳐 보이지 않게 속까지 까맣게
    p.group(lerp(322, 408, n), 4, 0, k, k, () => {
      if (n > 0.02) {
        const flap = (s: number) => (Math.sin(t * 2.6 - s * 4) * 9 + Math.sin(t * 4.1 - s * 6) * 4) * s * n;
        const pts = Array.from({ length: 16 }, (_, i): Pt => [-7 - 26 * (i / 15) ** 1.4 * n + flap(i / 15), -136 + (i / 15) * lerp(20, 128, n)]);
        p.ribbon('edge', pts, (s) => lerp(8, 24, s ** 0.8) * lerp(0.4, 1.25, n) * (1 - 0.3 * (1 - s)));
      }
      p.group(-me.x, 0, 0, 1, 1, () => me.draw(p));
    });
    p.wash = [1, 1, 1];
    me.draw(p);
    p.group(this.lamp, 0, 0, 1, 1, () => {
      for (const s of [-16, 0, 16]) line(p, [[0, -62], [s, -2]], 2.2);
      p.group(0, -86, -8, 1, 1, () => {
        solid(p, [[-20, -15], [10, -20], [10, 20], [-20, 15]], [0.36, 0.35, 0.4], 1.7);
        solid(p, oval(12, 0, 6, 20), [1.25, 1.05, 0.62], 1.4);
        line(p, [[-20, 0], [-29, 5]], 2);
        for (const y of [-7, 0, 7]) line(p, [[-15, y], [-3, y]], 1, 0.6);
      });
    });
  }
}

// ── 3. 커다란 바위 ──
type Chunk = { pts: Pt[]; mid: Pt; x: number; y: number; r: number; k: number; vx: number; vy: number };
/** 볼록한 조각을 직선(점과 각도)으로 자릅니다. */
const slice = (pts: Pt[], [px, py]: Pt, deg: number, side: 1 | -1): Pt[] => {
  const [nx, ny] = [Math.cos(deg / 57.3) * side, Math.sin(deg / 57.3) * side];
  const d = pts.map(([x, y]) => (x - px) * nx + (y - py) * ny);
  return pts.flatMap((q, i) => {
    const j = (i + 1) % pts.length;
    const cut: Pt[] = d[i] >= 0 !== d[j] >= 0 ? [[lerp(q[0], pts[j][0], d[i] / (d[i] - d[j])), lerp(q[1], pts[j][1], d[i] / (d[i] - d[j]))]] : [];
    return d[i] >= 0 ? [q, ...cut] : cut;
  });
};
const middle = (pts: Pt[]): Pt => [pts.reduce((n, q) => n + q[0], 0) / pts.length, pts.reduce((n, q) => n + q[1], 0) / pts.length];
const ROCK: Pt[] = [[222, 0], [206, -38], [204, -92], [222, -150], [252, -206], [288, -240], [336, -254], [386, -240], [424, -204], [448, -148], [458, -84], [452, -30], [440, 0]];
const GAPS = 44;
const HITS = [4.1, 5.5, 6.7];
class Boulder extends Take {
  me = this.add(OUTFIT.learner, 92, 1.06, { ...STAND, up: 1, gx: 1, gy: -1, head: -20, brow: 0.8 });
  private all: Chunk[] = [this.chunk(ROCK)];
  private level = 0;
  constructor() {
    super();
    this.play(this.goes());
  }
  private chunk(pts: Pt[], from?: Chunk): Chunk {
    const mid = middle(pts);
    return { pts: pts.map(([x, y]) => [x - mid[0], y - mid[1]]), mid, x: from ? from.x + mid[0] - from.mid[0] : mid[0], y: from ? from.y + mid[1] - from.mid[1] : mid[1], r: 0, k: 1, vx: 0, vy: 0 };
  }
  private crack() {
    this.level++;
    this.jolt = 5;
    this.kick = 0.1;
    this.all = this.all.flatMap((q, i) => {
      const whole = q.pts.map(([x, y]): Pt => [x + q.mid[0], y + q.mid[1]]);
      const deg = [8, 84, 38][this.level - 1] + (i % 2 ? 14 : -10);
      return ([-1, 1] as const).map((s) => {
        const made = this.chunk(slice(whole, q.mid, deg, s), q);
        const [dx, dy] = [made.mid[0] - q.mid[0], made.mid[1] - q.mid[1]];
        return Object.assign(made, { vx: dx * 2.6, vy: dy * 1.6 - 60 });
      });
    });
    if (this.level === 3) this.all.sort((a, b) => a.x - b.x);
  }
  private *goes(): Script {
    const { me } = this;
    yield 1;
    me.to({ ax: STAND.ax! - 8, tilt: -4, head: -24 }, 0.6); // 올려다보다 주춤합니다
    yield 1.6;
    me.to({ ...STAND, up: 1, gx: 1, gy: -0.6, head: -10, brow: 0.2 }, 0.6);
    for (const [i, at] of HITS.entries()) {
      while (this.t < at) yield 0.01;
      this.crack();
      me.to({ hy: STAND.hy! + 5, brow: 1, wow: 0.6 - i * 0.2, head: -6, neck: 4 }, 0.12);
      yield 0.16;
      me.to({ hy: STAND.hy, wow: 0, neck: 0, brow: 0.2, head: [-12, -5, 4][i], gy: [-0.6, -0.1, 0.5][i], smile: [0, 0.4, 0.9][i] }, 0.6);
    }
    while (this.t < 8.1) yield 0.01;
    me.to({ ...STAND, up: 1, gx: 1, gy: 0.3, head: 2, smile: 0.8 }, 0.4);
    me.pace = 88;
  }
  protected tick(dt: number) {
    this.jolt *= Math.exp(-dt * 7);
    this.kick *= Math.exp(-dt * 5);
    const settled = this.level === 3 && this.t > HITS[2] + 0.5;
    this.all.forEach((q, i) => {
      const low = Math.max(...q.pts.map(([x, y]) => x * Math.sin(q.r) + y * Math.cos(q.r))) * q.k;
      if (settled) {
        // 다 쪼갠 조각은 길 위에 한 줄로 놓여 디딤돌이 됩니다.
        const f = 1 - Math.exp(-dt * lerp(5, 9, seed(i)));
        q.x += (172 + i * GAPS - q.x) * f;
        q.k += (0.52 - q.k) * f;
        q.r += ((i % 2 ? 0.1 : -0.12) - q.r) * f;
        q.y += (5 - low - q.y) * f;
        return;
      }
      if (!this.level) return;
      q.vy += 620 * dt;
      [q.x, q.y] = [q.x + q.vx * dt, q.y + q.vy * dt];
      q.r += q.vx * dt * 0.004;
      if (q.y + low > 0) [q.y, q.vy, q.vx] = [-low, -q.vy * 0.24, q.vx * Math.exp(-dt * 12)];
      q.vx *= Math.exp(-dt * 1.6);
    });
    const { me } = this;
    const n = (me.x - 150) / GAPS;
    const want = me.pace && n > -0.4 && n < 7.8 ? 14 + Math.abs(Math.sin(n * Math.PI)) * 15 : 0;
    me.hop += (want - me.hop) * (1 - Math.exp(-dt * 26));
  }
  over(c: Ctx) {
    const { t } = this;
    HITS.forEach((h, i) => {
      const s = t - h;
      const y = [-150, -84, -54][i];
      chips(c, 330 - i * 18, y, s, 13, mix(TOON.grey[1], PAPER, 0.3), 92);
      sparks(c, 330 - i * 18, y, s / 0.7, 9, 96, 1.7);
      if (s > 0 && s < 1) for (let j = 0; j < 9; j++) cloud(c, 330 + (j - 4) * 34 * (0.7 + s) + seed(j, i) * 16, -4 - ease(s) * 52 * seed(j, i + 6) ** 2, (9 + seed(j, i + 3) * 15) * (1 - s), mix(TOON.green[1], PAPER, 0.6), 0.85 * (1 - s), j);
    });
    // 행성이가 막대로 톡톡 짚어 가며 쪼갭니다.
    const aim = [[204, -196], [214, -146], [188, -110]];
    const step = silk(t, 4.6, 5.2) + silk(t, 5.9, 6.5);
    const base = way(aim as Pt[], step / 2);
    const swing = HITS.reduce((n, h) => n + (t < h ? silk(t, h - 0.45, h - 0.12) * (1 - silk(t, h - 0.12, h)) * -34 : 30 * Math.exp(-(t - h) * 6) * (t - h < 1 ? 1 : 0)), 0);
    const come = silk(t, 1.5, 2.9);
    const away = silk(t, 7.5, 9.4);
    const [x, y] = [lerp(lerp(-80, base[0], come), 566, away), lerp(lerp(-330, base[1], come), -214, away)];
    planet(c, 'pointer', x, y + wave(t, 2.4) * 3, 104, { flip: -1, deg: swing + wave(t, 2.8) * 3 });
    // 밟은 돌마다 불이 켜집니다.
    this.all.forEach((q, i) => {
      if (this.level < 3 || this.me.x < 160 + i * GAPS) return;
      sparks(c, q.x, q.y - 14, (this.me.x - 160 - i * GAPS) / 60, 6, 30, 1);
    });
  }
  protected paint(p: Painter) {
    const { me, level } = this;
    const stone = (q: Chunk, i: number) =>
      p.group(q.x, q.y, (q.r * 180) / Math.PI, q.k, q.k, () => {
        const on = level === 3 ? span(me.x, 150 + i * GAPS, 172 + i * GAPS) : 0;
        const tone = 0.6 + seed(i, 4) * 0.1;
        const tint: Tint = [lerp(tone, 0.95, on), lerp(tone * 1.02, 0.8, on), lerp(tone * 1.08, 0.5, on)];
        solid(p, q.pts, tint, level === 3 ? 2.6 : 2);
        const far = Math.max(...q.pts.map((v) => Math.hypot(...v)));
        // 빛을 받은 왼쪽 위 면과, 그늘진 오른쪽 아래의 결
        p.flat(q.pts.map(([x, y]): Pt => [x * 0.78 - far * 0.07, y * 0.78 - far * 0.08]), [tint[0] * 1.13, tint[1] * 1.12, tint[2] * 1.1], 0.55);
        p.flat(q.pts.map(([x, y]): Pt => [x * 0.44 - far * 0.13, y * 0.44 - far * 0.17]), [tint[0] * 1.24, tint[1] * 1.22, tint[2] * 1.18], 0.5);
        const n = Math.round(far / 7);
        for (let j = 0; j < n; j++) {
          const a = lerp(-0.5, 1.7, seed(j, i + 3));
          const r = far * (0.4 + seed(j, i + 5) * 0.3);
          const [x, y] = [Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86];
          line(p, [[x, y], [x - far * 0.05, y + far * 0.08], [x - far * 0.08, y + far * 0.17]], 0.9, 0.42);
        }
        for (let j = 0; j < 7 - level; j++) {
          const [x, y] = [(seed(j, i + 13) - 0.6) * far * 0.9, (seed(j, i + 15) - 0.6) * far * 0.9];
          line(p, [[x, y], [x + far * 0.08, y - far * 0.05], [x + far * 0.13, y - far * 0.03]], 1, 0.5);
        }
      });
    this.all.forEach(stone);
    me.draw(p);
    HITS.forEach((h, i) => burst(p, 330 - i * 18, [-150, -84, -54][i], (this.t - h) / 0.45, 10, 46, LIGHT));
  }
}

// ── 4. 삼킨 질문, 7. 꺼낸 질문 ──
/** 화이트보드 위의 자리 */
const SLOT: Pt[] = [[268, -306], [388, -286], [320, -222]];
const UPS = [1.7, 5, 8]; // 삼킨 질문이 올라오는 때
const OUTS = [4.4, 6.7, 9]; // 꺼낸 질문이 입을 떠나는 때
class Talk extends Take {
  private pals = [this.add(friend('head-curl', 'lav', { legs: 'slacks' }), 414, 1.06, { ...STAND, up: 1, gx: 1 }, -1), this.add(friend('head-short', 'sage', { legs: 'slacks', neck: 'hoodie' }), 486, 1.1, { ...STAND, up: 1, gx: 1 }, -1)];
  me: Person;
  private chat = true;
  /** free 이면 삼키지 않고 꺼냅니다. */
  constructor(private free: boolean) {
    super();
    this.me = this.add(free ? OUTFIT.now : OUTFIT.beside, 128, 1.14, { ...STAND, up: 1, gx: 1, gy: -0.4, head: -3 });
    this.play(free ? this.asks() : this.swallows(), this.chats());
  }
  private get tip(): Pt {
    const [x, y] = mouth(this.me);
    return [x + 40, y - 24];
  }
  private *swallows(): Script {
    const { me } = this;
    for (const [i, up] of UPS.entries()) {
      while (this.t < up) yield 0.01;
      me.hand = 'hand-open';
      me.to({ mx: 40, my: -108, ma: -60, wow: 0.35, brow: 0.7, head: -4, tilt: 4 }, 0.4);
      yield 0.75;
      me.to({ wow: 0.9, mx: 48, my: -124, tilt: 7 }, 0.25);
      this.chat = false;
      for (const o of this.pals) o.to({ ...STAND, up: 1, head: 1, gx: 1, gy: 0, brow: 0.6 }, 0.3); // 모두 이쪽을 봅니다
      yield 0.75;
      me.hand = 'hand-type';
      me.to({ ...STAND, up: 1, gx: 1, wow: 0, brow: -0.2, head: 9, neck: 6, smile: 0 }, 0.32);
      yield 0.62;
      this.chat = true;
      for (let j = 0; j < (i < 2 ? 2 : 0); j++) {
        me.to({ head: 14, neck: 0, smile: 0.8 }, 0.24); // 원래 알고 있었다는 듯 끄덕끄덕
        yield 0.26;
        me.to({ head: -2 }, 0.24);
        yield 0.26;
      }
      if (i < 2) me.to({ smile: 0.1, head: 4 }, 0.6);
    }
    // 돌아서서 몰래 찾아봅니다.
    yield 0.3;
    me.face = -1;
    me.hold = (p) => (solid(p, box(2, -19, 14, 24), [0.24, 0.26, 0.32], 1.2), solid(p, box(4, -16, 10, 18), [0.9, 1.15, 1.3], 0.5));
    me.to({ ...STAND, mx: 30, my: -96, ma: -62, head: 19, up: 0, smile: -0.1, tilt: 7, brow: 0.2 }, 0.6);
    yield 2.1;
    me.to({ up: 1, gx: 1, head: 6 }, 0.5);
  }
  private *asks(): Script {
    const { me } = this;
    yield 1;
    me.hand = 'hand-open';
    me.to({ mx: 44, my: -120, ma: -70, smile: 0.8, head: -6, tilt: 4 }, 0.5);
    this.chat = false;
    yield 0.5;
    for (const o of this.pals) o.to({ ...STAND, up: 1, gx: 1, gy: 0, head: 0, smile: 0.7, brow: 0.3 }, 0.4);
    yield 1.9;
    for (const [i, out] of OUTS.entries()) {
      while (this.t < out - 0.8) yield 0.01;
      me.to({ head: 8, mx: 24, my: -96, ma: -60, smile: 0.2, brow: 0.3 }, 0.4); // 배 속의 질문을 끌어올립니다
      yield 0.5;
      me.to({ wow: 1, brow: 0.7, head: -10, mx: 58, my: -128, ma: -50, tilt: 8 }, 0.24);
      yield 0.45;
      me.to({ wow: 0, smile: 1, brow: 0, tilt: 3, head: -6 }, 0.5);
      const pal = this.pals[i % 2];
      pal.hand = 'hand-open';
      pal.to({ mx: 60, my: -142, ma: -60, smile: 1, head: -9, gy: -0.6 }, 0.45);
      this.pals[1 - (i % 2)].to({ ...STAND, up: 1, gx: 1, head: 9, smile: 0.8 }, 0.45);
    }
    while (this.t < 10.7) yield 0.01;
    for (const [i, o] of [me, ...this.pals].entries()) {
      o.hand = o.farHand = 'hand-open';
      o.to({ mx: 42, my: -136, ma: -70, nx: i ? 14 : 48, ny: i ? -76 : -128, na: -60, smile: 1, head: -11, gy: -0.8, hy: STAND.hy! - 4 }, 0.4, 0.3);
      yield 0.09;
    }
    yield 1.4;
    for (const o of [me, ...this.pals]) o.to({ ...STAND, up: 1, gx: 1, gy: -0.6, smile: 0.9, head: -5 }, 0.9);
  }
  private *chats(): Script {
    for (let i = 0; ; i++) {
      const [a, b] = this.pals;
      if (this.chat) {
        const one = i % 2 ? a : b;
        one.hand = 'hand-open';
        one.to({ mx: 44 + (i % 3) * 8, my: -112 - (i % 3) * 8, ma: -50, head: -4 + (i % 3) * 4, gy: -0.3, brow: 0, smile: 0.4 }, 0.5);
        (one === a ? b : a).to({ ...STAND, up: 1, gx: 1, head: 6, smile: 0.4 }, 0.6);
      }
      yield 0.85;
    }
  }
  light(c: Ctx) {
    const { t } = this;
    c.fillStyle = alpha(BLACK, 0.24);
    c.fillRect(210, -356, 246, 190);
    rough(c, [[206, -362], [326, -365], [446, -366], [449, -178], [326, -175], [204, -175]], mix(PAPER, '#ffffff', 0.35), 3);
    rough(c, [[216, -173], [438, -176], [437, -168], [217, -166]], TOON.town[0], 1.4);
    for (const [i, color] of [TOON.fair[1], TOON.town[1], BLACK].entries()) rough(c, [[232 + i * 30, -179], [254 + i * 30, -180], [254 + i * 30, -174], [232 + i * 30, -173]], color, 1);
    c.lineCap = c.lineJoin = 'round';
    const go = (pts: Pt[], n: number, color: string, w = 3.6) => {
      if (n <= 0) return;
      const far = silk(n) * (pts.length - 1);
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      pts.forEach(([x, y], i) => {
        if (i <= far) c.lineTo(x, y);
        else if (i - 1 < far) c.lineTo(lerp(pts[i - 1][0], x, far - i + 1), lerp(pts[i - 1][1], y, far - i + 1));
      });
      c.stroke();
    };
    if (!this.free) {
      // 둘은 쉬지 않고 무언가를 그려 갑니다. 나만 따라가지 못합니다.
      const n = t + 1.3;
      [[228, -344, 58, 34], [360, -350, 62, 36], [290, -276, 66, 36], [374, -238, 54, 34], [226, -232, 50, 32]].forEach(([x, y, w, h], i) => {
        go([[x, y], [x + w, y - 1], [x + w, y + h], [x, y + h], [x, y]], (n - i * 1.8) / 1.2, alpha(BLACK, 0.72));
        go([[x + 9, y + 12], [x + w - 12, y + 11]], (n - 0.9 - i * 1.8) / 0.5, alpha(TOON.town[1], 0.8), 2.6);
        go([[x + 9, y + 21], [x + w - 22, y + 21]], (n - 1.2 - i * 1.8) / 0.5, alpha(TOON.town[1], 0.8), 2.6);
      });
      ([[[290, -326], [354, -330]], [[388, -312], [350, -280]], [[356, -254], [380, -236]], [[290, -256], [262, -236]]] as Pt[][]).forEach((l, i) => go(l, (n - 1.6 - i * 1.8) / 0.5, alpha(TOON.fair[1], 0.9)));
      return;
    }
    for (const [i, [a, b]] of [[0, 1], [1, 2], [2, 0]].entries()) {
      const since = OUTS[Math.max(a, b)] + 1;
      const m: Pt = [(SLOT[a][0] + SLOT[b][0]) / 2 + [0, 26, -28][i], (SLOT[a][1] + SLOT[b][1]) / 2 + [-20, 12, 8][i]];
      go(Array.from({ length: 25 }, (_, j): Pt => { const q = j / 24; return [(1 - q) ** 2 * SLOT[a][0] + 2 * q * (1 - q) * m[0] + q * q * SLOT[b][0], (1 - q) ** 2 * SLOT[a][1] + 2 * q * (1 - q) * m[1] + q * q * SLOT[b][1]]; }), (t - since - i * 0.16) / 0.8, TOON.fair[1], 5);
    }
    OUTS.forEach((o, i) => {
      const side = i === 1 ? -1 : 1;
      for (let j = 0; j < 2; j++) go([[SLOT[i][0] + 28 * side, SLOT[i][1] - 5 + j * 12], [SLOT[i][0] + (58 - j * 12) * side, SLOT[i][1] - 6 + j * 12]], (t - o - 1.4 - j * 0.3) / 0.4, alpha(BLACK, 0.65), 3.2);
    });
    // 세 질문에서 가지가 뻗어 화이트보드 밖까지 별자리처럼 번집니다.
    const net = t - 11.5;
    if (net > 0)
      for (let i = 0; i < 40; i++) {
        const a = seed(i, 71) * 6.283;
        const root = SLOT[i % 3];
        const d = 46 + seed(i, 72) * 250;
        const to: Pt = [326 + Math.cos(a) * d * 1.3, -272 + Math.sin(a) * d];
        const from = i % 5 < 2 || !i ? root : ([326 + Math.cos(seed(i - 1, 71) * 6.283) * (46 + seed(i - 1, 72) * 250) * 1.3, -272 + Math.sin(seed(i - 1, 71) * 6.283) * (46 + seed(i - 1, 72) * 250)] as Pt);
        const late = net * 1.1 - d / 300;
        const q = silk(late, 0, 0.7);
        if (q <= 0) continue;
        c.strokeStyle = alpha(TOON.fair[1], 0.8);
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(...from);
        c.lineTo(lerp(from[0], to[0], q), lerp(from[1], to[1], q));
        c.stroke();
        const k = pop(late, 0.55, 0.5);
        rough(c, oval(to[0], to[1], 9 * k, 9 * k, 12), [LAMP, PAPER, TOON.town[1], TOON.green[1]][i % 4], 1.6);
      }
    const s = pop(t, 10.8, 0.8);
    glow(c, 326, -272, 74 * s, LAMP, 0.8 * s);
    bit(c, 'star-1', 326, -272, 2.6 * s, t * 16);
  }
  over(c: Ctx) {
    const { me, t, free } = this;
    const [bx, by] = belly(me);
    const [mx, my] = mouth(me);
    const [tx, ty] = this.tip;
    const spot = (i: number): Pt => [bx + [-8, 9, 0][i], by + [5, 2, -15][i] + wave(t, 2.6, i * 0.3) * 1.6];
    const full = free ? OUTS.filter((o) => t < o - 0.35).length : UPS.filter((u) => t > u + 2.2).length;
    if (!free) {
      // 둘이 주고받는 모르는 말들이 종이 띠가 되어 머리 위로 휙휙 지나갑니다.
      for (let i = 0; i < 22; i++) {
        const s = (t - 0.7 - i * 0.44) / 2.5;
        if (s <= 0 || s >= 1) continue;
        const lane = seed(i, 51);
        const path: Pt[] = [[420, -196], [330, -250 - lane * 60], [190, -262 - lane * 50], [40, -210 - lane * 110], [-140, -170 - lane * 150]];
        const [x, y] = way(path, s);
        const [x2, y2] = way(path, Math.min(1, s + 0.02));
        const k = 0.5 + s * 0.75;
        c.save();
        c.globalAlpha = during(s, 0, 1, 0.16) * 0.94;
        c.translate(x, y);
        c.rotate(Math.atan2(y2 - y, x2 - x) + Math.PI + Math.sin(t * 3 + i) * 0.06);
        c.scale(k, k);
        const w = 26 + seed(i, 52) * 34;
        const bend = Math.sin(t * 5 + i) * 3;
        rough(c, [[-w, -8 + bend], [0, -9], [w, -8 - bend], [w + 1, 8 - bend], [0, 8], [-w, 8 + bend]], i % 4 ? PAPER : mix(TOON.fair[1], PAPER, 0.4), 1.6);
        c.strokeStyle = alpha(BLACK, 0.7);
        c.lineWidth = 2.6;
        c.beginPath();
        for (let j = 0; j <= 20; j++) if (seed(j, i + 60) > 0.14) c.lineTo(-w + 8 + (j / 20) * (w * 2 - 16), Math.sin(j * 1.9 + i) * 2 + bend * (j / 10 - 1) * -0.8);
        c.stroke();
        c.restore();
      }
    }
    glow(c, bx, by, 40 + full * 16 + wave(t, 1.6) * 4, LAMP, full ? 0.5 + full * 0.14 : 0);
    if (!free)
      UPS.forEach((u, i) => {
        const s = t - u;
        if (s < 0) return;
        const tremble = clamp((s - 0.7) / 0.7) * (s < 1.5 ? 1 : 0);
        const back = silk(s, 1.5, 1.85);
        const down = silk(s, 1.85, 2.4);
        const out = silk(s, 0, 0.55);
        const a: Pt = [lerp(mx, tx, out) + Math.sin(t * 46) * 2 * tremble, lerp(my, ty, out) + wave(t, 1.8) * 2 - tremble * 4];
        const [x, y] = down ? [lerp(mx - 6, spot(i)[0], down), lerp(my, spot(i)[1], down)] : [lerp(a[0], mx, back), lerp(a[1], my, back)];
        mark(c, x, y, down ? lerp(0.32, 0.55, down) : lerp(1.02 * pop(s, 0, 0.55) + 0.5 * tremble, 0.32, back), wave(t, 2.4, i * 0.3) * 8 + 240 * back - 240 * silk(s, 1.5, 2.4), 1);
        if (s > 1.75) pen(c, '꿀꺽', mx - 92, my - 50 - ease(s - 1.75) * 12, 30, { a: 1 - span(s, 2.3, 2.8), k: pop(s, 1.75, 0.3), deg: -7, color: PAPER });
      });
    else {
      OUTS.forEach((o, i) => {
        const s = t - o;
        const lift = silk(s, -0.55, 0);
        const fly = silk(s, 0, 1.05);
        const [sx, sy] = spot(i);
        const from: Pt = [lerp(sx, mx, lift), lerp(sy, my, lift)];
        const go = (q: number) => arc([mx, my], SLOT[i], q, 78);
        if (s > 0 && s < 1.5) tail(c, (b) => go(Math.max(0, fly - b * 0.4)), 26, 13 * (1 - span(s, 0.9, 1.5)), LAMP, 0.6);
        const [x, y] = fly ? go(fly) : from;
        const land = s > 1.05 ? 0.22 * Math.exp(-(s - 1.05) * 5) * Math.cos((s - 1.05) * 18) : 0;
        mark(c, x, y, lerp(lerp(0.55, 0.7, lift), 1.14, fly) * (1 + land), 360 * fly + wave(t, 3, i * 0.4) * 5);
        sparks(c, SLOT[i][0], SLOT[i][1], (s - 1) / 0.7, 9, 54, 1.4);
      });
      bubble(c, 206, -302, 178, 48, pop(t, 1.1, 0.45) * (1 - silk(t, 3.2, 3.6)), -1, () => pen(c, '10분만 뺏어도 돼?', 0, 1, 25, { color: BLACK }));
      // 켜 둔 타이머
      const left = 1 - clamp((t - 2.6) / 13);
      const k = pop(t, 2.1, 0.5);
      c.save();
      c.translate(268, -112);
      c.scale(k, k);
      c.rotate(Math.sin(t * 46) * 0.05 * during(t, 2.5, 3.2, 0.2));
      rough(c, oval(0, 0, 19, 19, 26), PAPER, 2);
      c.fillStyle = TOON.fair[1];
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
      c.fill();
      rough(c, [[-5, -20], [5, -20], [4, -26], [-4, -26]], TOON.fair[1], 1.4);
      c.restore();
    }
    // 책상 뒤의 행성이는 늘 나를 보고 있습니다.
    const happy = free ? silk(t, 10.7, 11.2) : 0;
    const gulp = free ? 0 : UPS.reduce((n, u) => n + during(t, u + 1.5, u + 2.6, 0.3), 0);
    const pose: PlanetPose = happy > 0.5 ? 'antennae' : !free && t > UPS[2] + 1.6 ? 'steam' : 'sitting';
    c.save();
    c.beginPath();
    c.rect(250, -400, 200, 309);
    c.clip();
    planet(c, pose, 342, lerp(-30, -122, silk(t, 0.6, 1.5)) + gulp * 15 - happy * Math.abs(wave(t, 1.2)) * 13 + wave(t, 2.6) * 1.6, 84, { flip: -1, deg: wave(t, 2.8) * 3, tall: 1 - gulp * 0.07 });
    c.restore();
  }
  protected paint(p: Painter) {
    for (const o of this.pals) o.draw(p);
    this.me.draw(p);
    desk(p, 226, 388, -90, [0.72, 0.52, 0.4]);
  }
}

// ── 5. 벽을 눕히면 ──
const EDGE = 236;
const HIGH = 292;
const PUSH = [4.2, 5.5, 6.8]; // 세 번 밉니다
const FELL = 8.15;
class Wall extends Take {
  me = this.add({ ...OUTFIT.now }, 60, 1.08, { ...STAND, up: 1, gx: 1, gy: -0.8, head: -14 });
  private leanAt = keys([PUSH[0], 0], [PUSH[0] + 0.55, 7], [PUSH[1] - 0.1, 1.5], [PUSH[1] + 0.6, 15], [PUSH[2] - 0.1, 7], [PUSH[2] + 0.55, 30]);
  constructor() {
    super();
    this.play(this.goes());
  }
  /** 벽이 넘어간 각도 */
  get lean() {
    const { t } = this;
    if (t < PUSH[2] + 0.55) return this.leanAt(t);
    if (t < FELL) return 30 + 60 * ((t - PUSH[2] - 0.55) / (FELL - PUSH[2] - 0.55)) ** 2.3;
    const s = t - FELL;
    return 90 - Math.abs(Math.sin(s * 11)) * 3.4 * Math.exp(-s * 5);
  }
  private *goes(): Script {
    const { me } = this;
    yield 0.5;
    me.pace = 62;
    while (me.x < 166) yield 0.01;
    me.pace = 0;
    me.hand = 'hand-fist';
    for (let i = 0; i < 2; i++) {
      me.to({ mx: 36, my: -120, ma: -60 }, 0.2);
      yield 0.22;
      me.to({ mx: 50, my: -122, ma: -50 }, 0.1);
      yield 0.24;
    }
    me.to({ head: -26, gy: -1, brow: 0.7, mx: 30 }, 0.5);
    while (this.t < PUSH[0] - 0.5) yield 0.01;
    me.hand = me.farHand = 'hand-open';
    while (this.t < PUSH[2] + 0.9) {
      const force = PUSH.reduce((n, p) => n + during(this.t, p - 0.15, p + 0.75, 0.25), 0);
      const far = Math.sin((this.lean * Math.PI) / 180) * 92;
      me.to({ mx: 49 + far, my: -114 + far * 0.24, ma: -80, nx: 47 + far, ny: -98 + far * 0.24, na: -80, tilt: 7 + force * 13 + far * 0.24, head: 2 + force * 10, eye: 1 - force * 0.8, brow: -0.8 * force, ax: STAND.ax! - 20 * force, ay: -9, gy: -0.3 }, 0.14);
      yield 0.02;
    }
    me.hand = me.farHand = 'hand-type';
    me.to({ ...STAND, up: 1, gx: 1, brow: 1, wow: 0.8, eye: 1, head: -4 }, 0.4);
    yield 1.6;
    me.to({ wow: 0, brow: 0, smile: 0.8, head: -7 }, 0.7);
    yield 0.4;
    me.pace = 64;
  }
  protected tick(dt: number) {
    const { me, t } = this;
    this.jolt = t > FELL ? 8 * Math.exp(-(t - FELL) * 4.5) : 0;
    this.kick = t > FELL ? 0.13 * Math.exp(-(t - FELL) * 4) : 0;
    const want = me.x > EDGE - 12 ? 27 : 0;
    me.hop += (want - me.hop) * (1 - Math.exp(-dt * 12));
  }
  /** 벽 너머가 밝아진 정도 */
  get open() {
    return silk(this.t, PUSH[2] + 0.3, FELL + 1.6);
  }
  under(c: Ctx) {
    const { t, open } = this;
    for (let i = 0; i < 160; i++) star(c, i, -240 + seed(i) * 1200, -520 + seed(i, 2) * 430, 0.7 + seed(i, 3) * 1.4, (1 - open) * (0.5 + 0.4 * Math.sin(t * 1.2 + i)));
    const sun = lerp(40, -96, silk(t, FELL - 0.6, FELL + 6));
    glow(c, 610, sun, 420, LAMP, 1.1 * open);
    if (open > 0.05) {
      c.save();
      c.globalAlpha = open;
      // 떠오르는 해와 햇살
      c.translate(610, sun);
      c.fillStyle = alpha(LAMP, 0.1);
      for (let i = 0; i < 12; i++) {
        c.rotate(Math.PI / 6);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(620, -46 - 12 * Math.sin(t * 0.7 + i));
        c.lineTo(620, 46);
        c.fill();
      }
      bit(c, 'sun', 0, 0, 1.15, t * 2);
      c.restore();
    }
    for (let i = 0; i < 7; i++) cloud(c, -160 + ((i * 187 + t * (5 + i)) % 1100), -250 - (i % 3) * 54, 20 + seed(i, 4) * 16, mix(TOON.dawn[1], PAPER, 0.62), 0.7 * open, i);
    const far = mix(TOON.deep[1], TOON.dawn[0], 0.3 + open * 0.7);
    rough(c, [[340, 10], [410, -60], [470, -34], [548, -118], [630, -54], [752, -138], [860, -60], [1000, -100], [1100, 60], [340, 60]], mix(far, PAPER, 0.2), 1.6);
    c.strokeStyle = alpha(BLACK, 0.16);
    c.lineWidth = 1.2;
    for (let i = 0; i < 46; i++) {
      const [x, y] = [430 + seed(i, 14) * 480, -70 + seed(i, 15) * 60];
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - 7, y + 13);
      c.stroke();
    }
    for (let i = 0; i < 11; i++) {
      const [x, h, w] = [514 + i * 40, 42 + seed(i, 3) * 62, 26 + seed(i, 6) * 9];
      const wall = mix(mix(far, BLACK, 0.12), TOON.fair[1], seed(i, 8) * 0.4 * open);
      rough(c, [[x, 4], [x, -h], [x + w, -h - 2], [x + w + 1, 4]], wall, 1.4);
      if (i % 3 === 1) rough(c, [[x - 4, -h], [x + w / 2, -h - 20], [x + w + 4, -h - 1]], mix(TOON.fair[0], TOON.fair[1], open), 1.4);
      for (let j = 0; j < 6; j++) {
        const [a, b] = [x + 5 + (j % 2) * 11, -h + 9 + (j >> 1) * 15];
        if (b > -8) continue;
        const lit = clamp((t - FELL - 0.6 - seed(i * 7 + j, 2) * 2.4) / 0.4); // 창에 하나씩 불이 켜집니다
        rough(c, [[a, b], [a + 6, b], [a + 6, b + 8], [a, b + 8]], mix(mix(wall, BLACK, 0.3), LAMP, lit), 0);
      }
    }
    // 두 땅과 그 사이의 낭떠러지
    const land = mix(TOON.deep[1], TOON.green[0], 0.3 + open * 0.5);
    const pit = c.createLinearGradient(0, 0, 0, 160);
    pit.addColorStop(0, mix(TOON.deep[1], far, 0.5 * open));
    pit.addColorStop(1, TOON.deep[0]);
    c.fillStyle = pit;
    c.fillRect(EDGE - 20, 4, 300, 300);
    rough(c, [[-500, 2], [-120, 1], [EDGE + 4, 0], [EDGE + 1, 30], [EDGE - 9, 60], [EDGE - 5, 96], [EDGE - 18, 140], [EDGE - 10, 420], [-500, 420]], land, 2.2);
    rough(c, [[498, 1], [1300, -2], [1300, 420], [510, 420], [506, 130], [514, 84], [500, 44]], land, 2.2);
    c.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const left = i % 2;
      const [x, y] = [left ? -300 + seed(i, 5) * 530 : 512 + seed(i, 5) * 500, 7 + seed(i, 6) ** 1.5 * 130];
      if (i % 3) {
        // 풀잎은 바람에 눕습니다
        const bend = Math.sin(t * 1.8 + x * 0.03) * 2.4;
        c.strokeStyle = alpha(i % 4 ? BLACK : PAPER, i % 4 ? 0.36 : 0.2);
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 1, y - 5, x + 2 + bend, y - 8 - seed(i, 7) * 6);
        c.stroke();
      } else {
        c.strokeStyle = alpha(BLACK, 0.26);
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(x, y + 20);
        c.lineTo(x + 12, y + 17);
        c.stroke();
      }
    }
  }
  over(c: Ctx) {
    const { t } = this;
    const s = t - FELL;
    for (const [i, k] of [2.62, 3.08].entries()) {
      const q = t - k;
      if (q > 0 && q < 0.8) pen(c, '똑', EDGE - 50 + i * 20, -186 - ease(q) * 26, 30, { a: 1 - q / 0.8, deg: -10 + i * 14, k: pop(q, 0, 0.2) });
    }
    PUSH.forEach((p) => {
      const q = (t - p) / 0.8;
      if (q > 0 && q < 1) for (let i = 0; i < 6; i++) cloud(c, EDGE - 18 + i * 9, -2 - ease(q) * 14 * (i % 3) * 0.7, 9 * (1 - q), mix(TOON.late[1], PAPER, 0.5), 0.7 * (1 - q), i);
    });
    if (s > 0 && s < 1.7) {
      for (let i = 0; i < 16; i++) cloud(c, EDGE - 6 + i * 21 + (i - 8) * s * 9, 6 - ease(s / 1.2) * 58 * seed(i, 6) ** 2, (11 + seed(i, 7) * 17) * (1 - s / 1.7), mix(TOON.dawn[1], PAPER, 0.55), 0.9 * (1 - s / 1.7), i);
      pen(c, '쿵', 392, -104 - ease(s * 2) * 18, 78, { a: 1 - span(s, 0.8, 1.4), k: pop(s, 0, 0.3), deg: 7, color: PAPER });
    }
    chips(c, 380, -6, s, 18, mix(TOON.fair[0], PAPER, 0.45), 100);
    // 벽 위에 걸터앉아 내려다보던 행성이는, 벽이 넘어가면 날아올라 앞장섭니다.
    const a = (this.lean * Math.PI) / 180;
    const free = silk(t, PUSH[2] + 0.35, FELL + 0.5);
    const seat: Pt = [EDGE + Math.sin(a) * (HIGH + 32) - 12, -Math.cos(a) * (HIGH + 32) + wave(t, 2.4) * 1.5];
    const f = clamp((t - PUSH[2] - 0.35) / 7);
    const go = (q: number) => way([[EDGE + 40, -330], [430, -250], [360, -196], [470, -220], [590, -190]], q);
    const sky = go(f);
    if (free > 0) tail(c, (b) => go(Math.max(0, f - b * 0.16)), 26, 11 * free, PAPER, 0.5);
    planet(c, free > 0.3 ? 'fly-body' : 'sitting', lerp(seat[0], sky[0], free), lerp(seat[1], sky[1], free) + wave(t, 2) * 2, 88, { flip: free > 0.3 ? 1 : -1, deg: lerp(this.lean * 0.5, -6, free) + wave(t, 3) * 4 });
    if (this.me.x > EDGE) for (let i = 0; i < 9; i++) bit(c, 'star-0', EDGE + 20 + i * 30, -34 - ((t * 16 + i * 23) % 60), 0.9, i * 40, 0.7 * during((t * 16 + i * 23) % 60, 0, 60, 20) * clamp((this.me.x - EDGE - i * 30 + 60) / 60));
  }
  protected paint(p: Painter) {
    p.group(EDGE, 0, this.lean, 1, 1, () => {
      solid(p, box(-27, -HIGH, 27, HIGH), [0.78, 0.7, 0.68], 2);
      p.flat(box(-25, -HIGH + 2, 8, HIGH - 4), [0.92, 0.84, 0.8], 0.6);
      for (let i = 1; i < 10; i++) line(p, [[-27, -i * 29.2], [0, -i * 29.2 + 0.6]], 1.1, 0.7);
      for (let i = 0; i < 10; i++) {
        const x = -19 + (i % 2) * 10;
        line(p, [[x, -i * 29.2 - 1], [x, -i * 29.2 - 28]], 1, 0.6);
        line(p, [[x + 3, -i * 29.2 - 8], [x + 7, -i * 29.2 - 10]], 0.7, 0.4);
      }
    });
    this.me.draw(p);
  }
}

// ── 6. 저울을 내려놓고 ──
class Scale extends Take {
  private pal = this.add(friend('head-bob', 'clay', { legs: 'slacks', neck: 'collar', inner: [1, 1, 1] }), 448, 1.12, { ...STAND, up: 1, gx: 1, smile: 0.5 }, -1);
  me = this.add(OUTFIT.beside, 86, 1.14, { ...STAND, up: 1, gx: 1, gy: -0.3, head: -2 });
  private lowAt = keys([10.4, 0], [12.4, 1]);
  get low() {
    return this.lowAt(this.t);
  }
  constructor() {
    super();
    this.play(this.weighs());
  }
  private *weighs(): Script {
    const { me, pal } = this;
    yield 0.8;
    me.to({ mx: 6, my: -78, ma: 60, nx: 20, ny: -76, head: 14, up: 0, brow: 0.2, tilt: 5 }, 0.6); // 주머니를 뒤져 보지만
    for (let i = 0; i < 5; i++) {
      me.to({ mx: 6 + (i % 2) * 6, my: -78 + (i % 2) * 5 }, 0.22);
      yield 0.22;
    }
    me.hand = 'hand-open';
    me.to({ mx: 48, my: -112, ma: -20, head: 10, smile: -0.4 }, 0.6); // 펴 본 손은 비어 있습니다
    yield 1.2;
    me.to({ up: 1, gx: 1, gy: -0.7, head: -9, brow: 0.7 }, 0.7); // 기운 저울을 올려다봅니다
    yield 1;
    me.to({ ...STAND, up: 1, gx: 1, gy: 0, head: 4, brow: 0 }, 0.6);
    while (this.t < 5.4) yield 0.01;
    pal.hand = pal.farHand = 'hand-open';
    pal.to({ mx: 52, my: -118, ma: -50, nx: 40, ny: -108, na: -40, smile: 1, head: -7, tilt: 5 }, 0.5);
    me.hand = 'hand-type';
    me.to({ ...STAND, up: 1, gx: 1, gy: 0, head: -1 }, 0.7);
    while (this.t < 8) yield 0.01;
    me.to({ brow: 1, wow: 0.5, head: -5, warm: 0.7 }, 0.35);
    yield 0.7;
    me.hand = 'hand-open';
    me.to({ brow: 0, wow: 0, smile: 1, warm: 1, mx: 28, my: -142, ma: -120, head: 7, up: 1 }, 0.5); // 머쓱하게 머리를 긁적입니다
    yield 0.45;
    for (let i = 0; i < 4; i++) {
      me.to({ mx: 28 + (i % 2) * 6 }, 0.18);
      yield 0.2;
    }
    me.to({ mx: 58, my: -128, ma: -30, nx: 62, ny: -122, na: -30, tilt: 9, head: -2, up: 1, smile: 0.7 }, 0.5);
    pal.to({ ...STAND, up: 1, gx: 1, smile: 0.8, head: 4 }, 0.8);
    while (this.t < 12.5) {
      // 두 손으로 저울을 내려놓습니다
      me.to({ my: lerp(-128, -68, this.low), ny: lerp(-122, -62, this.low), tilt: lerp(9, 17, this.low), head: lerp(-2, 14, this.low), gy: this.low }, 0.18);
      yield 0.02;
    }
    me.hand = 'hand-type';
    me.to({ ...STAND, up: 1, gx: 1, gy: 0, smile: 1, warm: 0.8, head: -3 }, 0.9);
    pal.to({ head: -3, gy: -0.3, smile: 1 }, 0.9);
  }
  light(c: Ctx) {
    glow(c, 266, lerp(-240, -120, this.low), 220, LAMP, 0.45 + 0.35 * silk(this.t, 12.2, 13.6));
    // 창으로 비껴드는 저녁빛
    c.fillStyle = alpha(LAMP, 0.08);
    for (const i of [0, 1, 2]) {
      c.beginPath();
      c.moveTo(420 + i * 52, -430);
      c.lineTo(462 + i * 52, -430);
      c.lineTo(300 + i * 60 + wave(this.t, 9) * 6, 30);
      c.lineTo(214 + i * 60 + wave(this.t, 9) * 6, 30);
      c.fill();
    }
  }
  over(c: Ctx) {
    const { t } = this;
    // 저쪽 접시에만 가득하던 별이, 내려놓은 뒤에는 두 사람 사이로 떠올라 함께 돕니다.
    const [px, py] = this.pan(1);
    for (let i = 0; i < 9; i++) {
      const from: Pt = [px + [-17, 0, 17, -9, 9, 0, -21, 21, -4][i], py - [8, 9, 8, 22, 22, 34, 20, 20, 46][i]];
      const q = silk(t, 12 + i * 0.1, 14 + i * 0.1);
      const a = (i / 9) * 6.283 + t * 0.42;
      const to: Pt = [266 + Math.cos(a) * 116, -176 + Math.sin(a) * 46];
      const [x, y] = arc(from, to, q, 40);
      glow(c, x, y, 20, LAMP, 0.6);
      bit(c, i % 2 ? 'star-1' : 'star-0', x, y, (i % 2 ? 1.05 : 1.35) * pop(t, 0.5 + i * 0.09, 0.5) * (1 + 0.14 * wave(t, 1.7, i * 0.2)), i * 40 + t * 14 * q);
    }
    if (t < 11) {
      const [x, y] = this.pan(-1);
      const a = silk(t, 1.8, 2.4) * (1 - silk(t, 10, 10.4));
      c.save();
      c.globalAlpha = a * 0.8;
      c.strokeStyle = PAPER;
      c.lineWidth = 2;
      c.setLineDash([5, 5]);
      c.lineDashOffset = -t * 9;
      c.beginPath();
      c.arc(x, y - 19, 14, 0, 7);
      c.stroke();
      c.restore();
    }
    bubble(c, 322, -286, 232, 68, pop(t, 5.7, 0.5) * (1 - silk(t, 10, 10.4)), 1, () => {
      pen(c, '우테코에 들어온 뒤 처음으로', 0, -12, 21, { color: BLACK });
      pen(c, '개발이 재밌다는 생각이 들었어', 0, 12, 22, { color: BLACK });
    });
    const joy = silk(t, 6.4, 7);
    planet(c, joy > 0.5 ? 'pair' : 'sitting', 540, -40 - joy * Math.abs(wave(t, 1.6)) * 10 + wave(t, 2.6) * 2, 90 * pop(t, 0.9, 0.7), { flip: -1, deg: wave(t, 2.8) * 3 });
  }
  /** 접시의 자리. side 는 내 쪽이 -1 */
  private pan(side: 1 | -1): Pt {
    const deg = (keys([0.6, 2], [1.7, 17], [2.4, 14], [3.1, 16], [10.4, 15], [12.2, 0])(this.t) + wave(this.t, 3.4) * 1.2 * (1 - this.low)) / 57.3;
    const [bx, by] = this.beam;
    return [bx + Math.cos(deg) * 78 * side, by + Math.sin(deg) * 78 * side + 54];
  }
  private get beam(): Pt {
    return [262, lerp(-242, -92, this.low)];
  }
  protected paint(p: Painter) {
    const [bx, by] = this.beam;
    const gold: Tint = [0.9, 0.7, 0.4];
    this.pal.draw(p);
    // 저울을 받치던 책상. 저울이 내려오는 동안 뒤로 물러납니다.
    p.fade = 1 - silk(this.t, 10.3, 11.1);
    if (p.fade > 0.01) desk(p, 196, 330, -126, [0.7, 0.5, 0.4]);
    p.fade = 1;
    const base = by + 116 - this.low * 24;
    solid(p, [[bx - 34, base], [bx - 22, base - 11], [bx + 22, base - 11], [bx + 34, base]], gold, 1.6);
    line(p, [[bx, base - 8], [bx, by - 4]], 4);
    p.ribbon('paper', [[bx, base - 9], [bx, by - 3]], 2.4, { tint: gold });
    const pans = ([-1, 1] as const).map((s) => this.pan(s));
    const beam: Pt[] = [[pans[0][0], pans[0][1] - 54], [bx, by - 3], [pans[1][0], pans[1][1] - 54]];
    p.ribbon('edge', beam, 3.4, { grow: 1 });
    p.ribbon('paper', beam, 2.6, { tint: gold });
    solid(p, oval(bx, by - 4, 6.4), gold, 1.4);
    for (const [x, y] of pans) {
      for (const d of [-25, 25]) line(p, [[x, y - 54], [x + d, y - 2]], 1);
      solid(p, [[x - 29, y - 3], [x + 29, y - 3], [x + 18, y + 7], [x - 18, y + 7]], gold, 1.5);
    }
    this.me.draw(p);
  }
}

// ── 8. 데모데이 ──
const STEPS = [2, 3.3, 5.6, 7, 10.6, 12.2]; // 물음, 내 대답, 다시 물음, 팀원의 대답, 다짐, 질문을 챙김
class Booth extends Take {
  guest = this.add(friend('head-long', 'ochre', { legs: 'slacks', bag: [0.62, 0.7, 0.9] }), -40, 1.14, { ...STAND, up: 1, gx: 1 });
  me = this.add(OUTFIT.varsity, 322, 1.14, { ...STAND, up: 1, gx: 1, mx: 26, my: -86, ma: 0, nx: 34, ny: -86, smile: 0.6 }, -1);
  private pal = this.add(friend('head-short', 'blue', { legs: 'slacks', neck: 'hoodie' }), 446, 1.12, { ...STAND, up: 1, gx: 1 }, -1);
  constructor() {
    super();
    this.guest.bag = 1;
    this.play(this.talks());
  }
  private *till(at: number): Script {
    while (this.t < at) yield 0.01;
  }
  private *talks(): Script {
    const { guest, me, pal } = this;
    guest.pace = 80;
    while (guest.x < 96) yield 0.01;
    guest.pace = 0;
    yield* this.till(STEPS[0]);
    guest.hand = 'hand-open';
    guest.to({ mx: 42, my: -112, ma: -50, head: -3, smile: 0.4 }, 0.5);
    me.to({ smile: 0.9, head: -3 }, 0.5);
    yield* this.till(STEPS[1]);
    me.hand = 'hand-open';
    me.to({ mx: 52, my: -108, ma: -30, smile: 0.9, tilt: 5 }, 0.45);
    guest.to({ head: 7 }, 0.4);
    yield* this.till(STEPS[2]);
    guest.to({ mx: 52, my: -126, ma: -60, head: 2, brow: 0.6, tilt: 5 }, 0.45);
    me.to({ mx: 30, my: -96, ma: -100, head: 6, smile: -0.3, brow: 0.8, up: 1, gy: 0.4, tilt: 0 }, 0.6);
    yield* this.till(STEPS[3]);
    pal.hand = 'hand-open';
    pal.pace = 30;
    pal.to({ mx: 58, my: -112, ma: -40, smile: 0.8, head: -2, tilt: 5 }, 0.5);
    me.hand = 'hand-type';
    me.to({ ...STAND, up: 0, head: 18, smile: -0.4, eye: 0.8, neck: 3 }, 1);
    yield 0.6;
    pal.pace = 0;
    for (let i = 0; i < 6; i++) {
      pal.to({ mx: i % 2 ? 50 : 62, my: i % 2 ? -104 : -118 }, 0.45);
      guest.to({ head: i % 2 ? 9 : 1, smile: 0.8, gx: 1, brow: 0, mx: 14, my: -80 }, 0.45);
      yield 0.5;
    }
    yield* this.till(STEPS[4]);
    me.to({ up: 1, gx: 1, gy: -0.6, head: -7, smile: 0, brow: 0.3, eye: 1, tilt: 1, neck: 0 }, 0.9);
    yield* this.till(STEPS[5]);
    me.hand = me.farHand = 'hand-open'; // 이번에는 삼키지 않고 두 손으로 받아 갑니다
    me.to({ mx: 58, my: -132, ma: -40, nx: 64, ny: -120, na: -30, head: -10, gy: -0.6, smile: 0.4 }, 0.45);
    yield 0.95;
    me.to({ mx: 26, my: -100, ma: -110, nx: 32, ny: -92, na: -100, head: 4, gy: 0.3, smile: 0.8, brow: 0 }, 0.8);
  }
  light(c: Ctx) {
    glow(c, 270, -150, 280, LAMP, 0.4);
    // 줄에 매단 작은 깃발들
    const rope = (q: number): Pt => [lerp(-90, 660, q), -330 + Math.sin(q * Math.PI * 3) ** 2 * 34 + wave(this.t, 4, q) * 2];
    rough(c, Array.from({ length: 60 }, (_, i) => rope(i / 59)), null, 1.4, false);
    for (let i = 1; i < 30; i++) {
      const [x, y] = rope(i / 30);
      const sway = wave(this.t, 2.6, i * 0.17) * 3;
      rough(c, [[x - 8, y], [x + 8, y + 0.5], [x + sway, y + 19]], [TOON.fair[1], LAMP, TOON.dusk[0], PAPER][i % 4], 1.2);
    }
  }
  over(c: Ctx) {
    const { t } = this;
    const n = STEPS.filter((s) => t >= s).length;
    const s = t - (STEPS[n - 1] ?? 0);
    // 책상 위의 행성이. 말문이 막히면 같이 머리를 싸매고, 끝에는 두 팔을 들어 응원합니다.
    const pose: PlanetPose = n === 3 || n === 4 ? 'steam' : n > 4 ? 'antennae' : 'sitting';
    const joy = silk(t, STEPS[4], STEPS[4] + 0.6);
    const rise = silk(t, 0.5, 1.4) * 0.62 - 0.22 * silk(t, STEPS[2] - 0.2, STEPS[2] + 0.2) + 0.6 * joy;
    c.save();
    c.beginPath();
    c.rect(100, -400, 160, 309);
    c.clip();
    planet(c, pose, 212, lerp(-50, -138, rise) - joy * Math.abs(wave(t, 1.4)) * 8 + wave(t, 2.6) * 1.6, 88 * (0.86 + 0.14 * (n ? pop(s, 0, 0.4) : 1)), { deg: n === 3 || n === 4 ? Math.sin(t * 7) * 2.4 : wave(t, 2.6) * 3 });
    c.restore();
    const at: Pt = [150, -250];
    const show = pop(t, STEPS[0] + 0.1, 0.5) + 0.45 * silk(t, STEPS[2], STEPS[2] + 0.5) - 0.35 * silk(t, STEPS[4], STEPS[4] + 0.6);
    const take = silk(t, STEPS[5] + 0.45, STEPS[5] + 1.5);
    const me: Pt = [this.me.x - 36, -118];
    const [x, y] = arc(at, me, take, 46);
    glow(c, x, y, 70, LAMP, 0.7 * show * (0.6 + 0.4 * joy));
    if (take > 0 && take < 1) tail(c, (b) => arc(at, me, Math.max(0, take - b * 0.4), 46), 22, 12, LAMP, 0.6);
    mark(c, x, y + wave(t, 2.4) * 3, lerp(show * 1.35, 0.95, take), wave(t, 2.8) * 7 + 360 * take, 1 - 0.5 * during(t, STEPS[3] + 0.3, STEPS[4] + 0.2, 0.5));
    const say = '이런 서비스예요!';
    bubble(c, 272, -272, 176, 50, pop(t, STEPS[1] + 0.1, 0.45) * (1 - silk(t, STEPS[2] - 0.2, STEPS[2] + 0.15)), 1, () => write(c, say, 0, 1, 26, clamp((t - STEPS[1] - 0.4) / 0.9), BLACK, 140));
    bubble(c, 372, -282, 160, 74, pop(t, STEPS[3] + 0.7, 0.45) * (1 - silk(t, STEPS[4] - 0.3, STEPS[4])), 1, () => {
      c.strokeStyle = BLACK;
      c.lineWidth = 3;
      c.lineCap = c.lineJoin = 'round';
      for (let i = 0; i < 3; i++) {
        const q = clamp((t - STEPS[3] - 1) * 1.3 - i * 0.8);
        if (!q) continue;
        c.beginPath();
        for (let j = 0; j <= 60 * q; j++) c.lineTo(-56 + j * 1.86, -19 + i * 18 + Math.sin(j * 0.42 + i) * 1.9);
        c.stroke();
      }
    });
    bubble(c, 300, -278, 162, 50, pop(t, STEPS[5] + 1.7, 0.5), 1, () => write(c, '제 생각에는…', 0, 1, 27, clamp((t - STEPS[5] - 2) / 1), BLACK, 124));
  }
  protected paint(p: Painter) {
    this.guest.draw(p);
    this.pal.draw(p);
    this.me.draw(p);
    // 부스 책상. 우리 서비스의 이름표와 노트북이 놓여 있습니다.
    solid(p, [[176, -78], [286, -78], [290, 2], [172, 2]], [0.42, 0.5, 0.74], 1.7);
    solid(p, [[166, -86], [296, -86], [295, -76], [167, -76]], [0.96, 0.92, 0.84], 1.5);
    for (let i = 1; i < 5; i++) line(p, [[174 + i * 22, -72], [173 + i * 22.6, -2]], 0.9, 0.3);
    solid(p, [[186, -88], [228, -88], [226, -92], [188, -92]], [0.82, 0.83, 0.86], 1);
    solid(p, [[225, -90], [229, -90], [243, -124], [239, -125]], [0.5, 0.52, 0.58], 1.1);
    solid(p, [[256, -87], [282, -87], [279, -112], [259, -112]], [0.98, 0.95, 0.88], 1.1);
    line(p, [[263, -104], [275, -104]], 1.1);
    line(p, [[263, -97], [272, -97]], 1.1);
  }
}

// ── 9. 헤맨 만큼 내 땅 ──
/** 지나온 길에 남은 것들. 가까운 것부터 먼 것 순서입니다. (0, 0)은 그 자리의 땅이고 on 은 불이 켜진 정도입니다. */
const KEPT: ((c: Ctx, t: number, on: number) => void)[] = [
  // 데모데이 부스
  (c, t) => {
    rough(c, [[-44, 0], [-42, -46], [42, -46], [44, 0]], TOON.fair[0], 2);
    for (const x of [-46, 46]) rough(c, [[x, -66], [x, -44]], null, 2.4, false);
    for (let i = 0; i < 5; i++) rough(c, [[-56 + i * 22.4, -62 + wave(t, 3, i * 0.2)], [-50 + i * 20, -90], [-30 + i * 20, -90], [-33.6 + i * 22.4, -62 + wave(t, 3, i * 0.2 + 0.2)]], i % 2 ? PAPER : TOON.fair[1], 1.6);
    mark(c, 0, -26, 0.8, wave(t, 3) * 5);
  },
  // 화이트보드
  (c, t) => {
    for (const x of [-36, 36]) rough(c, [[x, -30], [x * 1.12, 0]], null, 2.6, false);
    rough(c, [[-56, -108], [56, -110], [57, -28], [-57, -27]], PAPER, 2.4);
    c.strokeStyle = TOON.fair[1];
    c.lineWidth = 3;
    c.beginPath();
    for (const [x, y] of [[-30, -82], [28, -76], [-2, -46], [-30, -82]]) c.lineTo(x, y);
    c.stroke();
    for (const [i, [x, y]] of [[-30, -82], [28, -76], [-2, -46]].entries()) mark(c, x, y, 0.6, wave(t, 3, i * 0.3) * 8);
  },
  // 내려놓은 저울
  (c, t, on) => {
    rough(c, [[-20, 0], [-12, -8], [12, -8], [20, 0]], LAMP, 1.8);
    rough(c, [[0, -8], [0, -66]], null, 3, false);
    rough(c, [[-46, -64], [46, -64]], null, 3, false);
    for (const x of [-46, 46]) (rough(c, [[x - 17, -30], [x + 17, -30], [x + 10, -23], [x - 10, -23]], LAMP, 1.6), rough(c, [[x - 15, -31], [x, -64], [x + 15, -31]], null, 1.2, false));
    for (let i = 0; i < 6; i++) bit(c, i % 2 ? 'star-1' : 'star-0', Math.cos(i * 1.05 + t * 0.6) * 50, -92 + Math.sin(i * 1.05 + t * 0.6) * 15, 1.2 * on, t * 20);
  },
  // 눕힌 벽
  (c) => {
    c.fillStyle = mix(TOON.late[0], BLACK, 0.35);
    c.beginPath();
    c.ellipse(0, 4, 44, 26, 0, 0, Math.PI);
    c.fill();
    rough(c, [[-74, -13], [74, -14], [74, 1], [-74, 1]], mix(TOON.fair[0], PAPER, 0.45), 2.2);
    for (let i = -3; i < 4; i++) rough(c, [[i * 20, -13], [i * 20, 0]], null, 1.3, false);
  },
  // 질문을 삼키던 자리
  (c, t) => {
    rough(c, [[-46, -46], [46, -48], [46, -39], [-46, -38]], TOON.town[1], 2);
    for (const x of [-38, 38]) rough(c, [[x, -38], [x, 0]], null, 3, false);
    for (const i of [0, 1, 2]) mark(c, -20 + i * 20, -61 - (i % 2) * 9 + wave(t, 2.6, i * 0.3) * 2, 0.56, i * 20 - 20);
  },
  // 디딤돌
  (c, _, on) => {
    for (let i = 0; i < 6; i++) rough(c, [[-76 + i * 28, 2], [-74 + i * 28, -12 - seed(i) * 6], [-62 + i * 28, -18 - seed(i, 2) * 6], [-54 + i * 28, -9], [-52 + i * 28, 2]], mix(TOON.grey[1], LAMP, 0.7 * on), 1.9);
  },
  // 조명
  (c, _, on) => {
    glow(c, 26, -56, 66, LAMP, on);
    for (const x of [-16, 0, 16]) rough(c, [[0, -44], [x, 0]], null, 2.4, false);
    rough(c, [[-20, -70], [8, -76], [8, -42], [-20, -46]], TOON.town[1], 2);
    rough(c, oval(9, -59, 5, 17, 14), LAMP, 1.8);
  },
  // 물감이 떨어진 방
  (c, _, on) => {
    rough(c, [[-40, 0], [-40, -62], [40, -62], [40, 0]], mix(TOON.dawn[0], PAPER, 0.3), 2.2);
    rough(c, [[-50, -60], [0, -98], [50, -60]], TOON.fair[1], 2.2);
    rough(c, [[-16, -20], [-16, -48], [16, -48], [16, -20]], mix(TOON.grey[1], LAMP, on), 2);
    rough(c, [[0, -48], [0, -20]], null, 1.4, false);
  },
];
const GAP = 186;
const FULL = GAP * KEPT.length - 30;
const ground = (x: number) => -11 * Math.sin(x * 0.009 + 1) - 5 * Math.sin(x * 0.023);
const TURN = 1.7;
const WIDE = 13.2;
class Land extends Take {
  me = this.add({ ...OUTFIT.now }, 0, 1.1, { ...STAND, up: 1, gx: 1, head: 3, mx: 26, my: -100, ma: -110, nx: 32, ny: -92, na: -100, smile: 0.7 });
  private offAt = keys([TURN + 0.4, 0], [TURN + 1.6, 40], [WIDE - 1.4, FULL - 90], [WIDE + 0.4, FULL]);
  constructor() {
    super();
    this.play(this.turns());
  }
  private get off() {
    return this.offAt(this.t);
  }
  private *turns(): Script {
    const { me } = this;
    yield TURN;
    me.to({ ...STAND, up: 1, gx: 1, head: -2, smile: 0.6, brow: 0.3 }, 0.8);
    me.face = -1; // 지나온 길을 돌아봅니다
    while (this.t < WIDE + 2.4) yield 0.02;
    me.hand = 'hand-fist';
    me.to({ mx: 44, my: -126, ma: -60, smile: 1, brow: 0, head: -8 }, 0.7);
  }
  get out() {
    return silk(this.t, WIDE, WIDE + 3.6);
  }
  /** 화면 자리와 크기. 멀리서 볼 때는 첫 자리부터 내가 선 곳까지 한눈에 담습니다. */
  private get lens() {
    const q = this.out;
    const near = silk(this.t, TURN, TURN + 2.4);
    return { k: lerp(lerp(1.24, 1, near), 0.39, q), x: lerp(lerp(270, 430, near) + this.off, 548, q), y: lerp(0, 6, q) };
  }
  under(c: Ctx) {
    const { t, off, out } = this;
    for (let i = 0; i < 260; i++) star(c, i, -500 + seed(i) * 1600 + off * 0.05 * (0.5 + seed(i, 3)), -520 + seed(i, 2) * 500, 0.7 + seed(i, 3) * 1.5, 0.45 + 0.4 * Math.sin(t * 1.1 + i));
    // 천천히 흐르는 은하수
    c.save();
    c.translate(300 + off * 0.05, -270);
    c.rotate(-0.22);
    for (let i = 0; i < 7; i++) glow(c, -520 + i * 170, Math.sin(i * 1.7) * 18, 170, TOON.dawn[0], 0.42 + 0.25 * out);
    c.restore();
    const shoot = (t * 0.32) % 1;
    if (shoot < 0.18) tail(c, (b) => [620 - (shoot - b * 0.05) * 2100, -330 + (shoot - b * 0.05) * 700], 14, 3, PAPER, 0.8);
    const { k, x, y } = this.lens;
    const hill = (up: number, slow: number, color: string) => rough(c, [...Array.from({ length: 70 }, (_, i): Pt => { const gx = -520 + i * 26; return [gx, -up - 28 * Math.sin((gx - off * slow) * 0.0125 + up) - 11 * Math.sin((gx - off * slow) * 0.031)]; }), [1300, 300], [-520, 300]], color, 1.3);
    hill(92, 0.12, mix(TOON.late[0], TOON.late[1], 0.72));
    hill(48, 0.3, mix(TOON.late[0], TOON.late[1], 0.42));
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    glow(c, -FULL / 2, -60, FULL * 0.8, LAMP, 0.5 * out);
    rough(c, [...Array.from({ length: 150 }, (_, i): Pt => [-2800 + i * 26, ground(-2800 + i * 26)]), [1100, 1100], [-2800, 1100]], mix(TOON.green[0], TOON.late[0], 0.5), 2.2 / Math.sqrt(k));
    c.lineCap = 'round';
    c.lineWidth = 1.5;
    for (let i = 0; i < 700; i++) {
      const gx = -2300 + seed(i, 5) * 3000;
      if (Math.abs(gx * k + x - 270) > 420) continue;
      const gy = ground(gx) + 8 + seed(i, 6) ** 1.6 * 240;
      const bend = Math.sin(t * 1.7 + gx * 0.02) * 3;
      c.strokeStyle = alpha(i % 3 ? PAPER : BLACK, i % 3 ? 0.2 : 0.3);
      c.beginPath();
      c.moveTo(gx, gy);
      c.quadraticCurveTo(gx + 1, gy - 5, gx + 2 + bend, gy - 8 - seed(i, 7) * 9);
      c.stroke();
    }
    // 이리저리 헤맨 발자국. 돌아본 만큼 밝아집니다.
    for (let i = 0; i < 170; i++) {
      const fx = -30 - i * 9.6;
      const lit = clamp((off + 330 + fx) / 130) * silk(t, TURN, TURN + 1.4);
      if (lit <= 0) continue;
      const fy = ground(fx) + 34 + Math.sin(i * 0.17) * 20 + Math.sin(i * 0.43) * 9 + (i % 2) * 7;
      c.fillStyle = alpha(LAMP, 0.9 * lit);
      c.beginPath();
      c.ellipse(fx, fy, 4.6 * (0.6 + 0.4 * lit), 2.5, Math.sin(i * 0.2) * 0.8, 0, 7);
      c.fill();
    }
    KEPT.forEach((draw, i) => {
      const kx = -GAP * (i + 0.86);
      if (kx * k + x < -330 || kx * k + x > 860) return;
      const s = (off + 300 + kx) / 150;
      const lit = silk(s);
      c.save();
      c.translate(kx, ground(kx) + 3);
      glow(c, 0, -44, 120, LAMP, 0.85 * lit);
      const up = 1.12 * (0.86 + 0.14 * lit + 0.05 * Math.sin(clamp(s) * Math.PI * 2) * (1 - clamp(s)));
      c.scale(up, up);
      c.globalAlpha = 0.55 + 0.45 * lit;
      draw(c, t, lit);
      c.restore();
      c.save();
      c.translate(kx, ground(kx));
      sparks(c, 0, -70, s - 0.35, 9, 86, 1.6);
      c.restore();
    });
    c.restore();
  }
  over(c: Ctx) {
    const { t, out: q } = this;
    const { k, x, y } = this.lens;
    // 두 손에 쥐고 온 질문은 별이 되어 하늘로 올라갑니다.
    const go = silk(t, 0.9, 3.4);
    const from: Pt = [x + 40 * k, y - 116 * k];
    const [mx, my] = arc(from, [x + 60, -330], go, -10);
    glow(c, mx, my, 70 * (1 - go * 0.4), LAMP, 0.8 * (1 - silk(t, 3, 4)));
    mark(c, mx, my, lerp(0.95, 0.2, go), 360 * go, 1 - silk(t, 2.9, 3.4));
    sparks(c, x + 60, -330, (t - 3) / 1, 9, 50, 1.6);
    // 행성이는 곁에서 함께 돌아보다가, 끝에는 땅 위를 크게 가로질러 납니다.
    const seen = silk(t, 1.6, 2.6) * (1 - silk(q, 0.05, 0.4));
    if (seen) planet(c, 'fly-body', x - this.off + 86 - 260 * silk(t, TURN + 1.2, TURN + 4), -176 + wave(t, 2.8) * 8, 96 * seen, { flip: -1, deg: wave(t, 3.2) * 6 });
    const w = (t - WIDE - 2.6) / 6.6;
    if (w > 0 && w < 1.3) {
      const fly = (n: number) => way([[-120, -90], [120, -230], [360, -250], [720, -330]], n);
      tail(c, (b) => fly(Math.max(0, w - b * 0.3)), 40, 12, LAMP, 0.7);
      planet(c, 'fly-body', ...fly(Math.min(1, w)), 86, { deg: -10 + wave(t, 2) * 4 });
    }
    // 내가 선 자리에 꽂은 깃발
    const f = pop(t, WIDE + 3, 0.7);
    if (f > 0) {
      c.save();
      c.translate(x + 30 * k, y + ground(0) * k);
      c.scale(f, f);
      rough(c, [[0, 0], [0, -118]], null, 2.6, false);
      const flap = (n: number) => wave(t, 1.6, -n * 0.26) * 3.4 * n;
      const top = Array.from({ length: 9 }, (_, i): Pt => [i * -9.6, -118 + flap(i / 5)]);
      rough(c, [...top, ...top.map(([a, b]): Pt => [a, b + 33]).reverse()], LAMP, 2);
      pen(c, '내 땅', -39, -100 + flap(0.8), 27, { color: BLACK, deg: wave(t, 1.6, -0.2) * 2 });
      c.restore();
      sparks(c, x + 30 * k, y - 60, (t - WIDE - 3.1) / 1, 12, 90, 1.7);
    }
  }
  protected paint(p: Painter) {
    const { k, x, y } = this.lens;
    if (x < 700) p.group(x, y + ground(0) * k + 2, 0, k, k, () => this.me.draw(p));
  }
}


// ── 전경 ──
const leaves = (c: Ctx) => {
  for (let i = 0; i < 26; i++) {
    const [x, y, a] = [seed(i, 81) * 150, seed(i, 82) * 74, seed(i, 83) * 3];
    c.fillStyle = mix(TOON.green[0], BLACK, 0.45 + seed(i, 84) * 0.3);
    c.beginPath();
    c.ellipse(x, y, 17, 8, a, 0, 7);
    c.fill();
  }
};
const blades = (color: string) => (c: Ctx) => {
  c.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    const x = (i / 60) * 170 + seed(i, 85) * 6;
    c.strokeStyle = mix(color, BLACK, 0.3 + seed(i, 86) * 0.35);
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(x, 70);
    c.quadraticCurveTo(x + 2, 40, x + (seed(i, 87) - 0.4) * 22, 8 + seed(i, 88) * 34);
    c.stroke();
  }
};
/** 카메라 앞을 지나가는 사람의 어깨와 머리 */
const passer = (hair: string, coat: string) => (c: Ctx) => {
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(4, 230);
  c.quadraticCurveTo(2, 108, 44, 98);
  c.quadraticCurveTo(92, 100, 92, 230);
  c.fill();
  c.fillStyle = hair;
  c.beginPath();
  c.ellipse(48, 58, 35, 42, 0, 0, 7);
  c.fill();
};
const pole = (color: string) => (c: Ctx) => {
  c.fillStyle = color;
  c.fillRect(0, 0, 34, 420);
};
const rail = (c: Ctx) => {
  // 창틀 앞의 책 더미와 컵
  for (const [i, color] of [TOON.town[0], TOON.fair[1], TOON.grey[0]].entries()) {
    c.fillStyle = mix(color, BLACK, 0.3);
    c.fillRect(4 + i * 5, 40 - i * 17, 96 - i * 12, 16);
  }
};

/** 사람을 따라가는 카메라. lead 만큼 앞을 비웁니다. */
const follow = (lead: number, y: number, w: number, deg = 0) => (_: number, s: { me: Person }) => ({ x: s.me.x + lead, y, w, deg });
/** 두 카메라 사이를 a 초부터 b 초까지 부드럽게 잇습니다. */
type Lens<S> = (t: number, s: S) => { x: number; y: number; w: number; deg?: number; back?: number };
const blend = <S,>(p: Lens<S>, q: Lens<S>, a: number, b: number): Lens<S> => (t, s) => {
  const n = silk(t, a, b);
  const [u, v] = [p(t, s), q(t, s)];
  return { x: lerp(u.x, v.x, n), y: lerp(u.y, v.y, n), w: Math.exp(lerp(Math.log(u.w), Math.log(v.w), n)), deg: lerp(u.deg ?? 0, v.deg ?? 0, n) };
};

/**
 * 샷 리스트. 카메라는 [때, x, y, 너비, 기울기] 이고 너비가 작을수록 가깝습니다. 220은 얼굴, 340은 상반신, 640은 전경입니다.
 * 말할 거리가 바뀔 때만 컷을 나누고, 한 컷 안에서는 늘 천천히 움직입니다.
 */
export const SHOTS: Shot[] = [
  {
    name: 'title', secs: 6.8, make: () => new Title(), sky: [TOON.deep[0], TOON.late[1]], dust: 14,
    cam: track([0, -330, 0, 330, -9], [1.3, -190, -70, 340, -7], [2.4, 0, -40, 500, -1], [3.6, 0, 0, 560, 0], [5, 0, 0, 540, 0], [6.8, 0, 0, 360, 3]),
  },
  {
    name: 'drop', secs: 12.6, make: () => new Drop(), set: 'myroom', sky: TOON.noon, when: '2026년 1월', say: [[1.9, 5.4], [6.6, 11.4]],
    join: { kind: 'through', secs: 1.4 },
    front: [{ x: 40, y: -66, w: 110, h: 64, par: 1.7, draw: rail }],
    cam: cuts(
      [0, track([0, 300, -254, 170, 3], [2, 298, -248, 230, 0])], // 방울 하나
      [2, track([2, 214, -136, 330, -2], [4.6, 178, -134, 280, 0])], // 잿빛 얼굴
      [4.6, track([4.6, 300, -236, 210, 4], [5.2, 300, -232, 200, 4], [5.8, 300, -34, 230, 0], [6.3, 298, -44, 270, -2], [8, 262, -140, 640, 0], [9.2, 258, -146, 620, 0])], // 떨어지는 방울을 따라 내려갔다가, 색과 함께 물러납니다
      [9.3, track([9.3, 236, -178, 400, -3], [12.6, 222, -190, 300, 2])], // 고개를 드는 얼굴 너머로 행성이
    ),
  },
  {
    name: 'shadow', secs: 13, make: () => new BigShadow(), set: 'hall', sky: TOON.stage, when: '2026년 3월', say: [[1.7, 6.6], [7.6, 12]],
    join: { kind: 'iris', secs: 1.5, color: LAMP, from: [0.52, 0.36], to: [0.4, 0.5] },
    cam: cuts(
      [0, track([0, 110, -82, 210, 4], [1.2, 128, -92, 260, 2], [2.9, 236, -120, 400, -2])], // 등불에서 시작해 나에게로
      [2.9, track([2.9, 356, -104, 330, 9], [5, 392, -262, 420, 6])], // 아래에서 위로, 부풀어 오른 그림자를 올려다봅니다
      [5, track([5, 268, -170, 640, 2], [6.6, 262, -160, 650, 0], [8.7, 236, -130, 540, 0])], // 불빛이 물러나며 화면도 바로 섭니다
      [8.7, track([8.7, 244, -156, 370, 0], [11, 254, -186, 330, -1], [13, 250, -196, 350, 0])], // 맞댄 손과 얼굴
    ),
  },
  {
    name: 'boulder', secs: 12.8, make: () => new Boulder(), set: 'campus', sky: TOON.green, say: [[1.6, 6.2], [7, 11.9]],
    join: { kind: 'fall', secs: 1.1, color: '#6b6d78' },
    front: [{ x: 250, y: -26, w: 170, h: 74, par: 1.5, draw: blades(TOON.green[0]) }, { x: 470, y: -30, w: 170, h: 74, par: 1.6, draw: blades(TOON.green[0]) }, { x: 420, y: -268, w: 160, h: 90, par: 1.5, draw: leaves }],
    cam: cuts(
      [0, track([0, 126, -120, 300, -3], [1, 128, -150, 290, -4], [2.5, 322, -214, 380, 5])], // 내 얼굴에서 바위 꼭대기까지 훑어 올라갑니다
      [2.6, track([2.6, 276, -134, 650, 0], [3.7, 262, -138, 560, 0], [4.05, 236, -172, 330, -4], [5, 262, -150, 440, -1])], // 작은 나와 큰 바위, 그리고 막대 끝
      [5.2, track([5.2, 240, -120, 400, 3], [6.4, 256, -112, 440, 2], [8, 262, -100, 520, 0])],
      [8.1, blend(blend(track([8.1, 176, -34, 260, 2], [9.6, 268, -38, 280, 1]), follow(24, -132, 420), 9.4, 10.6), follow(44, -138, 540), 10.8, 12.6)], // 디딤돌을 딛는 발끝에서 온몸으로
    ),
  },
  {
    name: 'swallow', secs: 14.6, make: () => new Talk(false), set: 'table', sky: TOON.grey, when: '2026년 여름', say: [[1, 4.6], [5.2, 9.6], [10.1, 13.8]],
    join: { kind: 'whip', secs: 0.8 },
    cam: cuts(
      [0, track([0, 356, -292, 290, 2], [0.95, 330, -286, 310, 0], [1.75, 178, -190, 320, 0], [4.5, 166, -186, 290, 0])], // 빠르게 채워지는 화이트보드에서 멍한 얼굴로
      [4.6, track([4.6, 320, -176, 640, -3], [7.6, 262, -178, 560, 0])], // 머리 위로 지나가는 말들
      [7.7, track([7.7, 170, -208, 230, 4], [9.3, 174, -208, 200, 6], [9.55, 166, -196, 200, 4], [10.4, 132, -118, 210, 0])], // 떨리는 질문을 따라 배 속까지
      [10.5, track([10.5, 104, -150, 330, -2], [12.6, 104, -146, 280, 0], [14.6, 132, -112, 120, 0])], // 돌아서서 몰래 찾아보는 뒷모습, 그리고 배 속으로
    ),
  },
  {
    name: 'wall', secs: 17, make: () => new Wall(), sky: (s) => duo(TOON.late, TOON.dawn, (s as Wall).open), when: '2026년 7월', say: [[1.4, 5.8], [9.4, 13.8]],
    light: { dim: 0.4 }, join: { kind: 'through', secs: 1.5 },
    front: [{ x: -40, y: -26, w: 170, h: 74, par: 1.6, draw: blades(TOON.late[0]) }, { x: 130, y: -22, w: 170, h: 74, par: 1.5, draw: blades(TOON.late[0]) }, { x: 560, y: -30, w: 170, h: 74, par: 1.7, draw: blades(TOON.green[0]) }],
    cam: cuts(
      [0, track([0, 92, -52, 250, 2], [1.4, 150, -120, 390, 0], [2.4, 190, -128, 390, 0])], // 걸어오는 발에서
      [2.45, track([2.45, 214, -160, 250, -2], [3.2, 216, -162, 262, -2], [4.05, 232, -318, 300, -6])], // 두드리는 손, 그리고 벽을 타고 꼭대기까지
      [4.1, track([4.1, 190, -112, 430, 6], [5.4, 206, -118, 400, 7])], // 아래에서 올려다보며 밉니다
      [5.4, track([5.4, 196, -164, 210, -4], [6.7, 206, -160, 190, -6])], // 이를 악문 얼굴
      [6.75, track([6.75, 270, -190, 520, 5], [7.4, 300, -176, 580, 12], [8.15, 350, -118, 760, 0], [10.6, 350, -128, 700, 0])], // 넘어가는 벽을 따라 화면도 기울다가, 쿵 하고 바로 섭니다
      [10.7, blend(blend(follow(26, -58, 280, 0) as never, follow(60, -126, 430) as never, 11.4, 12.8) as never, track([12.6, 440, -170, 700, 0], [17, 500, -196, 640, 0]) as never, 12.8, 16) as never], // 다리를 건너는 발끝에서 아침 하늘까지
    ),
  },
  {
    name: 'scale', secs: 15.6, make: () => new Scale(), set: 'classroom', sky: TOON.dusk, when: '2026년 9월', say: [[1.2, 4.9], [5.4, 7.9], [10.6, 14.6]],
    join: { kind: 'bloom', secs: 1.5, color: LAMP, from: [0.72, 0.4], to: [0.6, 0.4] },
    cam: cuts(
      [0, track([0, 340, -166, 250, 3], [1.3, 330, -182, 260, 2], [2.6, 158, -170, 330, -3])], // 별이 가득한 접시에서 저울대를 타고 빈 접시와 나에게로
      [2.7, track([2.7, 142, -160, 310, -2], [3.8, 146, -160, 288, 0])], // 비어 있는 손
      [3.8, track([3.8, 256, -196, 430, -7], [5.1, 250, -188, 460, -5])], // 기운 저울을 올려다봅니다
      [5.2, track([5.2, 398, -218, 420, 2], [7.9, 386, -226, 440, 0])], // 이스타
      [8, track([8, 134, -190, 250, -2], [10.2, 128, -188, 290, 0])], // 귀가 빨개진 나
      [10.3, track([10.3, 214, -164, 450, -3], [12.5, 224, -114, 450, 0], [13.6, 268, -160, 580, 0], [15.6, 268, -178, 480, -1])], // 저울과 함께 내려갔다가, 두 사람 사이로 떠오르는 별을 따라 올라옵니다
    ),
  },
  {
    name: 'ask', secs: 14, make: () => new Talk(true), set: 'table', sky: TOON.joy, when: '2026년 10월', say: [[0.9, 5], [6, 11.6]],
    join: { kind: 'whip', secs: 0.9, way: [0, -1] },
    cam: cuts(
      [0, track([0, 190, -214, 440, 0], [2, 184, -216, 390, 0])], // 삼키던 때와 같은 구도로
      [2.05, track([2.05, 272, -118, 190, 4], [3.2, 270, -120, 170, 0])], // 켜지는 타이머
      [3.25, track([3.25, 134, -112, 190, 0], [4, 146, -140, 210, 0], [4.45, 176, -210, 250, 3], [5.1, 238, -292, 330, 2], [6.1, 280, -286, 330, 0])], // 배 속에서 입으로, 입에서 화이트보드로 질문을 따라갑니다
      [6.2, track([6.2, 300, -186, 640, -2], [8, 340, -212, 480, 0])],
      [8.15, track([8.15, 170, -200, 280, -3], [8.95, 190, -212, 300, -1], [9.9, 330, -236, 440, 2], [10.6, 300, -190, 600, 0])],
      [10.65, track([10.65, 300, -160, 560, 4], [11.6, 306, -190, 620, -1], [12.8, 324, -268, 520, 0], [14, 326, -272, 150, -5])], // 함께 손을 들고, 번져 가는 선 속으로
    ),
  },
  {
    name: 'booth', secs: 16.8, make: () => new Booth(), set: 'festival', sky: duo(TOON.fair, TOON.joy, 0.35), when: '2026년 11월', say: [[2.6, 7], [7.6, 10.4], [11, 15.6]],
    join: { kind: 'through', secs: 1.4 },
    front: [
      { x: 60, y: -176, w: 96, h: 232, par: 1.7, draw: passer('#2b2430', '#4a3d5c'), dx: (t) => t * -210 },
      { x: 330, y: -166, w: 96, h: 232, par: 1.6, draw: passer('#3a2a24', '#6b4534'), dx: (t) => t * -190 },
      { x: -330, y: -160, w: 96, h: 232, par: 1.8, draw: passer('#33272a', '#57434a'), dx: (t) => (t - 7.2) * 210 },
      { x: 700, y: -330, w: 34, h: 420, par: 1.8, draw: pole('#2a2340') },
    ],
    cam: cuts(
      [0, track([0, 20, -128, 430, 0], [2, 128, -168, 400, 0], [3.2, 150, -186, 370, 0])], // 사람들 사이로 다가오는 손님
      [3.25, track([3.25, 270, -212, 420, 2], [5.4, 276, -208, 390, 0])],
      [5.6, track([5.6, 296, -184, 310, 0, 1], [7, 306, -182, 230, 0, 0.86])], // 말문이 막히자 등 뒤가 멀어집니다
      [7.05, track([7.05, 340, -218, 440, -2], [10.4, 326, -212, 400, 0])],
      [10.5, track([10.5, 306, -170, 300, 0], [12, 296, -178, 260, 0])],
      [12.1, track([12.1, 206, -200, 440, 2], [13.7, 270, -208, 430, 0], [15.5, 288, -210, 410, 0], [16.8, 282, -130, 190, 0])], // 질문이 두 손으로
    ),
  },
  {
    name: 'land', secs: 26, make: () => new Land(), sky: TOON.late, say: [[2.6, 7], [8, 12.6], [14.4, 17.8], [18.4, 23.6]],
    light: { dim: 0.4 }, join: { kind: 'iris', secs: 1.5, color: LAMP, from: [0.5, 0.5], to: [0.56, 0.5] },
    front: Array.from({ length: 5 }, (_, i) => ({ x: -260 + i * 260, y: 10 + (i % 2) * 6, w: 170, h: 74, par: 1.5, draw: blades(TOON.late[0]), dx: (t: number) => 520 * silk(t, 2, 13.4) - 560 * silk(t, 13.2, 15) })),
    cam: track([0, 300, -156, 310, 2], [1.7, 300, -172, 370, 0], [3.8, 270, -128, 600, 0], [8, 270, -122, 560, -2], [12.8, 270, -128, 620, 0], [17, 270, -140, 660, 0], [21, 270, -160, 670, 0], [26, 270, -330, 700, 0]),
  },
];
