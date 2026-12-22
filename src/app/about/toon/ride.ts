/**
 * 우아한테크코스에 다니던 등굣길. 지하철은 늘 만원이었고, 버스에서는 무릎 위에 노트북을 펴고 졸다 깨다 하며 두드렸습니다.
 * 얼마나 멀었는지는 글로 적지 않습니다. 갈아탈 때마다 다른 색 열차가 지나가고, 노선도 옆 시계가 두 바퀴를 돌고, 깜깜하던 창밖이 조금씩 밝아집니다.
 * 승객은 배경과 같은 색으로만 칠하고(scripts/ink/crowd.py), 색이 있는 사람은 나 하나입니다.
 */
import { PAPER, PENCILS, TOON } from '@ds/tokens';
import { clamp, during, ease, lerp, span, type Painter, type Pt, type Script } from '../puppet/painter';
import { laptop, lapOf, onKeys } from '../puppet/person';
import { BENCH, OUTFIT, Scene, pop, wave } from '../puppet/scenes';
import { RIDE } from './pages';
import { BLACK, LAMP, SET, alpha, bit, deep, duo, glow, mix, rider, scenery, seed, type Duo, type Rider } from './set';

type Ctx = CanvasRenderingContext2D;
type One = { who: Rider; x: number; flip: number; k: number; y: number; lag: number };
const FACES: Rider[] = ['rider-1', 'rider-3', 'rider-0', 'rider-4', 'rider-2'];
const row = (xs: number[], y: number, k: number, from = 0): One[] => xs.map((x, i) => ({ who: FACES[(i + from) % 5], x, flip: (i + from) % 3 === 1 ? -1 : 1, k: k * (0.95 + seed(i, from + 3) * 0.1), y: y + seed(i, from) * 9, lag: seed(i, from + 7) }));

