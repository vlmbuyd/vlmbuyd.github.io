/**
 * 모니터 위에 엎드린 검은 고양이. 동그란 흰 눈으로 마우스를 좇고, 꼬리는 화면 앞으로 늘어져 흔들립니다.
 * 눈이 먼저 가고, 고개가 늦게 따라가고, 꼬리는 뿌리의 움직임이 끝으로 흘러갑니다.
 */
import { DEG, Springs, clamp, even, lerp, rand, type Painter, type Pt, type Tint } from '@/app/about/puppet/painter';

/** 앉은 자리(배 밑)와 꼬리 뿌리 */
export const PERCH: Pt = [1714, 445];
const JOINTS = 9;
const INK: Tint = [0.05, 0.06, 0.09];
const HANG = [74, 82, 88, 90, 92, 96, 104, 118, 134]; // 오른쪽 아래로 늘어졌다가 끝이 말린 꼬리

export function makeCat() {
  const s = new Springs({ ex: 0, ey: 0, hx: 0, hy: 0, tilt: 0, open: 1, happy: 0, sink: 0 });
  const { v } = s;
  const bend = [...HANG];
  const speed = HANG.map(() => 0);
  let t = rand(0, 20);
  let look: Pt | null = null;
  let seen = -9;
  let wander = 1;
  let blink = rand(2, 4);
  let shut = 0;
  let flick = -9;
  let shake = 0;

  const aim = ([x, y]: Pt, sec: number) => {
    const [dx, dy] = [x - PERCH[0], y - (PERCH[1] - 130)];
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, d / 260);
    const [ux, uy] = [(dx / d) * k, (dy / d) * k];
    s.to({ ex: ux, ey: uy }, sec * 0.35);
    s.to({ hx: ux * 9, hy: uy * 6, tilt: ux * uy * 7 }, sec);
  };
  return {
    /** 화면에서 좇을 자리. 없으면 스스로 둘러봅니다. */
    watch(at: Pt | null) {
      look = at;
      seen = t;
    },
    poke() {
      flick = t;
      shake = 1;
      s.to({ open: 1.12 }, 0.15);
    },
    pet(on: boolean) {
      s.to({ happy: on ? 1 : 0, sink: on ? 7 : 0, tilt: on ? 7 : 0 }, 0.4);
    },
    step(dt: number) {
      t += dt;
      if (v.happy < 0.3) {
        if (look && t - seen < 4) aim(look, 0.55);
        else if (t > wander) {
          // 자판 소리, 창밖, 이쪽을 번갈아 봅니다.
          const spots: Pt[] = [[1506, 900], [1506, 640], [420, 300], [1714, 330], [1300, 700], [2050, 700]];
          aim(spots[Math.floor(rand(0, spots.length))], 0.8);
          wander = t + rand(1.8, 4.6);
        }
      }
      if (t > blink) {
        shut = 1;
        blink = t + (Math.random() < 0.2 ? 0.28 : rand(2.4, 6));
      }
      shut = Math.max(0, shut - dt * 7);
      shake = Math.max(0, shake - dt * 1.9);
      s.step(dt);
      for (let i = 0; i < JOINTS; i++) {
        const u = i / (JOINTS - 1);
        const k = t - flick - u * 0.09;
        let to = HANG[i] + Math.sin(t * 1.15 - u * 2.1) * 13 * u + Math.sin(t * 0.47) * 6;
        if (k > 0 && k < 0.2) to -= 58 * u;
        else if (k >= 0.2 && k < 0.42) to += 46 * u;
        const w = 17 - 6 * u;
        speed[i] += ((to - bend[i]) * w * w - 2 * 0.4 * w * speed[i]) * dt;
        bend[i] += speed[i] * dt;
      }
    },
    draw(p: Painter) {
      const [x, y] = PERCH;
      const air = Math.sin(t * 1.9) * 0.5 + 0.5;
      const pts: Pt[] = [[x + 78, y - 26]];
      for (let i = 0; i < JOINTS; i++) {
        const [q] = pts.slice(-1);
        pts.push([q[0] + Math.cos(bend[i] * DEG) * 25, q[1] + Math.sin(bend[i] * DEG) * 25]);
      }
      p.sprite('dark', x, y + 8, 0, 2, 0.22, { alpha: 0.7 });
      p.sprite('cat-body', x, y + 3, 0, 1 + air * 0.008, 1 + air * 0.022 - v.sink * 0.004);
      p.ribbon('tail', even(pts, 26), (u) => 21 - u * 4);
      const [hx, hy] = [x - 22 + v.hx + Math.sin(t * 52) * shake * shake * 4, y - 62 + v.hy + v.sink - air * 1.6];
      p.sprite('cat-scarf', hx * 0.4 + (x - 22) * 0.6, y - 46 + v.sink * 0.6, v.tilt * 0.3, 1.12);
      p.group(hx, hy, v.tilt, 1, 1, () => {
        p.sprite('cat-head', 0, 0);
        const lid = clamp(1 - Math.sin(Math.min(1, shut) * Math.PI)) * clamp(v.open, 0, 1.15) * (1 - v.happy);
        for (const side of [-1, 1]) {
          const [ex, ey] = [side * 31 + v.ex * 3.4, -72 + v.ey * 2.6];
          if (lid > 0.14) {
            p.sprite('eye', ex, ey, 0, 1.12, 1.06 * lid);
            const [px, py] = [ex + v.ex * 6, ey + v.ey * 6.5 * lid];
            const [rx, ry] = [4.6, 10.4 * lid];
            p.flat(Array.from({ length: 18 }, (_, i): Pt => [px + Math.cos((i / 9) * Math.PI) * rx, py + Math.sin((i / 9) * Math.PI) * ry]), INK);
          } else {
            // 감은 눈과 웃는 눈은 밝은 선 하나로 그립니다.
            const up = lerp(3, -7, v.happy);
            const arc = Array.from({ length: 9 }, (_, i): Pt => [ex - 13 + i * 3.25, ey + 4 + up * Math.sin((i / 8) * Math.PI)]);
            for (let i = 0; i < 8; i++) {
              const [a, b] = [arc[i], arc[i + 1]];
              p.flat([[a[0], a[1] - 1.7], [b[0], b[1] - 1.7], [b[0], b[1] + 1.7], [a[0], a[1] + 1.7]], [0.84, 0.9, 0.98]);
            }
          }
        }
      });
    },
  };
}
