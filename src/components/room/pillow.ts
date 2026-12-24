/**
 * 등 뒤의 베개. 그림을 잘게 나눈 그물에 얹어, 몸이 파고든 만큼 밀리고 밀린 솜은 옆과 위로 부풀며, 몸을 떼면 천천히 도로 차오릅니다.
 * 좌표는 인형과 같은 낙서 칸이고, 그물은 베개 그림(scenery.py 의 pillow)의 칸을 그대로 덮습니다.
 */
type Pt = [number, number];
/** 몸에 닿는 면. 등은 점마다 바깥을 보는 방향을, 머리는 둥근 자리를 받습니다. */
export type Weight = { back: { at: Pt; out: Pt }[]; head: { at: Pt; r: number } };

export const GRID = [20, 16] as const; // 칸 수
const [NX, NY] = [GRID[0] + 1, GRID[1] + 1];
const SHAPE = { left: -50, right: 7, top: -57, bottom: 1 }; // 솜이 든 자리
const [PULL, KNIT, FULL, DRAG] = [90, 5200, 3000, 9]; // 제 모양으로 돌아가려는 힘, 이웃끼리 당기는 힘, 솜의 부피를 지키는 힘, 숨이 새는 저항
const STEP = 1 / 200;
const soft = (depth: number, most: number) => most * (1 - Math.exp(-depth / most)); // 깊이 누를수록 뻑뻑해집니다

const hill = (v: number, at: number, wide: number) => Math.exp(-(((v - at) / wide) ** 2));
/** 푹 눌렸을 때 점마다 가려는 자리. 키가 낮아지고, 머리가 묻힌 곳은 꺼지고, 그 옆은 봉긋 솟고, 바깥쪽 배는 둥글게 부풉니다. */
function squash(x: number, y: number): Pt {
  const u = (x - SHAPE.left) / (SHAPE.right - SHAPE.left);
  const h = Math.max(0, Math.min(1.1, (SHAPE.bottom - y) / (SHAPE.bottom - SHAPE.top)));
  const out = Math.max(0, 1 - Math.max(0, u)) * Math.sin(Math.PI * Math.min(1, h * 0.94 + 0.04));
  return [-19 * out + 11 * h ** 5 * hill(u, 0, 0.3), 6 * h - 17 * h ** 2 * hill(u, 0.2, 0.22) + 9 * h ** 2 * hill(u, 0.7, 0.24) + 14 * h ** 5 * hill(u, -0.06, 0.13)];
}

export class Pillow {
  /** 그물의 점마다 제자리에서 밀려난 만큼. 칸의 너비와 높이에 견준 값이라 그대로 그림에 얹습니다. */
  readonly offset = new Float32Array(NX * NY * 2);
  /** 0이면 멀쩡하고 1이면 푹 눌려 주름이 다 잡혔습니다 */
  pressed = 0;
  private u = new Float32Array(NX * NY * 2);
  private v = new Float32Array(NX * NY * 2);
  private div = new Float32Array(NX * NY);
  private home: Pt[];
  private filled: boolean[];
  private sunk: Pt[];
  private left = 0;
  private deep = 0; // 지금 파고든 깊이

  constructor(private box: readonly number[]) {
    const [w, h] = [box[2] - box[0], box[3] - box[1]];
    this.home = Array.from({ length: NX * NY }, (_, i): Pt => [box[0] + ((i % NX) / GRID[0]) * w, box[1] + (Math.floor(i / NX) / GRID[1]) * h]);
    this.sunk = this.home.map(([x, y]) => squash(x, y));
    this.filled = this.home.map(([x, y]) => x > SHAPE.left && x < SHAPE.right && y > SHAPE.top && y < SHAPE.bottom);
  }

