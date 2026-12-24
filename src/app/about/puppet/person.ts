/**
 * 목도리 두른 작은 사람의 뼈대. 표지의 나와 이야기 속 사람들이 모두 이 몸을 함께 씁니다.
 * 자세는 숫자 묶음(Pose)이고 저마다 스프링으로 움직이므로, 어떤 자세에서 어떤 자세로 넘어가도 끊기지 않습니다.
 * 숨, 눈 깜박임, 걸음, 목도리 자락은 자세와 상관없이 늘 몸이 알아서 합니다.
 * 앉은 자세의 숫자는 바닥글의 작은 사람(sketch/sitterParts.ts)에서 옮겼습니다. 오른쪽을 보고 있고, 바닥이 y = 0 입니다.
 */
import { DEG, Springs, cap, clamp, contour, during, ease, even, lerp, limb, rand, reach, shape, span, type Name, type Painter, type Pt, type Tint } from './painter';

export const SIT = {
  hx: 33, hy: -1, tilt: 6, curve: 22, tall: 79, // 엉덩이, 몸통의 기울기와 굽음과 길이
  wb: 22, wm: 22.6, wt: 20, // 몸통의 반폭: 밑단, 허리, 어깨
  head: 0, neck: 0, // 고개 각도(+ 숙임), 목을 움츠린 정도
  hem: 0, // 옷자락이 엉덩이 아래로 내려온 길이. 서면 바지 허리를 덮습니다.
  rx: 11, ry: -10, // 다리가 붙는 자리
  thigh: 59, shin: 38, far: 1.08,
  ax: 118, ay: -9, aa: 0, ak: 1, // 가까운 발목, 발 각도, 무릎 방향
  bx: 129, by: -9, ba: 0, bk: 1, // 먼 발
  fold: 0, // 양반다리로 접은 정도. 발끝이 몸 쪽으로 돌아갑니다.
  mx: 72, my: -46, ma: -26, mk: 1, // 가까운 손, 손목 각도, 팔꿈치 방향
  nx: 80, ny: -56, na: -24, nk: 1, // 먼 손
  arm: 1, // 팔 길이
  eye: 1, smile: 0, yawn: 0, up: 0, gx: 0, gy: 0, // 눈, 웃음(음수면 시무룩), 하품, 눈길
  brow: 0, wow: 0, warm: 0, // 눈썹(1이면 놀라 올라가고 -1이면 집중해 내려옴), 동그랗게 벌린 입, 볼의 붉은 기
  specs: 0, carry: 0, // 안경. specs 1이면 얼굴에, 0이면 가까운 손에 있습니다. carry 는 손에 든 안경이 보이는 정도입니다.
  over: 0, // 0이면 앉은 다리, 1이면 선 다리
  phones: 0, // 헤드폰. 1이면 귀에 씌워져 있고, 그 사이에는 머리 위에서 내려옵니다.
};
export type Pose = typeof SIT;
export const STAND: Partial<Pose> = {
  hx: 0, hy: -76, tilt: 1, curve: 6, tall: 71, wb: 18.5, wm: 17.5, wt: 17.5, hem: 11, head: -2, neck: 0, rx: 0, ry: 0, thigh: 36, shin: 33, far: 1, fold: 0,
  ax: -4, ay: -9, aa: 0, ak: 1, bx: 7, by: -9, ba: 0, bk: 1, mx: -4, my: -74, ma: 78, mk: 1, nx: 14, ny: -76, na: 80, nk: 1, up: 1, over: 1,
};

export type Wear = {
  head: Name;
  top?: Name; // 몸통 결
  sleeve?: Name;
  legs?: Name;
  tint?: Tint; // 옷 색
  legTint?: Tint;
  shoe?: Tint; // 신발 색. 비우면 하얀 운동화입니다
  scarf?: boolean;
  neck?: 'hoodie' | 'collar' | 'crew'; // 목도리가 없을 때 목둘레에 얹는 것
  /** 깃 사이로 보이는 교복 넥타이 */
  tie?: boolean;
  inner?: Tint; // 목둘레의 색. 비우면 옷 색을 따릅니다
  bag?: Tint; // 멘 가방의 색
  patch?: Name; // 소매 위쪽에 놓은 자수
  big?: number; // 머리 크기
};
export type Hand = 'hand-type' | 'hand-open' | 'hand-fist';
const PAPER_TOPS = new Set<Name>(['cloth', 'stripe', 'uniform', 'hood', 'check', 'padding', 'denim']);

const WRIST = 46;
const EYE = [12.4, -15.6]; // 머리 그림에서 눈의 자리

/** 무릎 위에 물건을 얹을 자리. 허벅지 윗면을 따라 무릎 끝(x, y)과 기울기(slope)를 냅니다. */
export type Rest = { x: number; y: number; slope: number };
const onLap = (hip: Pt, knee: Pt, fold: number): Rest => {
  const a = Math.atan2(knee[1] - hip[1], knee[0] - hip[0]);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const at = lerp(1.5, -7, fold); // 양반다리에서는 두 무릎 사이, 몸에 가까운 쪽에 얹습니다
  return { x: knee[0] + s * 11.4 + c * at + lerp(6, 0, fold), y: knee[1] - c * lerp(5.2, 12.4, fold) + s * at, slope: (-a / DEG) * lerp(0.3, 0.5, fold) };
};
/** 자세만 보고 미리 구한 무릎 자리. 손을 먼저 보내 둘 때 씁니다. */
export const lapOf = (v: Pose): Rest => {
  const hip: Pt = [v.hx + v.rx, v.hy + v.ry];
  return onLap(hip, reach(hip, [v.ax, v.ay], v.thigh, v.shin, -v.ak).joint, v.fold);
};