const LINE = [PENCILS.blue, PENCILS.sage, PENCILS.clay, PENCILS.ochre];
const PASS = 1.15; // 열차가 눈앞을 지나가는 시간
/** 사람들 사이에 끼어 가는 길. 역에서 더 밀려 들어오고, 두 번 갈아타는 동안 사람이 줄고 창밖이 밝아집니다. */
export class Subway extends Scene {
  private me = this.add(OUTFIT.commute, 262, 1.5, { hx: 0, hy: -76, tilt: 1, curve: 6, tall: 71, wb: 18.5, wm: 17.5, wt: 17.5, hem: 11, rx: 0, ry: 0, thigh: 36, shin: 33, far: 1, ax: -4, ay: -9, bx: 7, by: -9, mx: 20, my: -118, ma: -92, nx: 26, ny: -120, na: -92, up: 1, over: 1, head: 2 });
  private far = row([-20, 46, 112, 178, 330, 400, 468, 540], -112, 1.4);
  private near = row([20, 118, 196, 338, 420, 508], -98, 1.58, 2);
  private more = row([640, 690, 742], -90, 1.62, 4);
  private go = 0; // 지나온 길
  private speed = 1;
  private lean = 0;
  private leanSpeed = 0;
  private push = 0;
  constructor() {
    super();
    this.me.bag = 1;
    this.me.hand = this.me.farHand = 'hand-fist'; // 가방끈을 두 손으로 붙듭니다
    this.play(this.rides());
  }
  private *rides(): Script {
    const { me } = this;
    for (;;) {
      const s = this.stop;
      if (this.leg === 1) me.to({ up: 1, gx: wave(this.t, 4) > 0 ? 1 : -0.6, gy: -0.5, eye: 0.75, wow: 0, brow: 0.5, smile: -0.2, head: -5 + wave(this.t, 2.2) * 2, tilt: -2 }, 0.6);
      else if (this.leg === 2) {
        // 서서 꾸벅꾸벅 좁니다
        const d = (this.t % 3.4) / 3.4;
        me.to(d < 0.72 ? { up: 0, eye: 0, wow: 0, brow: 0, smile: 0, head: 4 + 21 * ease(d / 0.72), tilt: 3 + 3 * d } : { up: 0, eye: 0.6, head: 0, tilt: 1 }, d < 0.72 ? 0.5 : 0.16);
      } else if (s < 0.05 && this.push < 0.15) me.to({ up: 1, gx: -0.4, gy: 0.5, head: 3 + wave(this.t, 3) * 2, brow: 0, wow: 0, smile: 0, tilt: 1 }, 0.6);
      else if (this.push < 0.15) me.to({ up: 1, gx: 1, gy: 0, head: -3, brow: 0.8 }, 0.4);
      else if (this.push < 0.96) me.to({ up: 1, gx: 1, wow: 0.9, brow: 1, head: -10, tilt: -7 }, 0.25, 0.2);
      else me.to({ up: 0, eye: 0.2, wow: 0, brow: -0.6, smile: -0.5, head: 5, tilt: -2 }, 0.6);
      yield 0.12;
    }
  }
  /** 역에 선 정도 */
  private get stop() {
    return this.leg ? 0 : span(this.s, 1, 1.9) * (1 - span(this.s, 3.9, 4.8));
  }
  private get s() {
    return this.u * RIDE.secs;
  }
  /** 몇 번째 열차인지. 지나가는 열차가 화면을 다 가린 순간에 바뀝니다. */
  private get leg() {
    return RIDE.change.filter((at) => this.s > at).length;
  }
  air = () => 0.35 + 0.65 * this.speed;
  protected tick(dt: number) {
    const was = this.speed;
    this.speed += (1 - this.stop - this.speed) * (1 - Math.exp(-dt * 2.4));
    this.go += this.speed * dt;
    // 속도가 바뀌면 모두가 한쪽으로 쏠렸다가 돌아옵니다.
    const pull = ((this.speed - was) / Math.max(dt, 0.001)) * -11;
    this.leanSpeed += ((pull - this.lean) * 34 - this.leanSpeed * 6.4) * dt;
    this.lean = clamp(this.lean + this.leanSpeed * dt, -11, 11);
    const goal = [span(this.s, 2, 3), 0.8, 0.12][this.leg];
    this.push += (goal - this.push) * (1 - Math.exp(-dt * 5));
  }
  private sway(lag: number) {
    return this.lean * (0.8 + lag * 0.5) + (Math.sin(this.t * 5.3 + lag * 6) * 0.5 + Math.sin(this.t * 2.1 + lag * 3) * 0.7) * (0.3 + this.speed);
  }
  private crowd(c: Ctx, all: One[], wash: readonly [string, number] | undefined, squeeze: number) {
    for (const [i, o] of all.entries()) {
      if (this.leg === 2 && (i * 2 + all.length) % 5 > 1) continue; // 끝으로 갈수록 자리가 납니다
      const deg = this.sway(o.lag);
      const bob = Math.abs(Math.sin(this.t * 6 + o.lag * 9)) * 1.1 * this.speed;
      rider(c, this.leg ? FACES[(FACES.indexOf(o.who) + this.leg * 2) % 5] : o.who, o.x - squeeze * (0.3 + clamp((o.x - 60) / 480)) * 26, o.y - bob, o.k, deg, { flip: this.leg === 1 ? -o.flip : o.flip, squash: 1 - squeeze * 0.07, wash });
    }
  }
  under(c: Ctx) {
    // 창밖. 굴속 불빛이 지나가다가 역에 들어서면 환해집니다.
    const lit = this.stop;
    if (this.leg === 2) {
      // 땅 위로 올라온 마지막 열차. 하늘이 트기 시작합니다.
      const g = c.createLinearGradient(0, -340, 0, -170);
      g.addColorStop(0, mix(TOON.late[1], TOON.dawn[0], 0.5));
      g.addColorStop(1, mix(TOON.dawn[1], TOON.dawn[0], 0.15));
      c.fillStyle = g;
      c.fillRect(-60, -340, 640, 220);
      scenery(c, 0, -60, -312, 640, 142, this.go * 60, 0.72);
      return;
    }
    c.fillStyle = mix(deep(TOON.wash, 0.5), TOON.day[1], lit * 0.8);
    c.fillRect(-60, -340, 640, 220);
    c.fillStyle = alpha(LAMP, 0.75 * (1 - lit));
    for (let i = 0; i < 4; i++) {
      const x = 620 - (((this.go * 620 + i * 190) % 760) + 760) % 760;
      const w = 10 + 74 * this.speed;
      c.fillRect(x, -300 + (i % 2) * 5, w, 5);
      c.fillRect(x + 40, -218, w * 0.7, 3);
    }
  }
  light(c: Ctx) {
    this.crowd(c, this.far, [mix(TOON.wash[0], TOON.wash[1], 0.4), 0.56], this.push);
    // 손잡이
    const ink = deep(TOON.wash, 0.24);
    for (let i = 0; i < 8; i++) {
      const [x, y] = [-14 + i * 78, -335];
      const a = ((this.sway(seed(i)) * 1.7 + 2) * Math.PI) / 180;
      const [ex, ey] = [x - Math.sin(a) * 30, y + Math.cos(a) * 30];
      c.strokeStyle = ink;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(ex, ey);
      c.stroke();
      c.lineWidth = 3.8;
      c.beginPath();
      c.ellipse(ex - Math.sin(a) * 9, ey + 9, 8.6, 9.6, a, 0, 7);
      c.stroke();
    }
    this.crowd(c, this.near, [TOON.wash[0], 0.2], this.push);
  }
  over(c: Ctx) {
    // 나를 밀며 들어오는 사람들과, 화면 바로 앞을 가린 어깨들
    const x = this.leg === 2 ? 120 : lerp(0, -208, this.push);
    for (const o of this.more) rider(c, o.who, o.x + x, o.y + 6, o.k, this.sway(o.lag) - (1 - Math.abs(this.push * 2 - 1)) * 7, { flip: -1, wash: [TOON.wash[0], 0.12] });
    const dark = [deep(TOON.wash, 0.34), 0.66] as const;
    const bump = Math.sin(this.push * Math.PI) * 14;
    rider(c, 'rider-6', 44 - bump * 0.4, 74, 2.25, this.sway(0.2) * 0.8, { wash: dark });
    rider(c, 'rider-5', 402 - bump, 92, 2.3, this.sway(0.7) * 0.8, { wash: dark });
    if (this.leg < 2) rider(c, 'rider-6', 556 - bump, 60, 2.1, this.sway(0.5) * 0.8, { wash: dark, flip: -1 });
    RIDE.change.forEach((at, i) => {
      const q = (this.s - at) / PASS + 0.5;
      if (q > 0 && q < 1) this.train(c, lerp(660, -1720, q), LINE[i + 1], i % 2 ? -1 : 1);
    });
  }
  /** 갈아탈 열차가 눈앞을 가리며 지나갑니다. 노선도와 같은 색 띠를 둘렀습니다. */
  private train(c: Ctx, from: number, color: string, way: 1 | -1) {
    const [w, y0, y1] = [1560, -400, 40];
    c.save();
    if (way < 0) {
      c.translate(520, 0);
      c.scale(-1, 1);
    }
    c.translate(from, Math.sin(this.t * 40) * 0.8);
    c.beginPath();
    c.moveTo(26, y0);
    c.lineTo(w - 26, y0);
    c.quadraticCurveTo(w, y0 + 200, w, y1);
    c.lineTo(0, y1);
    c.quadraticCurveTo(0, y0 + 200, 26, y0);
    c.clip();
    const body = mix(TOON.wash[1], TOON.day[1], 0.42);
    c.fillStyle = body;
    c.fillRect(0, y0, w, y1 - y0);
    // 마른 붓이 지나간 결
    for (let i = 0; i < 90; i++) {
      const y = lerp(y0, y1, seed(i, 3));
      const x = seed(i, 4) * w;
      c.fillStyle = alpha(i % 3 ? deep(TOON.wash, 0.6) : TOON.day[1], 0.1 + seed(i, 5) * 0.12);
      c.fillRect(x, y, 90 + seed(i, 6) * 420, 1 + seed(i, 7) * 2.4);
    }
    for (let i = 0; i < 6; i++) {
      const x = 44 + i * 256;
      c.fillStyle = mix(LAMP, TOON.day[1], 0.34);
      c.fillRect(x, -322, 168, 128);
      c.save();
      c.beginPath();
      c.rect(x, -322, 168, 128);
      c.clip();
      c.fillStyle = deep(TOON.wash, 0.4);
      for (let n = 0; n < 5; n++) {
        const [px, k] = [x + 18 + n * 33, 0.9 + seed(i * 5 + n, 8) * 0.3];
        c.beginPath();
        c.ellipse(px, -224 - 14 * k, 15 * k, 16 * k, 0, 0, 7);
        c.ellipse(px, -186, 25 * k, 28 * k, 0, 0, 7);
        c.fill();
      }
      // 빠르게 지나가 옆으로 쓸린 자국
      for (let n = 0; n < 26; n++) {
        const y = lerp(-320, -198, seed(i * 31 + n, 14));
        c.fillStyle = alpha(n % 3 ? mix(LAMP, TOON.day[1], 0.5) : deep(TOON.wash, 0.5), 0.14 + seed(n, 15) * 0.2);
        c.fillRect(x + seed(i * 31 + n, 16) * 110, y, 24 + seed(n, 17) * 70, 1.2 + seed(n, 18) * 2.6);
      }
      c.restore();
      c.fillStyle = body;
      c.fillRect(x - 6, -194, 184, 60);
      c.strokeStyle = BLACK;
      c.lineWidth = 3.4;
      for (const [w2, o] of [[3.2, 0], [1.2, 2.2]]) {
        c.lineWidth = w2;
        c.beginPath();
        c.moveTo(x + 9 - o, -322 + o);
        c.quadraticCurveTo(x + 84, -324 - o, x + 160, -321);
        c.quadraticCurveTo(x + 169 + o, -319, x + 168, -308);
        c.quadraticCurveTo(x + 170, -258, x + 168 - o, -204);
        c.quadraticCurveTo(x + 167, -194 + o, x + 157, -194);
        c.quadraticCurveTo(x + 84, -192 - o, x + 10, -194 + o);
        c.quadraticCurveTo(x - o, -195, x, -206);
        c.quadraticCurveTo(x - 2, -258, x + o, -310);
        c.quadraticCurveTo(x + 1, -321, x + 9 - o, -322 + o);
        c.moveTo(x + 212 + o, y0);
        c.quadraticCurveTo(x + 209, -180, x + 212 - o, y1);
        c.stroke();
      }
    }
    for (let j = 0; j < 4; j++) {
      c.fillStyle = alpha(color, 0.62);
      c.fillRect(-10, -166 + j * 8, w + 20, 14);
    }
    c.restore();
  }
  protected paint(p: Painter) {
    const deg = this.sway(0.35) * 0.9;
    p.group(262 - this.push * 13, 0, deg, 1 - this.push * 0.05, 1 + this.push * 0.02, () => p.group(-262, 0, 0, 1, 1, () => this.me.draw(p)));
  }
}

