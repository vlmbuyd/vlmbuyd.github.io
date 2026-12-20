import type { CSSProperties } from 'react';
import s from './ReviewCards.module.css';

/**
 * 감상평 카드에 마우스를 올리면, 작품 이름 밑줄에 이어 그 작품을 떠올리게 하는 물건 하나가
 * 그림 오른쪽 아래에 연필 낙서로 그려집니다. 작품 이름(review.title)으로 고릅니다.
 * 획은 그리는 순서대로 적고, tone 은 색연필 색입니다(ink 연필, metal 놋쇠, wood 나무, red 붉은 끈).
 */
type Stroke = { d: string; tone: 'ink' | 'metal' | 'wood' | 'red'; w?: number; faint?: boolean };
type Charm = { strokes: Stroke[]; gem?: { cx: number; cy: number; r: number }; sparks?: [number, number][] };

const CHARMS: Record<string, Charm> = {
  // 프리렌의 지팡이: 초승달 고리 안에 붉은 구슬, 붉은 끈을 감은 목, 길게 내려오는 자루
  '장송의 프리렌': {
    strokes: [
      { d: 'M41 40 C55 56 69 72 89 95', tone: 'wood', w: 2.6 },
      { d: 'M44 39 C57 55 71 70 91 93', tone: 'wood', w: 1.2, faint: true },
      { d: 'M36.5 25.6 C36.6 21 33.2 18.8 29.8 19 C25.6 19.2 23 22.6 23.2 26.2 C23.4 30.2 26.6 32.8 30.4 32.6 C34.2 32.4 36.8 29.4 36.4 24.8', tone: 'metal', w: 2 },
      { d: 'M37 11.6 C24 7.4 11.6 16.4 12.8 28.6 C13.8 38.8 24.2 44.6 33.6 41.2 C26 39.6 18.8 34 19.2 26.6 C19.6 19 26.6 13.2 37 11.6', tone: 'metal', w: 1.9 },
      { d: 'M17.6 13.8 L10.8 6.4 L20.6 10.6', tone: 'metal', w: 1.8 },
      { d: 'M23 26.4 L15.6 27.2 M35.2 31.4 L41.2 39.6', tone: 'metal', w: 1.9 },
      { d: 'M36.6 39.6 L41.8 35.2 M38.8 42 L44 37.6 M41 44.4 L46.2 40', tone: 'red', w: 1.8 },
      { d: 'M40.6 43.6 C37.6 50.4 42.6 55.2 38.8 63', tone: 'red', w: 1.5 },
      { d: 'M86.6 92.2 L92.8 88.6 L95.8 94.6 L90.4 97.8 Z', tone: 'metal', w: 1.6 },
    ],
    gem: { cx: 29.9, cy: 25.9, r: 4.1 },
    sparks: [
      [8, 40],
      [46, 14],
    ],
  },
};

export default function WorkCharm({ work }: { work: string }) {
  const charm = CHARMS[work];
  if (!charm) return null;
  const n = charm.strokes.length;
  return (
    <svg className={s.charm} viewBox="0 0 100 100" aria-hidden="true">
      {charm.strokes.map((st, i) => (
        <path
          key={i}
          d={st.d}
          pathLength={1}
          className={s[`tone-${st.tone}`]}
          style={{ '--i': i, strokeWidth: st.w ?? 2, opacity: st.faint ? 0.55 : undefined } as CSSProperties}
        />
      ))}
      {charm.gem && <circle className={s.gem} cx={charm.gem.cx} cy={charm.gem.cy} r={charm.gem.r} style={{ '--i': n } as CSSProperties} />}
      {charm.sparks?.map(([x, y], k) => (
        <path
          key={`s${k}`}
          className={s.spark}
          d={`M${x - 3} ${y} L${x + 3} ${y} M${x} ${y - 3} L${x} ${y + 3}`}
          style={{ '--i': n + 1 + k, transformOrigin: `${x}px ${y}px` } as CSSProperties}
        />
      ))}
    </svg>
  );
}
