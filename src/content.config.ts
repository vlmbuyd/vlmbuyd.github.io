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
    /** 이 프로젝트를 만든 활동. src/content/activities 의 파일 이름 */
    activity: z.string().optional(),
    /** 실제 화면. public 폴더 기준 경로 (예: /archive/knot/knot-landing.mp4) */
    cover: z.string().optional(),
    /** 카드에서 화면을 보여 줄 틀. browser: 웹, phone: 모바일, app: 데스크톱 앱 */
    frame: z.enum(['browser', 'phone', 'app', 'bare']).default('browser'),
    /** 상세 페이지에 함께 보여 줄 화면들 */
    shots: z
      .array(z.object({ src: z.string(), alt: z.string(), caption: z.string().optional() }))
      .default([]),
    /** false면 사례 페이지 없이 아카이브에만 실립니다. */
    caseStudy: z.boolean().default(true),
    /** 이 프로젝트에서 가장 보여 주고 싶은 한 가지 */
    point: z.object({ title: z.string(), body: z.string() }).optional(),
    /** 아카이브 항목을 눌렀을 때 갈 곳. 없으면 사례 페이지나 첫 링크로 갑니다. */
    archiveHref: z.string().optional(),
  }),
});

const link = z.object({ label: z.string(), href: z.string() });

const activities = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/activities', generateId: byFileName }),
  schema: z.object({
    title: z.string(),
    /** 짧은 이름. 프로젝트 페이지의 "어디서" 칸에 씁니다. */
    short: z.string(),
    role: z.string(),
    period: z.string(),
    start: z.coerce.date(),
    kind: z.enum(['program', 'club', 'project']),
    summary: z.string(),
    motif: z.string().optional(),
    color: z.string().optional(),
    order: z.number().default(100),
    stats: z.array(z.object({ value: z.string(), unit: z.string().default(''), label: z.string() })).default([]),
    links: z.array(link).default([]),
    /** 맨 위에 크게 보여 줄 발표 영상 */
    talk: z
      .object({
        title: z.string(),
        event: z.string(),
        youtube: z.string(),
        description: z.string(),
        points: z.array(z.string()).default([]),
        related: z.array(link).default([]),
      })
      .optional(),
    /** 스터디에서 남긴 질문과 답변 묶음. src/data/embeds 의 JSON 파일 이름 */
    threads: z
      .array(
        z.object({
          file: z.string(),
          title: z.string(),
          note: z.string().optional(),
          repo: z.string(),
          topics: z.array(z.object({ id: z.string(), title: z.string() })),
        }),
      )
      .default([]),
    /** 기록 묶음. href가 velog 글이면 블로그로 옮겨 온 글로 바로 연결합니다. */
    records: z
      .array(
        z.object({
          group: z.string(),
          note: z.string().optional(),
          items: z.array(
            z.object({
              title: z.string(),
              href: z.string().optional(),
              note: z.string().optional(),
              meta: z.coerce.string().optional(),
              extra: z.array(link).default([]),
              /** 이 페이지 안에서 바로 열어 볼 방법 */
              view: z
                .discriminatedUnion('type', [
                  z.object({ type: z.literal('youtube'), id: z.string() }),
                  z.object({ type: z.literal('figma') }),
                  z.object({ type: z.literal('drive') }),
                  z.object({ type: z.literal('iframe'), src: z.string().optional() }),
                  z.object({ type: z.literal('doc'), file: z.string(), lang: z.string().optional() }),
                ])
                .optional(),
            }),
          ),
        }),
      )
      .default([]),
  }),
});

export const collections = { posts, series, projects, activities };
