/**
 * 목도리 두른 작은 사람의 뼈대. 표지의 나와 이야기 속 사람들이 모두 이 몸을 함께 씁니다.
 * 자세는 숫자 묶음(Pose)이고 저마다 스프링으로 움직이므로, 어떤 자세에서 어떤 자세로 넘어가도 끊기지 않습니다.
 * 숨, 눈 깜박임, 걸음, 목도리 자락은 자세와 상관없이 늘 몸이 알아서 합니다.
 * 앉은 자세의 숫자는 바닥글의 작은 사람(sketch/sitterParts.ts)에서 옮겼습니다. 오른쪽을 보고 있고, 바닥이 y = 0 입니다.
 */
import { DEG, Springs, clamp, during, ease, lerp, limb, rand, reach, shape, type Name, type Painter, type Pt, type Tint } from './painter';

export const SIT = {
  hx: 33, hy: -1, tilt: 6, curve: 22, tall: 79, // 엉덩이, 몸통의 기울기와 굽음과 길이
  wb: 27, wm: 29, wt: 24, // 몸통의 반폭: 밑단, 허리, 어깨
  head: 0, neck: 0, // 고개 각도(+ 숙임), 목을 움츠린 정도
  rx: 11, ry: -9, // 다리가 붙는 자리
  thigh: 62, shin: 42, far: 1.12,
  ax: 102, ay: -9, aa: 0, ak: 1, // 가까운 발목, 발 각도, 무릎 방향
  bx: 118, by: -9, ba: 0, bk: 1, // 먼 발
  mx: 80, my: -57, ma: -8, mk: 1, // 가까운 손, 손목 각도, 팔꿈치 방향
  nx: 74, ny: -60, na: 0, nk: 1, // 먼 손
  arm: 1, // 팔 길이
  eye: 1, smile: 0, yawn: 0, up: 0, gx: 0, gy: 0, // 눈, 웃음, 하품, 눈길
  over: 0, // 0이면 다리가 옷 위에, 1이면 옷이 다리 위에
};
export type Pose = typeof SIT;
export const STAND: Partial<Pose> = {
  hx: 0, hy: -79, tilt: 1, curve: 6, tall: 68, wb: 19, wm: 18, wt: 17.5, head: -2, neck: 0, rx: 0, ry: 2, thigh: 38, shin: 35, far: 1,
  ax: -4, ay: -9, aa: 0, ak: 1, bx: 7, by: -9, ba: 0, bk: 1, mx: -4, my: -74, ma: 78, mk: 1, nx: 14, ny: -76, na: 80, nk: 1, up: 1, over: 1,
};

export type Wear = {
  head: Name;
  top?: Name; // 몸통 결
  sleeve?: Name;
  legs?: Name;
  tint?: Tint; // 옷 색
  legTint?: Tint;
  scarf?: boolean;
  big?: number; // 머리 크기
};
export type Hand = 'hand-type' | 'hand-open' | 'hand-fist';
const PAPER_TOPS = new Set<Name>(['cloth', 'stripe', 'uniform']);

/** 끝을 둥글게 오므리는 정도. 끝에서 0, 반지름만큼 들어오면 1입니다. */
const dome = (u: number) => Math.sqrt(1 - (1 - clamp(u, 0.03)) ** 2);
/** 두 점 사이를 잇는 토막. 양 끝을 r0, r1 만큼 둥글립니다. */
function round(a: Pt, b: Pt, w: (s: number) => number, r0: number, r1: number): [Pt[], (s: number) => number] {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const stops = [0, 0.12, 0.35, 0.65, 1];
  const all = [...(r0 ? stops.map((s) => (s * r0) / L) : [0]), ...(r1 ? stops.map((s) => 1 - (s * r1) / L).reverse() : [1])];
  // 관절에서 이어지는 끝은 반지름만큼 더 내밀어 둥글게 덮습니다.
  const far: Pt = r1 ? [b[0] + ((b[0] - a[0]) / L) * r1 * 0.7, b[1] + ((b[1] - a[1]) / L) * r1 * 0.7] : b;
  return [all.map((s): Pt => [lerp(a[0], far[0], s), lerp(a[1], far[1], s)]), (s) => w(s) * (r0 ? dome((s * L) / r0) : 1) * (r1 ? dome(((1 - s) * L) / r1) : 1)];
}

