/**
 * 연락처 아이콘. GitHub, velog, LinkedIn, 메일.
 * 사이트의 다른 그림처럼 연필로 그린 선 위에 색연필로 칠한 면을 살짝 어긋나게 깔았습니다.
 * 선 색은 currentColor 를 따릅니다.
 */
import { PENCILS } from '@/lib/palette';

export type BrandId = 'github' | 'velog' | 'linkedin' | 'email';

type Mark = { fill: string; tint: string; lines: { d: string; w?: number; dot?: boolean }[] };

const ring = 'M24 5.4 C34.6 5.2 42.8 13.4 42.6 24 C42.4 34.6 34.4 42.6 24 42.6 C13.4 42.8 5.4 34.6 5.4 24 C5.2 13.6 13.6 5.6 24 5.4 Z';
const box = 'M9 9.5 Q9 7 12 7 L36 6.6 Q40.5 6.8 40.6 11 L41 37 Q41 41 37 41.2 L12 41 Q7.6 41 7.8 37 Z';

const MARKS: Record<BrandId, Mark> = {
  // 깃허브 로고처럼 동그란 배지 안에 귀 달린 고양이 머리와 꼬리를 그립니다.
  github: {
    tint: PENCILS.sky,
    fill: ring,
    lines: [
      { d: ring },
      { d: 'M15.8 24.6 C15.2 20.8 15.8 17.6 17 14.6 C18.8 15.2 20.4 16.4 21.6 17.4 C23.2 17 25 17 26.6 17.4 C27.8 16.4 29.4 15.2 31.2 14.6 C32.4 17.6 33 20.8 32.4 24.6 C32.6 29 29.2 31.6 24.2 31.6 C19.2 31.6 15.6 29 15.8 24.6 Z', w: 0.95 },
      { d: 'M20.8 31.6 L20.8 40.6 M27.6 31.6 L27.6 40.6', w: 0.95 },
      { d: 'M20.8 36 C17 36.8 15.2 34.8 13.4 32.2', w: 0.8 },
    ],
  },
  // 벨로그 로고처럼 둥근 네모 안에 소문자 v 하나만 굵게 씁니다.
  velog: {
    tint: PENCILS.sage,
    fill: box,
    lines: [{ d: box }, { d: 'M15.6 16.6 L23.8 33 L32.6 16.4', w: 1.3 }],
  },
  linkedin: {
    tint: PENCILS.blue,
    fill: box,
    lines: [
      { d: box },
      { d: 'M16.4 22.4 L16.2 33.4', w: 1.25 },
      { d: 'M16.4 15.6 L16.5 16.9', w: 1.9 },
      { d: 'M22.4 33.4 L22.6 22.4 M22.6 26.6 Q24.4 21.8 28.4 22 Q32.4 22.2 32.2 27.4 L32.4 33.4', w: 1.25 },
    ],
  },
  email: {
    tint: PENCILS.ochre,
    fill: 'M6.6 13 L41.4 12.2 L41 36.4 L7 37.2 Z',
    lines: [
      { d: 'M6.6 13 L41.4 12.2 L41 36.4 L7 37.2 Z' },
      { d: 'M7.6 14.2 L24.2 27.4 L40.4 13.2' },
      { d: 'M8.4 36 L19 25.6 M40 35.4 L29.2 25.4', w: 0.75 },
    ],
  },
};

export default function BrandIcon({ id, size = 22 }: { id: BrandId; size?: number }) {
  const m = MARKS[id];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="brand-icon" style={{ display: 'block', flex: 'none', overflow: 'visible' }}>
      <g filter="url(#pencil-mark)">
        <path d={m.fill} fill={m.tint} transform="translate(2 1.6)" />
        {m.lines.map((l, i) => (
          <path key={i} d={l.d} fill="none" stroke="currentColor" strokeWidth={2.9 * (l.w ?? 1)} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </g>
    </svg>
  );
}
