/**
 * 다른 AI 프로그램이 MCP로 부탁한 일을 6log에서 합니다. 부탁은 desktop/mcp.cjs 와 bridge.cjs 를 거쳐 옵니다.
 * 열려 있는 글은 그 편집기에, 닫힌 글은 저장된 초안에 고칩니다. 탭, 커서, 스크롤은 건드리지 않습니다.
 * 지우거나 발행하는 일은 여기에 넣지 않습니다. 올라간 글도 이 Mac의 고치는 중인 사본만 바꿉니다.
 */
import type { JSONContent } from '@tiptap/core';
import { postDraft } from '../lib/begin';
import { blocksOf, carry, groupsOf, isBlank, picturesOf, swapPictures } from '../lib/blockPlan';
import { baseOf, differs, excerptOf, isSaved } from '../lib/drafts';
import { readMeta, splitPost, writeMeta, type Meta } from '../lib/frontmatter';
import { storeImage } from '../lib/images';
import { docToMarkdown, markdownToDoc, restoreEditorDoc } from '../lib/markdown';
import { isOpen, openPage, type Put } from '../lib/openPages';
import { editPicture, lookAtPictures, type SeenPicture } from '../lib/pictures';
import { fetchPost } from '../lib/publish';
import { PictureOp } from '../lib/retouch';
import { slugify } from '../lib/slug';
import { addSnapshot, getDraft, listDrafts, newId, putDraft, type Draft } from '../lib/store';
import { addPage } from './received';
import { callerName, changedText, Edits, pageText, planEdits } from './outsidePlan';
import { knownPosts } from './useIndex';

export type Call = { id: string; tool: string; args: Record<string, unknown>; client: string };
export type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
type Host = {
  /** 글쓴이가 지금 보고 있는 글. 초안의 id 나 올라간 글의 경로 */
  here(): string | undefined;
  /** 한 일을 화면에 짧게 알립니다. */
  tell(text: string): void;
};
type Info = Pick<Meta, 'title' | 'description' | 'tags'>;
/** 지금 글. id 가 없으면 아직 이 Mac에 받지 않은, 올라간 글입니다. */
type Page = { id?: string; path?: string; meta: Meta; blocks: string[]; keep: string[] };

const say = (text: string): Content[] => [{ type: 'text', text }];
const nameOf = (meta: Info) => meta.title.trim() || '제목 없음';
/* ── 글 찾기 ── */

/** 저장된 사본이 믿을 만한지. 열어 보기만 한 올라간 글의 사본은 예전 것일 수 있어 새로 받습니다. */
const usable = (d: Draft) => isOpen(d.id) || !d.path || !!d.dirty;
/** 닫으면서 지워진 사본의 id 로 물어도 같은 글을 찾게 합니다. */
const pathOf = new Map<string, string>();

async function byDraft(d: Draft): Promise<Page> {
  if (d.path) pathOf.set(d.id, d.path);
  const live = (await openPage(d.id))?.read();
  if (live) return { id: d.id, path: live.draft.path, meta: live.meta, blocks: live.blocks, keep: live.draft.keep ?? [] };
  return { id: d.id, path: d.path, meta: readMeta(d.frontMatter), blocks: blocksOf(docOf(d)), keep: d.keep ?? [] };
}
const docOf = (d: Draft): JSONContent => (d.doc ? restoreEditorDoc(d.doc) : markdownToDoc(d.body));

async function byPath(path: string): Promise<Page> {
  const mine = (await listDrafts()).find((d) => d.path === path && usable(d));
  if (mine) return byDraft(mine);
  const { frontMatter, body } = splitPost((await fetchPost(path)).text);
  return { path, meta: readMeta(frontMatter), blocks: blocksOf(markdownToDoc(body)), keep: [] };
}

