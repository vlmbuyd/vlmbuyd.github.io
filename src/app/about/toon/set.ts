/**
 * 이야기 한 칸의 얼개. 칸마다 무대 그림(scripts/ink/toon.py), 하늘색, 카메라, 그 위에서 움직이는 장면(puppet)이 있습니다.
 * 하늘과 빛은 붓으로 그린 작은 그림(scripts/ink/bits.py)을 찍습니다. 매끈한 원과 네모는 그리지 않습니다.
 * 좌표는 puppet 과 같은 낙서 칸이고 바닥이 y = 0, 위쪽이 음수입니다. 무대 그림은 (-60, -430)부터 640 x 470 칸을 담습니다.
 */
import { INK, PAPER, PENCILS } from '@ds/tokens';
import { versionOf } from '../puppet/sheets';
import { loadImage } from '@/lib/loadImage';
import { clamp, lerp, type Lit, type Tint } from '../puppet/painter';
import type { Scene } from '../puppet/scenes';
import atlas from './bits.json';
import crowd from './crowd.json';
import fans from './fans.json';

export type SetName = 'classroom' | 'dorm' | 'laundry' | 'myroom' | 'festival' | 'campus' | 'hall' | 'night' | 'table' | 'subway' | 'bus' | 'diner' | 'cherry' | 'ridge' | 'guardroom' | 'platform' | 'yard' | 'gym';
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
  /** 하늘과 벽에 얹는 붓결의 세기 */
  brush?: number;
  light?: Light;
};
/** 칸의 빛. 하늘색에서 그늘과 먹의 빛깔을 끌어오므로, 인물이 배경과 같은 물감으로 칠한 듯 보입니다. */
export type Light = {
  /** 빛이 오는 쪽. 오른쪽과 아래가 + 입니다. */
  lamp?: readonly [number, number];
  /** 밝은 면의 색과 그 세기, 그늘에 하늘색이 섞이는 정도 */
  key?: string;
  warm?: number;
  dim?: number;
  /** 빛 쪽 가장자리의 밝기 */
  edge?: number;
  /** 그림자의 진하기, [길이, 기울기], 바닥의 높이 */
  dark?: number;
  cast?: readonly [number, number];
  base?: number;
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  const [p, q] = [rgb(a), rgb(b)];
  return `#${p.map((v, i) => Math.round(lerp(v, q[i], clamp(t))).toString(16).padStart(2, '0')).join('')}`;
};
export const duo = (a: Duo, b: Duo, t: number): Duo => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const tone = (hex: string) => rgb(hex).map((v) => v / 255) as unknown as Tint;
/** 먹에 하늘색이 배어든 가장 어두운 색. 배경의 선과 인물의 선이 같은 색을 씁니다. */
export const deep = (sky: Duo, t = 0.34) => mix(INK, mix(sky[0], sky[1], 0.4), t);
export const lit = (sky: Duo, { lamp = [0.6, -1], key = LAMP, warm = 0.16, dim = 0.5, edge = 0.12, dark = 0.5, cast = [0.3, 0.7], base = 0 }: Light = {}): Lit => ({
  key: tone(mix(PAPER, key, warm)),
  dim: tone(mix(PAPER, mix(sky[0], sky[1], 0.35), dim)),
  glow: tone(key),
  deep: tone(deep(sky, 0.2)),
  lamp,
  edge,
  dark,
  cast,
  base,
});
/** 두 카메라 사이를 잇습니다. */
export const pan = (a: Cam, b: Cam, t: number): Cam => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

/** 무대 그림의 픽셀 자리를 낙서 칸으로 */
export const at = (x: number, y: number): [number, number] => [x / 2.6 + SET.x, y / 2.6 + SET.y];
export const LAMP = PENCILS.ochre;
export const BLACK = INK;

type Ctx = CanvasRenderingContext2D;
export const alpha = (hex: string, a: number) => `rgba(${rgb(hex).join(',')},${clamp(a).toFixed(3)})`;

export type Bit = keyof typeof atlas;
let bits: HTMLImageElement | null = null;
let brush: HTMLImageElement | null = null;
/** 작은 그림과 붓결을 받아 둡니다. */
export const loadBits = () =>
  Promise.all([loadImage('/about/toon/bits.webp').then((im) => (bits = im)), loadImage('/about/toon/grain.webp').then((im) => (brush = im))]);