// ── 갈아타는 길 ──
const STOPS: Pt[] = [[112, -34], [232, -70], [356, -28], [480, -72], [612, -34]];
/** 역마다 닿는 때(초). 지하철 칸에서 열차가 지나가는 때와 맞습니다. */
const REACH = [0.8, ...RIDE.change, RIDE.secs + 0.2].map((at, i) => (i ? at + RIDE.lead : at)).concat(RIDE.secs + RIDE.lead + 4);
const way = (n: number): Pt => {
  const q = clamp(n) * 4;
  const i = Math.min(3, Math.floor(q));
  const e = q - i;
  const [a, b] = [STOPS[i], STOPS[i + 1]];
  return [lerp(a[0], b[0], e), lerp(a[1], b[1], ease(e))];
};
/** 노선도. 역을 지날 때마다 선의 색이 바뀌고, 마지막에는 버스로 갈아탑니다. */
export class Route extends Scene {
  private get s() {
    return this.u * (RIDE.secs + RIDE.lead + 4);
  }
  private get far() {
    // 역마다 잠깐 섭니다
    const i = Math.max(0, REACH.findLastIndex((at) => this.s >= at));
    return i >= 4 ? 1 : (i + ease((this.s - REACH[i] - 0.5) / (REACH[i + 1] - REACH[i] - 0.6))) / 4;
  }
  /** 바늘이 두 바퀴를 도는 시계와, 별이 지고 해가 떠오르는 하늘 */
  private time(c: Ctx, far: number) {
    const turn = far * 2;
    const [x, y, r] = [24, -52, 32];
    c.save();
    c.translate(x, y);
    // 지나간 시간만큼 색연필로 채워집니다. 두 번째 바퀴는 더 진합니다.
    for (let lap = 0; lap < 2; lap++) {
      const q = clamp(turn - lap);
      if (q <= 0) continue;
      c.strokeStyle = alpha(PENCILS.ochre, 0.62);
      c.lineWidth = 2.4;
      c.beginPath();
      for (let i = 0; i <= q * 62; i++) {
        const a = (i / 62) * Math.PI * 2 - Math.PI / 2;
        const [r0, r1] = [5 + seed(i, lap) * 3, r - 5 - seed(i, lap + 3) * 4];
        c.moveTo(Math.cos(a + lap * 0.05) * r0, Math.sin(a + lap * 0.05) * r0);
        c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      }
      c.stroke();
    }
    c.strokeStyle = c.fillStyle = BLACK;
    for (const [w, o] of [[2.6, 0], [1.1, 1.6]]) {
      c.lineWidth = w;
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2.06 + o;
        c.lineTo(Math.cos(a) * (r + Math.sin(i * 1.3 + o) * 0.7), Math.sin(a) * (r + Math.cos(i * 1.7) * 0.7));
      }
      c.stroke();
    }
    c.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const n = i % 3 ? 3 : 6;
      c.beginPath();
      c.moveTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
      c.lineTo(Math.cos(a) * (r - 3 - n), Math.sin(a) * (r - 3 - n));
      c.stroke();
    }
    for (const [a, len, w] of [[turn * Math.PI * 2, r - 9, 2.6], [((6.2 + turn) / 12) * Math.PI * 2, r - 17, 3.8]]) {
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(-Math.sin(a) * 4, Math.cos(a) * 4);
      c.lineTo(Math.sin(a) * len, -Math.cos(a) * len);
      c.stroke();
    }
    c.beginPath();
    c.arc(0, 0, 3, 0, 7);
    c.fill();
    c.restore();
    // 노선 위 하늘. 별이 하나씩 지고, 길 끝에서 해가 올라옵니다.
    for (let i = 0; i < 9; i++) {
      const n = (i + 0.5) / 9;
      const a = 0.85 * (1 - span(far, n - 0.16, n + 0.1)) * (0.7 + 0.3 * Math.sin(this.t * 2 + i * 1.7));
      if (a > 0.02) this.twinkle(c, 128 + n * 420, -106 - seed(i, 12) * 14, 3.4 + seed(i, 13) * 2.2, a);
    }
    const up = span(far, 0.5, 1);
    if (up > 0) {
      c.save();
      c.beginPath();
      c.rect(540, -150, 120, 104);
      c.clip();
      bit(c, 'sun', 598, lerp(-20, -92, ease(up)), 0.42, this.t * 5);
      c.restore();
    }
  }
  private twinkle(c: Ctx, x: number, y: number, r: number, a: number) {
    c.strokeStyle = alpha(BLACK, a);
    c.lineWidth = 1.7;
    c.beginPath();
    for (const [dx, dy] of [[1, 0], [0, 1], [0.55, 0.55], [0.55, -0.55]]) {
      c.moveTo(x - dx * r, y - dy * r);
      c.lineTo(x + dx * r, y + dy * r);
    }
    c.stroke();
  }
  light(c: Ctx) {
    const { far } = this;
    c.lineCap = c.lineJoin = 'round';
    const draw = (from: number, to: number, color: string, w: number, a: number) => {
      if (to <= from) return;
      // 색연필로 여러 번 겹쳐 그은 선
      for (let j = 0; j < 4; j++) {
        c.strokeStyle = alpha(color, a);
        c.lineWidth = w * (0.34 + seed(j, 2) * 0.3);
        c.beginPath();
        for (let n = from; n <= to + 0.0001; n += 0.006) {
          const [x, y] = way(Math.min(n, to));
          c.lineTo(x + Math.sin(n * 70 + j * 2) * 0.7, y + (j - 1.5) * w * 0.2 + Math.sin(n * 46 + j * 5) * 0.8);
        }
        c.stroke();
      }
    };
    this.time(c, far);
    draw(0, 1, BLACK, 5, 0.1);
    // 갈아타는 역 사이에 지나친 작은 역들
    for (let i = 0; i < 32; i++) {
      if (i % 8 === 0) continue;
      const [x, y] = way(i / 32);
      const on = far > i / 32;
      c.strokeStyle = alpha(BLACK, on ? 0 : 0.28);
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x, y - 5);
      c.lineTo(x + 0.6, y + 5);
      c.stroke();
    }
    for (let i = 0; i < 4; i++) draw(i / 4, Math.min(far, (i + 1) / 4), LINE[i], 13, 0.7);
    c.fillStyle = PAPER;
    for (let i = 0; i < 32; i++) {
      if (i % 8 === 0 || far <= i / 32) continue;
      const [x, y] = way(i / 32);
      c.beginPath();
      c.arc(x, y, 2.1, 0, 7);
      c.fill();
    }
    STOPS.forEach(([x, y], i) => {
      const on = span(far * 4, i - 0.1, i + 0.06);
      rider(c, 'node', x, y, 1.25 + 0.5 * on + 0.5 * Math.sin(on * Math.PI));
    });
    const [x, y] = way(far);
    const [bx, by] = way(far + 0.01);
    const moving = clamp(Math.abs(bx - x) + Math.abs(by - y));
    rider(c, far > 0.752 ? 'coach' : 'metro', x, y - 12 - Math.abs(Math.sin(this.t * 11)) * 1.4 * moving, 1.05, Math.atan2(by - y, bx - x || 1) * 40);
  }
  protected paint() {}
}

