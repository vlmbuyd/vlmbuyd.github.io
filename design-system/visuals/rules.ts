/**
 * 그림 코드가 쓰는 규칙 값. 숫자와 색은 모두 ../tokens.ts 에서 오고, 여기서는 그림 코드가 쓰기 좋은 모양으로 묶기만 합니다.
 * 어떤 AI가 그리든 결이 같도록, 색과 굵기와 크기는 AI가 고르지 않고 토큰이 정합니다.
 */
import {
  BANNED_CHARS,
  CATEGORY_PENCIL,
  DOODLE,
  FONTS as TOKEN_FONTS,
  INK,
  LOOKS,
  LOOK_BY_CATEGORY,
  MIN_FILL_CONTRAST,
  MIN_INK_CONTRAST,
  PAPER,
  PENCILS,
  SKETCH,
  STROKE,
  THEMES,
  type PencilName,
} from '../tokens';

export { BANNED_CHARS, CATEGORY_PENCIL, DOODLE, INK, LOOK_BY_CATEGORY, MIN_FILL_CONTRAST, MIN_INK_CONTRAST, PAPER, PENCILS, SKETCH };
export type { PencilName };

export type Look = 'night' | 'paper';
export type Category = keyof typeof LOOK_BY_CATEGORY;

/** 밤하늘 썸네일 카드의 색과 굵기. 글 목록의 카드 그대로입니다. */
export const NIGHT = { ...LOOKS.night, weight: STROKE.night, offset: STROKE.offset.night } as const;

/** 먹빛 밤, 남색 밤, 밝은 종이 색. 본문 그림을 따로 파일로 뽑을 때 씁니다. */
export const THEME = {
  dark: { bg: THEMES.dark.bg, paper: THEMES.dark.paperRaised, text: THEMES.dark.text, text2: THEMES.dark.text2, graphite: THEMES.dark.graphite, accent: THEMES.dark.accent, line: THEMES.dark.lineStrong },
  navy: { bg: THEMES.navy.bg, paper: THEMES.navy.paperRaised, text: THEMES.navy.text, text2: THEMES.navy.text2, graphite: THEMES.navy.graphite, accent: THEMES.navy.accent, line: THEMES.navy.lineStrong },
  light: { bg: THEMES.light.bg, paper: THEMES.light.paperRaised, text: THEMES.light.text, text2: THEMES.light.text2, graphite: THEMES.light.graphite, accent: THEMES.light.accent, line: THEMES.light.lineStrong },
} as const;

/**
 * 바탕 없이 화면 위에 바로 놓는 그림(글 머리 그림, 본문 그림, 활동 그림)의 칠한 면.
 * 바탕색 그대로 칠하면 어두운 화면에서 면이 바탕에 묻히므로 바탕보다 한 단계 밝은 종이색을 씁니다.
 */
export const RAISED_PAPER = 'var(--paper-raised)';

/** 그림 속 글꼴. 파일로 뽑을 때 그대로 씁니다. 사이트 안에서는 같은 값의 CSS 변수(--font-sans, --font-hand)를 씁니다. */
export const FONTS = { sans: TOKEN_FONTS.sans, hand: TOKEN_FONTS.hand } as const;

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

// ───────────────────────── 하지 않는 것 ─────────────────────────

/**
 * 그림에서 하지 않는 것. 문서(design-system/rules/illustration.md), AI 지침(prompts.ts), 검사기(check.ts)가 이 목록을 함께 씁니다.
 * codes 는 이 규칙을 잡는 검사 코드입니다. 비어 있으면 사람이 눈으로 봅니다.
 */
export const DONTS = [
  { id: 'reuse', text: '다른 글의 낙서를 다시 쓰거나 조금만 바꿔 쓰기. 글마다 그 글의 장면을 새로 그립니다.', codes: ['name-taken', 'reused-strokes', 'motif-reused'] },
  { id: 'overlap', text: '글자끼리, 글자와 선, 글자와 상자 테두리가 겹치기. 상자 밖으로 글자가 삐져나오기. 나란한 메모가 바짝 붙어 한 문장처럼 이어져 읽히기.', codes: ['text-overlap', 'text-too-close', 'text-on-line', 'text-on-border', 'text-in-box', 'text-overflow', 'out-of-bounds'] },
  { id: 'vague', text: '그림만 보고는 뜻을 알 수 없는 이름. "건너뛴 화살표"처럼 그림 모양을 부르는 말 대신 거기서 무슨 일이 일어나는지 적습니다. 긴 이름이 낱말 중간에서 잘리게 두지 않습니다.', codes: ['drawing-word', 'word-broken'] },
  { id: 'childish', text: '얼굴(눈, 입), 캐릭터, 하트, 반짝이 여러 개 같은 유치한 장식. 우주를 그릴 때도 얼굴 달린 로켓, 우주인 캐릭터, 외계인, 웃는 별, 은하 그라데이션은 넣지 않습니다.', codes: ['face-like', 'too-many-sparkles', 'childish-word'] },
  { id: 'heavy', text: '면을 먹으로 꽉 채우거나 굵은 획을 남발해 그림이 무거워 보이기.', codes: ['heavy-ink', 'heavy-fill', 'heavy-line'] },
  { id: 'dark', text: '칠한 면이나 강조 색이 바탕만큼 어두워 그림이 꺼져 보이기.', codes: ['fill-too-dark', 'color-too-dark'] },
  { id: 'icon-copy', text: '전구, 톱니 하나만 덩그러니 놓는 아이콘 옮겨 그리기. 글의 생각을 장면으로 바꿉니다.', codes: ['too-few'] },
  { id: 'busy', text: '획을 가득 채워 빈자리가 없거나, 강조를 여러 곳에 주기.', codes: ['too-many', 'tint', 'accent', 'too-many-highlights'] },
  { id: 'tiny', text: '그림이 틀 한구석에 작게 쏠려 점처럼 보이기.', codes: ['too-small', 'off-center', 'near-edge', 'out-of-box'] },
  { id: 'text-in-thumb', text: '썸네일 안에 글자, 숫자, 로고 넣기. 제목은 사이트가 따로 붙입니다.', codes: [] },
  { id: 'effects', text: '그라데이션, 3D, 광택, 그림자 효과. 연필과 색연필로만 그립니다.', codes: [] },
  { id: 'spoiler', text: '감상 글 그림에 줄거리, 결말, 인물의 운명 담기.', codes: [] },
  { id: 'private', text: '전화번호, 인터뷰 참여자 닉네임, 테스트 계정을 그림 글자에 넣기.', codes: [] },
] as const;

export type DontId = (typeof DONTS)[number]['id'];

/** 유치해 보이게 만드는 말. 장면 설명(note)에 나오면 다시 생각해 봅니다. */
export const CHILDISH_WORDS = ['얼굴', '웃는', '미소', '눈동자', '귀여운', '캐릭터', '마스코트', '하트', '무지개', '이모지', '반짝반짝', '말풍선', '외계인', '우주인', '웃는 별', '별님', '꼬마 로켓'] as const;
