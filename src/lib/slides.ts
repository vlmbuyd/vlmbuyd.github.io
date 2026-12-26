/** 발표용 슬라이드. content/slides 의 파일 하나가 /slides/이름 한 벌이 됩니다. */
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { getPosts, type Post } from './content';
import { renderInline, renderMarkdown } from './markdown';
import { deckSchema, type Slide } from './slidesSchema';

const ROOT = path.join(process.cwd(), 'content/slides');
export type Deck = { id: string; post: Post; slides: Slide[] };

let cache: Deck[] | undefined;
export function getDecks(): Deck[] {
  if (cache && process.env.NODE_ENV !== 'development') return cache;
  const files = fs.existsSync(ROOT) ? fs.readdirSync(ROOT).filter((f) => f.endsWith('.md')) : [];
  cache = files.map((f) => {
    const parsed = deckSchema.safeParse(matter(fs.readFileSync(path.join(ROOT, f), 'utf8')).data);
    if (!parsed.success) throw new Error(`content/slides/${f} 의 형식이 맞지 않습니다.\n${parsed.error.message}`);
    const slug = parsed.data.post.split('/')[2].normalize('NFC');
    const post = getPosts().find((p) => p.id === slug);
    if (!post) throw new Error(`content/slides/${f} 가 없는 글을 가리킵니다: ${slug}`);
    return { id: f.replace(/\.md$/, ''), post, slides: parsed.data.slides };
  });
  return cache;
}

export const deckOf = (post: Post) => getDecks().find((d) => d.post.id === post.id);

/** 화면에 보이는 글만 블로그의 표시(==밑줄==, `코드`)를 입혀 HTML 로 바꿉니다. */
const PLAIN = new Set(['type', 'by', 'lang', 'memo', 'part', 'see', 'lost']);
export async function inkSlide(slide: Slide): Promise<Slide> {
  const ink = async (value: unknown): Promise<unknown> => {
    if (typeof value === 'string') return renderInline(value);
    if (Array.isArray(value)) return Promise.all(value.map(ink));
    if (value && typeof value === 'object') return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k, v]) => [k, PLAIN.has(k) ? v : await ink(v)])));
    return value;
  };
  if (slide.type !== 'code') return (await ink(slide)) as Slide;
  const { code, ...rest } = slide;
  const { html } = await renderMarkdown('```' + slide.lang + '\n' + code.trimEnd() + '\n```');
  return { ...((await ink(rest)) as typeof slide), code: html };
}

/** 글 옆 카드에 띄울 슬라이드. 발표하며 볼 메모는 싣지 않습니다. */
export const previewSlide = async (slide: Slide): Promise<Slide> => ({ ...(await inkSlide(slide)), memo: '' });