  step(dt: number, on: Weight) {
    // 아무도 닿지 않고 다 차올랐으면 쉽니다
    const near = on.back.some(({ at }) => at[0] < SHAPE.right + 2 && at[1] > SHAPE.top - 14) || Math.hypot(on.head.at[0] + 22, on.head.at[1] - SHAPE.top) < on.head.r + 30;
    if (!near && this.pressed < 0.004 && this.u.every((d) => Math.abs(d) < 0.02)) return;
    this.left = Math.min(this.left + dt, 0.06);
    for (; this.left >= STEP; this.left -= STEP) this.deep = this.tick(on);
    this.pressed += (Math.min(1, this.deep / 1.5) - this.pressed) * (1 - Math.exp(-dt * (this.deep / 1.5 > this.pressed ? 9 : 2.6))); // 푹 꺼지고, 천천히 차오릅니다
    const [w, h] = [this.box[2] - this.box[0], this.box[3] - this.box[1]];
    for (let i = 0; i < this.u.length; i += 2) [this.offset[i], this.offset[i + 1]] = [this.u[i] / w, this.u[i + 1] / h];
  }

  private tick(on: Weight) {
    const { u, v, div, home, filled } = this;
    const at = (x: number, y: number) => Math.max(0, Math.min(NY - 1, y)) * NX + Math.max(0, Math.min(NX - 1, x));
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) div[at(x, y)] = filled[at(x, y)] ? (u[at(x + 1, y) * 2] - u[at(x - 1, y) * 2] + u[at(x, y + 1) * 2 + 1] - u[at(x, y - 1) * 2 + 1]) / 2 : 0;
    for (let y = 0; y < NY; y++)
      for (let x = 0; x < NX; x++) {
        const i = at(x, y);
        const near = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
        const swell = filled[i] ? [div[near[1]] - div[near[0]], div[near[3]] - div[near[2]]] : [0, 0];
        const kin = filled[i] ? near.filter((j) => filled[j]) : near; // 베개 밖의 빈 자리는 따라오기만 하고 솜을 붙잡지 않습니다
        for (const k of [0, 1]) {
          const avg = kin.reduce((sum, j) => sum + u[j * 2 + k], 0) / kin.length;
          v[i * 2 + k] += (KNIT * (avg - u[i * 2 + k]) - PULL * (u[i * 2 + k] - this.sunk[i][k] * this.pressed) + (FULL / 2) * swell[k] - DRAG * v[i * 2 + k]) * STEP;
        }
      }
    let sum = 0;
    let count = 0;
    for (let i = 0; i < home.length; i++) {
      const [ux, uy] = [i * 2, i * 2 + 1];
      u[ux] += v[ux] * STEP;
      u[uy] += v[uy] * STEP;
      if (home[i][1] > -3) u[uy] = v[uy] = 0; // 바닥은 요에 눌려 있습니다
      if (!filled[i]) continue;
      const [x, y] = home[i];
      // 등. 가장 가까운 자리에서 바깥으로 밀어냅니다
      const { at: b, out } = on.back.reduce((p, q) => (Math.hypot(q.at[0] - x, q.at[1] - y) < Math.hypot(p.at[0] - x, p.at[1] - y) ? q : p));
      const depth = -((x - b[0]) * out[0] + (y - b[1]) * out[1]);
      if (depth > 0) sum += this.shove(i, out, soft(depth, 26));
      // 머리
      const [dx, dy] = [x - on.head.at[0], y - on.head.at[1]];
      const d = Math.hypot(dx, dy) || 1;
      if (d < on.head.r) sum += this.shove(i, [dx / d, dy / d], soft(on.head.r - d, 24));
      count++;
    }
    return (sum / count) * 2.4;
  }

  /** 점 하나를 out 쪽으로 far 만큼은 비켜나게 합니다. */
  private shove(i: number, out: Pt, far: number) {
    const { u, v } = this;
    const short = far - (u[i * 2] * out[0] + u[i * 2 + 1] * out[1]);
    if (short > 0)
      for (const k of [0, 1]) {
        u[i * 2 + k] += out[k] * short * 0.7;
        v[i * 2 + k] *= 0.8;
      }
    return far;
  }
}