async function find(key: string): Promise<Page> {
  await openPage(key);
  const d = await getDraft(key);
  if (d && usable(d)) return byDraft(d);
  const path = d?.path ?? pathOf.get(key);
  if (path) return byPath(path);
  let name = key;
  try { name = decodeURIComponent(key); } catch {}
  name = name.normalize('NFC').replace(/[?#].*$/, '').replace(/^.*\/posts\//, '').replace(/^\/+|\/+$|\.md$/g, '');
  const post = (knownPosts() ?? []).find((p) => p.path.startsWith('content/posts/') && (p.path === key || p.slug.normalize('NFC') === name || p.path.replace(/^content\/posts\/|\.md$/g, '') === name));
  if (post) return byPath(post.path);
  throw new Error('그런 글이 없습니다. list_pages 로 id 를 찾아 주세요.');
}

async function pick(id: unknown, host: Host) {
  const key = typeof id === 'string' && id.trim() ? id.trim() : host.here();
  if (!key) throw new Error('글쓴이가 지금 글을 보고 있지 않습니다. list_pages 로 글을 찾아 id 를 적어 주세요.');
  return find(key);
}

/* ── 읽은 판 ── */

type Seen = { key: string; blocks: string[]; looked: Map<string, SeenPicture> };
const versions = new Map<string, Seen>();
const MOST_VERSIONS = 300;
const keyOf = (page: Page) => page.id ?? page.path!;

function versionOf(page: Page) {
  const key = keyOf(page);
  const same = [...versions].find(([, v]) => v.key === key && v.blocks.length === page.blocks.length && v.blocks.every((md, i) => md === page.blocks[i]));
  if (same) return same[0];
  const id = 'v' + newId().slice(0, 8);
  versions.set(id, { key, blocks: page.blocks, looked: new Map() });
  if (versions.size > MOST_VERSIONS) versions.delete(versions.keys().next().value!);
  return id;
}
function seenAt(version: unknown): Seen {
  const found = typeof version === 'string' ? versions.get(version) : undefined;
  if (!found) throw new Error('모르는 version 입니다. 6log가 다시 켜졌을 수 있습니다. read_page 로 글을 다시 읽어 주세요.');
  return found;
}

/* ── 고치기 ── */

/** 한 번에 하나씩. 글마다 마지막으로 한 일부터 되돌릴 수 있습니다. */
type Done = { put?: Put; info?: { was: Partial<Info>; now: Partial<Info> } };
const history = new Map<string, Done[]>();
const remember = (id: string, done: Done) => history.set(id, [...(history.get(id) ?? []), done].slice(-50));

/** 잇달아 고칠 때마다 지난 판을 남기면 목록이 넘치므로, 한동안 손대지 않던 글을 고치기 시작할 때만 남깁니다. */
const lastEdit = new Map<string, number>();
function labelFor(id: string, who: string) {
  const fresh = Date.now() - (lastEdit.get(id) ?? 0) > 10 * 60_000;
  lastEdit.set(id, Date.now());
  return fresh ? `${who === '다른 AI' ? 'AI' : who}가 고치기 전` : undefined;
}

async function save(d: Draft, patch: Pick<Draft, 'frontMatter' | 'body' | 'doc' | 'title' | 'slug'>, label?: string) {
  if (label) await addSnapshot({ draftId: d.id, at: Date.now(), label, frontMatter: d.frontMatter, body: d.body });
  await putDraft({ ...d, ...patch, updatedAt: Date.now(), dirty: d.path ? !d.published || differs(baseOf(d.published), patch.body, patch.frontMatter) : undefined });
}
const saved = async (id: string) => {
  const d = await getDraft(id);
  if (!d) throw new Error('그 사이에 글쓴이가 이 글을 지웠습니다.');
  return d;
};

async function putBlocks(id: string, before: string[], after: string[], label?: string): Promise<Put> {
  const live = await openPage(id);
  if (live) return live.put(before, after, label);
  const d = await saved(id);
  const groups = groupsOf(docOf(d));
  const was = groups.map((g) => g.md);
  const { changes, missed } = carry(before, after, was);
  if (!changes.length) return { done: 0, missed, was, now: was };
  const nodes = groups.map((g) => g.nodes);
  for (const c of [...changes].reverse()) nodes.splice(c.from, c.to - c.from, ...c.blocks.map((md) => (isBlank(md) ? [{ type: 'paragraph' }] : markdownToDoc(md).content ?? [])));
  const doc = { type: 'doc', content: nodes.flat().length ? nodes.flat() : [{ type: 'paragraph' }] };
  await save(d, { frontMatter: d.frontMatter, title: d.title, slug: d.slug, body: docToMarkdown(doc), doc }, label);
  const now = blocksOf(doc);
  // 저장하는 틈에 글쓴이가 이 글을 열었으면, 옛 글을 읽은 편집기에도 넣습니다.
  await (await openPage(id))?.put(was, now);
  return { done: changes.length, missed, was, now };
}

async function putInfo(id: string, patch: Partial<Info>, label?: string) {
  const live = await openPage(id);
  if (live) return live.info(patch, label);
  const d = await saved(id);
  const frontMatter = writeMeta({ ...readMeta(d.frontMatter), ...patch }, d.frontMatter);
  const auto = (title: string) => (title.trim() ? (d.slugPrefix ?? '') + slugify(title) : '');
  // 주소를 직접 정한 글과 이미 올라간 글의 주소는 제목을 바꿔도 그대로입니다.
  const slug = patch.title !== undefined && !d.path && (!d.slug || d.slug === auto(d.title)) ? auto(patch.title) : d.slug;
  await save(d, { frontMatter, title: patch.title ?? d.title, slug, body: d.body, doc: d.doc }, label);
}

/** 고치기 전에, 올라간 글이면 이 Mac에 고칠 사본을 받아 둡니다. */
async function mine(key: string) {
  const page = await find(key);
  if (page.id) return page as Page & { id: string };
  const d = await postDraft(page.path!);
  pathOf.set(d.id, d.path!);
  for (const v of versions.values()) if (v.key === page.path) v.key = d.id;
  return (await byDraft(d)) as Page & { id: string };
}

/** 고친 결과를 새 version 과 함께 돌려줍니다. */
async function report(id: string, r: Put, did: string) {
  const page = await byDraft(await saved(id));
  return say([
    r.done ? `${did} 6log에 바로 반영했고 저장했습니다.` : '고치지 못했습니다.',
    ...(r.missed ? [`그 사이에 글쓴이가 고친 ${r.missed}곳은 건드리지 않았습니다. 필요하면 read_page 로 다시 읽고 이어서 합니다.`] : []),
    ...(page.path ? ['블로그에는 아직 예전 글이 있습니다. 글쓴이가 6log에서 발행하면 바뀝니다.'] : []),
    `version: ${versionOf(page)}`,
    ...(r.done ? ['', changedText(r.was, r.now) || '(지우거나 옮기기만 했습니다.)'] : []),
  ].join('\n'));
}

/* ── 도구 ── */

const day = (at: number | string) => new Date(at).toLocaleDateString('sv-SE');
const base64 = (bytes: Uint8Array) => {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
};
const wrongShape = (what: string) => new Error(`${what}의 모양이 맞지 않습니다. 도구 설명을 다시 봐 주세요.`);

function picture(seen: Seen, id: unknown) {
  const found = picturesOf(seen.blocks).find((p) => p.id === id);
  if (!found) throw new Error(`그림 ${String(id)} 이 없습니다. read_page 의 '그림' 줄을 봐 주세요.`);
  return found;
}
async function look(seen: Seen, id: unknown) {
  const p = picture(seen, id);
  const { seen: [one], files: [file] } = await lookAtPictures([p]);
  if (!one || !file) throw new Error('그림을 불러오지 못했습니다. 이 Mac에 없거나 인터넷에서 받지 못했습니다.');
  seen.looked.set(p.id, one);
  const mille = (v: number) => Math.round(v * 1000);
  const words = one.lines?.map((l) => `[${l.box.map(mille).join(', ')}] ${l.words.map((w) => w.text).join(' ')}`);
  return [
    { type: 'image', data: base64(file.bytes), mimeType: file.type },
    { type: 'text', text: `${p.id}, ${p.block}번 블록, ${one.width}x${one.height}\n${words?.length ? `그림 속 글자와 자리:\n${words.join('\n')}` : words ? '그림 속 글자 없음' : '그림 속 글자를 읽지 못했습니다. 눈으로 본 자리를 box 로 적어 주세요.'}` },
  ] satisfies Content[];
}

const tools: Record<string, (args: Record<string, unknown>, host: Host, who: string) => Promise<Content[]>> = {
  async list_pages({ query, limit }, host) {
    const want = typeof query === 'string' ? query.normalize('NFC').toLowerCase().trim() : '';
    const has = (text: string) => !want || text.normalize('NFC').toLowerCase().includes(want);
    const here = host.here();
    const now = (key: string, path?: string) => (here && (here === key || here === path) ? ', 지금 보고 있음' : '');
    const drafts = (await listDrafts()).filter((d) => (d.path ? d.dirty : isSaved(d) || isOpen(d.id)));
    const editing = new Set(drafts.map((d) => d.path));
    const rows = [
      ...drafts.filter((d) => has(`${d.title}\n${d.body}`)).map((d) => ({ at: d.updatedAt, text: `- ${d.title.trim() || '제목 없음'} (id: ${d.id}, ${d.path ? '올라간 글을 고치는 중' : '내 페이지'}, ${day(d.updatedAt)}${now(d.id, d.path)}) ${excerptOf(d).slice(0, 80)}` })),
      ...(knownPosts() ?? []).filter((p) => p.path.startsWith('content/posts/') && !editing.has(p.path) && has(`${p.title}\n${p.slug}\n${p.series ?? ''}`)).map((p) => ({ at: Date.parse(p.date) || 0, text: `- ${p.title} (id: ${p.path}, 블로그 글${p.date ? `, ${day(p.date)}` : ''}${now(p.path)})` })),
    ].sort((a, b) => b.at - a.at);
    if (!rows.length) return say(want ? '찾는 말이 든 글이 없습니다. 올라간 글은 제목에서만 찾습니다.' : '아직 글이 없습니다.');
    const most = Number.isInteger(limit) ? Math.min(100, Math.max(1, limit as number)) : 30;
    return say(rows.slice(0, most).map((r) => r.text).join('\n') + (rows.length > most ? `\n(모두 ${rows.length}개 가운데 ${most}개)` : ''));
  },

  async read_page({ id, from }, host) {
    const page = await pick(id, host);
    const state = !page.path ? '아직 올리지 않은 내 페이지' : page.id ? '올라간 글을 고치는 중인 사본' : '블로그에 올라간 글';
    return say(pageText({ id: keyOf(page), state, meta: page.meta, blocks: page.blocks, version: versionOf(page) }, Number.isInteger(from) ? from as number : 1));
  },

  async edit_page({ version, edits, kept }, host, who) {
    const seen = seenAt(version);
    const list = Edits.safeParse(edits);
    if (!list.success) throw wrongShape('edits');
    const page = await find(seen.key);
    const after = planEdits(seen.blocks, list.data, kept === true ? [] : page.keep);
    if (after.length === seen.blocks.length && after.every((md, i) => md === seen.blocks[i])) return say(`바뀐 것이 없습니다.\nversion: ${version}`);
    const { id, meta } = await mine(seen.key);
    const r = await putBlocks(id, seen.blocks, after, labelFor(id, who));
    if (r.done) {
      remember(id, { put: r });
      host.tell(`${subject(who)} '${nameOf(meta)}' 글에서 ${r.done}곳을 고쳤어요.`);
    }
    return report(id, r, `'${nameOf(meta)}' 글에서 ${r.done}곳을 고쳤습니다.`);
  },

  async edit_info({ id, title, description, tags }, host, who) {
    const patch: Partial<Info> = {};
    const line = (v: unknown) => String(v).replace(/\s+/g, ' ').trim();
    if (title !== undefined) patch.title = line(title);
    if (description !== undefined) patch.description = line(description);
    if (tags !== undefined) {
      if (!Array.isArray(tags)) throw wrongShape('tags');
      patch.tags = [...new Set(tags.map((t) => line(t).replace(/^#/, '')).filter(Boolean))];
    }
    const names = Object.keys(patch) as (keyof Info)[];
    if (!names.length) throw new Error('title, description, tags 가운데 바꿀 것을 적어 주세요.');
    if (patch.title === '') throw new Error('제목은 비울 수 없습니다.');
    const page = await mine(keyOf(await pick(id, host)));
    const was = Object.fromEntries(names.map((k) => [k, page.meta[k]])) as Partial<Info>;
    await putInfo(page.id, patch, labelFor(page.id, who));
    remember(page.id, { info: { was, now: patch } });
    const what = names.map((k) => ({ title: '제목', description: '설명', tags: '태그' })[k]).join(', ');
    host.tell(`${subject(who)} '${nameOf(page.meta)}' 글의 ${what}${what === '제목' || what.endsWith('설명') ? '을' : '를'} 고쳤어요.`);
    return say(`'${nameOf(page.meta)}' 글의 ${what} 고치기를 마쳤습니다.${page.path ? ' 블로그에는 글쓴이가 6log에서 발행하면 반영됩니다.' : ''}`);
  },

  async undo_edit({ id }, host, who) {
    const page = await pick(id, host);
    const steps = page.id ? history.get(page.id) : undefined;
    const last = steps?.at(-1);
    if (!page.id || !last) throw new Error('이 글에는 되돌릴 일이 없습니다. 더 앞의 글은 글쓴이가 6log의 지난 판에서 되돌릴 수 있습니다.');
    steps!.pop();
    if (last.info) {
      // 그 뒤에 글쓴이가 다시 고친 칸은 그대로 둡니다.
      const { was, now } = last.info;
      const back = Object.fromEntries(Object.entries(was).filter(([k]) => JSON.stringify(page.meta[k as keyof Info]) === JSON.stringify(now[k as keyof Info]))) as Partial<Info>;
      if (!Object.keys(back).length) return say('그 뒤에 글쓴이가 다시 고쳐서 되돌리지 않았습니다.');
      await putInfo(page.id, back);
      host.tell(`${subject(who)} 고친 글 정보를 되돌렸어요.`);
      return say('글 정보를 고치기 전으로 되돌렸습니다.');
    }
    const r = await putBlocks(page.id, last.put!.now, last.put!.was);
    if (r.done) host.tell(`${subject(who)} '${nameOf(page.meta)}' 글에서 고친 ${r.done}곳을 되돌렸어요.`);
    return report(page.id, r, `${r.done}곳을 고치기 전으로 되돌렸습니다.`);
  },

  async add_page({ title, body }, host, who) {
    const id = newId();
    const name = String(title).replace(/\s+/g, ' ').trim();
    await addPage(id, name, String(body));
    host.tell(`${subject(who)} '${name}' 초안을 내 페이지에 넣었어요.`);
    const page = await byDraft(await saved(id));
    return say(`'${name}' 초안을 6log의 내 페이지에 만들었습니다. 이어서 고칠 수 있습니다.\nid: ${id}\nversion: ${versionOf(page)}\n\n${changedText([], page.blocks).slice(0, 3000)}`);
  },

  view_picture: async ({ version, picture: id }) => look(seenAt(version), id),

  async edit_picture({ version, picture: which, jobs }, host, who) {
    const seen = seenAt(version);
    const p = picture(seen, which);
    const ops = Array.isArray(jobs) ? jobs.map((x) => PictureOp.safeParse(x).data) : [];
    if (!ops.length || ops.some((x) => !x)) throw wrongShape('jobs');
    const { id, meta } = await mine(seen.key);
    const done = await editPicture(p, ops as PictureOp[], id, seen.looked.get(p.id));
    const r = await putBlocks(id, seen.blocks, swapPictures(seen.blocks, [done]), labelFor(id, who));
    const out = await report(id, r, '고친 그림으로 바꿔 넣었습니다.');
    if (!r.done) return out;
    remember(id, { put: r });
    host.tell(`${subject(who)} '${nameOf(meta)}' 글의 그림을 고쳤어요.`);
    const notes = [
      ...(done.missed.length ? [`자리를 찾지 못한 것: ${done.missed.join(', ')}`] : []),
      ...(done.left.length ? [`가린 뒤에도 읽히는 글자: ${done.left.join(', ')}. 한 번 더 가려 주세요.`] : []),
      ...(done.rough ? ['글자 인식 없이 눈으로 짚은 자리로 고쳤습니다. 아래 그림에서 제대로 됐는지 봐 주세요.'] : []),
    ];
    // 고친 그림을 바로 보여 주어, 빠진 곳이 없는지 확인하게 합니다.
    const page = await byDraft(await saved(id));
    const fresh = { key: id, blocks: page.blocks, looked: new Map() };
    const now = picturesOf(page.blocks).find((x) => x.src === done.to);
    return [...out, ...(notes.length ? say(notes.join('\n')) : []), ...(now ? await look(fresh, now.id) : [])];
  },

  async add_picture({ version, after, alt, name, type, data }, host, who) {
    const seen = seenAt(version);
    if (!Number.isInteger(after) || (after as number) < 0 || (after as number) > seen.blocks.length) throw new Error(`after 는 0부터 ${seen.blocks.length}까지입니다.`);
    const { id, meta } = await mine(seen.key);
    const file = new File([Uint8Array.from(atob(String(data)), (c) => c.charCodeAt(0))], String(name), { type: String(type) });
    const { src } = await storeImage(file, id).catch(() => { throw new Error('그림을 읽지 못했습니다. 다른 형식으로 해 주세요.'); });
    const md = docToMarkdown({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'image', attrs: { src, alt: String(alt ?? '').replace(/\s+/g, ' ').trim() } }] }] }).trim();
    const r = await putBlocks(id, seen.blocks, [...seen.blocks.slice(0, after as number), md, ...seen.blocks.slice(after as number)], labelFor(id, who));
    if (r.done) {
      remember(id, { put: r });
      host.tell(`${subject(who)} '${nameOf(meta)}' 글에 그림을 넣었어요.`);
    }
    return report(id, r, '그림을 넣었습니다.');
  },
};

const subject = (who: string) => `${who}${who === 'Grok' ? '이' : '가'}`;

let line: Promise<unknown> = Promise.resolve();
/** 여러 부탁이 한꺼번에 와도 하나씩 합니다. 읽고 쓰는 사이에 다른 부탁이 끼어들면 글이 섞입니다. */
export function answerCall(call: Call, host: Host): Promise<Content[]> {
  const run = tools[Object.hasOwn(tools, call.tool) ? call.tool : ''];
  if (!run) return Promise.reject(new Error('6log가 모르는 도구입니다. 6log를 업데이트해 주세요.'));
  const job = line.then(() => run(call.args, host, callerName(call.client)));
  line = job.catch(() => {});
  return job;
}
