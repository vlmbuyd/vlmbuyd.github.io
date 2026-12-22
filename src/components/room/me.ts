/**
 * 책상 앞에 앉은 내 뒷모습. scripts/paint/me.py 가 칠한 조각을 관절마다 옮기고 돌립니다.
 * - 자리는 조각의 칸입니다. (0, 0)은 의자에 닿은 엉덩이이고 위쪽이 음수, l 은 왼쪽, r 은 오른쪽입니다.
 * - 팔은 팔꿈치 자리를 직접 정합니다. 앞으로 뻗은 팔은 뒤에서 보면 짧아 보이므로 길이를 묶어 두지 않습니다.
 * - 몸이 먼저 가고 어깨, 머리, 손이 조금씩 늦게 따라옵니다.
 */
import { Springs, cap, even, lerp, limb, type Painter, type Pt, type Tint } from '@/app/about/puppet/painter';

/** 자판에 두 손을 올리고 화면을 보는 몸 */
export const DESK = {
  lean: 0, rise: 0, hunch: 0, // 옆으로 기운 각도, 솟은 정도, 어깨를 움츠린 정도
  hx: 0, hy: 0, ha: 0, nod: 0, // 머리가 옮겨 간 자리, 갸웃한 각도, 숙인 정도(- 는 젖힘)
  back: 0, // 등받이가 젖혀진 정도(- 가 이쪽으로 기댐)
  lx: -56, ly: -98, lex: -121, ley: -106, la: -76,
  rx: 56, ry: -98, rex: 121, rey: -106, ra: -104,
};
export type MyPose = typeof DESK;
/** 고개는 먼저, 손끝은 늦게 */
const LAG: Partial<Record<keyof MyPose, number>> = { hx: 0.82, ha: 0.82, nod: 0.78, lx: 1.06, ly: 1.06, rx: 1.06, ry: 1.06, la: 1.15, ra: 1.15, back: 1.2 };
const NAVY: Tint = [0.2, 0.21, 0.42];
const GLOW: Tint = [0.62, 0.7, 1.05];

export class Me {
  s = new Springs<MyPose>({ ...DESK });
  chair = new Springs({ x: 0 });
  type = 0; // 두드리는 빠르기
  /** 손에 든 것. 오른손의 손목에 이어 그립니다. */
  hold: ((p: Painter) => void) | null = null;
  /** 팔이 몸과 머리보다 앞(보는 쪽)에 오는지 */
  over = { l: false, r: false };
  private t = 0;
  private tap = [0, 0];
  private tapSpeed = [0, 0];
  private drift = [0, 0];
  private aim = [0, 0];
  private roll = 0; // 바퀴가 구르며 의자가 까딱이는 정도

  to(pose: Partial<MyPose>, sec = 0.6, bounce = 0.04) {
    for (const key in pose) {
      const k = key as keyof MyPose;
      this.s.to({ [k]: pose[k] } as Partial<MyPose>, sec * (LAG[k] ?? 1), bounce);
    }
  }
  /** 글쇠 하나를 누릅니다. */
  press(side: 0 | 1) {
    this.tapSpeed[side] += 88;
    this.aim[side] = (Math.random() - 0.5) * 20;
  }
  step(dt: number) {
    this.t += dt;
    this.s.step(dt);
    const was = this.chair.v.x;
    this.chair.step(dt);
    const speed = (this.chair.v.x - was) / dt;
    this.roll += (speed * 0.012 - this.roll) * (1 - Math.exp(-dt * 7));
    for (const i of [0, 1]) {
      this.tapSpeed[i] += (-this.tap[i] * 900 - this.tapSpeed[i] * 38) * dt;
      this.tap[i] += this.tapSpeed[i] * dt;
      this.drift[i] += ((this.type ? this.aim[i] : 0) - this.drift[i]) * (1 - Math.exp(-dt * 13));
    }
  }

