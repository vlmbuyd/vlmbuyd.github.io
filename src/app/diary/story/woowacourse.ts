/**
 * 우테코 일기의 이야기. 이미 올린 일기에 있는 일만 그립니다. 글은 page-copy.json 의 '/diary' '우테코 이야기 N장 …' 에 있습니다.
 */
import { PAPER, PENCILS, TOON } from '@ds/tokens';
import { during, type Painter, type Pt, type Script, type Tint } from '@/app/about/puppet/painter';
import { SIT, STAND, laptop, type Pose } from '@/app/about/puppet/person';
import { BENCH, LIGHT, OUTFIT, Scene, burst, friend } from '@/app/about/puppet/scenes';
import { BLACK, LAMP, alpha, at, bit, duo, fan, glow, mix, pan, seed, star, type Duo, type Fan, type Spec } from '@/app/about/toon/set';
import { box, bubble, clamp, cloud, desk, ease, lerp, line, oval, pen, pop, rough, solid, wave, type Ctx } from './props';
import { loadPlanets, Pet, type PlanetPose } from './planet';

if (typeof window !== 'undefined') loadPlanets();

const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const view = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });

// ── 1. 물감 한 방울 ──
const DROP: Pt = [300, -262];
class Drop extends Scene {
  private pet = new Pet();
  private me = this.add(OUTFIT.puzzle, 176, 1.12, { ...SIT, head: 12, up: 0 });
  private let_ = -9;
  constructor() {
    super();
    this.me.type = 0.8;
    this.me.lap = (p) => laptop(p, { ...this.me.rest, glow: 0.8 });
    this.play(this.studies());
  }
  tap = (x?: number, y?: number) => {
    if (this.pet.poke(this.t, x, y)) return;
    if (this.let_ < 0) this.let_ = this.t;
  };
  done = () => this.hit > 5;
  target = () => (this.t > 3.4 && this.let_ < 0 ? { x: DROP[0], y: DROP[1], r: 30 } : null);
  /** 떨어진 물감이 번진 정도 */
  private get hit() {
    return this.let_ < 0 ? -1 : this.t - this.let_ - 0.62;
  }
  private *studies(): Script {
    const { me } = this;
    while (this.hit < 0) {
      if (this.t > 6) this.tap();
      yield 0.1;
    }
    me.type = 0;
    me.to({ up: 1, gx: 1, gy: -0.2, head: -6, brow: 0.9, tilt: 1 }, 0.35);
    yield 1.4;
    me.to({ gy: -0.9, head: -18, smile: 0.9, brow: 0 }, 1);
    yield 2.6;
    me.type = 1.3;
    me.to({ ...SIT, up: 0, head: 8, smile: 0.6, gy: 0 }, 0.8);
  }
  under(c: Ctx) {
    const [[x0, y0], [x1, y1]] = [at(560, 96), at(1330, 630)];
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, TOON.dawn[0]);
    g.addColorStop(1, TOON.dawn[1]);
    c.fillStyle = g;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    glow(c, 330, -218, 90, LAMP, 0.8);
    // 잿빛일 때는 창틀 뒤에서 빼꼼 들여다보고, 색이 번지면 구름을 남기며 창밖을 가로지릅니다.
    c.save();
    c.beginPath();
    c.rect(164, -420, 284, 300); // 커튼 사이
    c.clip();
    const peek = during(this.t, 1, this.let_ < 0 ? 99 : this.let_ + 1.4, 0.7);
    if (peek > 0 && this.hit < 0.9) this.pet.draw(c, this.t, 'sitting', lerp(494, 440, peek), -232 + wave(this.t, 2.2) * 3, 104, { deg: lerp(20, -14, peek) + wave(this.t, 3) * 3 });
    const q = (this.hit - 0.9) / 4.6;
    if (q > 0 && q < 1.3) {
      const way = (n: number): Pt => [lerp(110, 520, n), -268 - Math.sin(n * Math.PI) * 66 + n * 14];
      for (let i = 1; i < 7; i++) {
        const n = q - i * 0.085;
        if (n > 0) cloud(c, ...way(Math.floor(n / 0.085) * 0.085), 10 - i * 1.1, mix(PAPER, TOON.dawn[1], 0.2), 0.95 - i * 0.13, Math.floor(n / 0.085));
      }
      this.pet.draw(c, this.t, 'fly-body', ...way(q), 108, { deg: -6 + q * 22 + wave(this.t, 1.6) * 3 });
    }
    c.restore();
  }
  over(c: Ctx) {
    // 물감이 번진 자리만 빼고 세상의 색을 걷어 냅니다.
    const s = this.hit;
    const r = s < 0 ? 0 : 640 * ease(s / 2.8) ** 1.15;
    const [cx, cy] = [DROP[0], -8];
    c.save();
    c.globalCompositeOperation = 'saturation';
    c.fillStyle = TOON.grey[0];
    for (const [q, a] of [[1, 0.5], [0.9, 0.9]]) {
      c.globalAlpha = a;
      c.beginPath();
      c.rect(-1200, -1200, 3000, 2400);
      if (r) for (let i = 0; i <= 60; i++) {
        const n = (i / 60) * Math.PI * 2;
        const k = r * q * (1 + 0.09 * Math.sin(n * 5 + 1) + 0.05 * Math.sin(n * 11 + this.t * 0.6) + 0.03 * seed(i % 60, 3));
        c[i ? 'lineTo' : 'moveTo'](cx - Math.cos(n) * k, cy + Math.sin(n) * k * 0.86);
      }
      c.fill('evenodd');
    }
    c.restore();
    // 지워지는 앱 둘
    for (const i of [0, 1]) {
      const q = clamp((this.t - 0.9 - i * 0.8) / 1.3);
      if (q <= 0 || q >= 1) continue;
      c.save();
      c.globalAlpha = during(q, 0, 1, 0.24);
      c.translate(92 - i * 40, -150 - q * 74);
      c.rotate((i - 0.5) * q * 1.6);
      c.scale(1 - q * 0.35, 1 - q * 0.35);
      rough(c, [[-15, -13], [-12, -16], [12, -16], [15, -13], [15, 13], [12, 16], [-12, 16], [-15, 13]], i ? TOON.grey[1] : TOON.grey[0], 1.8);
      rough(c, [[-5, -7], [8, 0], [-5, 7]], PAPER, 0);
      c.restore();
    }
    const fall = this.let_ < 0 ? 0 : clamp((this.t - this.let_) / 0.62);
    if (fall < 1) {
      const [x, y] = [DROP[0], lerp(DROP[1] + wave(this.t, 2.6) * 4, -12, fall ** 2.2)];
      const k = pop(this.t, 2.6, 0.8);
      c.save();
      c.translate(x, y);
      c.scale(k * (1 - fall * 0.14), k * (1 + fall * 0.3));
      const pts: Pt[] = Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2;
        return [Math.sin(a) * 11.5 * (1 - 0.5 * Math.max(0, Math.cos(a)) ** 1.6), 6 - Math.cos(a) * (Math.cos(a) > 0 ? 24 : 12)];
      });
      rough(c, pts, LAMP, 1.9);
      c.fillStyle = alpha(PAPER, 0.8);
      c.beginPath();
      c.ellipse(-4, 8, 2, 4.4, 0.4, 0, 7);
      c.fill();
      c.restore();
    }
    if (s > 0 && s < 1.1)
      for (let i = 0; i < 9; i++) {
        const q = s / (0.7 + seed(i, 4) * 0.4);
        if (q > 1) continue;
        c.fillStyle = LAMP;
        c.beginPath();
        c.arc(cx + (i - 4) * 15 * q, cy - Math.sin(q * Math.PI) * (26 + seed(i, 5) * 42), 4.4 * (1 - q * 0.5), 0, 7);
        c.fill();
      }
    if (s > 0) {
      c.fillStyle = alpha(LAMP, 0.9 * (1 - span(s, 2.4, 4)));
      c.beginPath();
      c.ellipse(cx, cy + 4, 34 * ease(s / 0.5), 6.5 * ease(s / 0.5), 0, 0, 7);
      c.fill();
    }
  }
  protected paint(p: Painter) {
    this.me.draw(p);
  }
}

