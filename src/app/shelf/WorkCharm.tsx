import type { CSSProperties } from 'react';
import s from './ReviewCards.module.css';

/**
 * 감상평 카드에 마우스를 올리면, 작품 이름 밑줄에 이어 그 작품을 떠올리게 하는 물건 하나가
 * 그림 오른쪽 아래에 작은 연필 낙서로 그려집니다. 눈에 띄는 주인공이 아니라 살짝 곁들인 표시입니다. 작품 이름(review.title)으로 고릅니다.
 * 획은 그리는 순서대로 적고, tone 은 연필(ink) 이나 구슬을 칠하는 색연필(gem) 입니다. 사이트의 연필 결 필터(#pencil-mark)를 입혀 벡터 선처럼 보이지 않게 합니다.
 */
type Stroke = { d: string; tone: 'ink' | 'gem'; w?: number; faint?: boolean };
// pale: 그림 오른쪽 아래가 밝은 종이색이라 연필 선이 묻힐 때, 선 둘레에 옅은 그늘을 둘러 또렷하게 합니다.
type Charm = { strokes: Stroke[]; gem?: { cx: number; cy: number; r: number }; sparks?: [number, number][]; pale?: boolean };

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
  // 스즈메의 문단속의 문: 벽도 집도 없이 혼자 서 있는 낡은 문. 살짝 열려 옆 두께가 보이고, 위로 덩굴이 감기고, 발치엔 물결이 일렁입니다.
  // 손잡이만 색연필로 칠하고, 문틈 너머로 작은 빛이 반짝입니다.
  '스즈메의 문단속': {
    strokes: [
      { d: 'M28.4 13.2 C39.6 12.4 52.6 13 65.1 12.6 C65.9 38 65.3 64 66.1 89.6 C53.4 90.2 40.1 89.6 27.6 90.4 C28.7 64 27.4 38 28.4 13.2', tone: 'ink', w: 2.6 },
      { d: 'M30.2 14.6 C40.9 13.6 53.1 14.4 63.5 14 C64 40 63.8 66 64.6 88.2', tone: 'ink', w: 1, faint: true },
      { d: 'M65.1 12.6 L72.9 16.6 C72.4 40 73.1 64 72.6 86.4 L66.1 89.6', tone: 'ink', w: 1.6 },
      { d: 'M34.1 19.6 L44.3 19.2 L44.5 35.8 L34.4 36.2 Z M49.2 19 L58.1 18.8 L58.3 35.6 L49.5 36 Z', tone: 'ink', w: 1.6 },
      { d: 'M34.4 42.6 L44.3 42.4 L44.8 82.4 L34.7 82.8 Z M49.5 42.2 L57.5 42 L58.1 82.2 L49.7 82.6', tone: 'ink', w: 1.6 },
      { d: 'M37.3 60.4 L41.4 59.6 M52.1 27.6 L55.2 28.2 M38.3 71.8 L40.4 73.4', tone: 'ink', w: 1.1, faint: true },
      { d: 'M47.9 13 C56.5 9.4 66.1 10 71.6 15.2 C74.7 18.4 75.5 22.6 74.2 27.6', tone: 'ink', w: 1.6 },
      { d: 'M56 10.8 C53.9 7.8 57.5 6.2 59.4 8.8 M66.6 11.4 C67.2 8 71.3 8.4 70.5 11.6 M74.4 21.4 C78.3 20.4 79.6 23.2 75.7 24', tone: 'ink', w: 1.2 },
      { d: 'M11 93 C26.6 95.4 44.8 95.8 60.4 94.6 C70.8 93.8 81.2 92.8 90.3 91.2', tone: 'ink', w: 1.2, faint: true },
      { d: 'M20.1 98 C37 99.6 57.8 99.6 77.3 97.4', tone: 'ink', w: 1, faint: true },
    ],
    pale: true,
    gem: { cx: 61.2, cy: 53, r: 2.2 },
    sparks: [
      [84, 24],
      [88, 40],
    ],
  },
};

export default function WorkCharm({ work }: { work: string }) {
  const charm = CHARMS[work];
  if (!charm) return null;
  const n = charm.strokes.length;
  return (
    <svg className={charm.pale ? `${s.charm} ${s.charmPale}` : s.charm} viewBox="0 0 100 100" aria-hidden="true">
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