// ── 버스 ──
const SEAT = 204;
/** 김이 서리는 창문의 자리 */
const PANE = { x: -160, y0: 164 / 2.6 + SET.y, y1: 652 / 2.6 + SET.y, w: 780, k: 1.3 };
/** 버스 안의 빛깔. 동트는 창밖보다 한 톤 어둡습니다. */
export const BUS: Duo = duo(TOON.late, TOON.dawn, 0.42);
/** 잠을 몇 번이나 쫓았는지 화면(Screen)과 박자를 맞춥니다. 0에서 1로 졸다가 번쩍 깹니다. */
const NAP = 6.4;
const drowsy = (t: number) => {
  const q = (t % NAP) / NAP;
  return q < 0.3 ? 0 : q < 0.8 ? ease((q - 0.3) / 0.5) : 0;
};
const jolt = (t: number) => {
  const q = t % NAP;
  return t > NAP * 0.8 ? clamp(1 - (q - NAP * 0.8) / 0.5) * +(q > NAP * 0.8) : 0;
};
export class Bus extends Scene {
  private me = this.add(OUTFIT.commute, SEAT, 1.5, { ...BENCH });
  private rest = lapOf({ ...this.me.v, ...BENCH } as never);
  constructor() {
    super();
    const { me } = this;
    me.lap = (p) => laptop(p, { ...me.rest, glow: 1, k: 0.96 });
    me.to({ ...BENCH, ...onKeys(this.rest) }, 0.01);
    this.play(this.types());
  }
  private *types(): Script {
    const { me } = this;
    for (let i = 0; ; i++) {
      const d = drowsy(this.t);
      const j = jolt(this.t);
      const keys = onKeys(me.rest);
      if (this.t - this.look < 2.6) {
        me.type = 0;
        me.to({ ...BENCH, ...keys, head: -15, tilt: 3, eye: 1, up: 1, gx: 1, gy: -0.8, wow: 0, brow: 0, smile: 0.8 }, 0.5, 0.1);
      } else if (j > 0) {
        me.type = 0;
        me.to({ ...BENCH, ...keys, head: -12, tilt: 1, eye: 1.1, up: 1, gx: 1, gy: 0.2, wow: 0.8, brow: 1 }, 0.14, 0.3);
      } else if (d > 0) {
        // 고개가 조금씩 떨어지다 한 번씩 되돌아옵니다
        const nod = d * 25 - (i % 9 < 2 ? 7 : 0) * (1 - d);
        me.type = 1.2 * (1 - d) ** 2;
        me.to({ ...BENCH, ...keys, head: 6 + nod, tilt: 9 + d * 7, eye: 0.7 - d * 0.8, up: 0, wow: 0, brow: 0.2 * d }, 0.4);
      } else {
        me.type = 1.5;
        me.to({ ...BENCH, ...keys, head: 6, eye: 1, up: 0, wow: 0, brow: -0.7 }, 0.4);
      }
      yield 0.12;
    }
  }
  // ── 김 서린 창 ──
  private fog: HTMLCanvasElement | null = null;
  private wiped = 0;
  private look = -9;
  private drops: { x: number; y: number; to: number; v: number }[] = [];
  rub = (x: number, y: number, dx: number, dy: number) => {
    if (!this.fog || y > PANE.y1 + 24 || y < PANE.y0 - 30) return false;
    this.clean(x, y, 25);
    const was = this.wiped;
    this.wiped += Math.hypot(dx, dy);
    if (was < 260 && this.wiped >= 260) this.look = this.t; // 밝아진 창을 돌아봅니다
    // 닦은 자리 아래로 물방울이 가끔 흘러내립니다
    if (Math.floor(was / 95) !== Math.floor(this.wiped / 95)) this.drops.push({ x: x + (seed(this.wiped, 2) - 0.5) * 26, y: y + 18, to: y + 46 + seed(this.wiped, 3) * 60, v: 16 + seed(this.wiped, 4) * 22 });
    return true;
  };
  done = () => this.wiped > 900;
  target = () => (this.wiped || this.tame || this.t < 1.6 ? null : { x: 300, y: -270, r: 40, path: [[262, -300], [330, -268], [280, -254], [356, -226], [318, -210]] as Pt[] });
  private clean(x: number, y: number, r: number) {
    const c = this.fog!.getContext('2d')!;
    const k = PANE.k;
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 3; i++) {
      const [px, py] = [(x - PANE.x + (seed(x + i, 5) - 0.5) * 8) * k, (y - PANE.y0 + (seed(y + i, 6) - 0.5) * 8) * k];
      const g = c.createRadialGradient(px, py, r * k * 0.45, px, py, r * k);
      g.addColorStop(0, 'rgba(0,0,0,.6)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(px - r * k, py - r * k, r * k * 2, r * k * 2);
    }
    c.globalCompositeOperation = 'source-over';
  }
  private breath() {
    const cv = Object.assign(document.createElement('canvas'), { width: PANE.w * PANE.k, height: (PANE.y1 - PANE.y0) * PANE.k });
    const c = cv.getContext('2d')!;
    const g = c.createLinearGradient(0, 0, 0, cv.height);
    g.addColorStop(0, alpha(mix(TOON.day[1], TOON.dawn[0], 0.34), 0.8));
    g.addColorStop(1, alpha(TOON.day[1], 0.95));
    c.fillStyle = g;
    c.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 420; i++) {
      const [x, y] = [seed(i, 21) * cv.width, seed(i, 22) * cv.height];
      c.fillStyle = alpha(i % 2 ? PAPER : TOON.dawn[0], 0.05 + seed(i, 23) * 0.1);
      c.beginPath();
      c.ellipse(x, y, 3 + seed(i, 24) * 16, 2 + seed(i, 25) * 5, seed(i, 26) * 0.6, 0, 7);
      c.fill();
    }
    return cv;
  }
  protected tick(dt: number) {
    if (!this.fog && typeof document !== 'undefined') this.fog = this.breath();
    for (const d of this.drops) {
      if (d.y >= d.to) continue;
      d.y += d.v * dt;
      this.clean(d.x + Math.sin(d.y * 0.2) * 1.4, d.y, 3.4);
    }
  }
  private get shake() {
    return Math.sin(this.t * 13) * 0.5 + Math.sin(this.t * 3.1) * 0.7;
  }
  under(c: Ctx) {
    const go = this.t * 60;
    const y0 = 164 / 2.6 + SET.y;
    const y1 = 652 / 2.6 + SET.y;
    c.save();
    c.beginPath();
    for (const [a, b] of [[-200, 590], [630, 1240], [1280, 1720]]) c.rect(a / 2.6 + SET.x, y0, (b - a) / 2.6, y1 - y0);
    c.clip();
    const g = c.createLinearGradient(0, y0, 0, y1);
    // 어스름에서 아침으로
    const [top, low] = duo(duo(TOON.late, TOON.dawn, clamp(0.45 + this.u * 1.3)), TOON.day, span(this.u, 0.5, 1) * 0.42);
    g.addColorStop(0, top);
    g.addColorStop(1, low);
    c.fillStyle = g;
    c.fillRect(-160, y0, 780, y1 - y0);
    c.translate(0, this.shake);
    const sun = lerp(-196, -300, ease(this.u * 1.1));
    glow(c, 330, sun, 170, LAMP, 0.5 + 0.4 * this.u);
    bit(c, 'sun', 330, sun, 0.62, this.t * 2);
    scenery(c, 0, -160, -318, 780, 142, go * 0.35, 0.7);
    scenery(c, 1, -160, -384, 780, 214, go * 3.4);
    if (this.fog) {
      c.globalAlpha = this.wiped || this.tame ? 1 - 0.55 * span(this.u, 0.6, 1) : 1 - 0.8 * span(this.u, 0.45, 0.8); // 닦지 않아도 햇볕에 조금씩 갭니다
      if (this.tame) c.globalAlpha *= 0.4;
      c.drawImage(this.fog, PANE.x, PANE.y0, PANE.w, PANE.y1 - PANE.y0);
      c.globalAlpha = 1;
    }
    c.restore();
    // 커튼과 의자는 창밖이 비치지 않게 벽 색으로 먼저 메웁니다.
    const path = (pts: number[][]) => {
      c.beginPath();
      pts.forEach(([x, y]) => c.lineTo(x / 2.6 + SET.x, y / 2.6 + SET.y));
      c.fill();
    };
    c.fillStyle = BUS[0];
    for (const x of [-20, 640, 1290]) path([[x, 162], [x + 74, 162], [x + 68, 260], [x + 58, 350], [x + 36, 430], [x + 58, 520], [x + 66, 640], [x + 6, 644], [x + 2, 400]]);
    c.fillStyle = mix(BUS[0], BUS[1], 0.5);
    for (const x of [120, 560, 1000, 1440]) path([[x + 6, 510], [x + 58, 504], [x + 78, 560], [x + 90, 760], [x + 94, 930], [x + 60, 988], [x + 18, 984], [x - 2, 700]]);
  }
  over(c: Ctx) {
    // 앞자리에 앉은 사람들의 뒷모습이 화면 앞을 어둡게 감쌉니다.
    const dark = [deep(BUS, 0.4), 0.72] as const;
    rider(c, 'rider-5', 6, 118, 2.3, this.shake * 0.8, { wash: dark });
    rider(c, 'rider-6', 520, 96, 2.2, this.shake * 0.9 - 4 - drowsy(this.t + 2) * 5, { wash: dark });
    const d = drowsy(this.t);
    if (d > 0.45) {
      c.font = `${22 + d * 8}px ${getComputedStyle(document.body).getPropertyValue('--font-hand')}`;
      c.fillStyle = alpha(BLACK, (d - 0.45) * 1.4);
      c.fillText('z', 300 + Math.sin(this.t * 2) * 3, -232 - d * 14);
      c.fillText('z', 316 + Math.sin(this.t * 2 + 1) * 3, -250 - d * 18);
    }
  }
  protected paint(p: Painter) {
    p.group(0, -6 + this.shake * 0.9, 0, 1, 1, () => this.me.draw(p));
  }
}

