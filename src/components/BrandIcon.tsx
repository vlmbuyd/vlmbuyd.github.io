/**
 * 연락처와 자료 아이콘. GitHub, velog, LinkedIn, 메일, 이 블로그, 자세히 읽는 페이지, 내려받는 PDF.
 * 사이트의 다른 그림처럼 연필로 그린 선 위에 색연필로 칠한 면을 살짝 어긋나게 깔았습니다.
 * 테두리 선 색은 currentColor 를 따르고, 안쪽 기호는 칠한 색을 짙게 누른 같은 계열의 색으로 그립니다.
 * 어두운 화면에서 밝은 테두리 선이 밝은 색연필 면 위로 지나가면 기호가 묻히기 때문입니다.
 */
import { PENCILS } from '@ds/tokens';

export type BrandId = 'github' | 'velog' | 'linkedin' | 'email' | 'blog' | 'page' | 'pdf';

type Mark = { fill: string; tint: string; ink: string; lines: { d: string; w?: number }[]; shapes?: { d: string; transform?: string }[] };

/** 깃허브 로고의 고양이 실루엣. 로고(16 칸, 반지름 8 원)에서 원을 빼고 고양이만 남겨, 아래는 원의 호로 닫았습니다. */
const octocat =
  'M10.55 15.59C10.15 15.67 10 15.42 10 15.21C10 14.94 10.01 14.08 10.01 13.01C10.01 12.26 9.76 11.78 9.47 11.53C11.25 11.33 13.12 10.65 13.12 7.58C13.12 6.7 12.81 5.99 12.3 5.43C12.38 5.23 12.66 4.41 12.22 3.31C12.22 3.31 11.55 3.09 10.02 4.13C9.38 3.95 8.7 3.86 8.02 3.86C7.34 3.86 6.66 3.95 6.02 4.13C4.49 3.1 3.82 3.31 3.82 3.31C3.38 4.41 3.66 5.23 3.74 5.43C3.23 5.99 2.92 6.71 2.92 7.58C2.92 10.64 4.78 11.33 6.56 11.53C6.33 11.73 6.12 12.08 6.05 12.6C5.59 12.81 4.44 13.15 3.72 11.94C3.57 11.7 3.12 11.11 2.49 11.12C1.82 11.13 2.22 11.5 2.5 11.65C2.84 11.84 3.23 12.55 3.32 12.78C3.48 13.23 4 14.09 6.01 13.72C6.01 14.39 6.02 15.02 6.02 15.21C6.02 15.42 5.87 15.66 5.47 15.59A8 8 0 0 0 10.55 15.59Z';

const ring = 'M24 5.4 C34.6 5.2 42.8 13.4 42.6 24 C42.4 34.6 34.4 42.6 24 42.6 C13.4 42.8 5.4 34.6 5.4 24 C5.2 13.6 13.6 5.6 24 5.4 Z';
const box = 'M9 9.5 Q9 7 12 7 L36 6.6 Q40.5 6.8 40.6 11 L41 37 Q41 41 37 41.2 L12 41 Q7.6 41 7.8 37 Z';
/** 이 블로그. 고리 두른 작은 행성 */
const planet = 'M24 11 C31.4 10.8 37.2 16.6 37 24 C36.8 31.4 31.4 37 24 37 C16.6 37.2 11 31.4 11 24 C10.8 16.8 16.6 11.2 24 11 Z';
const envelope = 'M6.6 13 L41.4 12.2 L41 36.4 L7 37.2 Z';

/** 가운데가 접힌 펼친 책. 자세히 읽는 페이지로 갑니다. */
const spread = 'M24 12.6 C19.4 8.8 12.6 8.2 5.8 9.4 L5.4 36.2 C12.4 35 19.2 35.8 24 39.4 C28.8 35.8 35.6 35 42.6 36.2 L42.2 9.4 C35.4 8.2 28.6 8.8 24 12.6 Z';
/** 귀퉁이가 접힌 종이 한 장 */
const sheet = 'M12.4 5.8 L29.6 5.4 L38.2 14 L38 41.8 L12 42.4 Q10 42.2 10 40 L10.2 8 Q10.4 6 12.4 5.8 Z';

