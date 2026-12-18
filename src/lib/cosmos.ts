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
 * 빈 여백에 띄우는 오브제. 뜬금없지 않도록 글을 쓰는 자리와 이어지는 것만 둡니다.
 * 글 목록에는 노트북에서 막 떠오른 헬멧 쓴 고양이를 한 장면으로, 글 안에는 분류에 맞는 물건 하나를 둡니다.
 */
export type Floater = { name: string; tint: string; width: number; x: number; y: number };
export const FLOAT_SCENES = {
  posts: [
    { name: 'laptopcode', tint: 'sky', width: 96, x: 0, y: 92 },
    { name: 'spacecat', tint: 'lavender', width: 84, x: 74, y: 0 },
  ],
  dev: [{ name: 'laptopcode', tint: 'sky', width: 80, x: 0, y: 0 }],
  retro: [{ name: 'retronote', tint: 'ochre', width: 84, x: 0, y: 0 }],
} satisfies Record<string, Floater[]>;
export type FloatScene = keyof typeof FLOAT_SCENES;

/** 글의 분류로 글 안에 둘 장면을 고릅니다. 회고와 서평은 공책, 개발과 공부는 노트북입니다. */
export const sceneForCategory = (category: string): FloatScene => (category === 'journal' || category === 'review' ? 'retro' : 'dev');