// ── 2. 실패하는 테스트 ──
class PairUp extends Scene {
  private pet = new Pet();
  private pal = this.add(friend('head-curl', 'lav', { legs: 'slacks' }), 74, 1.2, { ...STAND, tilt: 12, curve: 14, mx: 62, my: -112, ma: -10, nx: 24, ny: -80, head: 6, up: 1, gx: 1, gy: 0.4 });
  private me = this.add(OUTFIT.learner, 168, 1.16, { ...BENCH, tilt: 11, mx: 66, my: -84, ma: 0, nx: 78, ny: -84, na: 0, head: 4, up: 1, gx: 1 });
  private pass = 0; // 통과한 테스트의 수
  private rows = 1;
  private ran = -9;
  private typed = 0;
  private asked = false;
  constructor() {
    super();
    this.play(this.turns(), this.points());
  }
  tap = (x?: number, y?: number) => {
    if (this.pet.poke(this.t, x, y)) return;
    this.asked = true;
  };
  done = () => this.pass > 1 && this.t - this.ran > 1.9;
  target = () => (this.t > 2.2 && this.pass < 2 && this.typed >= 1 && !this.asked ? { x: 322, y: -302 + (this.rows - 1) * 30, r: 20 } : null);
  private *points(): Script {
    const { pal } = this;
    pal.hand = 'hand-open';
    for (let i = 0; ; i++) {
      const s = this.t - this.ran;
      if (s < 1.1 && this.pass) pal.to({ mx: 44, my: -140, ma: -70, smile: 1, tilt: 4, head: -6 }, 0.3);
      else pal.to(i % 3 ? { mx: 66, my: -112 - (i % 2) * 5, ma: -12, tilt: 13, head: 6, smile: 0.2 } : { mx: 34, my: -106, ma: -70, tilt: 8, head: -2, smile: 0 }, 0.6);
      yield 0.7;
    }
  }
  private *turns(): Script {
    const { me } = this;
    yield 0.9;
    for (let n = 0; n < 3; n++) {
      this.rows = n + 1;
      this.typed = 0;
      this.ran = this.t; // 먼저 실패하는 것부터 봅니다
      this.asked = false;
      yield 0.6;
      if (n === 2) break;
      while (this.typed < 1) {
        this.typed = Math.min(1, this.typed + 0.07);
        me.to({ mx: 66 + seed(Math.round(this.typed * 20)) * 7, my: -84 - (Math.round(this.typed * 14) % 2) * 3, nx: 78 + seed(Math.round(this.typed * 20), 2) * 6, ny: -84 - (Math.round(this.typed * 14 + 1) % 2) * 3, up: 1, gy: 0.3, head: 5 }, 0.08);
        yield 0.09;
      }
      for (let s = 0; s < (n ? 1.6 : 3.4) && !this.asked; s += 0.05) yield 0.05;
      this.pass = n + 1;
      this.ran = this.t;
      me.to({ up: 1, gy: -0.8, head: -10, smile: 1 }, 0.35);
      yield 1.3;
      me.to({ smile: 0.2 }, 0.4);
    }
    me.to({ up: 1, gx: 1, gy: -0.6, head: -7, brow: 0.5, smile: 0.4 }, 0.5);
  }
  over(c: Ctx) {
    this.late(c);
    // 노트북 화면에 뜬 테스트를 크게 띄워 보여 줍니다.
    const k = pop(this.t, 0.4, 0.6);
    c.save();
    c.translate(300, -170);
    c.scale(k, k);
    c.translate(-300, 170);
    rough(c, [[288, -346], [470, -350], [472, -196], [330, -194], [298, -172], [306, -196], [286, -197]], mix(PAPER, TOON.town[1], 0.06), 2.2);
    for (let i = 0; i < this.rows; i++) {
      const y = -318 + i * 34;
      const now = i === this.rows - 1;
      const ok = i < this.pass;
      const s = this.t - this.ran;
      const kk = now ? pop(s, 0, 0.4) : 1;
      c.save();
      c.translate(312, y);
      c.scale(kk, kk);
      c.strokeStyle = ok ? mix(PENCILS.sage, BLACK, 0.3) : TOON.fair[1];
      c.lineWidth = 5;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      if (ok) (c.moveTo(-9, 1), c.lineTo(-2, 8), c.lineTo(11, -9));
      else (c.moveTo(-8, -8), c.lineTo(8, 8), c.moveTo(8, -7), c.lineTo(-8, 8));
      c.stroke();
      c.restore();
      c.strokeStyle = alpha(BLACK, ok ? 0.4 : 0.72);
      c.lineWidth = 4;
      const wide = [104, 82, 120][i] * (now && !ok ? 0.34 + 0.66 * this.typed : 1);
      c.beginPath();
      c.moveTo(338, y - 1);
      c.lineTo(338 + wide, y + 1);
      c.stroke();
    }
    c.restore();
  }
  private late(c: Ctx) {
    // 책상 끝에서 행성이 둘도 노트북 한 대를 나눠 씁니다. 테스트가 통과하면 함께 폴짝 뜁니다.
    const s = this.t - this.ran;
    const up = this.pass && s < 1.3 ? Math.abs(Math.sin(s * 7)) * 16 * (1 - s / 1.3) : 0;
    const rise = ease((this.t - 0.9) / 0.7);
    c.save();
    c.beginPath();
    c.rect(300, -400, 300, 309); // 책상 뒤에서 쑥 올라옵니다
    c.clip();
    this.pet.draw(c, this.t, 'pair', 394, lerp(-40, -124, rise) - up + wave(this.t, 2.4) * 1.4, 96, { deg: wave(this.t, 3.2) * 2, tall: 1 + up * 0.004 });
    c.restore();
  }
  protected paint(p: Painter) {
    this.pal.draw(p);
    this.put(p, 'stool', 168, -38.5, 0, 1, 1, 0.64);
    desk(p, 226, 410, -90, [0.72, 0.52, 0.4]);
    solid(p, [[238, -90], [290, -90], [289, -94], [239, -94]], [0.82, 0.83, 0.86], 1.1);
    solid(p, [[289, -92], [293, -92], [312, -136], [308, -137]], [0.5, 0.52, 0.58], 1.2);
    solid(p, [[346, -90], [364, -90], [362, -107], [348, -107]], [0.98, 0.95, 0.88], 1.2);
    line(p, [[364, -104], [370, -102], [369, -95], [363, -94]], 1.2);
    this.me.draw(p);
    if (this.pass) burst(p, 312, -318 + (this.pass - 1) * 34, (this.t - this.ran) / 0.6, 6, 16, [1.2, 1.1, 0.8]);
  }
}