  draw(p: Painter) {
    const { v } = this.s;
    const breath = Math.sin(this.t * 1.55);
    const lean = v.lean - this.roll;
    p.sprite('soft', 0, 214, 0, 2.3, 0.5, { alpha: 0.8 });
    // 의자 밑으로 내려온 다리. 의자가 구르면 발이 조금 끌려옵니다.
    for (const s of [-1, 1]) {
      const foot: Pt = [s * 40 - this.roll * 6, 172];
      p.ribbon('me-shin', limb([s * 34, 12], [s * 41, 96], foot, 0.5, 8), 15.5);
      p.sprite('me-shoe', foot[0] + s * 2, foot[1] + 4, s * 5, s, 1);
    }
    p.sprite('chair-base', -this.roll * 1.2, 20);
    const up = v.rise + breath * 0.9;
    /** 몸통에 붙은 자리를 기울기에 맞춰 옮깁니다. */
    const turn = (x: number, y: number): Pt => {
      const a = (lean * Math.PI) / 180;
      return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a) - up * (y / -200)];
    };
    const arm = (s: -1 | 1) => {
      const i = s < 0 ? 0 : 1;
      const [hx, hy, ex, ey, a] = s < 0 ? [v.lx, v.ly, v.lex, v.ley, v.la] : [v.rx, v.ry, v.rex, v.rey, v.ra];
      const root = turn(s * 66, -172 - v.hunch);
      const hand: Pt = [hx + this.drift[i], hy + this.tap[i]];
      const elbow: Pt = [ex + this.drift[i] * 0.3, ey - this.tap[i] * 0.25];
      const pts = even(limb(root, elbow, hand, 0.62, 12), 24);
      const n = pts.length - 1;
      const deg = a + this.drift[i] * 0.5;
      // 손을 먼저 놓고 소매가 손목을 덮습니다.
      p.group(hand[0], hand[1], deg, 1, s < 0 ? -1 : 1, () => {
        p.sprite('me-hand', -3, 0, 0, 1.12);
        if (s > 0) this.hold?.(p);
      });
      p.ribbon('me-sleeve', pts, (q) => lerp(24, 16.5, q ** 0.8) * cap((1 - q) * n * 7 + 5, 9), { from: 0.02, to: 1 });
    };
    if (!this.over.l) arm(-1);
    if (!this.over.r) arm(1);
    const neck = turn(0, -196);
    p.sprite('me-neck', neck[0] + v.hx * 0.3, neck[1] - 2, lean * 0.6 + v.ha * 0.3, 1, 1);
    p.sprite('me-body', 0, 0, lean, 1, 1, { warp: (x, y) => [x * (1 + breath * 0.004), y * (1 + (up / 200) * (y < 0 ? 1 : 0)) - v.hunch * Math.min(1, Math.abs(x) / 80) * Math.min(1, -y / 150) * +(y < 0)] });
    p.sprite('chair-seat', 0, 13, lean * 0.12);
    const [nx, ny] = turn(0, -250);
    p.group(nx + v.hx, ny + v.hy + v.nod * 11 + 34, lean * 0.7 + v.ha + Math.sin(this.t * 0.7) * 0.5, 1, 1, () => this.head(p, v.nod));
    p.sprite('chair-back', 0, 16 - v.back, lean * 0.35, 1 - v.back * 0.007, 1 + v.back * 0.012); // 이쪽으로 기대면 가까워져 넓고 낮아 보입니다
    if (this.over.l) arm(-1);
    if (this.over.r) arm(1);
  }
  /** 뒤통수와 늘 쓰고 있는 헤드폰. (0, 0)은 목덜미입니다. */
  private head(p: Painter, nod: number) {
    const tall = 1 - Math.abs(nod) * 0.035;
    p.group(0, -34, 0, 1, tall, () => {
      p.sprite('me-head', 0, 0);
      const band = even(Array.from({ length: 21 }, (_, i): Pt => {
        const a = Math.PI * (1 + i / 20);
        return [Math.cos(a) * 72, -8 + Math.sin(a) * (99 - nod * 4)];
      }), 30);
      p.ribbon('edge', band, 7.6);
      p.ribbon('paper', band, 4.6, { tint: NAVY });
      p.ribbon('paper', band.slice(16, 27).map(([x, y]): Pt => [x + 1, y - 1.4]), (s) => 1.5 * cap(s * 40, 14) * cap((1 - s) * 40, 14), { tint: GLOW });
      for (const s of [-1, 1]) p.sprite('me-cup', s * 71, 3, s * -3, s * 1.02, 1.02);
    });
  }
}
