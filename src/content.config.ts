import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/** 파일 이름(확장자 제외)을 그대로 주소로 씁니다. 폴더는 분류용일 뿐입니다. */
const byFileName = ({ entry }: { entry: string }) =>
  entry
    .split('/')
    .pop()!
    .replace(/\.(md|mdx)$/, '');

export const CATEGORIES = ['article', 'study', 'journal', 'review'] as const;

const posts = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/posts', generateId: byFileName }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    category: z.enum(CATEGORIES),
    tags: z.array(z.string()).default([]),
    /** 시리즈(책장) 슬러그. src/content/series 의 파일 이름과 같아야 합니다. */
    series: z.string().optional(),
    seriesOrder: z.number().optional(),
    /** 썸네일 그림을 직접 고르고 싶을 때. src/lib/doodles.ts 의 이름 */
    motif: z.string().optional(),
    /** 썸네일 배경 색연필 색. src/lib/palette.ts 의 이름 */
    color: z.string().optional(),
    draft: z.boolean().default(false),
    /** 감상문에 스포일러가 있으면 true. 본문을 가린 채로 보여 줍니다. */
    spoiler: z.boolean().default(false),
    review: z
      .object({
        title: z.string(),
        kind: z.enum(['movie', 'anime', 'book', 'drama', 'etc']),
        rating: z.number().min(0).max(5).optional(),
      })
      .optional(),
    /** 원문 주소 (벨로그에서 가져온 글) */
    source: z.string().url().optional(),
  }),
});

const series = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/series', generateId: byFileName }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    /** study: 공부 기록 책, writing: 연재 글 묶음 */
    kind: z.enum(['study', 'writing']).default('study'),
    motif: z.string().optional(),
    color: z.string().optional(),
    order: z.number().default(100),
    status: z.enum(['writing', 'done', 'planned']).default('writing'),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/projects', generateId: byFileName }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    summary: z.string(),
    period: z.string(),
    /** 정렬용 시작일 */
    start: z.coerce.date(),
    type: z.enum(['team', 'personal']),
    role: z.string().optional(),
    team: z.string().optional(),
    stack: z.array(z.string()).default([]),
    highlights: z.array(z.string()).default([]),
    links: z
      .array(z.object({ label: z.string(), href: z.string().url() }))
      .default([]),
    motif: z.string().optional(),
    color: z.string().optional(),
    featured: z.boolean().default(false),
    order: z.number().default(100),
  }),
});

export const collections = { posts, series, projects };