/** 붓으로 그린 작은 그림 하나를 찍습니다. */
export function bit(c: Ctx, name: Bit, x: number, y: number, k = 1, deg = 0, a = 1) {
  if (!bits || a < 0.01 || k < 0.01) return;
  const [sx, sy, sw, sh, x0, y0, x1, y1] = atlas[name];
  const was = c.globalAlpha;
  c.globalAlpha = was * Math.min(1, a);
  if (deg) {
    const r = (deg * Math.PI) / 180;
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.drawImage(bits, sx, sy, sw, sh, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k);
    c.restore();
  } else c.drawImage(bits, sx, sy, sw, sh, x + x0 * k, y + y0 * k, (x1 - x0) * k, (y1 - y0) * k);
  c.globalAlpha = was;
}
export type Rider = keyof typeof crowd;
export type Fan = keyof typeof fans;
type Sheet = { im: HTMLImageElement | null; at: Record<string, number[]>; washed: Map<string, HTMLCanvasElement>; tall: number };
/** 등굣길의 사람들(crowd)과, 이쪽을 보거나 등을 보인 사람들(fans). tall 은 색을 배게 할 사람 그림이 끝나는 높이(픽셀)입니다. */
const RIDERS: Sheet = { im: null, at: crowd, washed: new Map(), tall: Math.max(...Object.entries(crowd).map(([name, [, y, , h]]) => (name.startsWith('rider') ? y + h : 0))) };
const FANS: Sheet = { im: null, at: fans, washed: new Map(), tall: Infinity };
let road: HTMLImageElement | null = null;
export const loadRide = () => {
  loadImage(`/about/toon/crowd.webp?v=${versionOf(crowd)}`).then((im) => (RIDERS.im = im)).catch(() => {});
  loadImage('/about/toon/set-road.webp').then((im) => (road = im)).catch(() => {});
};
export const loadFans = () => loadImage('/about/toon/fans.webp').then((im) => void (FANS.im = im)).catch(() => {});
/** 장면의 색을 배게 한 사람들. 먼 줄은 벽 색에 가깝게, 앞줄은 짙은 그늘로 물들여 한 장의 그림으로 묶습니다. */
const soak = (sheet: Sheet, color: string, a: number) => {
  const key = `${color}/${a}`;
  const had = sheet.washed.get(key);
  if (had || !sheet.im) return had ?? null;
  const cv = Object.assign(document.createElement('canvas'), { width: sheet.im.width, height: Math.min(sheet.im.height, sheet.tall) });
  const c = cv.getContext('2d')!;
  c.drawImage(sheet.im, 0, 0);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = alpha(color, a);
  c.fillRect(0, 0, cv.width, cv.height);
  sheet.washed.set(key, cv);
  return cv;
};
export type Print = { flip?: number; squash?: number; a?: number; wash?: readonly [string, number] };
const print = (sheet: Sheet, c: Ctx, name: string, x: number, y: number, k: number, deg: number, { flip = 1, squash = 1, a = 1, wash }: Print) => {
  if (!sheet.im || a < 0.01) return;
  const [sx, sy, sw, sh, x0, y0, x1, y1] = sheet.at[name];
  c.save();
  c.globalAlpha *= a;
  c.translate(x, y);
  c.rotate((deg * Math.PI) / 180);
  c.scale(k * flip * squash, k / squash);
  c.drawImage((wash && soak(sheet, ...wash)) || sheet.im, sx, sy, sw, sh, x0, y0, x1 - x0, y1 - y0);
  c.restore();
};
/** 승객이나 손에 든 물건 하나 */
export const rider = (c: Ctx, name: Rider, x: number, y: number, k = 1, deg = 0, look: Print = {}) => print(RIDERS, c, name, x, y, k, deg, look);
/** 친구, 관객, 축제의 사람 하나. 얼굴(mood-*)과 든 팔(arm-*)도 같은 자리에 겹쳐 찍습니다. */
export const fan = (c: Ctx, name: Fan, x: number, y: number, k = 1, deg = 0, look: Print = {}) => print(FANS, c, name, x, y, k, deg, look);
/** 창밖 풍경 띠의 한 줄. part 0은 먼 도시, 1은 가까운 길가입니다. by 만큼 왼쪽으로 흘러갑니다. */
export function scenery(c: Ctx, part: 0 | 1, x: number, y: number, w: number, h: number, by: number, a = 1) {
  if (!road) return;
  const [sy, sh] = part ? [620, 602] : [120, 496];
  const k = h / sh;
  const tile = road.width * k;
  c.save();
  c.globalAlpha *= a;
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let q = x - (((by % tile) + tile) % tile); q < x + w; q += tile) c.drawImage(road, 0, sy, road.width, sh, q, y, tile + 0.6, h);
  c.restore();
}

/** 번지는 빛. 옅은 빛 위에 마른 붓 자국을 겹칩니다. */
export function glow(c: Ctx, x: number, y: number, r: number, color: string, a: number) {
  if (a < 0.01) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, a * 0.5));
  g.addColorStop(0.45, alpha(color, a * 0.2));
  g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  bit(c, color === PENCILS.ochre ? 'haze' : 'haze-pale', x, y, r * 1.04, (Math.round(x + y) * 47) % 360, a * 0.62);
}
export function disc(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
/** 별 하나. 붓을 콕 찍은 모양이고 가끔 네 갈래로 빛납니다. */
export const star = (c: Ctx, i: number, x: number, y: number, r: number, a: number) => bit(c, i % 9 === 4 ? 'star-1' : i % 3 ? 'star-0' : 'star-2', x, y, r * (i % 9 === 4 ? 0.62 : 0.5), i * 40, a);
/** 하늘과 벽에 덧칠한 넓은 붓결 */
export function grain(c: Ctx, box: { x: number; y: number; w: number; h: number }, a: number) {
  if (!brush) return;
  const p = c.createPattern(brush, 'repeat')!;
  p.setTransform(new DOMMatrix([0.44, 0, 0, 0.44, 0, 0]));
  c.globalAlpha = a;
  c.fillStyle = p;
  c.fillRect(box.x, box.y, box.w, box.h);
  c.globalAlpha = 1;
}
/** 자리마다 늘 같은 값이 나오는 난수 */
export const seed = (i: number, k = 1) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
