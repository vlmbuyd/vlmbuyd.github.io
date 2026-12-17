import { CATEGORY_MOTIFS, DOODLES, motifFromTags } from './doodles';
import { CATEGORY_PENCIL, PENCILS, type PencilName } from './palette';
import { pick, rng } from './hash';

export type Art = { motif: string; bg: string; tint: string; seed: string; look: 'night' | 'paper' };

/** 썸네일 그림과 색을 정합니다. 지정하지 않으면 제목과 태그로 항상 같은 조합을 고릅니다. */
export function artFor(opts: { seed: string; kind: string; motif?: string; color?: string; tags?: string[]; look?: 'night' | 'paper' }): Art {
  const r = rng(opts.seed);
  const pool = CATEGORY_MOTIFS[opts.kind] ?? CATEGORY_MOTIFS.article;
  const guess = motifFromTags(opts.tags);
  const motif = opts.motif && DOODLES[opts.motif] ? opts.motif : (guess ?? pick(pool, r));
  const pencils = CATEGORY_PENCIL[opts.kind] ?? CATEGORY_PENCIL.article;
  const colorName = (opts.color && opts.color in PENCILS ? opts.color : pick(pencils, r)) as PencilName;
  const tintOptions = (Object.keys(PENCILS) as PencilName[]).filter((n) => n !== colorName && n !== 'oat');
  const tintName = pick(tintOptions, r);
  // 개인 노트와 감상은 색연필 종이, 블로그에 올린 글과 프로젝트는 어두운 바탕. 한 목록 안에서 두 결을 섞지 않습니다.
  const look = opts.look ?? (opts.kind === 'note' || opts.kind === 'review' ? 'paper' : 'night');
  return {
    look,
    motif,
    bg: opts.color?.startsWith('#') ? opts.color : PENCILS[colorName],
    tint: PENCILS[tintName],
    seed: opts.seed,
  };
}