export class Person {
  s: Springs<Pose>;
  x = 0;
  /** 1이면 오른쪽, -1이면 왼쪽을 봅니다. 돌아설 때 잠깐 좁아집니다. */
  face = 1;
  turned = 1;
  hand: Hand = 'hand-type';
  farHand: Hand = 'hand-type';
  /** 손에 든 물건. 손바닥 앞에 그립니다. */
  hold: ((p: Painter) => void) | null = null;
  bag = 0; // 가방을 멘 정도
  pace = 0; // 걸음 빠르기(초당 칸). 0이면 섭니다.
  gait = 0; // 걷는 자세에 들어간 정도
  hop = 0;
  type = 0; // 자판을 두드리는 정도
  breathe = 1;
  /** 무릎 위에 얹힌 것(노트북, 책). 다리와 팔 사이에 그립니다. */
  lap: ((p: Painter) => void) | null = null;
  private t = rand(0, 60);
  private step_ = 0;
  private blink = 9;
  private nextBlink = rand(1, 4);
  private tap = 0;
  private tapGoal = 0;
  private key = 0.4;
  private left = 8;
  private drift = 0;
  private driftGoal = 0;
  private lag = 0;
  private lagSpeed = 0;
  private lastHead = 0;
  private tail: { x: number; y: number; px: number; py: number }[] = [];
  private lastX = 0;

  constructor(
    public wear: Wear,
    public k = 1,
    from: Partial<Pose> = {},
  ) {
    this.s = new Springs<Pose>({ ...SIT, ...from });
  }
  to(goal: Partial<Pose>, sec = 0.6, bounce = 0.12) {
    this.s.to(goal, sec, bounce);
    return this;
  }
  /** 눈을 한 번 감았다 뜹니다. */
  wink() {
    if (this.blink > 0.4) this.blink = 0;
  }
  get v() {
    return this.s.v;
  }

  step(dt: number) {
    this.t += dt;
    this.s.step(dt);
    this.turned += (this.face - this.turned) * (1 - Math.exp(-dt * 11));
    this.gait += ((this.pace ? 1 : 0) - this.gait) * (1 - Math.exp(-dt * 7));
    this.x += this.pace * this.face * dt;
    this.step_ += (Math.abs(this.pace) * dt) / (this.pace > 150 ? 98 : 64);
    this.blink += dt;
    if ((this.nextBlink -= dt) <= 0) {
      this.blink = 0;
      this.nextBlink = Math.random() < 0.18 ? 0.3 : rand(2.2, 5.6);
    }
    // 몇 글자씩 몰아서 두드리고 숨을 고릅니다.
    this.tap += (this.tapGoal - this.tap) * (1 - Math.exp(-dt * 42));
    this.drift += (this.driftGoal - this.drift) * (1 - Math.exp(-dt * 5));
    if ((this.key -= dt) <= 0) {
      if (this.tapGoal || this.type < 0.4) {
        this.tapGoal = 0;
        if (this.left-- > 0) this.key = Math.random() < 0.16 ? rand(0.2, 0.34) : rand(0.05, 0.12);
        else {
          this.left = Math.round(rand(6, 18));
          this.key = rand(0.6, 1.7);
        }
      } else {
        this.tapGoal = rand(0.55, 1);
        this.key = rand(0.05, 0.08);
        if (Math.random() < 0.35) this.driftGoal = rand(-1, 1);
      }
    }
    // 고개가 움직이면 머리칼이 한 박자 늦게 흔들립니다.
    const h = this.v.head;
    this.lagSpeed += (-this.lag * 130 - this.lagSpeed * 7 - ((h - this.lastHead) / Math.max(dt, 0.001)) * 6) * dt;
    this.lag = clamp(this.lag + this.lagSpeed * dt, -8, 8);
    this.lastHead = h;
  }