const CODE = Array.from({ length: 9 }, (_, i) => ({ in: [0, 1, 2, 2, 1, 1, 2, 3, 2][i], parts: Array.from({ length: 1 + Math.floor(seed(i, 2) * 3) }, (_, j) => ({ w: 26 + seed(i, j + 5) * 54, c: [PENCILS.blue, PENCILS.lavender, PENCILS.sage, PENCILS.ochre, PENCILS.clay][Math.floor(seed(i, j + 9) * 5)] })) }));
/** 노트북 화면. 졸면 한 글자가 끝없이 눌리고, 깨면 부리나케 지웁니다. */
export class Screen extends Scene {
  private slip = 0;
  protected tick(dt: number) {
    const d = drowsy(this.t);
    if (d > 0.35) this.slip = Math.min(46, this.slip + dt * 15);
    else if (this.slip) this.slip = Math.max(0, this.slip - dt * 42);
  }
  light(c: Ctx) {
    c.fillStyle = deep(TOON.deep, 0.55);
    c.fillRect(-20, -20, 340, 260);
    c.lineCap = 'round';
    const typed = this.t * 7;
    CODE.forEach((l, i) => {
      let x = 26 + l.in * 18;
      for (const [j, q] of l.parts.entries()) {
        const w = q.w * clamp(typed - i * 1.6 - j * 0.6);
        if (w > 1)
          for (let s = 0; s < 3; s++) {
            c.strokeStyle = alpha(q.c, 0.6);
            c.lineWidth = 5;
            c.beginPath();
            c.moveTo(x, 24 + i * 15 + s * 1.6);
            c.lineTo(x + w, 23.6 + i * 15 + s * 1.6 + Math.sin(i + j + s));
            c.stroke();
          }
        x += q.w + 12;
      }
    });
    c.font = `21px ${getComputedStyle(document.body).getPropertyValue('--font-hand')}`;
    c.fillStyle = TOON.day[1];
    const n = Math.floor(this.slip);
    for (let i = 0; i <= n; i += 22) c.fillText('a'.repeat(Math.min(22, n - i)), 26, 178 + (i / 22) * 21);
    const cx = 27 + (n % 22) * c.measureText('a').width;
    if (n || this.t % 1 < 0.6) c.fillRect(cx, 162 + Math.floor(n / 22) * 21, 2.4, 19);
  }
  protected paint() {}
}

