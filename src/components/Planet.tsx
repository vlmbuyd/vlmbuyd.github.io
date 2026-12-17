/**
 * 우아한테크코스 행성 친구들. 원래 선화를 투명한 그림으로 바꿔 두고,
 * 선과 몸통 색을 사이트 색에 맞춰 다시 칠합니다.
 */
import clsx from 'clsx';
import { vars } from '@/lib/css';
import s from './Planet.module.css';

export const PLANETS = ['stars', 'headphones', 'antennae', 'sidestar', 'standing', 'laptop', 'topring', 'backpack', 'coffee'] as const;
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
};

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
};

export default function Planet({ id, width = 120, ink = 'var(--ink)', fill = 'var(--paper)', className, sketch = false }: Props) {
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
      <span className={s.ink} />
    </span>
  );
}

/** 문자열마다 늘 같은 행성을 고릅니다. */
export function planetFor(seed: string): PlanetId {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PLANETS[h % PLANETS.length];
}
