/**
 * content 폴더의 마크다운을 읽어 오는 곳. 빌드할 때 서버에서만 실행됩니다.
 * 파일 이름(확장자 제외)이 곧 주소입니다. 이름이 _ 로 시작하는 파일은 건너뜁니다.
 */
import { thumbPhoto } from './journalPhoto';
import { cardTags, cardTitle } from './cardTags';
import { markLevel } from './seriesMatch';
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type { z } from 'zod';
import { activitySchema, applicationSchema, notebookSchema, openSourceSchema, postSchema, projectSchema, seriesSchema, storySchema } from './schema';
import GithubSlugger from 'github-slugger';
import { parseSketch, type SketchSpec } from '@ds/visuals/spec';
import { artFor } from './art';

export type Entry<T> = { id: string; data: T; body: string };
export type Post = Entry<z.infer<typeof postSchema>>;
export type SeriesEntry = Entry<z.infer<typeof seriesSchema>>;
export type Series = SeriesEntry & { posts: Post[] };
export type Project = Entry<z.infer<typeof projectSchema>>;
export type Application = Entry<z.infer<typeof applicationSchema>>;
export type Story = z.infer<typeof storySchema>;
type ActivityData = z.infer<typeof activitySchema>;
type ActivityRecord = ActivityData['records'][number];
/** 블로그 글로 이어진 항목은 제목을 비워 두면 그 글의 제목을 씁니다. post 는 그 글의 저장소 경로입니다. */
export type ActivityItem = Omit<ActivityRecord['items'][number], 'title'> & { title: string; post?: string; /** 활동 파일에 적힌 차례. 시리즈에서 저절로 이어진 항목에는 없습니다. */ at?: number };
export type Activity = Entry<Omit<ActivityData, 'records' | 'stats'> & { stats: { value: string; unit: string; label: string }[]; records: (Omit<ActivityRecord, 'items'> & { items: ActivityItem[] })[] }>;
export type OpenSourceEntry = Entry<z.infer<typeof openSourceSchema>>;
export type NotebookEntry = Entry<z.infer<typeof notebookSchema>>;

const ROOT = path.join(process.cwd(), 'content');

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name);
    if (d.isDirectory()) return walk(full);
    return /\.mdx?$/.test(d.name) && !d.name.startsWith('_') ? [full] : [];
  });
}

const cache = new Map<string, unknown>();
function load<S extends z.ZodTypeAny>(folder: string, schema: S): Entry<z.infer<S>>[] {
  if (cache.has(folder)) return cache.get(folder) as Entry<z.infer<S>>[];
  const entries = walk(path.join(ROOT, folder)).map((file) => {
    const { data, content } = matter(fs.readFileSync(file, 'utf8'));
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      throw new Error(`${path.relative(process.cwd(), file)} 의 앞머리 형식이 맞지 않습니다.\n${parsed.error.message}`);
    }
    return { id: path.basename(file).replace(/\.mdx?$/, '').normalize('NFC'), data: parsed.data, body: content };
  });
  cache.set(folder, entries);
  return entries;
}

export function getPosts(): Post[] {
  const dev = process.env.NODE_ENV === 'development';
  return load('posts', postSchema)
    .filter((p) => dev || !p.data.draft)
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** 블로그에 올린 글이 아니라 혼자 적어 둔 기록(시리즈 노트, 감상)인지 봅니다. */
/** 공책. 오래된 것부터가 아니라 최근 것부터 펼칩니다. */
export function getNotebook(): NotebookEntry[] {
  return load('notebook', notebookSchema).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || b.id.localeCompare(a.id));
}

export function isNote(post: Post) {
  return post.data.category === 'study' || post.data.category === 'review';
}

/** 글 목록, 처음 화면, RSS에 내보내는 공개 글. 개인 노트는 서재의 시리즈 안에서만 보입니다. */
export function getPublished(): Post[] {
  return getPosts().filter((p) => !isNote(p));
}

