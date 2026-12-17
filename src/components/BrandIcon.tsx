/**
 * 연락처 아이콘. GitHub, velog, LinkedIn, 메일.
 * 사이트의 다른 그림처럼 연필로 그린 선 위에 색연필로 칠한 면을 살짝 어긋나게 깔았습니다.
 * 선 색은 currentColor 를 따릅니다.
 */
import { PENCILS } from '@/lib/palette';

export type BrandId = 'github' | 'velog' | 'linkedin' | 'email';

type Mark = { fill: string; tint: string; lines: { d: string; w?: number; dot?: boolean }[] };

const box = 'M9 9.5 Q9 7 12 7 L36 6.6 Q40.5 6.8 40.6 11 L41 37 Q41 41 37 41.2 L12 41 Q7.6 41 7.8 37 Z';

const MARKS: Record<BrandId, Mark> = {
  github: {
    tint: PENCILS.sky,
    fill: 'M13 22 C12 16 13 12 14.5 8 C17 9 19 10.6 21 12 C23 11.4 25.4 11.4 27.4 12 C29.4 10.6 31.4 9 34 8 C35.4 12 36.2 16.4 35.2 22 C35.6 29.4 30.6 34 24.2 34 C17.6 34 12.4 29.4 13 22 Z',
    lines: [
      { d: 'M13 22 C12 16 13 12 14.5 8 C17 9 19 10.6 21 12 C23 11.4 25.4 11.4 27.4 12 C29.4 10.6 31.4 9 34 8 C35.4 12 36.2 16.4 35.2 22 C35.6 29.4 30.6 34 24.2 34 C17.6 34 12.4 29.4 13 22 Z' },
      { d: 'M20 34 L20.4 41.6 M28.4 34 L28 41.6' },
      { d: 'M20.2 38.4 C15 39.4 12.4 36.6 10 33', w: 0.8 },
      { d: 'M19 23.4 L19 25 M29.4 23.4 L29.4 25', w: 1.3 },
    ],
  },
  velog: {
    tint: PENCILS.sage,
    fill: box,
    lines: [{ d: box }, { d: 'M14.6 17.4 L18.6 16.4 L22.4 32 C27 27.2 30.2 21.6 31.4 15.8', w: 1.25 }],
  },
  linkedin: {
    tint: PENCILS.blue,
    fill: box,
    lines: [
      { d: box },
      { d: 'M16.4 22.4 L16.2 33.4', w: 1.25 },
      { d: 'M16.4 15.8 L16.4 16.6', w: 1.6 },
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