// ── 글 없이 지나가는 작은 컷 ──
/** 위에서 내려다본 연습장. 종이를 문지르는 만큼 괴물과 말판이 그려집니다. */
export class Pad extends Scene {
  private readonly path: Pt[][] = [
    Array.from({ length: 30 }, (_, i): Pt => [-78 + Math.cos(i / 4.6 - 1.4) * 27, 4 + Math.sin(i / 4.6 - 1.4) * 26]),
    [[-98, -14], [-106, -42], [-86, -24]],
    [[-70, -24], [-52, -44], [-57, -15]],
    [[-90, -2], [-87, 3]],
    [[-68, -2], [-65, 3]],
    Array.from({ length: 9 }, (_, i): Pt => [-92 + i * 3.6, 13 + Math.sin((i / 8) * Math.PI) * 6]),
    ...[0, 1, 2, 3, 4].map((i): Pt[] => {
      const [x, y, r] = [24 + i * 24, 34 - i * 15, 9];
      return [[x - r, y - r], [x + r, y - r + 1], [x + r - 1, y + r], [x - r, y + r - 1], [x - r, y - r]];
    }),
    [[126, -46], [127, -76], [143, -68], [127, -60]],
  ];
  private off = 0;
  private more = 0; // 독자가 문질러 앞당긴 만큼
  private rubbed = false;
  rub = (_x: number, _y: number, dx: number, dy: number) => {
    if (this.drawing >= 1) return false;
    this.more += Math.hypot(dx, dy) / 640;
    return (this.rubbed = true);
  };
  private get drawing() {
    return clamp((this.tame ? this.u * 1.25 : this.u * 0.5) + this.more + span(this.u, 0.7, 1));
  }
  done = () => this.drawing >= 1;
  target = () => (this.rubbed || this.t < 1.2 ? null : { x: 0, y: 0, r: 30, path: [[-70, 6], [-20, -34], [0, 26], [52, -30], [84, 20]] as Pt[] });
  private get tip() {
    const q = this.drawing * this.path.length;
    const i = Math.min(this.path.length - 1, Math.floor(q));
    return { i, e: i === this.path.length - 1 && q >= this.path.length ? 1 : q - i };
  }
  light(c: Ctx) {
    rider(c, 'page', 0, 0, 1);
    const { i, e } = this.tip;
    c.lineJoin = c.lineCap = 'round';
    let hand: Pt = [0, 0];
    this.path.forEach((l, j) => {
      if (j > i) return;
      const go = (j < i ? 1 : ease(e * 1.25)) * (l.length - 1);
      const color = j < 6 ? PENCILS.lavender : j < 11 ? [PENCILS.blue, PENCILS.clay, PENCILS.sage, PENCILS.ochre, PENCILS.blue][j - 6] : PENCILS.clay;
      if (j === 0 && i > 0) {
        c.fillStyle = alpha(PENCILS.lavender, 0.45 * clamp(i + e - 1));
        c.beginPath();
        l.forEach(([x, y]) => c.lineTo(x, y));
        c.fill();
      }
      for (const [w, ink] of [[4.6, alpha(color, 0.8)], [1.7, BLACK]] as const) {
        c.strokeStyle = ink;
        c.lineWidth = w;
        c.beginPath();
        l.forEach(([x, y], n) => n <= go && c.lineTo(x, y));
        const n = Math.floor(go);
        if (n < l.length - 1) c.lineTo((hand = [lerp(l[n][0], l[n + 1][0], go - n), lerp(l[n][1], l[n + 1][1], go - n)])[0], hand[1]);
        else hand = l[l.length - 1];
        c.stroke();
      }
    });
    const [x, y] = [hand[0] + wave(this.t, 0.5) * 0.7, hand[1]];
    this.off += (+(this.drawing >= 1) - this.off) * 0.08;
    const away = this.off * 90;
    rider(c, 'stub', x + 38 + away, y - 34 + away * 0.7, 1, -42);
    rider(c, 'grip', x + 20 + away, y - 8 + away * 0.7, 1.05, -8);
  }
  protected paint() {}
}

