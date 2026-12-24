/**
 * 우테코 이야기 곳곳에 나오는 행성이. 새로 그리지 않고 사이트의 다른 곳(components/Planet.tsx)과 같은 원화(public/brand/wtc)를
 * 씁니다. 우아한테크 영상에 나오는 행성이처럼 하얀 몸에 굵은 손그림 선이고, 문틀이나 책상 같은 것 뒤에서 몸을 반쯤 내밉니다.
 * 선은 한 장씩 새로 그린 것처럼 조금씩 떨리고, 누르면 두 팔을 들고 한 바퀴 돕니다.
 */
import { PAPER, TOON } from '@ds/tokens';
import { loadImage } from '@/lib/loadImage';
import { BLACK, LAMP, alpha, bit, mix, seed } from '@/app/about/toon/set';
import { ease, type Ctx } from './props';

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

/** 자세마다 선이 조금씩 다른 세 장 */
const drawn: Partial<Record<PlanetPose, HTMLCanvasElement[]>> = {};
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
  drawn[id] = [0, 1, 2].map((n) => {
    const one = Object.assign(document.createElement('canvas'), { width, height });
    const q = one.getContext('2d')!;
    for (let y = 0; y < height; y += 2) q.drawImage(cv, 0, y, width, 2, Math.sin(y * 0.045 + n * 2.1) * 2.2 + Math.sin(y * 0.13 + n * 4) * 0.8, y, width, 2);
    return one;
  });
}
export const loadPlanets = () => (Object.keys(POSES) as PlanetPose[]).forEach((id) => void paint(id).catch(() => {}));

type Look = { deg?: number; flip?: 1 | -1; tall?: number; a?: number };
/** 행성이 하나. (x, y)는 그림의 한가운데이고 w 는 너비입니다. flip 이 -1 이면 반대쪽을 보고, tall 로 늘었다 줄었다 합니다. */
function planet(c: Ctx, t: number, id: PlanetPose, x: number, y: number, w: number, { deg = 0, flip = 1, tall = 1, a = 1 }: Look = {}) {
  const im = drawn[id]?.[Math.floor(t * 7) % 3];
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

/** 장면에 사는 행성이. 그린 자리를 기억해 두었다가, 그 자리를 누르면 반응합니다. */
export class Pet {
  private x = 0;
  private y = -9999;
  private r = 0;
  private hit = -9;
  /** 누른 자리가 행성이면 true. 자리를 모르면(키보드) 장면의 일을 먼저 합니다. */
  poke(t: number, x?: number, y?: number) {
    if (x === undefined || y === undefined || Math.hypot(x - this.x, y - this.y) > this.r) return false;
    this.hit = t;
    return true;
  }
  draw(c: Ctx, t: number, id: PlanetPose, x: number, y: number, w: number, look: Look = {}) {
    [this.x, this.y, this.r] = [x, y, Math.max(24, w * 0.46)];
    const s = (t - this.hit) / 1.1;
    if (s >= 1) return planet(c, t, id, x, y, w, look);
    const up = Math.sin(s * Math.PI);
    planet(c, t, 'antennae', x, y - up * 26, w * 1.04, { deg: 360 * ease(s), flip: look.flip, tall: 1 + 0.12 * Math.sin(s * Math.PI * 3) * (1 - s) });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      bit(c, i % 2 ? 'star-1' : 'star-0', x + Math.cos(a) * w * (0.4 + s * 0.5), y - 12 + Math.sin(a) * w * (0.34 + s * 0.4), 1.5 * (1 - s * 0.5), s * 120, 1 - s);
    }
  }
}