// ── 3. 첫 배포 ──
class Launch extends Scene {
  private pet = new Pet();
  private pals = [this.add(friend('head-bob', 'clay', { legs: 'slacks' }), 44, 1, { ...STAND, up: 1, gx: 1 }), this.add(friend('head-short', 'sage', { legs: 'slacks', neck: 'collar', inner: [1, 1, 1] }), 500, 1.02, { ...STAND, up: 1, gx: 1 }, -1)];
  private me = this.add(OUTFIT.leader, 112, 1.1, { ...STAND, up: 1, gx: 1, gy: 0.6, mx: 30, my: -84, ma: -10 });
  private on = -9;
  private go = 0;
  private speed = 0;
  constructor() {
    super();
    this.play(this.starts(), this.cheers());
  }
  tap = (x?: number, y?: number) => {
    if (this.pet.poke(this.t, x, y)) return;
    if (this.on < 0) this.on = this.t;
  };
  done = () => this.go > 104 && this.t - this.on > 4.4;
  target = () => (this.t > 2 && this.on < 0 ? { x: 214, y: -92, r: 24 } : null);
  private *starts(): Script {
    const { me } = this;
    me.to({ mx: 62, my: -96, ma: -10, tilt: 8, head: 8 }, 0.8);
    while (this.on < 0) {
      if (this.t > 7) this.tap();
      yield 0.1;
    }
    me.to({ mx: 78, my: -92, ma: 14, tilt: 13 }, 0.2);
    yield 0.4;
    me.to({ ...STAND, up: 1, gx: 1, gy: 0.3, tilt: 6, head: 4, brow: 0.7 }, 0.5);
    yield 1.3;
    me.hand = me.farHand = 'hand-open';
    me.pace = 24;
    me.to({ mx: 36, my: -138, ma: -70, nx: 46, ny: -134, na: -60, head: -6, smile: 1, brow: 0, tilt: 1 }, 0.35);
    yield 1.6;
    me.pace = 0;
  }
  private *cheers(): Script {
    while (this.go < 40) {
      for (const [i, o] of this.pals.entries()) o.to({ head: 2 + wave(this.t, 2, i * 0.4) * 5, gy: 0.4 }, 0.5);
      yield 0.3;
    }
    for (let j = 0; ; j++) {
      for (const [i, o] of this.pals.entries()) {
        o.hand = o.farHand = 'hand-open';
        o.to(j < 6 ? { mx: 34 + ((i + j) % 2) * 9, my: -130, ma: -70, nx: 42 + ((i + j) % 2) * 8, ny: -126, na: -60, smile: 1, head: -8 } : { ...STAND, up: 1, gx: 1, gy: 0.2, smile: 0.9 }, 0.24);
      }
      yield 0.28;
    }
  }
  protected tick(dt: number) {
    const want = this.on > 0 && this.t - this.on > 0.5 ? 30 + Math.max(0, Math.sin(this.t * 5)) * 26 : 0;
    this.speed += (want - this.speed) * (1 - Math.exp(-dt * 6));
    this.go += this.speed * dt * (1 - clamp((this.go - 80) / 44));
  }
  light(c: Ctx) {
    glow(c, 250, -110, 250, LAMP, 0.35 + 0.3 * clamp(this.go / 60));
  }
  over(c: Ctx) {
    for (let i = 0; i < 6; i++) {
      const q = (this.t / 1.5 + i / 6) % 1;
      if (this.speed > 4) cloud(c, 176 + this.go - q * 62, -58 - q * 40, 6 + q * 15, mix(PAPER, TOON.joy[1], 0.2), 0.7 * during(q, 0, 1, 0.3), i);
    }
    const s = this.t - this.on;
    // 단추를 누르면 상자 위에 있던 행성이가 로켓처럼 날아오릅니다.
    const fly = this.on > 0 ? Math.max(0, s - 0.35) : 0;
    const q = fly / 3.4;
    const [px, py] = [lerp(238, 560, q ** 1.5), -146 - 330 * ease(q * 0.86) + (fly ? Math.sin(this.t * 30) * 0.8 : wave(this.t, 2) * 1.5)];
    for (let i = 1; i < 8; i++) {
      const n = q - i * 0.05;
      if (fly && n > 0 && n < 1) cloud(c, lerp(238, 560, n ** 1.5) - 14, -146 - 330 * ease(n * 0.86) + 34, 5 + i * 2.1, mix(PAPER, TOON.joy[0], 0.1), 0.9 - i * 0.11, i);
    }
    if (q < 1.1) this.pet.draw(c, this.t, 'rocket', px, py, 88 * pop(this.t, 0.5, 0.6), { flip: -1, deg: fly ? lerp(-14, 26, q) : wave(this.t, 2) * 2, tall: fly ? 1 + 0.1 * during(q, 0, 0.4, 0.4) : 1 - 0.1 * during(s, 0, 0.35, 0.3) * +(this.on > 0) });
    if (this.on > 0 && s > 1.2) {
      const [x, y] = [214 + this.go, -190 + wave(this.t, 2) * 3];
      bit(c, 'star-1', x, y, 2.2 * pop(s, 1.2, 0.6), this.t * 14);
    }
  }
  protected paint(p: Painter) {
    for (const o of this.pals) o.draw(p);
    // 반짝이지만 꿈쩍 않는 상자
    const still: Tint = [0.97, 0.95, 0.9];
    solid(p, box(386, -98, 74, 96), still, 1.6);
    solid(p, box(418, -98, 11, 96), [0.88, 0.62, 0.6], 1);
    solid(p, oval(407, -106, 15, 8), [0.88, 0.62, 0.6], 1.2);
    solid(p, oval(440, -106, 15, 8), [0.88, 0.62, 0.6], 1.2);
    solid(p, oval(423, -103, 5, 6), [0.78, 0.5, 0.5], 1);
    this.me.draw(p);
    // 덕지덕지 붙였지만 굴러가는 상자
    const x = 172 + this.go;
    const jolt = Math.sin(this.t * 21) * Math.min(1.5, this.speed * 0.05);
    p.group(x, jolt, Math.sin(this.t * 13) * Math.min(2, this.speed * 0.06), 1, 1, () => {
      const card: Tint = [0.82, 0.63, 0.44];
      solid(p, [[0, -72], [82, -76], [86, -17], [-3, -15]], card, 1.7);
      solid(p, [[10, -106], [50, -101], [54, -74], [8, -73]], [0.74, 0.55, 0.38], 1.5);
      for (const [a, b, w, d] of [[14, -60, 30, 8], [52, -42, 28, -12], [6, -30, 24, 4], [30, -96, 22, -6]]) p.group(a, b, d, 1, 1, () => solid(p, box(0, 0, w, 8), [0.96, 0.92, 0.8], 0.9));
      line(p, [[60, -76], [64, -98], [60, -110]], 1.6);
      solid(p, oval(60, -113, 5), this.on > 0 ? [0.98, 0.78, 0.4] : [0.7, 0.68, 0.66], 1.2);
      solid(p, oval(24, -86, 4.4), [0.15, 0.14, 0.14], 0.8);
      solid(p, oval(42, -85, 3.4), [0.15, 0.14, 0.14], 0.8);
      line(p, this.on > 0 ? [[27, -79], [33, -76], [40, -79]] : [[28, -77], [38, -77]], 1.2);
    });
    for (const w of [16, 66])
      p.group(x + w, -11 + jolt * 0.4, this.go * 6, 1, 1, () => {
        solid(p, oval(0, 0, w > 20 ? 12 : 10), [0.36, 0.35, 0.36], 1.5);
        line(p, [[-8, 0], [8, 0]], 1.1, 1, [6, 6, 6]);
        line(p, [[0, -8], [0, 8]], 1.1, 1, [6, 6, 6]);
      });
    solid(p, box(208, -96, 13, 6), [0.86, 0.42, 0.34], this.on > 0 ? 0 : 1.1, this.on > 0 ? 0 : 1);
  }
}

