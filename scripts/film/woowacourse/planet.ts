/**
 * 영상 곳곳에 나오는 행성이. 새로 그리지 않고 사이트의 다른 곳(components/Planet.tsx)과 같은 원화(public/brand/wtc)를
 * 하얀 몸으로 씁니다. 커튼이나 책상 같은 것 뒤에서 몸을 반쯤 내밀며 나옵니다.
 */
import { PAPER, TOON } from '@ds/tokens';
import { loadImage } from '@/lib/loadImage';
import { BLACK, LAMP, alpha, mix, seed } from '@/app/about/toon/set';
import type { Ctx } from '@/app/diary/story/props';

/** 쓰는 자세와, 그림에서 따로 칠할 자리 [x, y, 너비, 높이, 색] */
const POSES = {
  'fly-body': [[338, 0, 98, 108, LAMP]],
  pair: [[340, 0, 96, 86, LAMP], [0, 88, 74, 80, LAMP]],
  rocket: [[296, 238, 100, 146, TOON.fair[1]]],
  pointer: [],
  steam: [],
  sitting: [[20, 40, 84, 84, LAMP], [318, 20, 100, 98, LAMP]],
  antennae: [[322, 0, 114, 106, LAMP]],
  dumbbell: [],
} as const satisfies Record<string, readonly (readonly [number, number, number, number, string])[]>;
export type PlanetPose = keyof typeof POSES;
const WHITE = mix(PAPER, '#ffffff', 0.7);

const drawn: Partial<Record<PlanetPose, HTMLCanvasElement>> = {};
async function paint(id: PlanetPose) {
  const [ink, fill] = await Promise.all([loadImage(`/brand/wtc/${id}.png`), loadImage(`/brand/wtc/${id}-fill.png`)]);
  const [width, height] = [ink.width, ink.height];
  const layer = (im: HTMLImageElement, color: string) => {
    const cv = Object.assign(document.createElement('canvas'), { width, height });
    const c = cv.getContext('2d')!;
    c.drawImage(im, 0, 0, width, height);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = color;
    c.fillRect(0, 0, width, height);
    return [cv, c] as const;
  };
  const [cv, c] = layer(fill, WHITE);
  for (const [x, y, w, h, color] of POSES[id]) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  // 색연필이 지나간 결
  c.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const [x, y] = [seed(i, 2) * width, seed(i, 3) * height];
    c.strokeStyle = alpha(BLACK, 0.05);
    c.lineWidth = 2 + seed(i, 4) * 3;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 26 + seed(i, 5) * 40, y - 22 - seed(i, 6) * 30);
    c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
  c.drawImage(layer(ink, BLACK)[0], 0, 0);
  drawn[id] = cv;
}
export const loadPlanets = () => Promise.all((Object.keys(POSES) as PlanetPose[]).map(paint));

type Look = { deg?: number; flip?: 1 | -1; tall?: number; a?: number };
/** 행성이 하나. (x, y)는 그림의 한가운데이고 w 는 너비입니다. flip 이 -1 이면 반대쪽을 보고, tall 로 늘었다 줄었다 합니다. */
export function planet(c: Ctx, id: PlanetPose, x: number, y: number, w: number, { deg = 0, flip = 1, tall = 1, a = 1 }: Look = {}) {
  const im = drawn[id];
  if (!im || w < 1 || a < 0.01) return;
  const h = (w * im.height) / im.width;
  c.save();
  c.globalAlpha *= Math.min(1, a);
  c.translate(x, y);
  c.rotate((deg * Math.PI) / 180);
  c.scale(flip * (2 - tall), tall);
  c.drawImage(im, -w / 2, -h / 2, w, h);
  c.restore();
}

