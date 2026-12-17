import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORY_MOTIFS, DOODLES, motifFromTags } from './doodles';
import { CATEGORY_PENCIL, PENCILS, type PencilName } from './palette';
import { pick, rng } from './hash';

export type Post = CollectionEntry<'posts'>;
export type Series = CollectionEntry<'series'>;
export type Project = CollectionEntry<'projects'>;

export async function getPosts() {
  const posts = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export async function getSeries() {
  const [series, posts] = await Promise.all([getCollection('series'), getPosts()]);
  return series
    .map((s) => ({
      ...s,
      posts: posts
        .filter((p) => p.data.series === s.id)
        .sort((a, b) => (a.data.seriesOrder ?? a.data.date.valueOf()) - (b.data.seriesOrder ?? b.data.date.valueOf())),
    }))
    .sort((a, b) => a.data.order - b.data.order);
}

export async function getProjects() {
  const projects = await getCollection('projects');
  return projects.sort((a, b) => a.data.order - b.data.order || b.data.start.valueOf() - a.data.start.valueOf());
}

/** 한국어 기준 1분에 500자 정도 읽는다고 보고 계산합니다. */
export function readingMinutes(body = '') {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/[#>*_`\-\[\]()]/g, ' ');
  const chars = text.replace(/\s+/g, '').length;
  return Math.max(1, Math.round(chars / 500));
}

export function formatDate(date: Date, style: 'long' | 'short' = 'long') {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if (style === 'short') return `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')}`;
  return `${y}년 ${m}월 ${d}일`;
}

/** 썸네일 그림과 색을 정합니다. 지정하지 않으면 제목과 태그로 항상 같은 조합을 고릅니다. */
export function artFor(opts: { seed: string; kind: string; motif?: string; color?: string; tags?: string[] }) {
  const r = rng(opts.seed);
  const pool = CATEGORY_MOTIFS[opts.kind] ?? CATEGORY_MOTIFS.article;
  const guess = motifFromTags(opts.tags);
  const motif = opts.motif && DOODLES[opts.motif] ? opts.motif : guess ?? pick(pool, r);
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

export function postArt(post: Post) {
  return artFor({
    seed: post.id,
    kind: post.data.category,
    motif: post.data.motif,
    color: post.data.color,
    tags: [...post.data.tags, post.data.title],
  });
}
