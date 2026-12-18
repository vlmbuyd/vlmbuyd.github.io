import { pick, rng } from '@ds/visuals/hash';
import { artColors, type ArtColors } from '@ds/visuals/thumbnail';
import { CATEGORY_MOTIFS, DOODLES, motifFromTags } from './doodles';

export type Art = ArtColors & { motif: string };

/**
 * 썸네일 그림과 색을 정합니다. 지정하지 않으면 제목과 태그로 항상 같은 조합을 고릅니다.
 * 낙서는 블로그의 낙서 모음에서 고르고, 색은 디자인 시스템(artColors)이 같은 난수를 이어 받아 고릅니다.
 */
export function artFor(opts: { seed: string; kind: string; motif?: string; color?: string; tags?: string[]; look?: 'night' | 'paper' }): Art {
  const r = rng(opts.seed);
  const pool = CATEGORY_MOTIFS[opts.kind] ?? CATEGORY_MOTIFS.article;
  const guess = motifFromTags(opts.tags);
  const motif = opts.motif && DOODLES[opts.motif] ? opts.motif : (guess ?? pick(pool, r));
  return { motif, ...artColors(opts, r) };
}