/** 주소의 한글이 인코딩되어 들어와도 찾을 수 있게 풀어서 비교합니다. */
export function decodeSlug(slug: string) {
  try {
    return decodeURIComponent(slug).normalize('NFC');
  } catch {
    return slug.normalize('NFC');
  }
}

export function getPost(id: string) {
  const key = decodeSlug(id);
  return getPosts().find((p) => p.id === key);
}

export function getSeries(): Series[] {
  const posts = getPosts();
  return load('series', seriesSchema)
    .map((s) => ({
      ...s,
      posts: posts
        .filter((p) => p.data.series === s.id)
        .sort((a, b) => (a.data.seriesOrder ?? a.data.date.valueOf()) - (b.data.seriesOrder ?? b.data.date.valueOf())),
    }))
    .sort((a, b) => a.data.order - b.data.order);
}

/** 화면 아카이브에 싣는 모든 프로젝트 */
export function getArchive(): Project[] {
  return load('projects', projectSchema).sort(
    (a, b) => a.data.order - b.data.order || b.data.start.valueOf() - a.data.start.valueOf(),
  );
}

/** 사례 페이지가 있는 프로젝트 */
export function getProjects() {
  return getArchive().filter((p) => p.data.caseStudy);
}

/** 묶음에 적지 않은 시리즈 글을 회차대로, 그 시리즈의 마지막 항목 바로 뒤에 놓습니다. */
function withSeriesPosts(items: ActivityItem[], series: string | undefined, postOf: ReturnType<typeof makePostFinder>): ActivityItem[] {
  if (!series) return items;
  const posts = getSeries().find((s) => s.id === series)?.posts;
  if (!posts) throw new Error(`content/series 에 없는 시리즈입니다: ${series}`);
  const linked = items.map((item) => postOf(item.href)?.id);
  const rest = posts.filter((p) => !linked.includes(p.id));
  const after = linked.findLastIndex((id) => posts.some((p) => p.id === id)) + 1;
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
  return items.toSpliced(after || items.length, 0, ...rest.map((p) => ({
    title: cardTitle(p.data.title),
    level: markLevel(p.data.title),
    meta: day.format(p.data.date).replaceAll('-', '.'),
    note: p.data.description,
    href: `/posts/${p.id}/`,
    extra: [],
  })));
}

export function getActivities(): Activity[] {
  const postOf = makePostFinder();
  return load('activities', activitySchema)
    .map((activity) => {
      const file = `content/activities/${activity.id}.md`;
      const records = activity.data.records.map((group) => ({
        ...group,
        items: withSeriesPosts(
          group.items.map((item, at): ActivityItem => {
            if (item.title) return { ...item, title: item.title, at };
            // 글 제목을 옮겨 적지 않고 글에서 바로 읽어 와, 글 제목을 고치면 활동 페이지도 같이 바뀝니다.
            const post = postOf(item.href);
            if (!post) throw new Error(`${file} 에서 제목을 비운 항목은 블로그 글로 이어져야 합니다. (${item.href ?? '주소 없음'})`);
            return { ...item, title: post.data.title, post: postFile(post), at };
          }),
          group.series,
          postOf,
        ),
      }));
      const stats = activity.data.stats.map(({ value, group, unit, label }) => {
        const count = value ?? records.find((r) => r.group === group)?.items.length;
        if (count === undefined) throw new Error(`${file} 의 숫자 '${label}' 이 셀 묶음을 찾지 못했습니다. (${group ?? '묶음 없음'})`);
        return { value: String(count), unit, label };
      });
      return { ...activity, data: { ...activity.data, stats, records } };
    })
    .sort((a, b) => a.data.order - b.data.order || b.data.start.valueOf() - a.data.start.valueOf());
}

