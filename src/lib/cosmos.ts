/**
 * 우주 낙서 포인트가 어디서 어떻게 지나갈지 정합니다.
 * 같은 글, 같은 페이지는 늘 같은 모양이 나오도록 이름으로 정한 난수를 씁니다. 값의 기준은 design-system/tokens.ts 의 COSMOS 입니다.
 */
import { COSMOS } from '@ds/tokens';
import { hash, pick, rng } from './hash';

export type SkyPass = 'none' | 'one' | 'two' | 'ship';

const round = (n: number, d = 1) => Number(n.toFixed(d));

/**
 * 밤하늘 썸네일에 마우스를 올렸을 때 지나가는 것.
 * 10장 중 COSMOS.cardShare 장에만 두고, 그중 몇 장은 별똥별 두 개, 아주 가끔은 작은 우주선이 지나갑니다.
 * 높이, 기울기, 길이, 빠르기, 방향이 카드마다 다릅니다.
 */
export function cardSky(id: string): { kind: SkyPass; style: Record<string, string> } {
  const slot = hash('sky:' + id) % 10;
  if (slot >= COSMOS.cardShare) return { kind: 'none', style: {} };
  const kind: SkyPass = slot === 0 ? 'ship' : slot % 3 === 1 ? 'two' : 'one';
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

/** 취향을 은근히 보여 주는 떠다니는 오브제. 낙서 이름과 칠할 색연필 */
export const FLOATERS = [
  { name: 'hoopball', tint: 'ochre' },
  { name: 'laptopcode', tint: 'blue' },
  { name: 'spacecat', tint: 'lavender' },
  { name: 'dancer', tint: 'rose' },
  { name: 'popcorn', tint: 'clay' },
  { name: 'shuriken', tint: 'sage' },
  { name: 'robotarm', tint: 'sky' },
] as const;

/** 페이지 이름으로 오브제를 고릅니다. 한 화면에 COSMOS.floatMax 개를 넘기지 않고, 같은 페이지는 늘 같은 조합입니다. */
export function floatersFor(seed: string, count: number = COSMOS.floatMax) {
  const r = rng('float:' + seed);
  const pool = [...FLOATERS];
  const out: (typeof FLOATERS)[number][] = [];
  for (let i = 0; i < Math.min(count, COSMOS.floatMax); i++) {
    const item = pick(pool, r);
    pool.splice(pool.indexOf(item), 1);
    out.push(item);
  }
  return out;
}
