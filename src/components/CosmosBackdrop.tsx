/**
 * 인터랙션이 없는 페이지 머리 뒤에 깔아 두는 아주 옅은 우주. 오른쪽 위 테마 버튼의 행성과 겹치지 않도록 행성 대신 다른 장면을 둡니다.
 * - stars : 프로젝트. 일곱 별이 옅은 점선으로 이어진 별자리. 머리에 마우스를 올리면 별이 하나씩 반짝이며 선이 차례로 이어집니다.
 * - satellite : 활동. 점선 궤도를 따라 떠 있는 인공위성. 마우스를 올리면 안테나에서 신호가 퍼지고 태양 전지판이 빛납니다.
 * 평소에는 잔잔하게 두둥실 떠 있고, 별똥별 두 개가 서로 다른 주기로 가끔 지나갑니다.
 * 마우스를 떼도 움직임이 끊기지 않도록 호버 변화는 모두 전환(transition)으로 되돌아갑니다. 움직임 줄이기 설정이면 멈춰 있습니다.
 */
import s from './CosmosBackdrop.module.css';
import { vars } from '@/lib/css';

// 별자리의 별 자리와 잇는 순서. 특정 별자리를 그대로 옮기지 않은 이 사이트만의 모양입니다.
const STARS: [number, number, number][] = [
  [30, 128, 2.2],
  [76, 98, 2.6],
  [116, 112, 2],
  [150, 66, 3.2],
  [198, 50, 2.4],
  [228, 102, 2.6],
  [180, 132, 2.2],
];
const LINKS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 2],
];
const line = ([a, b]: [number, number]) => `M${STARS[a][0]} ${STARS[a][1]} L${STARS[b][0]} ${STARS[b][1]}`;
const sparkle = (x: number, y: number, r: number) => `M${x} ${y - r} L${x} ${y + r} M${x - r} ${y} L${x + r} ${y}`;

function Constellation() {
  return (
    <svg viewBox="0 0 260 170" className={s.art}>
      <g filter="url(#pencil)" className={s.wobble}>
        {LINKS.map((l, i) => (
          <path key={'base' + i} d={line(l)} className={s.link} />
        ))}
        {LINKS.map((l, i) => (
          <path key={'lit' + i} d={line(l)} pathLength={1} className={s.linkLit} style={vars({ '--k': i })} />
        ))}
        {STARS.map(([x, y, r], i) => (
          <g key={i} className={s.star} style={vars({ '--k': i, '--tw': `${2.6 + ((i * 7) % 5) * 0.7}s` })}>
            <circle cx={x} cy={y} r={r} />
            {r >= 2.6 && <path d={sparkle(x, y, r * 3)} className={s.ray} />}
          </g>
        ))}
      </g>
    </svg>
  );
}

function Satellite() {
  return (
    <svg viewBox="0 0 280 190" className={s.art}>
      <path d="M8 168 C60 120 150 92 272 70" className={s.orbit} />
      <g className={s.craft}>
        <g filter="url(#pencil)" className={s.wobble} transform="translate(150 86) rotate(-16) scale(0.62) translate(-100 -70)">
          <g className={s.signal}>
            <path d="M90 22 Q100 14 110 22" />
            <path d="M82 12 Q100 -2 118 12" />
            <path d="M74 2 Q100 -18 126 2" />
          </g>
          <path d="M100 52 L100 40 M86 40 Q100 28 114 40" className={s.part} />
          <path d="M20 56 L72 56 L72 84 L20 84 Z M128 56 L180 56 L180 84 L128 84 Z" className={s.panel} />
          <path d="M37 56 L37 84 M55 56 L55 84 M20 70 L72 70 M145 56 L145 84 M163 56 L163 84 M128 70 L180 70" className={s.grid} />
          <path d="M72 70 L84 70 M116 70 L128 70" className={s.part} />
          <path d="M88 52 L112 52 Q116 52 116 56 L116 84 Q116 88 112 88 L88 88 Q84 88 84 84 L84 56 Q84 52 88 52 Z" className={s.body} />
          <circle cx="100" cy="70" r="6" className={s.window} />
          <circle cx="180" cy="56" r="3.4" className={s.blink} />
        </g>
      </g>
    </svg>
  );
}

export default function CosmosBackdrop({ scene }: { scene: 'stars' | 'satellite' }) {
  return (
    <div className={s.backdrop} aria-hidden="true">
      <span className={s.dust} />
      <span className={s.scene} data-scene={scene}>
        <span className={s.float}>{scene === 'stars' ? <Constellation /> : <Satellite />}</span>
      </span>
      <span className={s.meteor} />
      <span className={s.meteor2} />
    </div>
  );
}
