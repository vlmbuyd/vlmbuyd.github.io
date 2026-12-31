/**
 * 글 머리말(--- 사이의 YAML)을 읽고 씁니다.
 *
 * 편집기 화면에서 고치는 칸(제목, 설명, 분류, 태그, 날짜)만 새로 쓰고,
 * 나머지 칸은 적힌 그대로 들고 있다가 같은 자리에 돌려놓습니다. 그래서 발행해도 고치지 않은 줄은 바뀌지 않습니다.
 */
import { load } from 'js-yaml';
import { postSchema, CATEGORIES, type Category } from '@/lib/schema';

export type Entry = { key: string; lines: string[] };
export type Review = NonNullable<ReturnType<typeof postSchema.parse>['review']>;

export type Meta = {
  title: string;
  description: string;
  category: Category;
  tags: string[];
  date?: string;
  updated?: string;
  /** 대표 사진 (목록 카드와 글 머리에 쓰입니다) */
  photo?: string;
  /** 썸네일 낙서 이름 (src/lib/doodles.ts 나 src/data/doodles.json 의 이름) */
  motif?: string;
  /** 썸네일 바탕 색연필 이름 */
  color?: string;
  review?: Review;
  spoiler?: boolean;
  /** 편집기가 다루지 않는 칸들의 원문 */
  extra: string;
};

export const KNOWN = ['title', 'description', 'date', 'updated', 'category', 'tags', 'photo', 'motif', 'color', 'review', 'spoiler'] as const;
const isKnown = (k: string) => (KNOWN as readonly string[]).includes(k);

export function splitPost(md: string) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(md);
  if (!m) return { frontMatter: '', body: md };
  return { frontMatter: m[1].replace(/\r\n/g, '\n'), body: md.slice(m[0].length) };
}

export function joinPost(frontMatter: string, body: string) {
  const fm = frontMatter.replace(/\n+$/, '');
  return `---\n${fm}\n---\n${body.replace(/^\n+/, '')}`;
}

export function entries(fm: string): Entry[] {
  const out: Entry[] = [];
  for (const line of fm.split('\n')) {
    const m = /^([A-Za-z_][\w-]*)\s*:/.exec(line);
    if (m) out.push({ key: m[1], lines: [line] });
    else if (out.length) out[out.length - 1].lines.push(line);
    else if (line.trim()) out.push({ key: '', lines: [line] });
  }
  return out;
}

export function valueOf(e: Entry | undefined): unknown {
  if (!e) return undefined;
  try {
    const parsed = load(e.lines.join('\n')) as Record<string, unknown> | null;
    return parsed?.[e.key];
  } catch {
    return undefined;
  }
}

function asText(v: unknown) {
  if (v instanceof Date) return v.toISOString();
  return v == null ? '' : String(v);
}

export function readMeta(fm: string): Meta {
  const list = entries(fm);
  const get = (k: string) => valueOf(list.find((e) => e.key === k));
  const cat = asText(get('category')) as Category;
  const tags = get('tags');
  const review = postSchema.shape.review.safeParse(get('review'));
  return {
    title: asText(get('title')),
    description: asText(get('description')),
    category: CATEGORIES.includes(cat) ? cat : 'journal',
    tags: Array.isArray(tags) ? tags.map(String) : [],
    date: get('date') ? asText(get('date')) : undefined,
    updated: get('updated') ? asText(get('updated')) : undefined,
    photo: get('photo') ? asText(get('photo')) : undefined,
    motif: get('motif') ? asText(get('motif')) : undefined,
    color: get('color') ? asText(get('color')) : undefined,
    review: review.success ? review.data : undefined,
    spoiler: get('spoiler') === true || undefined,
    extra: list
      .filter((e) => !isKnown(e.key))
      .map((e) => e.lines.join('\n'))
      .join('\n'),
  };
}

/** 서재에서 연 글에만 작품 칸을 미리 둡니다. 장르와 별점은 글쓴이가 직접 고릅니다. */
export function reviewPreset(category: Category, tab?: string | null): Review | undefined {
  if (category !== 'review' || (tab !== 'book' && tab !== 'screen')) return;
  return { title: '', kind: tab === 'book' ? 'book' : 'etc' };
}

export function reviewLabel(review?: Review) {
  return review?.kind === 'book' ? '서평' : '감상평';
}