// lines 의 첫 줄은 테두리, 나머지는 안쪽 기호입니다.
// 기호는 덜 흔들리는 연필 선으로, 칠한 면보다 확실히 짙은 같은 계열 색으로 그어 무엇의 아이콘인지 먼저 눈에 들어오게 합니다.
const MARKS: Record<BrandId, Mark> = {
  // 깃허브 로고처럼 동그란 배지 안에 귀 달린 고양이를 짙은 파랑으로 칠해 넣습니다.
  github: {
    tint: PENCILS.sky,
    ink: '#23507F',
    fill: ring,
    lines: [{ d: ring }],
    shapes: [{ d: octocat, transform: 'translate(7.2 6.6) scale(2.1)' }],
  },
  // 벨로그 로고처럼 둥근 네모 안에 소문자 v 하나만 굵게 씁니다.
  velog: {
    tint: PENCILS.sage,
    ink: '#2E5A2B',
    fill: box,
    lines: [{ d: box }, { d: 'M15.8 16.4 L23.8 32.6 L32.4 16.2', w: 1.6 }],
  },
  linkedin: {
    tint: PENCILS.blue,
    ink: '#2A3F86',
    fill: box,
    lines: [
      { d: box },
      { d: 'M16.4 22.4 L16.2 33.4', w: 1.35 },
      { d: 'M16.4 15.6 L16.5 16.9', w: 2 },
      { d: 'M22.4 33.4 L22.6 22.4 M22.6 26.6 Q24.4 21.8 28.4 22 Q32.4 22.2 32.2 27.4 L32.4 33.4', w: 1.35 },
    ],
  },
  blog: {
    tint: PENCILS.lavender,
    ink: '#4A3B78',
    fill: planet,
    lines: [{ d: planet }, { d: 'M12.6 29.6 C4.6 34.6 4.4 38.2 12.8 36 C22 33.6 34.6 26 41 19.6 C46.4 14 43.6 11.6 35 15.8', w: 1.2 }],
  },
  email: {
    tint: PENCILS.ochre,
    ink: '#7A4C0E',
    fill: envelope,
    // 아래쪽 대각선까지 그리면 X처럼 보여서, 봉투 덮개만 그립니다.
    lines: [{ d: envelope }, { d: 'M8.8 14.6 L24.2 26 L39.2 14.4', w: 1.3 }],
  },
  page: {
    tint: PENCILS.ochre,
    ink: '#7A4C0E',
    fill: spread,
    lines: [
      { d: spread },
      { d: 'M24 14.4 L24 36.6', w: 1.1 },
      { d: 'M11 17 Q15.4 16.6 18.8 18.4 M11 23.6 Q15.4 23.2 18.8 25 M37 17 Q32.6 16.6 29.2 18.4 M37 23.6 Q32.6 23.2 29.2 25', w: 1.1 },
    ],
  },
  // 접힌 귀퉁이와 아래로 내려오는 화살표로 내려받는 파일임을 알립니다.
  pdf: {
    tint: PENCILS.clay,
    ink: '#6E2A1E',
    fill: sheet,
    lines: [{ d: sheet }, { d: 'M29.4 6.6 L29.6 14.4 L37 14.2', w: 1 }, { d: 'M24 18.6 L24.2 33.4 M17.8 27.4 L24.2 33.8 L30.4 27.2', w: 1.5 }],
  },
};

export default function BrandIcon({ id, size = 22 }: { id: BrandId; size?: number }) {
  const m = MARKS[id];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="brand-icon" style={{ display: 'block', flex: 'none', overflow: 'visible' }}>
      <g filter="url(#pencil-mark)">
        <path d={m.fill} fill={m.tint} transform="translate(1.4 1.2)" />
        <path d={m.lines[0].d} fill="none" stroke="currentColor" strokeWidth={2.9 * (m.lines[0].w ?? 1)} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g filter="url(#pencil-fine)" fill="none" stroke={m.ink} strokeLinecap="round" strokeLinejoin="round">
        {m.lines.slice(1).map((l, i) => (
          <path key={i} d={l.d} strokeWidth={2.9 * (l.w ?? 1)} />
        ))}
        {m.shapes?.map((sh, i) => (
          <path key={`s${i}`} d={sh.d} transform={sh.transform} fill={m.ink} stroke="none" />
        ))}
      </g>
    </svg>
  );
}
