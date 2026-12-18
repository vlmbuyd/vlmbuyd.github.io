/**
 * 첫 화면 소개 글 오른쪽의 천칭자리. 평소에는 별만 옅게 반짝이고, 마우스가 소개 영역(사진, 소개 글, 아이콘을 품은 data-libra-zone) 어디에든 들어오면 별이 하나씩 밝아지며
 * 선이 차례로 이어진 뒤 그 위로 손으로 그린 천칭이 그려지고 살짝 흔들립니다. 마지막에 이름이 적힙니다.
 * 별 자리는 실제 천칭자리(주벤엘게누비, 주벤에샤말리, 주벤엘하크라비, 브라키움 등)의 배치를 따랐습니다.
 * 마우스를 떼면 모든 변화가 전환으로 천천히 풀려 중간에 떼도 튀지 않습니다. 움직임 줄이기 설정이면 반짝임과 흔들림은 멈춥니다.
 */
import { vars } from '@/lib/css';
import s from './Libra.module.css';

// β, α, γ, σ, υ, τ, θ. 동쪽이 왼쪽인 하늘 지도처럼 놓고 손그림답게 조금씩 비틀었습니다.
const STARS: [number, number, number][] = [
  [132, 38, 3.4],
  [197, 104, 3.2],
  [85, 92, 2.8],
  [164, 197, 2.8],
  [78, 222, 2.4],
  [70, 242, 2],
  [39, 111, 2.2],
];
// 별을 잇는 순서. 위 꼭짓점에서 시작해 두 팔을 벌리고, 양쪽 아래로 접시를 매답니다.
const LINKS: [number, number][] = [
  [0, 1],
  [0, 2],
  [2, 1],
  [1, 3],
  [2, 4],
  [4, 5],
  [2, 6],
];
const line = ([a, b]: [number, number]) => `M${STARS[a][0]} ${STARS[a][1]} L${STARS[b][0]} ${STARS[b][1]}`;
const ray = (x: number, y: number, r: number) => `M${x} ${y - r} L${x} ${y + r} M${x - r} ${y} L${x + r} ${y}`;

export default function Libra({ className }: { className?: string }) {
  return (
    <div className={`${s.libra} ${className ?? ''}`} aria-hidden="true">
      <svg viewBox="0 0 240 280" className={s.art}>
        <g filter="url(#pencil)" className={s.wobble}>
          {/* 별이 다 이어지면 그 위로 드러나는 천칭 */}
          <g className={s.scale}>
            <g className={s.beam}>
              <path d="M80 96 C110 92 160 98 202 106" pathLength={1} className={s.draw} style={vars({ '--k': 0 })} />
              <path d="M80 96 L58 150 M80 96 L104 150 M54 150 Q80 172 108 150 Z" pathLength={1} className={s.draw} style={vars({ '--k': 1 })} />
              <path d="M202 106 L178 160 M202 106 L226 160 M174 160 Q201 182 230 160 Z" pathLength={1} className={s.draw} style={vars({ '--k': 1 })} />
            </g>
            <path d="M136 46 L140 206 M114 212 Q140 202 166 212" pathLength={1} className={s.draw} style={vars({ '--k': 2 })} />
          </g>
          {LINKS.map((l, i) => (
            <path key={'base' + i} d={line(l)} className={s.link} />
          ))}
          {LINKS.map((l, i) => (
            <path key={'lit' + i} d={line(l)} pathLength={1} className={s.linkLit} style={vars({ '--k': i })} />
          ))}
          {STARS.map(([x, y, r], i) => (
            <g key={i} className={s.star} style={vars({ '--k': i, '--tw': `${2.4 + ((i * 5) % 7) * 0.45}s` })}>
              <circle cx={x} cy={y} r={r} />
              {r >= 3 && <path d={ray(x, y, r * 3)} className={s.ray} />}
            </g>
          ))}
        </g>
        <text x="120" y="272" textAnchor="middle" className={s.name}>
          Libra, 천칭자리
        </text>
      </svg>
    </div>
  );
}