  /** 자세에 숨과 걸음을 얹어 실제로 그릴 뼈를 구합니다. */
  private bones() {
    const v = this.v;
    const lung = this.t / 4.4;
    const u = lung % 1;
    const breath = (0.5 - 0.5 * Math.cos((u < 0.4 ? u / 0.8 : 0.5 + (u - 0.4) / 1.2) * Math.PI * 2)) * this.breathe;
    const run = clamp((Math.abs(this.pace) - 90) / 90) * this.gait;
    const g = this.gait;
    const ph = this.step_ * Math.PI * 2;
    const bob = g * (lerp(2.2, 6, run) * -Math.abs(Math.sin(ph)) + lerp(2.5, 11, run));
    const hip: Pt = [v.hx, v.hy + bob - this.hop];
    const tilt = v.tilt + g * lerp(4, 13, run);
    // 몸통: 각도를 조금씩 바꾸며 쌓아 올립니다.
    const spine: Pt[] = [hip];
    const N = 12;
    const tall = v.tall * (1 + breath * 0.014);
    const sat = v.over < 0.5 && tilt < 45 && v.hy > -20; // 바닥에 앉았으면 엉덩이는 바닥에 붙어 있습니다
    for (let i = 1; i <= N; i++) {
      const free = tilt + v.curve * ((i - 0.5) / N - 0.5);
      const a = (sat ? lerp(-4, free, ease((i - 1) / 5)) : free) * DEG;
      const [x, y] = spine[i - 1];
      spine.push([x + (Math.sin(a) * tall) / N, y - (Math.cos(a) * tall) / N]);
    }
    const top = spine[N];
    const lean = (tilt + v.curve * 0.5 - 17) * DEG; // 앉은 자세가 기준(0)
    const at = (s: number, side = 0): Pt => {
      const i = Math.min(N - 1, Math.floor(s * N));
      const [p, q] = [spine[i], spine[i + 1]];
      const f = s * N - i;
      const d = tall / N;
      return [lerp(p[0], q[0], f) - ((q[1] - p[1]) / d) * side, lerp(p[1], q[1], f) + ((q[0] - p[0]) / d) * side];
    };
    // 발: 걸을 때는 땅을 디디고 뒤로 밀었다가 들어 앞으로 옮깁니다.
    const foot = (x: number, y: number, a: number, off: number): [Pt, number] => {
      if (g < 0.01) return [[x, y - this.hop], a];
      const q = (((this.step_ + off) % 1) + 1) % 1;
      const reachX = lerp(19, 35, run);
      const plant = lerp(0.56, 0.38, run);
      let [fx, fy, fa] = [0, -9, 0];
      if (q < plant) {
        const w = q / plant;
        fx = lerp(reachX, -reachX, w);
        fa = w > 0.72 ? ((w - 0.72) / 0.28) * 34 : lerp(-14, 0, clamp(w * 5));
        fy -= w > 0.72 ? ((w - 0.72) / 0.28) * 5 : 0;
      } else {
        const w = (q - plant) / (1 - plant);
        fx = lerp(-reachX, reachX, ease(w));
        fy -= Math.sin(w * Math.PI) * lerp(9, 25, run) + (1 - w) * 5;
        fa = lerp(34 + run * 36, -14, ease(w));
      }
      fx += v.hx + lerp(2, 5, run);
      return [[lerp(x, fx, g), lerp(y, fy, g) - this.hop], lerp(a, fa, g)];
    };
    const near = foot(v.ax, v.ay, v.aa, 0);
    const far = foot(v.bx, v.by, v.ba, 0.5);
    // 팔: 걸을 때 다리와 엇갈려 흔듭니다.
    const swing = Math.cos(ph);
    const shoulder = at(0.79, -3);
    const arm = (x: number, y: number, k: number): Pt => {
      const a = (lerp(26, 58, run) * k * swing + lerp(6, 26, run)) * DEG;
      const L = lerp(58, 44, run);
      return [lerp(x, shoulder[0] + Math.sin(a) * L, g), lerp(y - this.hop + bob * 0.4 - breath * 0.7, shoulder[1] + Math.cos(a) * L - run * 8, g)];
    };
    const head = v.head + this.type * 1.2 * Math.sin(this.t * 0.9) + Math.sin(this.t * 0.83) * 0.5 + g * Math.sin(ph * 2) * 1.6;
    return { v, breath, spine, at, top, lean, hip, near, far, shoulder, tall, head, run, mine: arm(v.mx, v.my, -1), theirs: arm(v.nx, v.ny, 1) };
  }

