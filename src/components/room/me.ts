/**
 * 책상 앞에 앉은 내 뒷모습과 의자. 머리, 외투, 목도리는 scripts/paint/me.py 가 소개 표지와 같은 붓으로 칠했고, 소매와 손과 바지는 표지의 조각을 그대로 씁니다.
 * - 자리는 표지와 같은 낙서 칸입니다. (0, 0)은 엉덩이이고 위쪽이 음수, l 은 왼쪽, r 은 오른쪽입니다. up 만큼 일어서면 엉덩이가 바닥에서 멀어집니다.
 * - 팔은 어깨에서 팔꿈치, 팔꿈치에서 손목까지 두 마디입니다. 접힌 팔도 팔꿈치가 둥글게 이어지도록 마디를 따로 찍어 겹칩니다.
 * - 몸이 먼저 가고 어깨, 머리, 목도리, 손이 조금씩 늦게 따라옵니다. 튀지 않게 스프링의 반동은 거의 두지 않습니다.
 */
import { Springs, cap, clamp, even, lerp, limb, type Name, type Painter, type Pt, type Tint } from '@/app/about/puppet/painter';

/** 자판에 두 손을 올리고 화면을 보는 몸 */
export const DESK = {
  up: 0, // 앉으면 0, 일어서면 36
  lean: 0, rise: 0, hunch: 0, // 옆으로 기운 각도, 솟은 정도, 어깨를 움츠린 정도
  hx: 0, hy: 0, ha: 0, nod: 0, // 머리가 옮겨 간 자리, 갸웃한 각도, 숙인 정도(- 는 젖힘)
  back: 0, // 등받이가 이쪽으로 젖혀진 정도
  // 손목과 팔꿈치. 자판을 칠 때는 위팔이 몸 옆으로 내려오고, 아래팔은 책상 쪽으로 멀어져 거의 가려집니다
  lx: -20, ly: -72, lex: -31.5, ley: -42, la: -72,
  rx: 20, ry: -72, rex: 31.5, rey: -42, ra: -108,
};
export type MyPose = typeof DESK;
/** 일어서서 두 팔을 내린 몸 */
export const UP: Partial<MyPose> = { ...DESK, up: 36, lx: -27, ly: -6, lex: -31, ley: -36, la: 100, rx: 27, ry: -6, rex: 31, rey: -36, ra: 80 };
export const SEAT = 40; // 앉은 엉덩이의 높이
/** 고개는 먼저, 손끝은 늦게 */
const LAG: Partial<Record<keyof MyPose, number>> = { hx: 0.88, ha: 0.88, nod: 0.84, lx: 1.06, ly: 1.06, rx: 1.06, ry: 1.06, la: 1.12, ra: 1.12, back: 1.2 };
const [SHELL, PAD, BAND]: Tint[] = [[0.5, 0.51, 0.55], [0.7, 0.71, 0.74], [0.6, 0.61, 0.65]];

export class Me {
  s = new Springs<MyPose>({ ...DESK });
  /** 몸과 의자가 놓인 자리. 앉아서 구를 때는 함께, 일어나면 의자만 따로 움직입니다. */
  at = new Springs({ x: 0, chair: 0 });
  type = 0; // 두드리는 빠르기
  /** 손에 든 것. 오른손의 손목에 이어 그립니다. */
  hold: ((p: Painter) => void) | null = null;
  hand: Name = 'hand-open';
  /** 팔이 몸과 머리보다 앞(보는 쪽)에 오는지 */
  over = { l: false, r: false };
  /** 몸이 돌아서는 정도. 1이면 등, 0.6이면 옆으로 넘어가기 직전입니다. */
  turn = 1;
  foot = 0; // 박자에 맞춰 까딱이는 발
  private t = 0;
  private tap = [0, 0];
  private tapSpeed = [0, 0];
  private drift = [0, 0];
  private aim = [0, 0];
  private roll = 0; // 바퀴가 구르며 의자가 까딱이는 정도
  private sway = 0; // 목도리 자락
  private swaySpeed = 0;
  private was = 0;

  to(pose: Partial<MyPose>, sec = 0.8, bounce = 0) {
    for (const key in pose) {
      const k = key as keyof MyPose;
      this.s.to({ [k]: pose[k] } as Partial<MyPose>, sec * (LAG[k] ?? 1), bounce);
    }
  }
  get v() {
    return this.s.v;
  }
  /** 글쇠 하나를 누릅니다. */
  press(side: 0 | 1) {
    this.tapSpeed[side] -= 120;
    this.aim[side] = (Math.random() - 0.5) * 6;
  }
  step(dt: number) {
    this.t += dt;
    this.s.step(dt);
    const [x, c] = [this.at.v.x, this.at.v.chair];
    this.at.step(dt);
    this.roll += (((this.at.v.chair - c) / dt) * 0.03 - this.roll) * (1 - Math.exp(-dt * 6));
    const go = (this.at.v.x - x) / dt + (this.v.lean + this.v.ha * 0.4 - this.was) / dt;
    this.was = this.v.lean + this.v.ha * 0.4;
    this.swaySpeed += (-this.sway * 34 - this.swaySpeed * 4.6 - go * 0.9) * dt;
    this.sway = clamp(this.sway + this.swaySpeed * dt, -12, 12);
    for (const i of [0, 1]) {
      this.tapSpeed[i] += (-this.tap[i] * 700 - this.tapSpeed[i] * 40) * dt;
      this.tap[i] += this.tapSpeed[i] * dt;
      this.drift[i] += ((this.type ? this.aim[i] : 0) - this.drift[i]) * (1 - Math.exp(-dt * 7));
    }
  }

