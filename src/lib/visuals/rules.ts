/**
 * 블로그 그림의 톤 앤 매너를 숫자로 적어 둔 곳.
 * 썸네일과 본문 그림을 그리는 코드, 검사기, AI에게 주는 지침이 모두 이 값을 함께 씁니다.
 * 어떤 AI가 그리든 그림의 결이 같도록, 색과 굵기와 크기는 AI가 고르지 않고 여기서 정합니다.
 */
import { CATEGORY_PENCIL, INK, PAPER, PENCILS, type PencilName } from '../palette';

export { CATEGORY_PENCIL, INK, PAPER, PENCILS };
export type { PencilName };

export type Look = 'night' | 'paper';
export type Category = 'article' | 'study' | 'journal' | 'review';

/** 어두운 바탕 썸네일. src/components/Doodle.tsx 의 NIGHT_PENCIL, Thumbnail.tsx 의 바탕과 같은 값입니다. */
export const NIGHT = {
  bg: '#121315',
  ink: '#F4EDDD',
  tint: '#465E9A',
  paper: '#211F20',
  accent: '#99B6FF',
  weight: 4.1,
  offset: 2,
} as const;

/** 공개 글은 어두운 바탕, 개인 노트(공부, 감상)는 색연필 종이. src/lib/content.ts 의 isNote 와 같은 기준입니다. */
export const LOOK_BY_CATEGORY: Record<Category, Look> = {
  article: 'night',
  journal: 'night',
  study: 'paper',
  review: 'paper',
};

/** 사이트의 밝은 화면과 어두운 화면 색. 본문 그림을 따로 파일로 뽑을 때 씁니다. src/styles/global.css 와 같은 값입니다. */
export const THEME = {
  dark: { bg: '#121110', paper: '#3b3833', text: '#ece4d3', text2: '#b4ad9e', line: 'rgba(236, 228, 211, 0.2)' },
  light: { bg: '#f6f2e9', paper: '#fbf8f1', text: '#23211d', text2: '#5a554b', line: 'rgba(40, 36, 30, 0.2)' },
} as const;

/**
 * 바탕 없이 화면 위에 바로 놓는 그림(글 머리 그림, 본문 그림, 따로 뽑은 PNG)의 칠한 면.
 * 바탕색 그대로 칠하면 어두운 화면에서 상자 윗면 같은 면이 바탕에 묻히므로, 바탕보다 한 단계 밝은 종이색을 씁니다.
 * 사이트에서는 src/styles/global.css 의 --paper-raised 를 따릅니다.
 */
export const RAISED_PAPER = 'var(--paper-raised)';

/**
 * 칠한 면과 바탕의 밝기 대비(WCAG 대비 공식) 최소값.
 * 글자가 아니라 면을 구분하는 기준이라 글자 기준(4.5)보다 낮지만, 1.3 아래로 내려가면 휴대폰 화면에서 면이 바탕에 묻힙니다.
 */
export const MIN_FILL_CONTRAST = 1.3;

export const FONTS = {
  sans: "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif",
  hand: "'Nanum Pen Script', 'Pretendard Variable', Pretendard, sans-serif",
} as const;

/** 썸네일 낙서 규칙 (200 x 200 좌표) */
export const DOODLE = {
  box: 200,
  /** 이 안쪽에 그려야 연필 필터로 흔들려도 잘리지 않습니다. */
  safe: [12, 188] as const,
  minStrokes: 4,
  maxStrokes: 18,
  maxTint: 3,
  maxAccent: 3,
  /** 획 굵기 배율 w 의 범위. 1이 기본 굵기입니다. */
  weight: [0.5, 2.4] as const,
} as const;

/** 본문 그림 규칙 */
export const SKETCH = {
  /** 그림의 기본 폭. 본문 폭(720px)보다 조금 좁게 둡니다. */
  width: 600,
  pad: 24,
  /** 상자 이름과 본문 글자 */
  label: 22,
  body: 21,
  /** 연필 손글씨 메모. 나눔펜은 같은 크기에서 글자가 작고 좁아 보여 크게 씁니다. */
  hand: 32,
  lineHeight: 1.34,
  handLineHeight: 1.1,
  /** 휴대폰에서 그림이 줄어들었을 때도 읽히는지 볼 기준 */
  mobileWidth: 340,
  minEffectiveFont: 11,
  /** 글자와 상자 테두리 사이 최소 여백 */
  inset: 8,
  maxLines: 3,
} as const;

/** 글에도 그림 속 글자에도 쓰지 않는 문자 */
export const BANNED_CHARS = ['·', '—'] as const;

/** 서비스 이름 knot 은 항상 소문자 */
export const KNOT_CASE = /\b(KNOT|Knot)\b/;

export function lookFor(category?: string): Look {
  return (LOOK_BY_CATEGORY as Record<string, Look>)[category ?? ''] ?? 'night';
}

export function pencilFor(category: string | undefined, seed: string, color?: string): string {
  if (color && color in PENCILS) return PENCILS[color as PencilName];
  if (color?.startsWith('#')) return color;
  const pool = CATEGORY_PENCIL[category ?? 'article'] ?? CATEGORY_PENCIL.article;
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PENCILS[pool[h % pool.length]];
}
