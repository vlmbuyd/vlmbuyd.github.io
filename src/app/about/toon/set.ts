/**
 * 웹툰 한 칸의 얼개. 칸마다 무대 그림(scripts/ink/toon.py), 하늘색, 카메라, 그 위에서 움직이는 장면(puppet)이 있습니다.
 * 좌표는 puppet 과 같은 낙서 칸이고 바닥이 y = 0, 위쪽이 음수입니다. 무대 그림은 (-60, -430)부터 640 x 470 칸을 담습니다.
 */
import { INK, PENCILS } from '@ds/tokens';
import { clamp, lerp } from '../puppet/painter';
import type { Scene } from '../puppet/scenes';

export type SetName = 'classroom' | 'dorm' | 'laundry' | 'myroom' | 'festival' | 'campus' | 'hall' | 'night' | 'dawn';
export const SET = { x: -60, y: -430, w: 640, h: 470 };
export type Duo = readonly [string, string];
/** 꼭 보여야 하는 자리. 칸의 모양이 달라져도 이 네모는 잘리지 않습니다. */
export type Cam = { x: number; y: number; w: number; h: number };

export type Spec = {
  make: () => Scene;
  cam: (u: number) => Cam;
  sky?: Duo | ((s: Scene) => Duo);
  set?: SetName;
  /** 무대 그림을 다른 자리, 다른 크기로 깔 때 */
  place?: { x: number; y: number; k: number };
  /** 테두리 없이 종이 위에 바로 그리는 칸 */
  open?: boolean;
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  const [p, q] = [rgb(a), rgb(b)];
  return `#${p.map((v, i) => Math.round(lerp(v, q[i], clamp(t))).toString(16).padStart(2, '0')).join('')}`;
};
export const duo = (a: Duo, b: Duo, t: number): Duo => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
/** 두 카메라 사이를 잇습니다. */
export const pan = (a: Cam, b: Cam, t: number): Cam => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

/** 무대 그림의 픽셀 자리를 낙서 칸으로 */
export const at = (x: number, y: number): [number, number] => [x / 2.6 + SET.x, y / 2.6 + SET.y];
export const LAMP = PENCILS.ochre;
export const BLACK = INK;

type Ctx = CanvasRenderingContext2D;
export const alpha = (hex: string, a: number) => `rgba(${rgb(hex).join(',')},${clamp(a).toFixed(3)})`;
/** 번지는 빛 */
export function glow(c: Ctx, x: number, y: number, r: number, color: string, a: number) {
  if (a < 0.01) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, a));
  g.addColorStop(0.45, alpha(color, a * 0.36));
  g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
export function disc(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
/** 자리마다 늘 같은 값이 나오는 난수 */
export const seed = (i: number, k = 1) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