  /** 의자. (0, 0)은 바닥입니다. 다리는 몸 뒤에, 앉는 판과 등받이는 몸 앞에 옵니다. */
  chair(p: Painter, front: boolean) {
    const { v } = this;
    const sat = 1 - clamp(v.up / 20);
    p.group(this.at.v.chair, 0, 0, 1, 1, () => {
      if (!front) return void p.sprite('chair-base', 0, -1);
      p.sprite('chair-seat', 0, -SEAT + 3, v.lean * 0.1 * sat - this.roll * 0.4);
      p.sprite('chair-back', 0, -SEAT + 1 - v.back, v.lean * 0.3 * sat - this.roll, 1 - v.back * 0.01, 1 + v.back * 0.02);
    });
  }
  /** 등을 보인 나 */
  body(p: Painter) {
    const { v } = this;
    const breath = Math.sin(this.t * 1.35);
    const lean = v.lean - this.roll * 0.7;
    const up = v.rise + breath * 0.5;
    const spin = (x: number, y: number): Pt => {
      const a = (lean * Math.PI) / 180;
      return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a) - up * (y / -80)];
    };
    p.group(this.at.v.x, -SEAT - v.up, 0, this.turn, 1, () => {
      const floor = SEAT + v.up;
      const stood = clamp(v.up / 36);
      // 바지와 운동화. 앉으면 무릎이 화면 쪽으로 접혀 종아리만 보입니다.
      const shadow: Tint = [lerp(0.56, 1, stood), lerp(0.55, 1, stood), lerp(0.66, 1, stood)]; // 앉으면 다리는 의자와 책상 그늘에 듭니다
      for (const s of [-1, 1]) {
        const foot: Pt = [s * lerp(14.5, 9.5, stood) - this.roll * 1.5, floor - lerp(10, 5.5, stood) - (s > 0 ? this.foot * 2.2 : 0)];
        const hip: Pt = [s * lerp(11, 8.8, stood), lerp(4, -4, stood)];
        const pts = even(limb(hip, [lerp(hip[0], foot[0], 0.5) + s * lerp(2.4, 0.8, stood), lerp(hip[1], foot[1], 0.5)], foot, 0.5, 8), 18);
        const w = (q: number) => lerp(lerp(7.2, 9.6, stood), lerp(6.4, 7.4, stood), q);
        p.ribbon('edge', pts, w, { grow: 1 });
        p.ribbon('leg', pts, w, { from: 0.5, to: 1, tint: shadow });
        p.sprite('back-shoe', foot[0] + s * 0.6, foot[1] + 3, s * lerp(9, 3, stood), 1, 1, { tint: shadow });
      }
      // 손이 머리 앞으로 올 때도 위팔은 등 뒤에서 시작해, 어깨가 몸에서 떨어져 보이지 않습니다.
      const arm = (s: -1 | 1, part: 'both' | 'upper' | 'fore' = 'both') => {
        const i = s < 0 ? 0 : 1;
        const [hx, hy, ex, ey, a] = s < 0 ? [v.lx, v.ly, v.lex, v.ley, v.la] : [v.rx, v.ry, v.rex, v.rey, v.ra];
        const root = spin(s * 20.5, -65 - v.hunch);
        const hand: Pt = [hx + this.drift[i], hy + this.tap[i]];
        const elbow: Pt = [ex + this.drift[i] * 0.25, ey + this.tap[i] * 0.3 + breath * 0.3];
        // 두 마디. 손목 쪽은 소매 끝이라 자르고, 팔꿈치와 어깨는 둥급니다.
        const tube = (from: Pt, to: Pt, w0: number, w1: number, u: number, open: boolean) => {
          const L = Math.hypot(to[0] - from[0], to[1] - from[1]);
          const reach = open ? 0 : w1 * 0.7;
          const ends = (d: number): Pt => [lerp(from[0], to[0], d), lerp(from[1], to[1], d)];
          const pts = even([ends(-(w0 * 0.7) / (L || 1)), ends(0.5), ends(1 + reach / (L || 1))], 18);
          const all = L + w0 * 0.7 + reach;
          return { pts, w: (q: number) => lerp(w0, w1, q) * cap(q * all + 0.4, w0 * 0.8) * (open ? 1 : cap((1 - q) * all + 0.4, w1 * 0.8)), look: { from: u, to: u + 0.5 } };
        };
        const bones = [tube(elbow, hand, 8.6, 6.4, 0.5, true), tube(root, elbow, 9.4, 8.8, 0, false)];
        // 검은 소매와 몸이 뭉치지 않게 밝은 틈을 둡니다. 팔을 접을수록 위팔과 아래팔 사이에도 틈이 생깁니다.
        const [ux, uy, fx, fy] = [elbow[0] - root[0], elbow[1] - root[1], hand[0] - elbow[0], hand[1] - elbow[1]];
        const bent = clamp(-(ux * fx + uy * fy) / (Math.hypot(ux, uy) * Math.hypot(fx, fy) || 1) + 0.2);
        const [fore, upper] = bones;
        if (part !== 'upper') {
          p.group(hand[0], hand[1], a + this.drift[i] * 1.4, 0.94, s < 0 ? -0.94 : 0.94, () => {
            if (s > 0) this.hold?.(p);
            p.sprite(this.hand, -1, 0);
          });
          p.ribbon('paper', fore.pts, fore.w, { grow: 0.8 });
        }
        if (part !== 'fore') p.ribbon('paper', upper.pts, upper.w, { grow: 0.8 });
        if (part !== 'upper') p.ribbon('sleeve', fore.pts, fore.w, fore.look);
        if (part === 'fore') return;
        if (part === 'both' && bent > 0.05) p.ribbon('paper', upper.pts, upper.w, { grow: 0.8 * bent });
        p.ribbon('sleeve', upper.pts, upper.w, upper.look);
      };
      arm(-1, this.over.l ? 'upper' : 'both');
      arm(1, this.over.r ? 'upper' : 'both');
      p.sprite('back-coat', 0, 0, lean, 1, 1, {
        warp: (x, y) => {
          const h = clamp(-y / 62);
          return [x * (1 + breath * 0.006 * h), y * (y < 0 ? 1 + up / 80 : lerp(0.3, 1, stood)) - v.hunch * Math.min(1, Math.abs(x) / 24) * h];
        },
      });
      const neck = spin(0, -78);
      const tilt = lean * 0.7 + v.ha + Math.sin(this.t * 0.6) * 0.5;
      p.sprite('back-wrap', neck[0] + v.hx * 0.35, neck[1] + 3 + v.hy * 0.4, lean * 0.6 + v.ha * 0.35);
      // 등으로 한 자락 넘어온 목도리
      const root: Pt = [neck[0] - 10 + v.hx * 0.3, neck[1] + 7 + v.hy * 0.4];
      const tail = Array.from({ length: 6 }, (_, i): Pt => {
        const q = i / 5;
        return [root[0] - q * 2 + this.sway * q * q + Math.sin(this.t * 0.9 - q * 2) * 0.7 * q + lean * q * 0.3, root[1] + q * 31];
      });
      p.ribbon('edge', tail, 5.8, { grow: 1 });
      p.ribbon('scarf', tail, 5.8);
      const [e, f] = [tail[5], tail[4]];
      p.sprite('fringe', e[0], e[1], (Math.atan2(e[1] - f[1], e[0] - f[0]) * 180) / Math.PI, 1, 0.94);
      p.group(neck[0] + v.hx, neck[1] + v.hy + v.nod * 5, tilt, 1, 1 - Math.abs(v.nod) * 0.035, () => this.head(p, v.nod));
      if (this.over.l) arm(-1, 'fore');
      if (this.over.r) arm(1, 'fore');
    });
  }
  /** 뒤통수와 늘 쓰고 있는 회색 헤드폰. (0, 0)은 목덜미입니다. */
  private head(p: Painter, nod: number) {
    p.sprite('back-head', 0, 0, 0, 1, 1, {
      warp: (x, y) => [x + this.sway * 0.12 * clamp((y + 22) / 24), y], // 머리칼 끝만 늦게 따라옵니다
    });
    const band = even(Array.from({ length: 21 }, (_, i): Pt => {
      const a = Math.PI * (1 + i / 20);
      return [Math.cos(a) * 29, -27 + Math.sin(a) * (34.5 - nod * 2)];
    }), 34);
    p.ribbon('edge', band, 2.7, { grow: 1 });
    p.ribbon('paper', band, 2.7, { tint: BAND });
    p.ink(band.slice(6, 28).map(([x, y]): Pt => [x * 0.985, y + 0.7]), 0.36, { taper: 0.4 });
    for (const s of [-1, 1]) {
      p.group(s * 29, -22, s * -3, 1, 1, () => {
        p.blob('edge', -s * 2.4, 0, 3.6, 8.6, { grow: 1 });
        p.blob('paper', -s * 2.4, 0, 3.6, 8.6, { tint: PAD });
        p.blob('edge', s * 1.6, 0, 4.4, 9.6, { grow: 1 });
        p.blob('paper', s * 1.6, 0, 4.4, 9.6, { tint: SHELL });
        p.ink([[s * 3.4, -6], [s * 4.4, 0], [s * 3.4, 6]], 0.4, { taper: 0.5 });
      });
    }
  }
}