/** 오픈소스 기여 분석 글. 최근 것부터 보여 줍니다. */
export function getOpenSource(): OpenSourceEntry[] {
  return load('open-source', openSourceSchema).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const OPEN_SOURCE_STATUS = { review: '검토 중', open: 'PR 올림', merged: '병합' } as const;

/** 활동과 그 활동에서 만든 프로젝트를 함께 돌려줍니다. */
export function getActivitiesWithProjects() {
  const all = getArchive();
  return getActivities().map((activity) => {
    const mine = all.filter((p) => p.data.activity === activity.id || activity.data.projectIds.includes(p.id));
    return { activity, projects: mine.filter((p) => p.data.caseStudy), light: mine.filter((p) => !p.data.caseStudy) };
  });
}

export function activityOf(project: Project) {
  return project.data.activity ? getActivities().find((a) => a.id === project.data.activity) : undefined;
}

/** 주소 비교용. 퍼센트 인코딩과 끝의 슬래시 차이를 없앱니다. */
function normalizeUrl(url: string) {
  try {
    return decodeURIComponent(url).normalize('NFC').replace(/\/+$/, '').toLowerCase();
  } catch {
    return url.replace(/\/+$/, '').toLowerCase();
  }
}

/**
 * velog 주소를 이 블로그로 옮겨 온 글 주소로 바꿉니다.
 * 아직 옮겨 오지 않은 글이면 원래 주소를 그대로 돌려줍니다.
 */
export function makeLinkResolver() {
  const bySource = new Map(getPosts().filter((p) => p.data.source).map((p) => [normalizeUrl(p.data.source!), p]));
  return (href?: string) => {
    if (!href) return { href: undefined, internal: false };
    const post = bySource.get(normalizeUrl(href));
    if (post) return { href: `/posts/${post.id}`, internal: true };
    return { href, internal: href.startsWith('/') };
  };
}

/** 글의 저장소 경로. 편집기가 이 파일을 고칩니다. */
export const postFile = (post: Post) => `content/posts/${post.data.category}/${post.id}.md`;

/** 글 주소(/posts/아이디)나 옮겨 오기 전 velog 주소가 가리키는 글을 찾습니다. */
export function makePostFinder() {
  const resolve = makeLinkResolver();
  const byId = new Map(getPosts().map((p) => [p.id, p]));
  return (href?: string) => {
    const to = resolve(href).href;
    const raw = to && /^\/posts\/([^/?#]+)/.exec(to)?.[1];
    if (!raw) return undefined;
    try {
      return byId.get(decodeURIComponent(raw).normalize('NFC'));
    } catch {
      return byId.get(raw.normalize('NFC'));
    }
  };
}

/** 한국어 기준 1분에 500자 정도 읽는다고 보고 계산합니다. */
export function readingMinutes(body = '') {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/[#>*_`\-[\]()]/g, ' ');
  const chars = text.replace(/\s+/g, '').length;
  return Math.max(1, Math.round(chars / 500));
}

/** 노트가 속한 장의 그림. 같은 시리즈 노트가 모두 한 그림을 쓰지 않도록 장마다 그린 그림을 빌려 옵니다. */
function chapterArt(post: Post) {
  const { series, seriesOrder: o } = post.data;
  if (!isNote(post) || !series || o === undefined) return undefined;
  const chapters = load('series', seriesSchema).find((x) => x.id === series)?.data.chapters ?? [];
  return chapters.find((c) => (c.orders ? c.orders.includes(o) : o >= (c.from ?? Infinity) && o <= (c.to ?? -Infinity)))?.art;
}

export function postArt(post: Post) {
  return artFor({
    seed: post.id,
    kind: post.data.category,
    look: isNote(post) ? 'paper' : 'night',
    motif: chapterArt(post) ?? post.data.motif,
    color: post.data.color,
    tags: [...post.data.tags, post.data.title],
  });
}

export { artFor };

/** 화면 쪽(클라이언트 컴포넌트)에 넘길 수 있는 글 요약 */
export type PostSummary = {
  id: string;
  title: string;
  description?: string;
  category: Post['data']['category'];
  date: string;
  tags: string[];
  /** 작은 카드에 다는 태그. tags 의 앞 두 개 가운데서 고르고, 둘 다 빠지면 뒤의 태그에서 고르며, 없을 수도 있습니다. */
  cardTags: string[];
  art: ReturnType<typeof artFor>;
  logo?: string;
  photo?: string;
  review?: Post['data']['review'];
  /** 연재 글이면 몇 번째 이야기인지. 예: knot 연재 1편 */
  episode?: string;
  /** 연재 안에서의 순서. 같은 주제 안에서 연재 글을 1편부터 차례로 놓을 때 씁니다. */
  order?: number;
};

/** 번호를 붙여 읽는 연재. 시리즈 아이디와 카드에 보일 이름 */
const EPISODE_SERIES: Record<string, string> = { 'velog-knot': 'knot' };

export function episodeOf(post: Post) {
  const { series, seriesOrder } = post.data;
  const name = series ? EPISODE_SERIES[series] : undefined;
  return name && seriesOrder ? `${name} 시리즈 ${seriesOrder}편` : undefined;
}

export function toSummary(post: Post): PostSummary {
  const d = post.data;
  return {
    id: post.id,
    title: d.title,
    description: d.description,
    category: d.category,
    date: d.date.toISOString(),
    tags: d.tags,
    cardTags: cardTags(d.tags, d.title),
    art: postArt(post),
    logo: d.logo,
    photo: thumbPhoto(d),
    review: d.review,
    episode: episodeOf(post),
    order: episodeOf(post) ? d.seriesOrder : undefined,
  };
}

/** 다른 목록에도 함께 놓인 글(alsoIn)을 그 목록의 카드로 한 장 더 만듭니다. 카드를 누르면 원래 글로 갑니다. */
export function crossListed(posts: Post[]): PostSummary[] {
  return posts.flatMap((post) => {
    const also = post.data.alsoIn;
    if (!also || also.category === post.data.category) return [];
    return [{ ...toSummary(post), category: also.category, photo: also.photo ?? post.data.photo, review: undefined }];
  });
}

export type PartRead = { label: string; href: string; type: 'blog' | 'talk' | 'code' | 'pr'; note?: string };
type PartMeta = Project['data']['parts'][number];
/** 회의와 코드 리뷰에서 비교하고 결정한 기록 */
export type ProjectTalk = Project['data']['talks'][number];
/** 본문의 질문 하나. slug 는 사례 페이지에서 그 질문의 주소, group 은 질문이 속한 묶음("### 선택한 이유")의 이름입니다. */
export type PartQuestion = { slug: string; title: string; body: string; group?: string };
/** 사례 카드에 놓는 화면이나 그림. 본문 그림을 가리키면 그 설계도(spec)를 함께 담습니다. */
export type PartMedia = NonNullable<PartMeta['media']> & { spec?: SketchSpec };
export type ProjectPart = {
  n: number;
  /** 화면에 보이는 번호. 주소(slug)와 다를 수 있습니다. */
  no: string;
  slug: string;
  title: string;
  body: string;
  teaser: string;
  kind?: string;
  short: string;
  reads: PartRead[];
  numbers: PartMeta['numbers'];
  solved?: string;
  flow: PartMeta['flow'];
  media: PartMedia[];
  deep: string[];
  questions: PartQuestion[];
};

/** 카드가 가리킨 본문 그림을 찾습니다. 본문에서 그림 설명을 바꾸면 빌드가 멈추고 어느 카드를 고칠지 알려 줍니다. */
function partMedia(media: PartMeta['media'][], body: string, title: string): PartMedia[] {
  const specs = [...body.matchAll(/^```sketch\s*\n([\s\S]*?)^```/gm)].map((m) => parseSketch(m[1]).spec);
  return media.flatMap((m) => {
    if (!m?.sketch) return m ? [m] : [];
    const spec = specs.find((x) => x?.caption === m.sketch);
    if (!spec) throw new Error(`"${title}" 카드가 가리키는 본문 그림이 없습니다: ${m.sketch}`);
    return [{ ...m, spec }];
  });
}

/** 물음표로 끝나는 소제목(### 이나, 묶음 아래의 ####)과 그 아래 글을 떼어 냅니다. 코드 블록 안의 ### 은 제목으로 보지 않습니다. */
function partQuestions(body: string): PartQuestion[] {
  const slugger = new GithubSlugger();
  const sections: { title: string; slug: string; group?: string; lines: string[] }[] = [];
  let group: string | undefined;
  let fence = false;
  for (const line of body.split('\n')) {
    if (/^```/.test(line)) fence = !fence;
    const [, marks, title] = (!fence && /^(#{3,4})\s+(.+?)\s*$/.exec(line)) || [];
    if (title) {
      if (marks.length === 3) group = title.endsWith('?') ? undefined : title;
      sections.push({ title, slug: slugger.slug(title), group, lines: [] });
    } else sections.at(-1)?.lines.push(line);
  }
  return sections.filter((q) => q.title.endsWith('?')).map(({ title, slug, group, lines }) => ({ title, slug, group, body: lines.join('\n').trim() }));
}

/**
 * 프로젝트 본문에서 "## 01. 제목" 처럼 번호가 붙은 절을 떼어 내, 각각 따로 읽는 깊이 보기 페이지로 만듭니다.
 * 번호 붙은 절이 없으면 본문을 그대로 한 페이지에 둡니다.
 */
export function projectParts(project: Project): { intro: string; parts: ProjectPart[] } {
  const chunks = project.body.split(/^## /m);
  const intro = chunks[0].trim();
  const numbered = chunks.slice(1).filter((c) => /^\d+\.\s/.test(c));
  if (numbered.length < 2) return { intro: project.body, parts: [] };
  const parts = numbered.map((c, i) => {
    const [head, ...rest] = c.split('\n');
    const body = rest.join('\n').trim();
    const title = head.replace(/^\d+\.\s*/, '').trim();
    const first = body.split(/\n\s*\n/)[0] ?? '';
    const teaser = first.replace(/\*\*[^*]+?\.\*\*\s*/, '').replace(/[*=()<>]{2}/g, '').trim();
    const meta = project.data.parts[i];
    return {
      n: i + 1,
      no: String(i + 1).padStart(2, '0'),
      slug: meta?.slug ?? String(i + 1).padStart(2, '0'),
      title,
      body,
      teaser: meta?.lead ?? teaser,
      short: meta?.short ?? title,
      reads: meta?.reads ?? [],
      numbers: meta?.numbers ?? [],
      solved: meta?.solved,
      flow: meta?.flow ?? [],
      media: meta ? partMedia([meta.media, ...meta.pictures], body, title) : [],
      deep: meta?.deep ?? [],
      questions: partQuestions(body),
    };
  });
  return { intro, parts };
}

/** 회사별 지원 포트폴리오. base 는 회사를 정하지 않은 공통 포트폴리오입니다. */
export function getApplications(): Application[] {
  return load('applications', applicationSchema).filter((a) => !a.data.draft || process.env.NODE_ENV !== 'production');
}

/** 개발자가 아닌 분께 보여 주는 소개(content/profiles/story.md). 웹 포트폴리오와 이력서 PDF 가 함께 읽습니다. */
export function getStory() {
  const story = load('profiles', storySchema).find((x) => x.id === 'story');
  if (!story) throw new Error('content/profiles/story.md 가 없습니다.');
  const projects = getProjects();
  const withProject = <T extends { ref: string }>(x: T) => {
    const project = projects.find((p) => p.id === x.ref);
    if (!project) throw new Error(`content/profiles/story.md: ${x.ref} 프로젝트가 없습니다.`);
    return { ...x, project };
  };
  const { works, more, startup } = story.data;
  return {
    ...story.data,
    works: works.map(withProject),
    more: more.map(withProject),
    startup: { ...startup, steps: startup.steps.map(({ ref, ...x }) => ({ ...x, project: ref ? withProject({ ref }).project : undefined })) },
  };
}
