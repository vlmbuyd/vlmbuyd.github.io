/**
 * 색연필 팔레트.
 * 어두운 화면 위에서도 탁하지 않도록, 채도를 살짝 눌러 분필과 색연필 중간 정도의 톤으로 맞췄습니다.
 */
export const PENCILS = {
  blue: '#8FA6EC', // 포인트 컬러: 볼펜 잉크 파랑을 밝힌 색
  sky: '#9CC3E4',
  sage: '#A2BC9C',
  ochre: '#DDB877',
  rose: '#D9A0A4',
  lavender: '#B7A8DB',
  clay: '#CF977A',
  oat: '#E2D8C3',
} as const;

export type PencilName = keyof typeof PENCILS;

export const INK = '#1C1B19';
export const PAPER = '#F3EEE3';

export const CATEGORY_PENCIL: Record<string, PencilName[]> = {
  article: ['blue', 'sky', 'lavender'],
  study: ['sage', 'sky', 'oat'],
  journal: ['ochre', 'clay', 'oat'],
  review: ['rose', 'lavender', 'clay'],
  project: ['oat', 'blue', 'sage', 'ochre'],
};

export function pencil(name?: string): string | undefined {
  if (!name) return undefined;
  return (PENCILS as Record<string, string>)[name] ?? (name.startsWith('#') ? name : undefined);
}