const SEG: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd' };
const BAR: Record<string, [number, number, number]> = { a: [0, -20, 90], b: [9, -10, 0], c: [9, 10, 0], d: [0, 20, 90], e: [-9, 10, 0], f: [-9, -10, 0], g: [0, 0, 90] };
/** 머리맡의 전자시계. 한 시에서 네 시 반까지 넘어갑니다. */
export class Clock extends Scene {
  light(c: Ctx) {
    const min = 60 + Math.floor((ease(this.u * 1.1) * 210) / 10) * 10;
    const text = `0${Math.floor(min / 60)}${Math.floor((min % 60) / 10)}0`;
    glow(c, 0, 0, 110, LAMP, 0.3);
    rider(c, 'clock', 0, 0, 1);
    [...text].forEach((n, i) => {
      const x = [-37, -14, 14, 37][i];
      for (const s of SEG[n]) {
        const [dx, dy, deg] = BAR[s];
        rider(c, 'seg', x + dx * 0.86, -1 + dy * 0.86, 0.86, deg);
      }
    });
    if (this.t % 1 < 0.62) for (const y of [-7, 6]) rider(c, 'seg', 0, y, 0.26);
  }
  protected paint() {}
}

/** 축제 화면을 들여다보는 손. 지도에 핀이 꽂히고 공연 시각이 줄줄이 나타납니다. */
export class Phone extends Scene {
  light(c: Ctx) {
    const y0 = wave(this.t, 3.4) * 1.6;
    c.save();
    c.translate(0, y0);
    glow(c, 0, -20, 120, LAMP, 0.55);
    rider(c, 'grab', 0, 0, 1);
    c.beginPath();
    c.rect(-32, -79, 64, 138);
    c.clip();
    c.fillStyle = alpha(PENCILS.sage, 0.5);
    c.fillRect(-32, -66, 64, 58);
    c.strokeStyle = alpha(BLACK, 0.3);
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-34, -28);
    c.quadraticCurveTo(-6, -50, 34, -34);
    c.moveTo(-6, -68);
    c.quadraticCurveTo(-2, -34, 10, -6);
    c.stroke();
    [[-19, -40, PENCILS.clay], [6, -52, PENCILS.blue], [18, -24, PENCILS.ochre], [-8, -18, PENCILS.lavender]].forEach(([x, y, tone], i) => {
      const k = pop(this.u * 10, 1 + i * 0.9, 0.7);
      if (k < 0.02) return;
      c.save();
      c.translate(x as number, y as number);
      c.scale(k, k);
      c.fillStyle = tone as string;
      c.strokeStyle = BLACK;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-11, -13, -6, -20, 0, -20);
      c.bezierCurveTo(6, -20, 11, -13, 0, 0);
      c.fill();
      c.stroke();
      c.restore();
    });
    for (let i = 0; i < 4; i++) {
      const a = span(this.u, 0.34 + i * 0.09, 0.44 + i * 0.09);
      c.globalAlpha = a;
      c.fillStyle = [PENCILS.clay, PENCILS.blue, PENCILS.ochre, PENCILS.lavender][i];
      c.fillRect(-27, 0 + i * 14 + (1 - a) * 8, 13, 8);
      c.fillStyle = alpha(BLACK, 0.55);
      c.fillRect(-9, 1 + i * 14 + (1 - a) * 8, 30 - (i % 2) * 9, 2.6);
      c.fillRect(-9, 6 + i * 14 + (1 - a) * 8, 18, 1.8);
    }
    c.globalAlpha = 1;
    c.restore();
  }
  protected paint() {}
}
