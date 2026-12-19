/**
 * 우주 낙서 포인트가 어디서 어떻게 지나갈지 정합니다.
 * 같은 글, 같은 페이지는 늘 같은 모양이 나오도록 이름으로 정한 난수를 씁니다. 값의 기준은 design-system/tokens.ts 의 COSMOS 입니다.
 */
import { COSMOS } from '@ds/tokens';
import { hash, rng } from './hash';

export type SkyPass = 'none' | 'one' | 'two' | 'ship';

const round = (n: number, d = 1) => Number(n.toFixed(d));

/**
 * 밤하늘 썸네일에 마우스를 올렸을 때 지나가는 것.
 * 100장 중 COSMOS.cardShare 장꼴로 두고, 그중 세 장에 한 장꼴로 별똥별 두 개, 아주 가끔은 작은 우주선이 지나갑니다.
 * 높이, 기울기, 길이, 빠르기, 방향이 카드마다 다릅니다.
 */
export function cardSky(id: string): { kind: SkyPass; style: Record<string, string> } {
  const slot = hash('meteor:' + id) % 100;
  if (slot >= COSMOS.cardShare) return { kind: 'none', style: {} };
  const kind: SkyPass = slot < COSMOS.shipShare ? 'ship' : slot % 3 === 1 ? 'two' : 'one';
  const r = rng('sky:' + id);
  const y0 = 4 + r() * 30;
  const y1 = y0 + 12 + r() * 30;
  // 우주선은 앞을 보고 날아야 해서 늘 왼쪽에서 오른쪽으로 갑니다.
  const back = kind !== 'ship' && r() < 0.3;
  // 썸네일 칸은 가로가 세로보다 1.45배쯤 깁니다. 지나가는 길의 기울기에 맞춰 꼬리를 기울입니다.
  const gap = 6 + r() * 10;
  const tilt = (Math.atan2(((y1 - y0) / 100) * 0.69, 1.4) * 180) / Math.PI;
  return {
    kind,
    style: {
      '--m-x0': back ? '110%' : '-30%',
      '--m-x1': back ? '-30%' : '110%',
      '--m-y0': `${round(y0)}%`,
      '--m-y1': `${round(y1)}%`,
      '--m-tilt': `${round(back ? -tilt : tilt)}deg`,
      '--m-tail': back ? '270deg' : '90deg',
      '--m-len': `${round(18 + r() * 16)}%`,
      '--m-speed': `${round(0.75 + r() * 0.6, 2)}`,
      // 두 번째 별똥별은 조금 아래에서 조금 짧게 지나갑니다.
      '--m2-y0': `${round(y0 + gap)}%`,
      '--m2-y1': `${round(y1 + gap)}%`,
    },
  };
}

/**
 * 글 목록 옆 빈 여백에 두는 한 장면. 뒤에서 본 노트북에서 점선 끈 하나로 이어진 헬멧 쓴 고양이가 둥실 떠올라 있고,
 * 둘레에 작은 별 세 개가 반짝입니다. 좌표는 장면 칸(px) 기준입니다.
 */
export type Floater = { name: string; tint: string; width: number; x: number; y: number; lift?: number; tilt?: number };
export type FloatSceneDef = { width: number; height: number; items: Floater[]; tether?: string; stars?: [number, number][] };
export const FLOAT_SCENES = {
  posts: {
    width: 184,
    height: 196,
    items: [
      { name: 'laptopcode', tint: 'sky', width: 96, x: 4, y: 108, lift: 2, tilt: -5 },
      { name: 'spacecat', tint: 'lavender', width: 88, x: 88, y: 0, lift: 4 },
    ],
    tether: 'M112 77 C118 100 84 106 86 128',
    stars: [
      [164, 26],
      [22, 64],
      [172, 140],
    ],
  },
  /** 회고 쪽으로 넘어가면 같은 자리에 펼친 회고 공책과, 공책에서 떠오른 초승달이 들어섭니다. 하루를 마치고 밤에 적는 회고. */
  journal: {
    width: 184,
    height: 196,
    items: [
      { name: 'retronote', tint: 'ochre', width: 104, x: 0, y: 100, lift: 2, tilt: -4 },
      { name: 'nightcrescent', tint: 'lavender', width: 74, x: 102, y: 6, lift: 5, tilt: 8 },
    ],
    tether: 'M92 112 C100 92 118 98 124 76',
    stars: [
      [30, 40],
      [170, 120],
      [70, 80],
    ],
  },
} satisfies Record<string, FloatSceneDef>;
export type FloatScene = keyof typeof FLOAT_SCENES;

/**
 * 글을 읽다 가끔 여백에 나타나는 이스터에그 오브제(이름:색연필). 우주를 떠도는 낙서 결로 글쓴이의 취향을 은유합니다.
 * 뒤에서 본 노트북, 헬멧 쓴 고양이, 궤도 두른 농구공, 야구 글러브, 춤 동작, 표창, 라면 그릇, 펄럭이는 망토, 회고 공책.
 * 글 목록 옆에는 노트북과 고양이가 이미 있으니 목록에서는 둘을 빼고 고릅니다.
 */
export const EGGS = [
  'laptopcode:sky',
  'spacecat:lavender',
  'hoopball:ochre',
  'baseglove:clay',
  'dancer:rose',
  'shuriken:sky',
  'ramenbowl:ochre',
  'windcloak:sage',
  'retronote:ochre',
];
export const eggsFor = (where: 'post' | 'list') =>
  where === 'list' ? EGGS.filter((e) => !/^(laptopcode|spacecat):/.test(e)) : EGGS;