// ── 4. 테코톡 ──
type Row = { x: number; y: number; k: number; who: number; lag: number };
const ROWS: Row[] = [0, 1].flatMap((r) => Array.from({ length: [9, 7][r] }, (_, i) => ({ x: -66 + r * 28 + i * [82, 110][r], y: [80, 160][r] + seed(i, r + 3) * 8, k: [0.94, 1.34][r], who: (i * 3 + r + 1) % 4, lag: seed(i, r + 6) })));
class TechTalk extends Scene {
  private pet = new Pet();
  private me = this.add(OUTFIT.speaker, 446, 1.1, { ...STAND, mx: 44, my: -92, ma: -20, up: 1, gx: 1 }, -1);
  private slide = 0;
  private turned = 0;
  private clap = -9;
  constructor() {
    super();
    this.me.farHand = 'hand-type';
    this.play(this.talks());
  }
  private next() {
    if (this.slide > 2) return;
    this.slide++;
    this.turned = this.t;
    if (this.slide === 3) this.clap = this.t;
    this.me.hand = 'hand-open';
    this.me.to({ mx: 62, my: -128, ma: -46, head: -9, gy: -0.6, smile: 0.9 }, 0.35);
  }
  tap = (x?: number, y?: number) => {
    if (this.pet.poke(this.t, x, y)) return;
    this.next();
  };
  done = () => this.slide > 2 && this.t - this.turned > 2.6;
  target = () => (this.t > 1.8 && this.slide < 1 ? { x: 236, y: -274, r: 60 } : null);
  private *talks(): Script {
    const { me } = this;
    for (let i = 0; ; i++) {
      if (this.t - this.turned > (this.slide ? 2.6 : 4.4)) this.next();
      if (this.t - this.turned > 1)
        if (this.slide === 3) me.to({ ...STAND, tilt: i % 8 < 3 ? 26 : 3, head: i % 8 < 3 ? 16 : -4, up: 1, gx: 1, gy: 0.4, smile: 1 }, 0.5);
        else me.to(i % 4 < 2 ? { mx: 52, my: -100, ma: -30, nx: 40, ny: -90, head: 0, gy: 0.4, smile: 0.7, tilt: 2 } : { mx: 36, my: -92, ma: 0, nx: 54, ny: -108, na: -40, head: 4, gy: 0.6, smile: 0.5, tilt: 5 }, 0.5);
      yield 0.5;
    }
  }
  light(c: Ctx) {
    glow(c, 238, -270, 250, PAPER, 0.42);
    c.save();
    c.beginPath();
    c.rect(77, -363, 319, 177);
    c.clip();
    c.fillStyle = alpha(PAPER, 0.82);
    c.fillRect(70, -370, 340, 190);
    const s = this.t - this.turned;
    const draw = (pts: Pt[], n: number, color: string, w = 4.6) => {
      const far = clamp(n) * (pts.length - 1);
      if (far <= 0) return;
      c.strokeStyle = color;
      c.lineWidth = w;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      pts.forEach(([x, y], i) => {
        if (i <= far) c.lineTo(x, y);
        else if (i - 1 < far) c.lineTo(lerp(pts[i - 1][0], x, far - i + 1), lerp(pts[i - 1][1], y, far - i + 1));
      });
      c.stroke();
    };
    if (this.slide === 0) {
      pen(c, '테코톡', 236, -284, 66, { color: BLACK, k: pop(this.t, 0.4) });
      draw([[166, -240], [214, -244], [262, -238], [308, -243]], (this.t - 0.9) * 1.6, TOON.fair[1], 6);
    }
    if (this.slide === 1)
      [[110, -326], [206, -270], [302, -326]].forEach(([x, y], i) => {
        c.fillStyle = alpha([TOON.town[1], TOON.dusk[1], TOON.noon[1]][i], 0.6 * clamp(s * 2 - i * 0.5));
        c.fillRect(x, y, 64, 44);
        draw([[x, y], [x + 64, y - 1], [x + 64, y + 44], [x, y + 45], [x, y]], s * 1.6 - i * 0.4, BLACK, 3.4);
        if (i) draw([[x - 30, i === 1 ? y - 6 : y + 50], [x - 6, i === 1 ? y + 12 : y + 34]], s * 1.6 - i * 0.6, BLACK, 3.4);
      });
    if (this.slide === 2) {
      draw([[110, -210], [366, -210]], s * 2, BLACK, 3.4);
      [30, 52, 46, 88, 122].forEach((h, i) => {
        const q = ease((s - 0.2 - i * 0.14) / 0.5);
        c.fillStyle = alpha(i === 4 ? TOON.fair[1] : TOON.town[1], 0.72);
        c.fillRect(126 + i * 48, -211 - h * q, 28, h * q);
      });
    }
    if (this.slide === 3) pen(c, '감사합니다', 236, -272, 54, { color: BLACK, k: pop(s, 0, 0.5) });
    c.restore();
    c.fillStyle = alpha(LAMP, 0.12 + 0.02 * Math.sin(this.t * 1.7));
    for (const x of [238, 452]) {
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
    // 화면 옆에서 행성이가 막대로 짚어 줍니다. 장이 넘어갈 때마다 깡충 뜁니다.
    const j = this.t - this.turned;
    const hop = this.slide && j < 0.6 ? Math.sin((j / 0.6) * Math.PI) * 20 : 0;
    const joy = this.clap > 0 ? Math.abs(Math.sin(this.t * 6)) * 9 : 0;
    this.pet.draw(c, this.t, 'pointer', lerp(-50, this.slide ? 74 : 22, ease((this.t - 0.6) / 0.8)), -124 - hop - joy, 112, { flip: -1, deg: wave(this.t, 1.5) * 5 - (this.slide && j < 1.6 ? 8 : 0), tall: 1 + hop * 0.004 });
    const dark = mix(TOON.stage[0], BLACK, 0.52);
    for (const o of ROWS) fan(c, `back-${o.who}` as Fan, o.x, o.y + wave(this.t, 4, o.lag) * 1.2 - (this.clap > 0 ? Math.abs(Math.sin(this.t * 7 + o.lag * 9)) * 4 : 0), o.k, wave(this.t, 5, o.lag * 3) * 1.6, { wash: [dark, o.k > 1 ? 0.8 : 0.62] });
    if (this.clap > 0)
      for (let i = 0; i < 12; i++) {
        const q = ((this.t - this.clap) / 1.7 + seed(i, 2)) % 1;
        bit(c, i % 2 ? 'star-0' : 'star-1', -10 + seed(i, 3) * 540, -20 - q * 96, 0.9 + seed(i, 4), i * 50 + this.t * 20, during(q, 0, 1, 0.3) * 0.9);
      }
  }
  protected paint(p: Painter) {
    // 떡하니 놓인 대본
    p.group(352, -96, -14, 1, 1, () => solid(p, [[-22, -15], [20, -18], [23, 12], [-19, 15]], [0.98, 0.96, 0.9], 1.3));
    line(p, [[352, -82], [352, -3]], 2.2);
    line(p, [[336, -2], [368, -2]], 2);
    for (let i = 0; i < 3; i++) line(p, [[338, -102 + i * 7], [360 - i * 4, -108 + i * 7]], 0.8, 0.7);
    this.me.draw(p);
  }
}

// ── 5. 데모데이 ──
class Booth extends Scene {
  private pet = new Pet();
  private guest = this.add(friend('head-long', 'ochre', { legs: 'slacks', bag: [0.62, 0.7, 0.9] }), -30, 1.14, { ...STAND, up: 1, gx: 1 });
  private me = this.add(OUTFIT.varsity, 316, 1.14, { ...STAND, up: 1, gx: 1, mx: 26, my: -86, ma: 0, nx: 34, ny: -86 }, -1);
  private pal = this.add(friend('head-short', 'blue', { legs: 'slacks', neck: 'hoodie' }), 440, 1.12, { ...STAND, up: 1, gx: 1 }, -1);
  private step_ = 0; // 0 다가옴, 1 물음, 2 내 대답, 3 다시 물음, 4 팀원의 대답, 5 다짐
  private at_ = 0;
  constructor() {
    super();
    this.guest.bag = 1;
    this.play(this.talks());
  }
  private turn(n: number) {
    this.step_ = n;
    this.at_ = this.t;
  }
  private asked = false;
  tap = (x?: number, y?: number) => {
    if (this.pet.poke(this.t, x, y)) return;
    this.asked = true;
  };
  done = () => this.step_ > 4 && this.t - this.at_ > 2.2;
  target = () => (this.step_ === 1 && this.t - this.at_ > 0.7 && !this.asked ? { x: 122, y: -248, r: 34 } : null);
  private *talks(): Script {
    const { guest, me, pal } = this;
    guest.pace = 74;
    while (guest.x < 96) yield 0.03;
    guest.pace = 0;
    this.turn(1);
    guest.hand = 'hand-open';
    guest.to({ mx: 42, my: -112, ma: -50, head: -3, smile: 0.4 }, 0.4);
    me.to({ smile: 0.8, head: -2 }, 0.4);
    for (let s = 0; s < 4 && !this.asked; s += 0.05) yield 0.05;
    this.turn(2);
    me.hand = 'hand-open';
    me.to({ mx: 50, my: -104, ma: -30, smile: 0.8 }, 0.35);
    guest.to({ head: 6 }, 0.3);
    yield 2.1;
    this.turn(3);
    guest.to({ mx: 50, my: -122, ma: -60, head: 2, brow: 0.6 }, 0.35);
    me.to({ mx: 30, my: -96, ma: -100, head: 6, smile: -0.3, brow: 0.7, up: 1, gy: 0.4 }, 0.5);
    yield 1.6;
    this.turn(4);
    pal.hand = 'hand-open';
    pal.pace = 26;
    pal.to({ mx: 58, my: -112, ma: -40, smile: 0.8, head: -2, tilt: 5 }, 0.4);
    me.hand = 'hand-type';
    me.to({ ...STAND, up: 0, head: 17, smile: -0.4, eye: 0.8 }, 0.8);
    yield 0.7;
    pal.pace = 0;
    for (let i = 0; i < 5; i++) {
      pal.to({ mx: i % 2 ? 50 : 62, my: i % 2 ? -104 : -118 }, 0.35);
      guest.to({ head: i % 2 ? 9 : 1, smile: 0.8, gx: 1 }, 0.35);
      yield 0.5;
    }
    this.turn(5);
    me.to({ up: 1, gx: 1, gy: 0, head: -4, smile: 0, brow: -0.6, eye: 1, tilt: 1 }, 0.9);
    me.hand = 'hand-fist';
    me.to({ mx: 30, my: -92, ma: -80 }, 0.7);
  }
  light(c: Ctx) {
    glow(c, 270, -150, 260, LAMP, 0.36);
  }
  over(c: Ctx) {
    const s = this.t - this.at_;
    const n = this.step_;
    const out = (sec: number) => 1 - span(s, sec - 0.2, sec);
    // 책상 위의 행성이. 말문이 막히면 같이 머리를 싸매고, 끝에는 두 팔을 들어 응원합니다.
    const pose: PlanetPose = n === 3 || n === 4 ? 'steam' : n === 5 ? 'antennae' : 'sitting';
    const fresh = n === 3 || n === 5 ? pop(s, 0, 0.4) : pop(this.t, 0.4, 0.6);
    const lift = n === 5 ? Math.abs(Math.sin(this.t * 5)) * 9 : 0;
    const rise = ease((this.t - 0.6) / 0.6) * (n === 3 || n === 4 ? 0.42 : n === 5 ? 1 : 0.62);
    c.save();
    c.beginPath();
    c.rect(100, -400, 160, 309);
    c.clip();
    this.pet.draw(c, this.t, pose, 212, lerp(-50, -140, rise) - lift + wave(this.t, 2.6) * 1.6, 86 * (0.8 + 0.2 * fresh), { deg: n === 3 || n === 4 ? Math.sin(this.t * 9) * 2.4 : wave(this.t, 2) * 3, tall: 1 + lift * 0.006 });
    c.restore();
    if (n === 1 || n === 3) bubble(c, 122, -248 + wave(this.t, 2) * 2, 58, 52, pop(s, 0.1, 0.4), -1, () => pen(c, '?', 0, 3, 46, { color: BLACK }));
    if (n === 2) bubble(c, 262, -262, 164, 46, pop(s, 0.1, 0.4) * out(2.1), 1, () => pen(c, '이런 서비스예요!'.slice(0, Math.max(0, Math.floor((s - 0.2) * 14))), 0, 1, 24, { color: BLACK }));
    if (n === 4)
      bubble(c, 352, -274, 150, 70, pop(s, 0.5, 0.4) * out(3.2), 1, () => {
        c.strokeStyle = BLACK;
        c.lineWidth = 3;
        c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const q = clamp((s - 0.7) * 1.3 - i * 0.8);
          if (!q) continue;
          c.beginPath();
          for (let j = 0; j <= 14 * q; j++) c.lineTo(-54 + j * 7.4, -18 + i * 17 + Math.sin(j * 1.7 + i) * 1.8);
          c.stroke();
        }
      });
  }
  protected paint(p: Painter) {
    this.guest.draw(p);
    this.pal.draw(p);
    this.me.draw(p);
    // 부스 책상. 우리 서비스의 이름과 노트북이 놓여 있습니다.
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

// ── 6. 마음의 내력 ──
const TOP = 860;
class Cloud extends Scene {
  private pet = new Pet();
  private me = this.add({ ...OUTFIT.now }, 240, 1.16, { ...SIT, up: 1, gx: 1, gy: -0.7, head: -14, smile: 0.7 });
  private high = 0;
  private want = 0;
  private puff = 1;
  private taps = 0;
  private drop = -9;
  private land = -9;
  constructor() {
    super();
    this.play(this.rises());
  }
  tap = (x?: number, y?: number) => {
    if (this.pet.poke(this.t, x, y)) return;
    if (this.drop > 0) return;
    this.taps++;
    this.puff += 0.24;
    this.want = Math.min(TOP, this.want + 300);
    this.me.to({ hy: -8 }, 0.12);
    this.me.to({ smile: 1, head: -20 }, 0.4);
  };
  done = () => this.land > 0 && this.me.x > 320;
  target = () => (this.t > 1.8 && this.taps < 1 && this.drop < 0 ? { x: 270, y: 6, r: 32 } : null);
  get up() {
    return clamp(this.high / TOP);
  }
  private *rises(): Script {
    const { me } = this;
    while (this.high < TOP - 30) {
      if (this.t > 1.2) this.want = Math.min(TOP, this.want + 18);
      this.puff = Math.min(1.9, this.puff + 0.008);
      yield 0.1;
    }
    me.to({ ...SIT, up: 1, gx: 1, gy: -1, head: -20, smile: 1, tilt: -3 }, 0.6);
    yield 1.5;
    this.drop = this.t;
    me.hand = me.farHand = 'hand-open';
    me.to({ mx: 62, my: -132, ma: -80, nx: 74, ny: -126, na: -70, smile: 0, wow: 1, brow: 1, head: -12, ax: 92, ay: -40, bx: 104, by: -44 }, 0.22);
    while (this.land < 0) yield 0.02;
    me.hand = me.farHand = 'hand-type';
    me.to({ ...SIT, tilt: 12, head: 24, up: 0, eye: 0, wow: 0, brow: 0.6, smile: -0.4, my: -20, mx: 58, nx: 66, ny: -22 }, 0.14, 0.3);
    yield 1.3;
    me.to({ eye: 1, head: 12, up: 1, gx: 1, gy: 0.2, brow: 0, smile: 0 }, 0.9);
    yield 1;
    me.to({ ...STAND, up: 1, gx: 1, gy: -0.3, head: -4 }, 0.8);
    yield 1.1;
    for (let i = 0; i < 3; i++) {
      me.to({ mx: 12, my: i % 2 ? -62 : -78, ma: 60, head: 8 }, 0.18); // 바지를 털고
      yield 0.2;
    }
    me.to({ ...STAND, up: 1, gx: 1, head: -5, smile: 0.4 }, 0.5);
    me.pace = 34;
  }
  protected tick(dt: number) {
    if (this.drop < 0) this.high += (this.want - this.high) * (1 - Math.exp(-dt * 1.5));
    else if (this.land < 0) {
      this.high -= dt * (260 + (this.t - this.drop) * 1500);
      if (this.high <= 0) [this.high, this.land] = [0, this.t];
    }
    if (this.me.x > 344) this.me.pace = 0;
  }
  under(c: Ctx) {
    const { up, high } = this;
    for (let i = 0; i < 120; i++) star(c, i, -200 + seed(i) * 900, -440 + ((seed(i, 2) * 620 + high * 0.12) % 620), 0.8 + seed(i, 3) * 1.6, clamp(up * 1.7 - 0.2) * (0.5 + 0.4 * Math.sin(this.t + i)));
    const shake = this.land > 0 ? Math.sin((this.t - this.land) * 60) * 7 * Math.exp(-(this.t - this.land) * 7) : 0;
    c.save();
    c.translate(0, shake);
    for (let i = 0; i < 9; i++) cloud(c, -120 + ((i * 263) % 800), -330 - i * 118 + high * (0.62 + (i % 3) * 0.14), 24 + seed(i, 4) * 20, mix(TOON.dawn[1], PAPER, 0.72), 0.6, i);
    // 멀어지는 언덕과 집들
    const y = high * 0.9;
    if (y < 520) {
      const hill = (d: number, h: number, color: string, w: number) => rough(c, [...Array.from({ length: 40 }, (_, i): Pt => [-260 + i * 28, d + y - h * (0.5 + 0.5 * Math.sin(i * 0.31 + h)) - Math.sin(i * 0.9) * 2]), [900, 400 + y], [-300, 400 + y]], color, w);
      hill(-24, 78, mix(TOON.dawn[0], TOON.deep[1], 0.2), 1.5);
      for (let i = 0; i < 8; i++) {
        const x = -150 + i * 98 + seed(i, 5) * 40;
        const w = 26 + seed(i, 6) * 18;
        const roof = y - 40 - seed(i, 7) * 10;
        rough(c, [[x, y - 14], [x, y - 40 - seed(i, 7) * 10], [x + w / 2, y - 58 - seed(i, 7) * 12], [x + w, y - 40 - seed(i, 7) * 10], [x + w, y - 14]], mix(TOON.dawn[0], TOON.dawn[1], 0.3 + seed(i, 8) * 0.4), 1.4);
        rough(c, [[x - 4, roof + 1], [x + w / 2, roof - 21 - seed(i, 7) * 3], [x + w + 4, roof + 1]], mix(TOON.fair[0], TOON.dusk[0], seed(i, 9)), 1.4);
        rough(c, [[x + w * 0.36, roof + 8], [x + w * 0.64, roof + 8], [x + w * 0.64, roof + 17], [x + w * 0.36, roof + 17]], LAMP, 1);
      }
      c.lineCap = 'round';
      for (let i = 0; i < 90; i++) {
        const x = -200 + seed(i, 12) * 960;
        const q = -24 + y - 78 * (0.5 + 0.5 * Math.sin(((x + 260) / 28) * 0.31 + 78)) + 6 + seed(i, 13) * 46;
        if (q > y - 6) continue;
        c.strokeStyle = alpha(i % 3 ? BLACK : PAPER, i % 3 ? 0.3 : 0.24);
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(x, q);
        c.lineTo(x + 7 + seed(i, 14) * 10, q - 5 - seed(i, 15) * 6);
        c.stroke();
      }
      hill(4, 12, mix(TOON.green[0], TOON.dawn[0], 0.42), 1.8);
      c.strokeStyle = alpha(BLACK, 0.5);
      c.lineWidth = 1.2;
      for (let i = 0; i < 110; i++) {
        const [a, b] = [-200 + seed(i, 9) * 940, 14 + y + seed(i, 10) * 90];
        c.beginPath();
        c.moveTo(a, b);
        c.lineTo(a + 3, b - 5 - seed(i, 11) * 8);
        c.stroke();
      }
    }
    c.restore();
    // 나를 태운 구름
    if (this.drop < 0) cloud(c, 270, 30 + wave(this.t, 3) * 3, 40 * this.puff * Math.min(1, 0.4 + this.t * 0.5), mix(PAPER, LAMP, 0.16), 1, 3);
    else {
      const s = this.t - this.drop;
      for (let i = 0; i < 8; i++) if (s < 1) cloud(c, 270 + (i - 3.5) * 40 * (0.6 + s * 1.6), 20 - s * 420 + seed(i, 2) * 30, 20 * (1 - s * 0.7), mix(PAPER, LAMP, 0.16), 1 - s, i);
    }
  }
  over(c: Ctx) {
    const s = this.t - this.land;
    // 오를 때는 곁을 한 바퀴 날고, 떨어진 뒤에는 옆에서 아령을 들며 내력을 쌓습니다.
    const q = (this.t - 2.2) / 5;
    if (this.drop < 0 && q > 0 && q < 1) this.pet.draw(c, this.t, 'fly-body', lerp(-60, 560, q), -250 + Math.sin(q * Math.PI * 2) * 44, 118, { deg: Math.cos(q * Math.PI * 2) * 14 });
    if (this.land > 0 && s > 1.6) {
      const lift = Math.max(0, Math.sin((s - 2.2) * 2.6));
      const k = pop(s, 1.6, 0.6);
      c.fillStyle = alpha(BLACK, 0.2);
      c.beginPath();
      c.ellipse(130, 12, 40 * k, 6, 0, 0, 7);
      c.fill();
      this.pet.draw(c, this.t, 'dumbbell', 130, -44 - lift * 13, 112 * k, { deg: Math.sin(s * 14) * 1.2 * lift, tall: 1 + (lift - 0.4) * 0.06 });
    }
    if (this.land > 0 && s < 1.4) {
      for (let i = 0; i < 8; i++) cloud(c, 286 + (i - 3.5) * 32 * ease(s * 1.8), 0 - ease(s) * 14 * (i % 3), 15 * (1 - s / 1.6), mix(TOON.dawn[1], PAPER, 0.5), 0.9 * (1 - s / 1.4), i + 4);
      pen(c, '쿵', 356, -176 - ease(s * 2) * 14, 62, { a: 1 - span(s, 0.9, 1.4), k: pop(s, 0, 0.25), deg: 8, color: BLACK });
    }
  }
  protected paint(p: Painter) {
    const { me } = this;
    const sit = this.drop < 0 ? 6 + wave(this.t, 3) * 3 : 0;
    p.group(0, sit, 0, 1, 1, () => me.draw(p));
    if (this.land > 0) burst(p, 290, -14, (this.t - this.land) / 0.6, 8, 34, LIGHT);
  }
}

const SKY: Duo = TOON.dawn;
/** 칸 이름은 tales.ts 의 짜임, public/about/toon/still-이름.webp 와 함께 씁니다. */
export const PANELS: Record<string, Spec> = {
  drop: { make: () => new Drop(), set: 'myroom', sky: TOON.noon, cam: (u) => view(lerp(250, 270, u), -176, lerp(540, 480, ease(u)), 390) },
  pairup: { make: () => new PairUp(), set: 'table', sky: TOON.green, cam: (u) => pan(view(262, -172, 540, 410), view(268, -178, 460, 380), ease(u * 1.2)) },
  launch: { make: () => new Launch(), set: 'classroom', sky: TOON.joy, cam: (u) => pan(view(262, -128, 580, 360), view(276, -118, 540, 330), ease(u)) },
  techtalk: { make: () => new TechTalk(), set: 'hall', sky: TOON.stage, cam: (u) => view(lerp(262, 270, u), lerp(-152, -146, u), lerp(520, 480, ease(u)), 400) },
  booth: { make: () => new Booth(), set: 'festival', sky: duo(TOON.fair, TOON.joy, 0.35), cam: (u) => pan(view(250, -140, 560, 370), view(256, -136, 500, 340), ease(u)) },
  cloud: { make: () => new Cloud(), sky: (s) => duo(SKY, TOON.late, (s as Cloud).up), cam: () => view(272, -130, 480, 420), light: { dim: 0.4 } },
};
