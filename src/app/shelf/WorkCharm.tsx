import type { CSSProperties } from 'react';
import s from './ReviewCards.module.css';

/**
 * 감상평 카드에 마우스를 올리면, 작품 이름 밑줄에 이어 그 작품을 떠올리게 하는 물건 하나가
 * 그림 오른쪽 아래에 작은 연필 낙서로 그려집니다. 눈에 띄는 주인공이 아니라 살짝 곁들인 표시입니다. 작품 이름(review.title)으로 고릅니다.
 * 획은 그리는 순서대로 적고, tone 은 연필(ink) 이나 구슬을 칠하는 색연필(gem) 입니다. 사이트의 연필 결 필터(#pencil-mark)를 입혀 벡터 선처럼 보이지 않게 합니다.
 */
type Stroke = { d: string; tone: 'ink' | 'gem'; w?: number; faint?: boolean };
type Charm = { strokes: Stroke[]; gem?: { cx: number; cy: number; r: number }; sparks?: [number, number][] };

const CHARMS: Record<string, Charm> = {
  // 프리렌의 지팡이: 초승달 고리 안에 구슬, 끈을 감은 목, 길게 내려오는 자루.
  // 자로 그은 선이 아니라 연필로 두세 번 덧그은 낙서처럼, 획 끝이 조금씩 삐져나가고 선이 서로 살짝 어긋납니다.
  '장송의 프리렌': {
    strokes: [
      { d: 'M40.2 39.4 C50 50.6 60.8 63.4 71 75.6 C77 82.6 83.4 89.8 90.6 96.4', tone: 'ink', w: 2.3 },
      { d: 'M43.6 38.6 C52.4 49 63.8 62.2 73.4 73.4 C79.2 80.4 85 87 91.8 93.2', tone: 'ink', w: 1.3, faint: true },
      { d: 'M36.8 24.6 C36.2 20.4 32.6 18.2 29.4 18.8 C25 19.6 22.6 23.6 23.4 27.4 C24.2 31.2 28 33.4 31.6 32.4 C35 31.4 37.4 27.8 36.2 23.6 C35.6 21.8 34.4 20.6 33 19.8', tone: 'ink', w: 1.8 },
      { d: 'M38 11.2 C25.4 6.4 12 15 12.4 28.2 C12.8 38.6 22.6 45.6 33.8 41.8 C25.8 40.4 18.6 34.6 18.8 26.8 C19.2 18.6 26.2 12.8 37.4 12.4', tone: 'ink', w: 1.9 },
      { d: 'M36.4 11.8 C26.8 9 15.8 15.6 14.4 26.4 C13.6 33.6 18.4 39.8 25.4 42.2', tone: 'ink', w: 1, faint: true },
      { d: 'M18.2 14.4 L10.4 5.6 L21.2 10.8', tone: 'ink', w: 1.6 },
      { d: 'M23.6 26.8 C21 27 18.4 27.3 14.8 27.8 M34.6 31 C36.6 33.6 38.8 36.6 41.6 40.4', tone: 'ink', w: 1.7 },
      { d: 'M36.4 40.2 L42.6 35 M38.6 42.8 L45 37.6 M41.2 45.2 L47 40.2', tone: 'ink', w: 1.5 },
      { d: 'M40.6 44 C37.2 49.8 42.8 54.6 39.4 60.6 C38.6 62 38.8 63.4 39.6 64.6', tone: 'ink', w: 1.2 },
      { d: 'M86.4 92.4 L93 88.4 L96.4 94.4 L90.6 98.2 L86 92.8', tone: 'ink', w: 1.5 },
      { d: 'M27.2 23.4 L32.4 22.8 M26.2 26 L33.6 25.2 M26.6 28.6 L33.2 27.8 M28 30.6 L31.8 30.2', tone: 'gem', w: 2.2 },
    ],
  },
};

export default function WorkCharm({ work }: { work: string }) {
  const charm = CHARMS[work];
  if (!charm) return null;
  const n = charm.strokes.length;
  return (
    <svg className={s.charm} viewBox="0 0 100 100" aria-hidden="true">
      <g filter="url(#pencil-mark)">
      {charm.strokes.map((st, i) => (
        <path
          key={i}
          d={st.d}
          pathLength={1}
          className={s[`tone-${st.tone}`]}
          style={{ '--i': i, strokeWidth: st.w ?? 2, opacity: st.faint ? 0.55 : undefined } as CSSProperties}
        />
      ))}
      </g>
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
