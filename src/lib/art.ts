import { CATEGORY_MOTIFS, DOODLES, motifFromTags } from './doodles';
import { CATEGORY_PENCIL, PENCILS, type PencilName } from './palette';
import { pick, rng } from './hash';

export type Art = { motif: string; bg: string; tint: string; seed: string };

/** 썸네일 그림과 색을 정합니다. 지정하지 않으면 제목과 태그로 항상 같은 조합을 고릅니다. */
export function artFor(opts: { seed: string; kind: string; motif?: string; color?: string; tags?: string[] }): Art {
  const r = rng(opts.seed);
  const pool = CATEGORY_MOTIFS[opts.kind] ?? CATEGORY_MOTIFS.article;
  const guess = motifFromTags(opts.tags);
  const motif = opts.motif && DOODLES[opts.motif] ? opts.motif : (guess ?? pick(pool, r));
  const pencils = CATEGORY_PENCIL[opts.kind] ?? CATEGORY_PENCIL.article;
  const colorName = (opts.color && opts.color in PENCILS ? opts.color : pick(pencils, r)) as PencilName;
  const tintOptions = (Object.keys(PENCILS) as PencilName[]).filter((n) => n !== colorName && n !== 'oat');
  const tintName = pick(tintOptions, r);
  return {
    motif,
    bg: opts.color?.startsWith('#') ? opts.color : PENCILS[colorName],
    tint: PENCILS[tintName],
    seed: opts.seed,
  };
}