/** 손목은 팔뚝(fore)에서 사람이 꺾을 수 있는 만큼만 돌아갑니다. */
const bendWrist = (a: number, fore: number, loose = 0) => {
  const bend = ((((a - fore) % 360) + 540) % 360) - 180;
  return fore + clamp(bend, -WRIST, WRIST) * (1 - loose);
};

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
  load = 0; // 짐을 들어 걸을 때 팔을 흔들지 않는 정도
  type = 0; // 자판을 두드리는 정도
  /** 글쇠를 하나 누를 때마다 부릅니다. */
  struck: (() => void) | null = null;
  breathe = 1;
  /** 무릎 위에 얹힌 것(노트북, 책). 다리와 팔 사이에 그립니다. */
  lap: ((p: Painter) => void) | null = null;
  overLap = true; // 먼 팔을 무릎 위의 것보다 앞에 그립니다
  private over_ = 1; // 앞뒤가 바뀔 때 팔이 툭 나타나거나 사라지지 않게 잠깐에 걸쳐 옮겨 갑니다
  rest: Rest = lapOf(SIT);
  private t = rand(0, 60);
  private step_ = 0;
  private blink = 9;
  private nextBlink = rand(1, 4);
  private tap = [0, 0]; // 가까운 손, 먼 손
  private down = -1; // 지금 자판을 누르는 손
  private lastHand = 0;
  wrist = 0; // 가까운 손이 실제로 향한 각도. 손에 든 물건을 바로 세울 때 씁니다
  private finger = [1, 2]; // 손마다 지금 자판을 누르는 손가락
  private key = 0.4;
  private left = 8;
  private drift = [0, 0];
  private driftGoal = [0, 0];
  private lag = 0;
  private lagSpeed = 0;
  private lastHead = 0;
  private tail: { x: number; y: number; px: number; py: number }[] = [];
  private lastX = 0;
  brow = [0, 0, 0]; // 안경이 얹히는 자리와 기울기. 카메라도 여기에 갖다 댑니다
  ear = [0, 0, 0]; // 헤드폰 덮개의 한가운데와 고개의 기울기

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

  /** 몸의 너비. 돌아서는 도중에 종이처럼 얇아지지 않게, 반쯤 돌면 바로 반대쪽을 봅니다. */
  private get flip() {
    return Math.sign(this.turned || 1) * Math.max(0.6, Math.abs(this.turned));
  }

  step(dt: number) {
    this.t += dt;
    this.s.step(dt);
    this.turned += (this.face - this.turned) * (1 - Math.exp(-dt * 11));
    this.over_ = clamp(this.over_ + (this.overLap ? dt : -dt) * 5);
    this.gait += ((this.pace ? 1 : 0) - this.gait) * (1 - Math.exp(-dt * 7));
    this.x += this.pace * this.face * dt;
    this.step_ += (Math.abs(this.pace) * dt) / (this.pace > 150 ? 98 : 64);
    this.blink += dt;
    if ((this.nextBlink -= dt) <= 0) {
      this.blink = 0;
      this.nextBlink = Math.random() < 0.18 ? 0.3 : rand(2.2, 5.6);
    }
    // 두 손이 번갈아 몇 글자씩 몰아서 두드리고 숨을 고릅니다.
    for (const i of [0, 1]) {
      this.tap[i] += ((this.down === i ? 1 : 0) - this.tap[i]) * (1 - Math.exp(-dt * 38));
      this.drift[i] += (this.driftGoal[i] - this.drift[i]) * (1 - Math.exp(-dt * 5));
    }
    if ((this.key -= dt) <= 0) {
      if (this.down >= 0 || this.type < 0.4) {
        this.lastHand = Math.max(this.down, 0);
        this.down = -1;
        if (this.left-- > 0) this.key = Math.random() < 0.16 ? rand(0.2, 0.34) : rand(0.05, 0.12);
        else {
          this.left = Math.round(rand(6, 18));
          this.key = rand(0.6, 1.7);
        }
      } else {
        this.down = Math.random() < 0.78 ? 1 - this.lastHand : this.lastHand;
        this.finger[this.down] = Math.floor(rand(0, 4));
        this.struck?.();
        this.key = rand(0.05, 0.08);
        if (Math.random() < 0.35) this.driftGoal[this.down] = rand(-1, 1);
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
      const g = this.gait * (1 - this.load);
      return [lerp(x, shoulder[0] + Math.sin(a) * L, g), lerp(y - this.hop + bob * 0.4 - breath * 0.7, shoulder[1] + Math.cos(a) * L - run * 8, g)];
    };
    const head = v.head + this.type * 1.2 * Math.sin(this.t * 0.9) + Math.sin(this.t * 0.83) * 0.5 + g * Math.sin(ph * 2) * 1.6;
    return { v, breath, spine, at, top, lean, hip, near, far, shoulder, tall, head, run, mine: arm(v.mx, v.my, -1), theirs: arm(v.nx, v.ny, 1) };
  }

  draw(p: Painter) {
    const k = this.k;
    p.group(this.x, 0, 0, k * this.flip, k, () => this.body(p));
  }

  /** 윗옷이 엉덩이를 덮지 않는 옷으로 앉은 정도. 표지의 긴 스웨터는 바닥까지 덮으므로 빼 둡니다. */
  private get seated() {
    const { over, fold } = this.v;
    return (this.wear.top ?? 'coat') === 'coat' ? 0 : clamp(1 - over * 2) * clamp(1 - this.gait * 2) * (1 - fold);
  }
  /** 둘레선을 먼저 두 다리 모두 깔고(base) 나서 속을 칠합니다. 앞다리의 선은 엉덩이에서 스르르 시작해 두 다리가 한 벌의 바지로 이어집니다. */
  private leg(p: Painter, root: Pt, [ankle, a]: [Pt, number], k: number, far: boolean, base = false) {
    const hip: Pt = [root[0], lerp(root[1], Math.min(root[1], -13.6), this.seated)]; // 바닥에 앉아도 바지가 바닥 아래로 내려가지 않습니다
    const { thigh, shin, far: reachFar, over, fold } = this.v;
    const { joint, end } = reach(hip, ankle, thigh * (far ? reachFar : 1), shin * (far ? lerp(1, reachFar, 0.5) * lerp(1, 0.72, fold) : 1), -k);
    const f = far ? 0 : ease(fold);
    // 가까운 발은 반대쪽 허벅지 밑으로 들어가 보이지 않고, 먼 발은 이쪽 정강이 밑으로 나와 발끝만 보입니다.
    const shoe = () => {
      const k = far ? lerp(1, 0.86, fold) : 1 - ease(f * 1.3);
      if (k > 0.03 && !base) p.sprite('shoe', end[0], end[1], a, k, k, { tint: this.wear.shoe });
    };
    const draw = (pts: Pt[], w: (s: number) => number, from = 0, to = 1) => {
      if (base) return p.ribbon('edge', pts, w, { grow: 1.15 });
      if (!far) p.ribbon('edge', pts, w, { grow: (s) => 1.15 * (f > 0.05 ? 1 : ease((s - 0.16) / 0.3)) });
      p.ribbon(this.wear.legs ?? 'leg', pts, w, { tint: this.wear.legTint, from, to });
    };
    const w = contour([0, over > 0.5 ? 12.8 : 13.5 + this.seated * 1.8], [0.4, over > 0.5 ? 11 : 11.6], [0.62, 9.6], [0.86, 8.4], [1, 8.6]);
    if (f > 0.05) {
      // 양반다리: 발을 몸 쪽으로 당겨 정강이가 허벅지 밑으로 들어갑니다. 정강이 위에 허벅지를 포개고, 이어진 무릎 자리의 금만 덮습니다.
      const [T, S] = [thigh, Math.hypot(joint[0] - end[0], joint[1] - end[1])];
      shoe();
      draw(even([joint, [lerp(joint[0], end[0], 0.5), lerp(joint[1], end[1], 0.5) + 0.8 * f], end], 30), (s) => w(lerp(0.58, 1, s)) * cap(s * S, 9.6) * lerp(1, 0.9, s * f), 0.58, 1);
      const bow = -1.6 * f;
      draw(even([hip, [lerp(hip[0], joint[0], 0.5), lerp(hip[1], joint[1], 0.5) + bow], joint], 40), (s) => w(s * 0.58) * cap(s * T, 13) * cap((1 - s) * T, 10.4), 0, 0.56);
      if (base) return;
      const [ux, uy] = [(end[0] - joint[0]) / S, (end[1] - joint[1]) / S];
      p.blob('paper', joint[0] + ux * 4 - 1.6, joint[1] + uy * 4 + 0.6, 7.6, 7.8, { tint: this.wear.legTint });
      // 접힌 오금의 주름
      for (const [d, l] of [[15, 7], [19, 5]]) p.ink([[joint[0] - d, joint[1] + 3.4], [joint[0] - d - l * 0.4, joint[1] - 0.6], [joint[0] - d - l, joint[1] - 3]], 0.42, { alpha: f, taper: 0.8 });
    } else {
      // 앉으면 바지가 엉덩이 뒤까지 이어져, 윗옷 밑단 아래로 한 벌처럼 보입니다.
      const back = this.seated * 15;
      const pts = even([...(back > 0.5 ? [[hip[0] - back, hip[1] + 0.6] as Pt] : []), ...limb(hip, joint, end, 0.5, 16)], 60);
      const L = pts.reduce((sum, q, i) => (i ? sum + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
      draw(pts, (s) => w(s) * cap(s * L, 13));
      shoe();
    }
    if (!far) this.rest = onLap(hip, joint, fold);
  }

  /**
   * 가까운 팔은 두 번에 나눠 그립니다. 몸통보다 먼저 통째로 깔아(under) 몸 밖으로 나온 만큼만 둘레선이 보이게 하고,
   * 몸통 위에는 어깨에서 스르르 시작하는 소매만 얹습니다. 둘레선도 붓을 막 댄 것처럼 가늘게 시작해, 어깨에 팔을 붙인 자국이 남지 않습니다.
   * root 는 그리기 시작할 자리. 먼 팔은 몸에 가린 윗부분을 빼고 자판 위에 한 번 더 그립니다.
   * 다시 그리는 팔은 결을 몸 뒤로 그린 팔과 똑같이 맞추고, 흰 테두리는 이음매를 지난 뒤부터 두릅니다. 반투명하게 겹치면 검은 소매에 회색 띠가 생깁니다.
   */
  private arm(p: Painter, from: Pt, to: Pt, a: number, k: number, hand: Hand, front: boolean, root = 0, under = false) {
    const { joint, end } = reach(from, to, 29 * this.v.arm, 34 * this.v.arm, k);
    const all = even(limb(from, joint, end, 0.5), 24);
    const first = Math.round(root * 24);
    const pts = all.slice(first);
    const from0 = first / 24;
    const top = this.wear.top ?? 'coat';
    const inset = top === 'varsity'; // 소매 색이 몸통과 다른 옷은 어깨에 박음질 선이 있습니다
    const thick = top === 'coat' ? shape([0, 7.4], [0.18, 9], [0.5, 8.6], [1, 6.2]) : contour([0, inset ? 10.6 : 9.4], [0.22, 9.7], [0.5, 8.5], [0.75, 7.9], [1, 6.5]);
    const long = 60 * this.v.arm;
    const w = (s: number) => thick(lerp(from0, 1, s)) * (root && front ? 1 : cap(s * long * (1 - from0) + (root ? 0.4 : 1.2), inset ? 11 : 7)); // 어깨는 둥글게 몸에 묻힙니다
    const dark = !PAPER_TOPS.has(top);
    const fore = Math.atan2(end[1] - joint[1], end[0] - joint[0]) / DEG;
    const g = this.gait * (1 - this.load);
    const turn = bendWrist(a, fore, g);
    if (!under) p.group(end[0], end[1], turn, 1, 1, () => {
      if (front) this.hold?.(p);
      if (g > 0.6 || hand !== 'hand-type') p.sprite(g > 0.6 ? 'hand-fist' : hand, 0, 0);
      else {
        // 검지부터 새끼손가락까지, 먼 것부터 겹쳐 놓습니다. 누르는 손가락만 내려가고 나머지는 자판 위에 살짝 떠 있습니다.
        const i = front ? 0 : 1;
        const on = this.type;
        for (let n = 0; n < 4; n++) {
          const m = front ? 3 - n : n; // 가까운 손은 새끼손가락이, 먼 손은 검지가 앞에 옵니다
          const lift = m === this.finger[i] ? lerp(-15, 9, this.tap[i]) : -3 + 3 * Math.sin(this.t * 2.1 + n * 1.7 + i * 2);
          p.sprite('finger', 12.4 - n * 1.55, -6.2 + n * 2.3, 2 + n * 3 + on * lift, [1, 1.06, 1, 0.84][front ? n : 3 - n], 1);
        }
        p.sprite('hand-type', 0, 0); // 두 손 모두 같은 손등과 손가락 네 개로 그립니다
      }
    });
    if (front) {
      const raised = span(from[1] - end[1], 4, 30); // 팔을 들면 어깨 위로 목과 머리칼이 비치지 않게 바로 짙어집니다
      const soft = under || inset ? () => 1 : root ? (s: number) => ease(s / 0.12) : (s: number) => ease((s - 0.03 * (1 - raised)) / lerp(0.17, 0.05, raised));
      const start = (s: number) => (under ? 1 : root ? ease((s - 0.08) / 0.3) : inset ? lerp(0.45, 1, ease(s * 4)) : ease((s - lerp(0.2, 0.08, raised)) / 0.34));
      p.ribbon(dark && !under ? 'paper' : 'edge', pts, w, { grow: (s) => (dark && !under ? 0.85 : dark ? 0.25 : 1.1) * start(s), alpha: (s) => (soft(s) > 0.97 ? 1 : 0) });
      p.ribbon(this.wear.sleeve ?? 'sleeve', pts, w, { tint: this.wear.tint, alpha: soft, from: from0 });
      if (under) return;
      if (!dark) this.creases(p, from, joint, end, k);
    } else {
    const rim = (s: number) => (root ? w(s) - 1.2 + 2.05 * ease((s - 0.2) / 0.25) : w(s) + 0.85 * clamp((s - 0.06) * 6));
    p.ribbon(dark ? 'paper' : 'edge', pts, rim, { grow: dark ? 0 : 0.25 });
    p.ribbon(this.wear.sleeve ?? 'sleeve', pts, w, { tint: this.wear.tint, from: from0 });
    }
    if (front && !root && this.wear.patch) {
      const [a, b] = [all[6], all[9]];
      p.sprite(this.wear.patch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.atan2(b[1] - a[1], b[0] - a[0]) / DEG - 90) * 0.5, -1.16, 1.16); // 사자가 앞을 봅니다
    }
  }

  /** 팔을 굽히면 팔꿈치 안쪽에 주름이 잡힙니다. */
  private creases(p: Painter, a: Pt, j: Pt, b: Pt, side: number) {
    const [u, v] = [Math.atan2(j[1] - a[1], j[0] - a[0]), Math.atan2(b[1] - j[1], b[0] - j[0])];
    const bent = clamp((Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) - 0.5) / 0.9);
    if (bent < 0.05) return;
    const [mx, my] = [(a[0] + b[0]) / 2 - j[0], (a[1] + b[1]) / 2 - j[1]];
    const d = Math.hypot(mx, my) || 1;
    const [nx, ny] = [mx / d, my / d];
    const [tx, ty] = [-ny * side, nx * side];
    const at = (n: number, t: number): Pt => [j[0] + nx * n + tx * t, j[1] + ny * n + ty * t];
    p.ink([at(6.4, 0.6), at(3, 1.1), at(-0.6, 2.6)], 0.5, { alpha: bent, taper: 0.9 });
    p.ink([at(6, -2.4), at(3.4, -2.8), at(1.2, -4.2)], 0.42, { alpha: bent, taper: 0.9 });
  }

  private body(p: Painter) {
    const b = this.bones();
    const { v } = b;
    const { wear } = this;
    const typing = this.type * (1 - this.gait);
    const press = ([x, y]: Pt, i: number): Pt => [x + typing * this.drift[i] * 1.3, y - typing * (0.6 - this.tap[i] * 0.9)];
    const mine = press(b.mine, 0);
    const other = (root = 0) => this.arm(p, b.at(0.79, 7), press(b.theirs, 1), v.na + typing * (1 - this.tap[1] * 3), v.nk, this.farHand, false, root);
    other();
    const hip = (dx: number): Pt => [b.hip[0] + v.rx + dx, b.hip[1] + v.ry];
    const knee = reach(hip(0), b.near[0], v.thigh, v.shin, -v.ak).joint;
    const mineAt = () => this.arm(p, b.shoulder, mine, v.ma + typing * (1 - this.tap[0] * 3), v.mk, this.hand, true, 0, true);
    const torso = () => {
      const body = shape([0, v.wb * 0.95], [0.07, v.wb], [0.5, v.wm], [0.8, v.wt], [0.93, v.wt * 0.7], [1, v.wt * 0.34]);
      const top = wear.top ?? 'coat';
      const soft = top !== 'coat';
      // 옆에서 본 몸. 등은 목덜미에서 날개뼈까지 비스듬히 흘러내려 가장 둥글고 허리에서 살짝 들어가며, 앞은 배가 조금 나오고 가슴에서 목으로 올라갑니다.
      const back = contour([0, 0.96], [0.28, 0.9], [0.56, 0.95], [0.74, 0.85], [0.88, 0.62], [1, 0.34]);
      const front = contour([0, 1], [0.26, 1.03], [0.58, 0.94], [0.8, 0.8], [0.92, 0.62], [1, 0.46]);
      // 서 있으면 옷자락이 엉덩이를 덮어 내려오고, 걸을 때 다리를 따라 살짝 흔들립니다.
      const hem = Math.max(0, v.hem);
      const [h0, h1] = b.spine;
      const d = Math.hypot(h1[0] - h0[0], h1[1] - h0[1]) || 1;
      const down = [((h0[0] - h1[0]) / d) * hem, ((h0[1] - h1[1]) / d) * hem];
      const swing = this.gait * Math.sin(this.step_ * Math.PI * 4) * 1.6;
      const line: Pt[] = hem > 0.5 ? (soft ? [1, 0.97, 0.92, 0.85, 0.75, 0.62, 0.45, 0.25] : [1, 0.86, 0.5]).map((u): Pt => [h0[0] + down[0] * u + swing * u, h0[1] + down[1] * u]) : [];
      // 앉으면 밑단이 바지 위로 살짝 올라앉습니다.
      const up = this.seated * 0.075;
      // 어깨에서 목으로 좁아지는 선이 각지지 않게 촘촘히 찍습니다.
      const fine = Array.from({ length: 41 }, (_, i) => b.at(up + (1 - up) * Math.min(0.9999, i / 40)));
      const spine = up > 0.01 ? [fine[0], ...[0.004, 0.01, 0.018].map((d) => b.at(up + d)), ...fine.slice(1)] : [...line, ...fine];
      const cut = hem / (hem + b.tall);
      const all = hem + b.tall;
      const round = (s: number) => lerp(1, cap(s * all + 1.6, 5 + this.seated * 3), 0.8); // 밑단 모서리를 깎습니다
      const w = (s: number) => round(s) * (s < cut ? v.wb * lerp(1, 1.04, 1 - s / cut) * (s === 0 ? 0.95 : 1) : body(line.length ? Math.max(0.07, (s - cut) / (1 - cut)) : s));
      const puff = (s: number): Pt => {
        const air = b.breath * 0.5 * Math.sin(s * Math.PI);
        if (!soft) return [w(s) + air, w(s) + air];
        const q = s < cut ? 0 : (s - cut) / (1 - cut);
        const wide = lerp(v.wb, lerp(v.wm, v.wt, ease(q * 1.4)), ease(q * 2.5)) * lerp(1, cap(s * all + 1.2, 6 + this.seated * 2.5), 0.86);
        return [wide * back(q) + air, wide * front(q) + air];
      };
      // 앉으면 밑단이 허벅지를 따라 비스듬해집니다. 뒤는 엉덩이를 덮고 앞은 무릎 쪽으로 들립니다.
      const rise = this.seated * clamp((b.hip[1] + v.ry - knee[1]) / 26) * 6.5;
      const slant = (s: number): Pt => {
        const u = 1 - ease(s / 0.4);
        return [-rise * 0.3 * u, rise * 1.05 * u];
      };
      if (this.bag > 0.05) {
        const [x, y] = b.at(0.86, -v.wt * 0.55 - 9);
        p.sprite('bag', x, y, b.lean / DEG + 14, 0.86 * this.bag, 0.92 * this.bag, { tint: wear.bag });
      }
      p.ribbon('edge', spine, puff, { grow: PAPER_TOPS.has(top) ? 1.15 : 0.2, slant });
      if (soft && v.over + this.seated > 0.4) mineAt();
      p.ribbon(top, spine, puff, { tint: wear.tint, slant });
      if (PAPER_TOPS.has(top)) {
        // 겨드랑이에서 흘러내리는 주름과 허리에 잡히는 주름
        p.ink([b.at(0.7, 2), b.at(0.6, 5.4), b.at(0.46, 7.4)], 0.42, { alpha: 0.8, taper: 0.9 });
        if (this.seated > 0.1) {
          p.ink([b.at(0.2, v.wb * 0.86), b.at(0.24, v.wb * 0.5), b.at(0.31, v.wb * 0.2)], 0.46, { alpha: this.seated, taper: 0.9 });
          p.ink([b.at(0.29, v.wb * 0.88), b.at(0.325, v.wb * 0.62), b.at(0.38, v.wb * 0.42)], 0.4, { alpha: this.seated, taper: 0.9 });
        }
      }
      if (this.bag > 0.05) {
        const strap = [b.at(0.93, 1), b.at(0.84, 8), b.at(0.66, 10), b.at(0.5, 3), b.at(0.42, -8)];
        p.ribbon('edge', strap, 2.6 * this.bag, { grow: 0.9 });
        p.ribbon('cord', strap, 2.6 * this.bag, { tint: [0.95, 0.84, 1] });
      }
    };
    // 옷이 다리 뿌리를 덮어 몸통과 다리가 한 벌로 이어집니다.
    const stand = clamp(v.over * 2 - 0.5);
    for (const base of [true, false]) {
      this.leg(p, hip(lerp(-2, 3.5, stand)), b.far, v.bk, true, base);
      this.leg(p, hip(lerp(0, -3, stand)), b.near, v.ak, false, base);
    }
    torso();
    this.lap?.(p);
    if (this.lap && this.over_ > 0.01 && v.over < 0.5 && this.gait < 0.5) {
      // 먼 손이 몸 앞(자판이나 머리 위)으로 나올 때만 앞에 다시 그립니다. 바닥을 짚거나 등 뒤로 가면 몸 뒤에 남깁니다.
      // 손이 오가는 동안 서서히 나타나고 사라져, 자세가 바뀔 때 팔이 툭 튀지 않습니다.
      const [x, y] = b.theirs;
      const show = Math.max(span(x, 46, 52), span(-y, 96, 100)) * ease(this.over_);
      if (show > 0.01) {
        // 자판 위에서는 팔꿈치 가까이부터 그려 가까운 팔 밑으로 자연스럽게 이어지고, 팔을 들면 목도리를 가리지 않게 더 바깥부터 그립니다.
        const old = p.fade;
        p.fade = old * show;
        other(lerp(0.36, 0.56, span(-y, 90, 105)));
        p.fade = old;
      }
    }
    const elbow = reach(b.shoulder, mine, 29 * v.arm, 34 * v.arm, v.mk);
    this.wrist = bendWrist(v.ma, Math.atan2(elbow.end[1] - elbow.joint[1], elbow.end[0] - elbow.joint[0]) / DEG);
    this.top(p, b, mine);
    this.glasses(p, mine, false);
    const near = (root = 0) => this.arm(p, b.shoulder, mine, v.ma + typing * (1 - this.tap[0] * 3), v.mk, this.hand, true, root);
    near();
    if (wear.scarf) {
      // 목도리는 어깨와 소매가 이어지는 자리 위로 늘어지고, 팔꿈치 아래와 손만 그 앞으로 나옵니다.
      this.scarf(p, b);
      near(0.46);
    }
  }

  /** 등의 바깥선과 뒤통수의 둥근 자리. 기댄 베개가 이만큼 눌립니다. */
  get leaned() {
    const b = this.bones();
    const back = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92].map((s) => {
      const [p, q] = [b.at(s), b.at(s, -this.v.wm * (s > 0.75 ? 0.75 : 0.92))];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return { at: q, out: [(q[0] - p[0]) / d, (q[1] - p[1]) / d] as Pt };
    });
    const a = ((b.lean / DEG) * 0.4 + b.head) * DEG;
    const [x, y] = this.around(b)(3.4, -3 + this.v.neck);
    return { back, head: { at: [x - 9 * Math.cos(a) + 27 * Math.sin(a), y - 9 * Math.sin(a) - 27 * Math.cos(a)] as Pt, r: 29 } };
  }

  /** 목에서 on(x, y) 만큼 떨어진 자리 */
  private around(b: ReturnType<Person['bones']>, lean = b.lean) {
    const [c, s] = [Math.cos(lean), Math.sin(lean)];
    return (x: number, y: number): Pt => [b.top[0] + x * c - y * s, b.top[1] + x * s + y * c];
  }

  /** 머리와 목둘레 */
  private top(p: Painter, b: ReturnType<Person['bones']>, hand: Pt) {
    const { v } = b;
    const { wear } = this;
    const on = this.around(b);
    const neck = on(3.4, -3 + v.neck);
    const turn = b.lean / DEG * 0.4 + b.head;
    const big = wear.big ?? 1;
    if (!wear.scarf) {
      if (wear.neck === 'hoodie') p.sprite('hoodie-back', ...on(1.6, 1.4), b.lean / DEG, 1, 1, { tint: wear.inner ?? wear.tint });
      // 목은 어깨에서 살짝 넓고 턱 밑으로 갈수록 가늘어지며, 고개가 기운 쪽으로 함께 굽습니다. 윗부분은 얼굴 속에 묻혀 한 살로 이어집니다.
      const pts: Pt[] = [on(-1.4, 9), on(0.6, 3), neck, [neck[0] + 7 * Math.sin(turn * DEG), neck[1] - 7 * Math.cos(turn * DEG)]];
      const wide = (s: number) => lerp(8.2, 6.6, clamp(s * 1.6));
      p.ribbon('edge', pts, wide, { grow: 1 });
      p.ribbon('paper', pts, wide);
    }
    const bend = this.lag * DEG;
    const [hc, hs] = [Math.cos(turn * DEG) * big, Math.sin(turn * DEG) * big];
    this.brow = [neck[0] + EYE[0] * hc - EYE[1] * hs, neck[1] + EYE[0] * hs + EYE[1] * hc, turn];
    this.ear = [neck[0] - 4 * hc + 15 * hs, neck[1] - 4 * hs - 15 * hc, turn];
    this.glasses(p, hand, true); // 먼 쪽 알은 머리보다 먼저 그려 콧등 뒤로 가려집니다
    p.group(neck[0], neck[1], turn, big, big, () => {
      p.sprite(wear.head, 0, 0, 0, 1, 1, {
        warp: (x, y) => {
          const a = bend * clamp((Math.hypot(x, y) - 22) / 34);
          return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
        },
      });
      this.look(p);
      this.phones(p);
    });
    if (wear.tie && !wear.scarf) p.sprite('tie', ...on(1.6, 3.6), b.lean / DEG);
    const collar = wear.neck ?? (wear.top === 'cloth' || wear.top === 'stripe' ? 'crew' : null);
    if (collar && !wear.scarf) p.sprite(collar, ...on(1.6, collar === 'collar' ? 3.6 : collar === 'crew' ? 2.4 : 1.4), b.lean / DEG + v.head * 0.03, 1, 1, { tint: wear.inner ?? wear.tint });
  }

  private scarf(p: Painter, b: ReturnType<Person['bones']>) {
    const { v } = b;
    // 뒤로 깊이 기대면 목도리는 몸통을 다 따라 젖혀지지 않고 고개와 몸 사이에 걸립니다. 그대로 젖히면 앞쪽이 들려 입과 턱을 덮습니다.
    const back = ease((-b.lean / DEG - 18) / 22);
    const lean = lerp(b.lean, (b.lean * 0.4 + b.head * DEG) * 0.8 + b.lean * 0.2, back);
    const on = this.around(b, lean);
    const root = on(9, 5);
    this.follow(root, b.run);
    const pts: Pt[] = [root, ...this.tail.map((q): Pt => [(q.x - this.x) / (this.k * this.flip), q.y / this.k])];
    // 두 자락. 뒤 자락은 조금 짧고, 앞 자락 위에 매듭이 놓입니다.
    const drape = (line: Pt[], full: number, k = 1) => {
      const w = full * k;
      const width = (s: number) => lerp(w * 0.78, w, clamp(s * 2.4));
      p.ribbon('edge', line, width, { grow: 1.1 * k });
      p.ribbon('scarf', line, width);
      const [q, e] = [line[line.length - 2], line[line.length - 1]];
      const low = clamp((e[1] + 12) / 6); // 바닥에 닿으면 술도 눕습니다
      const deg = Math.atan2(e[1] - q[1], e[0] - q[0]) / DEG;
      p.sprite('fringe', e[0], e[1], lerp(deg, deg > 90 || deg < -90 ? 180 : 0, low), k, w / 6.2);
    };
    const rear = 1 - span(b.lean / DEG, 27, 35); // 깊이 숙이면 뒤 자락이 앞 자락 밑으로 스며듭니다
    if (rear > 0.03) drape(pts.slice(0, 5).map(([x, y], i): Pt => [x - (5.4 + i * 0.7) * rear, y - i * 0.5]), 5.4, rear);
    drape(pts, 6.2);
    p.sprite('wrap', ...on(1.6, 0.6 + back * 1.6), lean / DEG + v.head * 0.18 * (1 - back));
    p.sprite('knot', ...on(9.4, 7.4 + back * 1.6), (lean / DEG) * 0.7 + v.head * 0.12, 0.92, 0.92);
  }

  /**
   * 회색 헤드폰. 머리띠가 정수리를 감싸 넘어가고, 짧은 고리 끝에 달린 둥근 덮개가 가까운 귀를 통째로 덮습니다.
   * 먼 쪽 덮개는 머리에 가려 보이지 않습니다. 쓰는 동안에는 머리 위에서 내려와 귀에 얹힙니다.
   */
  private phones(p: Painter) {
    const u = clamp(this.v.phones);
    if (u < 0.03) return;
    const drop = (1 - ease(u)) * -14;
    const look = { alpha: ease(clamp(u * 1.6)) };
    const [shell, pad, band] = [[0.5, 0.51, 0.55], [0.7, 0.71, 0.74], [0.6, 0.61, 0.65]] as const;
    const [cx, cy] = [-4, -15 + drop];
    // 고리에서 시작해 머리카락 위를 지나 정수리(x -9, y -55.5)를 살짝 넘어가 얹힙니다. 머리 그림이 바뀌면 이 끝자리도 맞춥니다.
    const arc: Pt[] = [...Array.from({ length: 18 }, (_, i) => i / 19), 0.94, 0.965, 0.985, 1].map((f): Pt => {
      return [lerp(lerp(-4, -5.4, f), lerp(-5.4, -10, f), f), lerp(lerp(-27, -44, f), lerp(-44, -57.4, f), f) + drop];
    });
    const thin = (s: number) => lerp(3.3, 2.5, ease(s)) * cap((1 - s) * 31 + 0.35, 2.8); // 정수리를 넘어가며 가늘어지고 둥글게 말려 넘어갑니다
    p.ribbon('edge', arc, thin, { grow: 1, ...look });
    p.ribbon('paper', arc, thin, { tint: band, ...look });
    p.ink(arc.slice(2, 16).map(([x, y]): Pt => [x + 1.5, y]), 0.32, { taper: 0.4, ...look });
    const yoke: Pt[] = [[cx, cy - 13], [cx, cy - 9]];
    p.ribbon('edge', yoke, 1.6, { grow: 0.9, ...look });
    p.ribbon('paper', yoke, 1.6, { tint: shell, ...look });
    p.blob('edge', cx, cy, 7.8, 10.2, { grow: 1, ...look });
    p.blob('paper', cx, cy, 7.8, 10.2, { tint: shell, ...look });
    p.blob('paper', cx + 1.2, cy + 0.3, 5.6, 7.8, { tint: pad, ...look });
    p.ink(Array.from({ length: 25 }, (_, i): Pt => [cx + 1.2 + Math.cos((i / 24) * Math.PI * 2) * 5.6, cy + 0.3 + Math.sin((i / 24) * Math.PI * 2) * 7.8]), 0.36, { taper: 0, ...look });
  }

  /** 눈, 눈썹, 입, 볼. 얼굴은 이것만으로 표정을 냅니다. 안경과 헤드폰은 그 위에 얹힙니다. */
  private look(p: Painter) {
    const v = this.v;
    const shut = this.blink < 0.08 ? this.blink / 0.08 : clamp(1 - (this.blink - 0.1) / 0.14);
    const open = clamp(v.eye) * (1 - ease(shut));
    const [x, y] = [EYE[0] + v.gx * 1.6 * v.up, EYE[1] + v.gy * 1.4 * v.up];
    const smile = clamp(v.smile);
    const sad = clamp(-v.smile);
    if (v.up > 0.5 && open > 0.35) {
      p.dot(x, y, 1.18 + v.wow * 0.2, (2.15 + v.wow * 0.5) * open);
      p.ink([[x - 1.9, y - 1.3 * open], [x - 0.2, y - 2.5 * open], [x + 1.8, y - 1.7 * open]], 0.34, { taper: 0.5 }); // 윗눈꺼풀
    } else {
      const bow = lerp(lerp(2.6, 1.2, clamp(open)), -2.8, smile);
      p.ink(Array.from({ length: 7 }, (_, i): Pt => [x - 3.7 + (i * 7.4) / 6, y + bow * (1 - ((i - 3) / 3) ** 2) - bow * 0.4]), 0.46, { taper: 0.4 });
    }
    // 눈썹. 웃으면 살짝 올라가고, 시무룩하면 바깥쪽이 처지며, 집중하면 눈 가까이 내려옵니다.
    const by = EYE[1] - 5 - smile * 0.9 - v.brow * (v.brow > 0 ? 1.7 : 1);
    const slope = v.brow < 0 ? -v.brow * 0.7 : -sad * 1.1;
    p.ink([[9.3, by + 0.5 - slope + sad * 1.4], [12.2, by - 0.7], [15.4, by + 0.1 + slope]], 0.4, { taper: 0.5 });
    if (v.warm > 0.03) for (let i = 0; i < 4; i++) p.ink([[5.2 + i * 1.7, -7.2], [6.3 + i * 1.7, -10]], 0.5, { tint: [8, 4.7, 4.1], alpha: clamp(v.warm), taper: 0.6 });
    if (v.yawn > 0.06) p.dot(16.2, -6.4, 2.5 * v.yawn, 3.4 * v.yawn);
    else if (v.wow > 0.1) p.dot(17, -6.6, 1.5 * v.wow, 2.1 * v.wow);
    else {
      const bow = smile * 2.3 - sad * 1.5 + 0.35;
      const [l, r] = [15.6 - smile * 2, 19.2];
      p.ink(Array.from({ length: 6 }, (_, i): Pt => [lerp(l, r, i / 5), -6.9 - smile * 0.5 + bow * (1 - ((i - 2.5) / 2.5) ** 2)]), 0.42, { taper: 0.4 });
    }
  }

  /**
   * 둥근 안경. 손에 들려 있다가 얼굴로 옮겨 갑니다. 손보다 먼저 그려서 손끝이 안경을 잡은 것처럼 보입니다.
   * 옆얼굴이라 가까운 알은 눈 앞에, 먼 쪽 알은 콧등 너머에 있어 앞으로 비죽 나온 만큼만 보입니다.
   */
  private glasses(p: Painter, [hx, hy]: Pt, behind: boolean) {
    const { specs, carry } = this.v;
    const on = clamp(specs);
    const big = lerp(clamp(carry), 1, on) * (this.wear.big ?? 1);
    if (big < 0.04 || on + carry < 0.04) return;
    const [bx, by, deg] = this.brow;
    const [c, s] = [Math.cos(this.wrist * DEG) * 17, Math.sin(this.wrist * DEG) * 17]; // 손끝이 안경 앞쪽을 집습니다
    p.group(lerp(hx + c - 9, bx, on), lerp(hy + s - 1, by, on), lerp(deg + 6, deg, on), big, big, () => {
      const lens = (x: number, y: number, rx: number, ry: number, w: number) =>
        p.ink(Array.from({ length: 29 }, (_, i): Pt => {
          const a = (i / 27) * Math.PI * 2 - 2.3;
          return [x + Math.cos(a) * rx + Math.sin(a * 2 + 1) * 0.12, y + Math.sin(a) * ry];
        }), w, { taper: 0.15 });
      if (behind) {
        lens(10.2, -1.6, 2.1, 4.3, 0.46);
        return;
      }
      lens(1.2, -0.3, 4.4, 5, 0.5);
      p.ink([[5.5, -1.9], [6.9, -2.8], [8.4, -2.6]], 0.46, { taper: 0.1 });
      p.ink([[-3.1, -1.6], [-7.4, -2.3], [-12.4, -3]], 0.5, { taper: 0.3 });
    });
  }

  /** 목도리 자락. 몸이 움직이면 뒤늦게 끌려옵니다. */
  private follow(root: Pt, run: number) {
    const f = this.k * this.flip;
    const [rx, ry] = [this.x + root[0] * f, root[1] * this.k];
    const L = 6.4 * this.k;
    if (this.tail.length === 0 || Math.abs(rx - this.lastX) > 60 * this.k) this.tail = Array.from({ length: 5 }, (_, i) => ({ x: rx, y: ry + L * (i + 1), px: rx, py: ry + L * (i + 1) }));
    this.lastX = rx;
    const wind = Math.sin(this.t * 1.7) * 0.012 + Math.sin(this.t * 0.61 + 1) * 0.016 - run * 0.34 * this.face;
    for (const q of this.tail) {
      const [vx, vy] = [(q.x - q.px) * 0.87, (q.y - q.py) * 0.87];
      [q.px, q.py] = [q.x, q.y];
      q.x += vx + wind * this.k;
      q.y += vy + 0.36 * this.k * (1 - run * 0.62);
    }
    for (let n = 0; n < 6; n++) {
      let [x, y] = [rx, ry];
      for (const q of this.tail) {
        const swing = L * lerp(0.6, 1, clamp(run * 2)); // 달릴 때만 활짝 나부낍니다
        const [dx, dy] = [clamp(q.x - x, -swing, swing), q.y - y];
        const d = Math.hypot(dx, dy) || 1;
        [q.x, q.y] = [x + (dx / d) * L, y + (dy / d) * L];
        if (q.y > -5 * this.k) q.x += 0.5 * this.k * this.face; // 바닥에 닿으면 앞으로 눕습니다
        q.y = clamp(q.y, ry - 3 * this.k, -5 * this.k);
        [x, y] = [q.x, q.y];
      }
    }
  }
}

