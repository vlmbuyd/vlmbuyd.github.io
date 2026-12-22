/**
 * 우아한테크코스 행성 친구들. 원래 선화를 투명한 그림으로 바꿔 두고,
 * 선과 몸통 색을 사이트 색에 맞춰 다시 칠합니다.
 */
import clsx from 'clsx';
import { vars } from '@/lib/css';
import s from './Planet.module.css';

export const PLANETS = [
  'stars', 'headphones', 'antennae', 'sidestar', 'standing', 'laptop', 'topring', 'backpack', 'coffee',
  'party', 'steam', 'dumbbell', 'sitting', 'pointer', 'rocket', 'team', 'birthday', 'pair', 'coffeepair',
] as const;
export type PlanetId = (typeof PLANETS)[number];

const RATIO: Record<PlanetId, number> = {
  stars: 351 / 436,
  headphones: 204 / 436,
  antennae: 262 / 436,
  sidestar: 420 / 436,
  standing: 323 / 436,
  laptop: 382 / 436,
  topring: 296 / 436,
  backpack: 374 / 436,
  coffee: 291 / 436,
  party: 365 / 436,
  steam: 378 / 436,
  dumbbell: 414 / 436,
  sitting: 350 / 436,
  pointer: 333 / 436,
  rocket: 384 / 436,
  team: 467 / 436,
  birthday: 553 / 436,
  pair: 354 / 436,
  coffeepair: 240 / 436,
};

/**
 * 칸마다 다른 색으로 칠할 수 있는 행성. `{id}-paint.png` 한 장에 몸, 고리, 노트북, 별의 자리를 나란히 담아 둡니다.
 * 그림을 비스듬히 잘라 색을 넣지 않고, 선으로 둘러싸인 칸을 통째로 칠하기 위해서입니다.
 */
const PARTS = ['body', 'ring', 'thing', 'star'] as const;
const PAINTED: ReadonlySet<PlanetId> = new Set(['laptop']);

type Props = {
  id: PlanetId;
  width?: number | string;
  /** 선 색 */
  ink?: string;
  /** 몸통 색 */
  fill?: string;
  className?: string;
  /** 연필로 다시 그린 것처럼: 선은 흔들리고, 몸통은 빗금으로 칠합니다. */
  sketch?: boolean;
  /** 칸마다 색을 나눠 칠합니다. 색은 --paint-body, --paint-ring, --paint-thing, --paint-star 로 받습니다. */
  paint?: boolean;
};

export default function Planet({ id, width = 120, ink = 'var(--ink)', fill = 'var(--paper)', className, sketch = false, paint = false }: Props) {
  return (
    <span
      className={clsx(s.planet, sketch && s.sketch, className)}
      style={vars({
        width: typeof width === 'number' ? `${width}px` : width,
        aspectRatio: `1 / ${RATIO[id]}`,
        '--ink-mask': `url(/brand/wtc/${id}.png)`,
        '--fill-mask': `url(/brand/wtc/${id}-fill.png)`,
        '--p-ink': ink,
        '--p-fill': fill,
      })}
      role="img"
      aria-label="우아한테크코스 행성"
    >
      <span className={s.fill} />
      {paint &&
        PAINTED.has(id) &&
        PARTS.map((part, i) => (
          <span key={part} className={s.part} style={vars({ '--paint-mask': `url(/brand/wtc/${id}-paint.png)`, '--at': `${(i / (PARTS.length - 1)) * 100}%`, '--p-part': `var(--paint-${part})` })} />
        ))}
      <span className={s.ink} />
    </span>
  );
}

/**
 * 우아한테크코스 글마다 내용에 어울리는 행성을 하나씩 정해 둡니다. 같은 행성이 겹치지 않게 고릅니다.
 * 여기 없는 글은 아래 planetFor 가 이름으로 늘 같은 행성을 고릅니다.
 */
const POST_PLANETS: Record<string, PlanetId> = {
  'ai-시대에-이렇게-죽을-순-없어': 'pair',
  '우아한테크코스-8기-레벨1-회고-우리-모두-각자만의-우테코를-하고-있으니까': 'backpack',
  '우아한테크코스-8기-레벨1-회고-헤맨-만큼-내-땅이다': 'standing',
  '우테코-레벨1-회고-2주차-나를-불안하게-하는-그-일을-하기': 'steam',
  '우아한테크코스-8기-레벨13-4주차-회고-나만의-뾰족한-송곳-만들기': 'pointer',
  '우테코-레벨2-회고-1-4주차-날카로움이-무기가-되지-않기를': 'stars',
  '우테코-레벨2-회고-벽을-눕히면-다리가-된다': 'dumbbell',
  '우테코-레벨2-회고-함께-얘기하고-싶은-사람': 'coffeepair',
  '우테코-레벨3-회고-부족함을-드러내기': 'headphones',
};

/** 문자열마다 늘 같은 행성을 고릅니다. */
export function planetFor(seed: string): PlanetId {
  const id = seed.split('/').pop()!.normalize('NFC');
  if (POST_PLANETS[id]) return POST_PLANETS[id];
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PLANETS[h % PLANETS.length];
}