  draw(p: Painter) {
    const k = this.k;
    const flip = Math.sign(this.turned || 1) * Math.max(0.16, Math.abs(this.turned));
    p.group(this.x, 0, 0, k * flip, k, () => this.body(p));
  }

  private leg(p: Painter, hip: Pt, [ankle, a]: [Pt, number], k: number, far: boolean) {
    const { thigh, shin, far: f } = this.v;
    const { joint, end } = reach(hip, ankle, thigh * (far ? f : 1), shin * (far ? lerp(1, f, 0.5) : 1), -k);
    const wide = shape([0, this.v.over > 0.5 ? 10.5 : 13], [0.35, 10], [0.62, 9.6], [1, 8]);
    const look = { tint: this.wear.legTint };
    const bone = (pts: Pt[], w: (s: number) => number) => {
      p.ribbon('edge', pts, w, { grow: 1.15 });
      p.ribbon(this.wear.legs ?? 'leg', pts, w, look);
    };
    const [u, d] = [[hip[0] - joint[0], hip[1] - joint[1]], [end[0] - joint[0], end[1] - joint[1]]];
    const bent = Math.acos(clamp((u[0] * d[0] + u[1] * d[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(d[0], d[1]) || 1), -1, 1)) / DEG;
    if (bent < 52) {
      // 양반다리처럼 깊게 접으면 정강이를 허벅지 뒤로 넣어 따로 그립니다.
      bone(...round(joint, end, (s) => lerp(9.6, 8, s), 9, 0));
      bone(...round(hip, joint, (s) => lerp(13, 10.6, s), 12, 11));
    } else {
      const [first] = round(hip, joint, () => 1, 12, 0);
      const pts = [...first.slice(0, 5), ...limb(hip, joint, end).slice(1)];
      const L = Math.hypot(u[0], u[1]) + Math.hypot(d[0], d[1]);
      bone(pts, (s) => wide(s) * dome((s * L) / 12));
    }
    p.sprite('shoe', end[0], end[1], a);
  }

  private arm(p: Painter, from: Pt, to: Pt, a: number, k: number, hand: Hand, front: boolean) {
    const { joint, end } = reach(from, to, 29 * this.v.arm, 34 * this.v.arm, k);
    const pts = limb(from, joint, end, 0.5);
    const w = shape([0, 7.4], [0.18, 9], [0.5, 8.6], [1, 6.2]);
    const dark = !PAPER_TOPS.has(this.wear.top ?? 'coat');
    const fore = Math.atan2(end[1] - joint[1], end[0] - joint[0]) / DEG;
    const g = this.gait;
    p.group(end[0], end[1], lerp(a, fore, g), 1, 1, () => {
      if (front) this.hold?.(p);
      p.sprite(g > 0.6 ? 'hand-fist' : hand, 0, 0);
    });
    const rim = (s: number) => w(s) + 0.85 * clamp((s - 0.06) * 6);
    p.ribbon(dark ? 'paper' : 'edge', pts, rim, { grow: dark ? 0 : 0.25 });
    p.ribbon(this.wear.sleeve ?? 'sleeve', pts, w, { tint: this.wear.tint });
  }

  private body(p: Painter) {
    const b = this.bones();
    const { v } = b;
    const { wear } = this;
    const typing = this.type * (1 - this.gait);
    const mine: Pt = [b.mine[0] + typing * this.drift * 1.2, b.mine[1] - typing * this.tap * 0.7];
    this.arm(p, b.at(0.79, 7), b.theirs, v.na, v.nk, this.farHand, false);
    const hip = (dx: number): Pt => [b.hip[0] + v.rx + dx, b.hip[1] + v.ry];
    const torso = () => {
      const w = shape([0, v.wb * 0.95], [0.07, v.wb], [0.5, v.wm], [0.8, v.wt], [0.93, v.wt * 0.7], [1, v.wt * 0.34]);
      const top = wear.top ?? 'coat';
      const puff = (s: number) => w(s) + b.breath * 0.5 * Math.sin(s * Math.PI);
      if (this.bag > 0.05) {
        const [x, y] = b.at(0.86, -v.wt * 0.55 - 9);
        p.sprite('bag', x, y, b.lean / DEG + 14, 0.86 * this.bag, 0.92 * this.bag);
      }
      p.ribbon('edge', b.spine, puff, { grow: PAPER_TOPS.has(top) ? 1.15 : 0.2 });
      p.ribbon(top, b.spine, puff, { tint: wear.tint });
      if (this.bag > 0.05) {
        const strap = [b.at(0.93, 1), b.at(0.84, 8), b.at(0.66, 10), b.at(0.5, 3), b.at(0.42, -8)];
        p.ribbon('edge', strap, 2.6 * this.bag, { grow: 0.9 });
        p.ribbon('cord', strap, 2.6 * this.bag, { tint: [0.95, 0.84, 1] });
      }
    };
    if (v.over > 0.5) {
      this.leg(p, hip(2), b.far, v.bk, true);
      this.leg(p, hip(-2), b.near, v.ak, false);
      torso();
    } else {
      this.leg(p, hip(-2), b.far, v.bk, true);
      torso();
      this.leg(p, hip(0), b.near, v.ak, false);
    }
    this.lap?.(p);
    this.top(p, b);
    this.arm(p, b.shoulder, mine, v.ma - typing * this.tap * 9, v.mk, this.hand, true);
  }

  /** 머리와 목도리 */
  private top(p: Painter, b: ReturnType<Person['bones']>) {
    const { v } = b;
    const { wear } = this;
    const [c, s] = [Math.cos(b.lean), Math.sin(b.lean)];
    const on = (x: number, y: number): Pt => [b.top[0] + x * c - y * s, b.top[1] + x * s + y * c];
    const neck = on(3.4, -3 + v.neck);
    const turn = b.lean / DEG * 0.4 + b.head;
    const big = wear.big ?? 1;
    if (!wear.scarf) {
      const pts: Pt[] = [on(-1, 8), neck, [neck[0] + 2, neck[1] - 8]];
      p.ribbon('edge', pts, 7, { grow: 1 });
      p.ribbon('paper', pts, 7);
    }
    const bend = this.lag * DEG;
    p.group(neck[0], neck[1], turn, big, big, () => {
      p.sprite(wear.head, 0, 0, 0, 1, 1, {
        warp: (x, y) => {
          const a = bend * clamp((Math.hypot(x, y) - 22) / 34);
          return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
        },
      });
      this.look(p);
    });
    if (wear.scarf) {
      const root = on(9, 5);
      this.follow(root, b.run);
      const pts: Pt[] = [root, ...this.tail.map((q): Pt => [(q.x - this.x) / (this.k * (this.turned || 1)), q.y / this.k])];
      p.ribbon('edge', pts, 6.2, { grow: 1.1 });
      p.ribbon('scarf', pts, 6.2);
      p.sprite('wrap', ...on(1.6, 0.6), b.lean / DEG + v.head * 0.18);
    }
  }

  /** 눈과 입. 얼굴은 이것만으로 표정을 냅니다. */
  private look(p: Painter) {
    const v = this.v;
    const shut = this.blink < 0.08 ? this.blink / 0.08 : clamp(1 - (this.blink - 0.1) / 0.14);
    const open = clamp(v.eye) * (1 - ease(shut));
    const [x, y] = [12.4 + v.gx * 1.6 * v.up, -15.6 + v.gy * 1.4 * v.up];
    if (v.up > 0.5 && open > 0.35) p.dot(x, y, 1.15, 2.1 * open);
    else {
      const bow = lerp(lerp(2.6, 1.2, clamp(open)), -2.8, clamp(v.smile));
      p.ink(Array.from({ length: 7 }, (_, i): Pt => [x - 4 + (i * 8) / 6, y + bow * (1 - ((i - 3) / 3) ** 2) - bow * 0.4]), 0.48, { taper: 0.4 });
    }
    if (v.yawn > 0.06) p.dot(15.4, -6.6, 2.7 * v.yawn, 3.6 * v.yawn);
    else if (v.smile > 0.2) p.ink([[12.6, -7.4], [14.8, -6], [17.4, -6.8]], 0.42);
  }

  /** 목도리 자락. 몸이 움직이면 뒤늦게 끌려옵니다. */
  private follow(root: Pt, run: number) {
    const f = this.k * (this.turned || 1);
    const [rx, ry] = [this.x + root[0] * f, root[1] * this.k];
    const L = 6.4 * this.k;
    if (this.tail.length === 0 || Math.abs(rx - this.lastX) > 60 * this.k) this.tail = Array.from({ length: 5 }, (_, i) => ({ x: rx, y: ry + L * (i + 1), px: rx, py: ry + L * (i + 1) }));
    this.lastX = rx;
    const wind = Math.sin(this.t * 1.7) * 0.012 + Math.sin(this.t * 0.61 + 1) * 0.016 - run * 0.34 * this.face;
    for (const q of this.tail) {
      const [vx, vy] = [(q.x - q.px) * 0.9, (q.y - q.py) * 0.9];
      [q.px, q.py] = [q.x, q.y];
      q.x += vx + wind * this.k;
      q.y += vy + 0.36 * this.k * (1 - run * 0.62);
    }
    for (let n = 0; n < 6; n++) {
      let [x, y] = [rx, ry];
      for (const q of this.tail) {
        const [dx, dy] = [q.x - x, q.y - y];
        const d = Math.hypot(dx, dy) || 1;
        [q.x, q.y] = [x + (dx / d) * L, y + (dy / d) * L];
        q.y = clamp(q.y, ry - 3 * this.k, -4 * this.k); // 바닥에 닿으면 눕습니다
        [x, y] = [q.x, q.y];
      }
    }
  }
}

/** 무릎에 얹는 노트북. lid 1이면 펼친 채, 0이면 덮은 채입니다. 뒤판은 까맣고 사과만 은은하게 빛납니다. */
export function laptop(p: Painter, { x = 101, y = -59, deg = 0, lid = 1, glow = 1, k = 1 } = {}) {
  p.group(x, y, deg, k, k, () => {
    const across: Pt = [16, -9.6];
    p.plate('keys', [-39 / 40, 1 / 40, -across[0] / 18, -across[1] / 18, 0, 0]);
    const a = lerp(-181.5, -75.5, lid) * DEG;
    const L = lerp(40, 45, lid);
    const up: Pt = [Math.cos(a) * L, Math.sin(a) * L];
    const m: [number, number, number, number, number, number] = [across[0] / 24, across[1] / 24, -up[0] / 44, -up[1] / 44, 0, 0];
    p.plate('lid', m);
    const c: Pt = [(m[0] * 12.4 + m[2] * -21), (m[1] * 12.4 + m[3] * -21)];
    if (glow > 0) p.sprite('glow', c[0], c[1], 0, 1.25, 1.25, { alpha: 0.42 * glow });
  });
}

/** 떠오르는 글자 z */
export function zzz(p: Painter, x: number, y: number, t: number) {
  for (let i = 0; i < 3; i++) {
    const u = (t / 2.7 + i / 3) % 1;
    const a = during(u, 0, 1, 0.28);
    const r = 2.2 + u * 3.4;
    const [cx, cy] = [x + u * 13 + Math.sin(u * 7 + i) * 2, y - u * 25];
    p.ink([[cx - r, cy - r], [cx + r, cy - r]], 0.55, { alpha: a, taper: 0.2 });
    p.ink([[cx + r, cy - r], [cx - r, cy + r]], 0.55, { alpha: a, taper: 0.2 });
    p.ink([[cx - r, cy + r], [cx + r, cy + r]], 0.55, { alpha: a, taper: 0.2 });
  }
}

/** 놀라거나 떠올랐을 때 머리 위로 뻗는 짧은 선 */
export function spark(p: Painter, x: number, y: number, u: number, n = 5, r = 9, look: { tint?: Tint; w?: number } = {}) {
  if (u <= 0 || u >= 1) return;
  for (let i = 0; i < n; i++) {
    const a = (-90 + (i - (n - 1) / 2) * 30) * DEG;
    const [r0, r1] = [r * (0.7 + ease(u * 1.6) * 0.9), r * (0.9 + ease(u * 2.4) * 1.3)];
    p.ink([[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], look.w ?? 0.6, { alpha: 1 - ease((u - 0.6) / 0.4), tint: look.tint });
  }
}
