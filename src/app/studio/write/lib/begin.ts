/** 새 글, 올라간 글, 저장소 초안, 붙여 넣은 노트로 이 기기의 초안을 만듭니다. 웹의 글쓰기 화면과 Mac 앱이 함께 씁니다. */
import { CATEGORIES, type Category } from '@/lib/schema';
import { deleteDraft, listDrafts, newId, putDraft, type Draft } from './store';
import { readMeta, reviewPreset, splitPost, writeMeta } from './frontmatter';
import { fetchPost } from './publish';
import { markdownToDoc } from './markdown';
import { seriesOf } from './place';
import { slugify } from './slug';
import { templateFor } from './templates';

/** 시리즈의 다음 회차. page.tsx 가 빌드할 때 계산합니다. */
export type SeriesNext = { seriesOrder: number; slugPrefix?: string; motif?: string; color?: string };

/**
 * 새 글. 블로그의 어느 화면에서 '새 글' 을 눌렀는지에 따라 머리말을 미리 채웁니다.
 * 예: 서재의 이펙티브 타입스크립트에서 누르면 category: study, series: typescript, 다음 회차 번호까지.
 */
export function blank(p?: URLSearchParams, next: Record<string, SeriesNext> = {}): Draft {
  const now = Date.now();
  // 주소창에서 온 값이라 머리말을 깨지 않도록 글자, 숫자, -, _ 만 남깁니다.
  const clean = (v: string | null | undefined) => v?.replace(/[^\p{L}\p{N}_-]/gu, '') || undefined;
  const cat = p?.get('category') ?? '';
  const category = (CATEGORIES as readonly string[]).includes(cat) ? (cat as Category) : 'journal';
  const series = clean(p?.get('series'));
  // 회차를 안 적은 링크(채팅 AI 가 준 링크 등)는 시리즈의 다음 회차로 채웁니다.
  const auto = series && !(Number(p?.get('seriesOrder')) > 0) ? next[series] : undefined;
  const order = auto ? auto.seriesOrder : Number(p?.get('seriesOrder'));
  const extra = series ? [`series: ${series}`, Number.isFinite(order) && order > 0 && `seriesOrder: ${order}`].filter(Boolean).join('\n') : '';
  const unplaced = !(CATEGORIES as readonly string[]).includes(cat) && !series;
  const review = reviewPreset(category, p?.get('reviewKind'));
  return {
    id: newId(),
    // 분류도 시리즈도 없이 연 빈 페이지는 다 쓴 뒤에 '어디에 올릴까' 로 자리를 정합니다.
    unplaced: unplaced || undefined,
    slug: '',
    slugPrefix: clean(p?.get('slugPrefix')) ?? auto?.slugPrefix,
    frontMatter: writeMeta({
      title: '', description: '', category, tags: [], extra,
      review,
      motif: clean(p?.get('motif')) ?? auto?.motif,
      color: clean(p?.get('color')) ?? auto?.color,
    }),
    body: '',
    // 종류를 고른 글은 그 종류의 기본 틀에서 시작합니다. 채우지 않은 칸은 글에 남지 않습니다.
    doc: unplaced ? undefined : templateFor({ category, review }),
    title: '',
    createdAt: now,
    updatedAt: now,
  };
}

/** 새 글을 저장하고 돌려줍니다. page 는 채팅이 써 준 글입니다. */
export async function newDraft(next: Record<string, SeriesNext>, preset?: URLSearchParams, page?: { title: string; body: string }) {
  const d = blank(preset, next);
  if (page) Object.assign(d, { title: page.title, body: page.body, doc: markdownToDoc(page.body), frontMatter: writeMeta({ ...readMeta(d.frontMatter), title: page.title }, d.frontMatter) });
  await putDraft(d);
  return d;
}

/** 올라간 글을 새로 받아 초안으로 둡니다. 받아서 저장한 다음에만 그 글의 이전 사본을 지웁니다. */
export async function postDraft(path: string) {
  const { text, sha } = await fetchPost(path);
  const { frontMatter, body } = splitPost(text);
  const now = Date.now();
  const d: Draft = {
    id: newId(),
    path,
    sha,
    slug: path.split('/').pop()!.replace(/\.md$/, ''),
    frontMatter,
    body,
    doc: markdownToDoc(body),
    title: readMeta(frontMatter).title,
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
    published: { frontMatter, body },
  };
  const old = (await listDrafts()).filter((x) => x.path === path);
  await putDraft(d);
  for (const x of old) await deleteDraft(x.id);
  return d;
}

/** AI 가 정리한 노트(머리말과 본문)로 이 기기에 새 초안을 만듭니다. */
export async function noteDraft(note: { frontMatter: string; body: string }, next: Record<string, SeriesNext>, repo?: { path: string; slug: string; sha: string }) {
  const now = Date.now();
  // 채팅 AI 가 준 노트는 회차를 모릅니다. 시리즈만 있고 회차가 없으면 다음 회차와 파일 이름 앞머리를 붙입니다.
  let frontMatter = note.frontMatter;
  let prefix = '';
  const { series } = seriesOf(frontMatter);
  const coming = series && !/^seriesOrder:/m.test(frontMatter) ? next[series] : undefined;
  if (coming) {
    frontMatter = frontMatter.replace(/^(series:.*)$/m, `$1\nseriesOrder: ${coming.seriesOrder}`);
    prefix = coming.slugPrefix ?? '';
  }
  const meta = readMeta(frontMatter);
  const d: Draft = {
    id: newId(),
    repoDraft: repo?.path,
    repoSha: repo?.sha,
    slug: repo?.slug || (meta.title.trim() ? prefix + slugify(meta.title) : ''),
    slugPrefix: prefix || undefined,
    frontMatter,
    body: note.body,
    doc: markdownToDoc(note.body),
    title: meta.title,
    createdAt: now,
    updatedAt: now,
  };
  await putDraft(d);
  return d;
}

/** content/drafts 의 초안을 저장소에서 새로 읽어 이 기기의 초안으로 둡니다. 이미 연 적이 있으면 그것을 씁니다. */
export async function repoDraftOf(path: string, next: Record<string, SeriesNext>) {
  const mine = (await listDrafts()).find((d) => d.repoDraft === path);
  if (mine) return mine;
  const { text, sha } = await fetchPost(path);
  return noteDraft(splitPost(text), next, { path, slug: path.split('/').pop()!.replace(/\.md$/, '').normalize('NFC'), sha });
}