/** 제목을 따로 적지 않으면 관람권과 목록에는 글 제목을 씁니다. 초안에는 빈칸을 유지합니다. */
export function reviewForPost(meta: Meta) {
  if (meta.category !== 'review' || !meta.review) return;
  return meta.review.title.trim() ? meta.review : { ...meta.review, title: meta.title };
}

const q = (s: string) => JSON.stringify(s);
/** 영어 소문자 이름은 따옴표 없이 씁니다. 다른 글들의 머리말과 모양을 맞춥니다. */
const plain = (s: string) => (/^[a-z][a-z0-9-]*$/.test(s) ? s : q(s));

function line(key: (typeof KNOWN)[number], m: Meta): string | null {
  switch (key) {
    case 'title':
      return `title: ${q(m.title)}`;
    case 'description':
      return m.description ? `description: ${q(m.description)}` : null;
    case 'date':
      return m.date ? `date: ${m.date}` : null;
    case 'updated':
      return m.updated ? `updated: ${m.updated}` : null;
    case 'category':
      return `category: ${m.category}`;
    case 'tags':
      return `tags: [${m.tags.map(q).join(', ')}]`;
    case 'photo':
      return m.photo ? `photo: ${q(m.photo)}` : null;
    case 'motif':
      return m.motif ? `motif: ${plain(m.motif)}` : null;
    case 'color':
      return m.color ? `color: ${plain(m.color)}` : null;
    case 'review':
      return m.review ? [
        'review:',
        `  title: ${q(m.review.title)}`,
        `  kind: ${m.review.kind}`,
        ...(m.review.rating == null ? [] : [`  rating: ${m.review.rating}`]),
      ].join('\n') : null;
    case 'spoiler':
      return m.spoiler ? 'spoiler: true' : null;
  }
}

/** 화면의 값으로 머리말을 다시 씁니다. 값이 그대로인 칸은 원래 적힌 줄을 그대로 둡니다. */
export function writeMeta(m: Meta, previous = ''): string {
  const prev = entries(previous);
  const extra = entries(m.extra);
  const before = readMeta(previous);
  const same = (k: (typeof KNOWN)[number]) => JSON.stringify(before[k]) === JSON.stringify(m[k]);
  const out: string[] = [];
  const done = new Set<string>();

  const emitKnown = (k: (typeof KNOWN)[number]) => {
    if (done.has(k)) return;
    done.add(k);
    const old = prev.find((e) => e.key === k);
    if (old && same(k)) out.push(...old.lines);
    else {
      const l = line(k, m);
      if (l) out.push(l);
    }
  };

  for (const e of prev) {
    if (isKnown(e.key)) {
      // 앞에 빠져 있던 아는 칸은 원래 순서대로 이 앞에 끼워 넣습니다.
      for (const k of KNOWN) {
        if (k === e.key) break;
        if (!prev.some((p) => p.key === k)) emitKnown(k);
      }
      emitKnown(e.key as (typeof KNOWN)[number]);
    } else {
      const now = extra.find((x) => x.key === e.key);
      if (now && !done.has(`x:${e.key}`)) {
        done.add(`x:${e.key}`);
        out.push(...now.lines);
      }
    }
  }
  for (const k of KNOWN) emitKnown(k);
  for (const x of extra) {
    if (done.has(`x:${x.key}`)) continue;
    done.add(`x:${x.key}`);
    out.push(...x.lines);
  }
  return out.join('\n').replace(/\n+$/, '');
}

/** 빌드가 쓰는 것과 같은 규칙으로 머리말을 확인합니다. 틀린 곳이 있으면 문장으로 돌려줍니다. */
export function checkFrontMatter(fm: string): string | null {
  let data: unknown;
  try {
    data = load(fm);
  } catch (e) {
    return `머리말을 읽을 수 없습니다: ${(e as Error).message.split('\n')[0]}`;
  }
  // 아직 발행하지 않은 글에는 날짜가 없어요. 날짜는 발행할 때 채우니 여기서는 비어 있어도 괜찮게 봅니다.
  const obj = data && typeof data === 'object' ? { ...(data as Record<string, unknown>) } : {};
  if (obj.date == null || obj.date === '') obj.date = nowISO();
  const r = postSchema.safeParse(obj);
  if (r.success) return null;
  const first = r.error.issues[0];
  return `머리말의 ${first.path.join('.') || '형식'} 칸이 맞지 않습니다: ${first.message}`;
}

export function nowISO() {
  return new Date().toISOString();
}
