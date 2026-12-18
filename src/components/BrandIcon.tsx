/**
 * 연락처 아이콘. GitHub, velog, LinkedIn, 메일.
 * 사이트의 다른 그림처럼 연필로 그린 선 위에 색연필로 칠한 면을 살짝 어긋나게 깔았습니다.
 * 선 색은 currentColor 를 따릅니다.
 */
import { PENCILS } from '@/lib/palette';

export type BrandId = 'github' | 'velog' | 'linkedin' | 'email';

type Mark = { fill: string; tint: string; lines: { d: string; w?: number }[] };

const ring = 'M24 5.4 C34.6 5.2 42.8 13.4 42.6 24 C42.4 34.6 34.4 42.6 24 42.6 C13.4 42.8 5.4 34.6 5.4 24 C5.2 13.6 13.6 5.6 24 5.4 Z';
const box = 'M9 9.5 Q9 7 12 7 L36 6.6 Q40.5 6.8 40.6 11 L41 37 Q41 41 37 41.2 L12 41 Q7.6 41 7.8 37 Z';
const envelope = 'M6.6 13 L41.4 12.2 L41 36.4 L7 37.2 Z';

// 기호도 테두리와 같은 연필 선으로 그립니다. 다만 테두리보다 조금 굵게 그어서 무엇의 아이콘인지 먼저 눈에 들어오게 합니다.
const MARKS: Record<BrandId, Mark> = {
  // 깃허브 로고처럼 동그란 배지 안에 귀 달린 고양이의 윤곽을 한 붓으로 그립니다.
  github: {
    tint: PENCILS.sky,
    fill: ring,
    lines: [
      { d: ring },
      {
        d: 'M15.4 24.4 C14.8 20.6 15.4 17.4 16.8 14.2 C18.6 14.6 20.4 15.8 21.6 17 C23.2 16.6 24.8 16.6 26.4 17 C27.6 15.8 29.4 14.6 31.2 14.2 C32.6 17.4 33.2 20.6 32.6 24.4 C32.8 28.6 30.4 31 27.4 31.8 C28.2 32.6 28.6 33.8 28.6 35.4 L28.6 41.2 M19.8 41.4 L19.8 37.8 C16.6 38.4 14.8 36.6 13.8 34.8 C13.2 33.8 12.6 33.2 11.6 32.8 M19.8 35.6 L19.8 34.4 C19.8 33.2 20.2 32.4 20.8 31.8 C17.6 31 15.2 28.6 15.4 24.4 Z',
        w: 1.1,
      },
    ],
  },
  // 벨로그 로고처럼 둥근 네모 안에 소문자 v 하나만 굵게 씁니다.
  velog: {
    tint: PENCILS.sage,
    fill: box,
    lines: [{ d: box }, { d: 'M15.8 16.4 L23.8 32.6 L32.4 16.2', w: 1.45 }],
  },
  linkedin: {
    tint: PENCILS.blue,
    fill: box,
    lines: [
      { d: box },
      { d: 'M16.4 22.4 L16.2 33.4', w: 1.35 },
      { d: 'M16.4 15.6 L16.5 16.9', w: 2 },
      { d: 'M22.4 33.4 L22.6 22.4 M22.6 26.6 Q24.4 21.8 28.4 22 Q32.4 22.2 32.2 27.4 L32.4 33.4', w: 1.35 },
    ],
  },
  email: {
    tint: PENCILS.ochre,
    fill: envelope,
    // 아래쪽 대각선까지 그리면 X처럼 보여서, 봉투 덮개만 그립니다.
    lines: [{ d: envelope }, { d: 'M8.8 14.6 L24.2 26 L39.2 14.4', w: 1.15 }],
  },
};

export default function BrandIcon({ id, size = 22 }: { id: BrandId; size?: number }) {
  const m = MARKS[id];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="brand-icon" style={{ display: 'block', flex: 'none', overflow: 'visible' }}>
      <g filter="url(#pencil-mark)">
        <path d={m.fill} fill={m.tint} transform="translate(1.4 1.2)" />
        {m.lines.map((l, i) => (
          <path key={i} d={l.d} fill="none" stroke="currentColor" strokeWidth={2.9 * (l.w ?? 1)} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </g>
    </svg>
  );
}
