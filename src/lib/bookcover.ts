/**
 * 책마다 어떤 표지로 다시 그릴지 정해 둡니다.
 * 실제 표지를 그대로 옮기지 않고, 책의 분위기와 주제를 우리 사이트의 어두운 바탕과 가는 선 그림으로 풀었습니다.
 */
export type CoverLayout = 'plate' | 'corner' | 'band';
export type CoverSpec = { motif: string; layout: CoverLayout; waves?: boolean };

const SPEC: Record<string, CoverSpec> = {
  'swim-every-day': { motif: 'bubble', layout: 'corner', waves: true },
  'draw-without-fear': { motif: 'pencil', layout: 'plate' },
  nietzsche: { motif: 'summit', layout: 'band' },
  'a-thousand-shakes': { motif: 'sprout', layout: 'corner' },
  'status-anxiety': { motif: 'eye', layout: 'plate' },
  habitus: { motif: 'cubes', layout: 'band' },
  'lazy-perfectionist': { motif: 'stopwatch', layout: 'corner' },
  'ai-bigdata-in-a-year': { motif: 'network', layout: 'plate' },
};

export const coverSpec = (id: string): CoverSpec => SPEC[id] ?? { motif: 'openbook', layout: 'plate' };