/**
 * 무릎에 얹는 노트북. (x, y)는 경첩의 가까운 모서리이고, slope 만큼 무릎 쪽이 들립니다.
 * lid 1이면 펼친 채, 0이면 덮은 채입니다. 뒤판은 까맣고 사과만 은은하게 빛납니다.
 */
const DECK = 37;
const ACROSS: Pt = [19, -18]; // 노트북의 너비가 뒤로 물러나는 방향. 위에서 살짝 내려다보아 자판이 보입니다
export function laptop(p: Painter, { x, y, slope = 0, deg = 0, lid = 1, glow = 1, k = 1 }: Rest & { deg?: number; lid?: number; glow?: number; k?: number }) {
  p.group(x, y, deg, k, k, () => {
    const [c, s] = [Math.cos(slope * DEG) * DECK, Math.sin(slope * DEG) * DECK];
    p.plate('keys', [-c / 40, s / 40, -ACROSS[0] / 24, -ACROSS[1] / 24, 0, 0]);
    p.ribbon('edge', [[1, 0.6], [-c * 0.5, s * 0.5 + 0.6], [-c - 0.6, s + 0.6]], 1.35); // 본체의 두께
    const a = lerp(-181.5 - slope, -76, lid) * DEG;
    const L = lerp(DECK, 42, lid);
    const up: Pt = [Math.cos(a) * L, Math.sin(a) * L];
    const m: [number, number, number, number, number, number] = [ACROSS[0] / 24, ACROSS[1] / 24, -up[0] / 44, -up[1] / 44, 0, 0];
    p.plate('lid', m);
    const at: Pt = [m[0] * 12.4 + m[2] * -21, m[1] * 12.4 + m[3] * -21];
    if (glow > 0) p.sprite('glow', at[0], at[1], 0, 1.5, 1.5, { alpha: 0.62 * glow });
  });
}
/** 자판 위에 손목을 둘 자리. 가까운 손과 먼 손 */
export const onKeys = ({ x, y, slope }: Rest) => {
  const [c, s] = [Math.cos(slope * DEG), Math.sin(slope * DEG)];
  const at = (u: number, v: number, lift: number): Pt => [x - c * u + ACROSS[0] * v - s * lift, y + s * u + ACROSS[1] * v - c * lift];
  const [[mx, my], [nx, ny]] = [at(34, 0.16, 5), at(31, 0.86, 4)];
  return { mx, my, ma: -slope - 2, mk: 1, nx, ny, na: -slope, nk: 1 };
};

/** 떠오르는 글자 z */
export function zzz(p: Painter, x: number, y: number, t: number, tint?: Tint) {
  for (let i = 0; i < 3; i++) {
    const u = (t / 2.7 + i / 3) % 1;
    const a = during(u, 0, 1, 0.28);
    const r = 2.2 + u * 3.4;
    const [cx, cy] = [x + u * 13 + Math.sin(u * 7 + i) * 2, y - u * 25];
    p.ink([[cx - r, cy - r], [cx + r, cy - r]], 0.55, { alpha: a, taper: 0.2, tint });
    p.ink([[cx + r, cy - r], [cx - r, cy + r]], 0.55, { alpha: a, taper: 0.2, tint });
    p.ink([[cx - r, cy + r], [cx + r, cy + r]], 0.55, { alpha: a, taper: 0.2, tint });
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
