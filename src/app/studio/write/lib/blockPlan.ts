/**
 * AI가 블록에 하겠다고 한 일(바꾸기, 넣기, 옮기기, 지우기)을 글에 옮기는 계산. 화면 없이 마크다운 조각만 다룹니다.
 * 부탁할 때의 블록 목록과 일을 마친 목록을 견주어, 그 사이에 글쓴이가 고친 글은 그대로 두고 바뀐 블록만 갈아 끼웁니다.
 * 되돌리기도 두 목록을 바꿔 넣은 같은 계산입니다.
 */
import type { JSONContent } from '@tiptap/core';
import { photoComment } from '@/lib/photoLayout';
import { docToMarkdown, markdownToDoc } from './markdown';

export type Group = { nodes: JSONContent[]; md: string };
const one = (nodes: JSONContent[]) => docToMarkdown({ type: 'doc', content: nodes }).trim();

/** 글을 블록으로 나눕니다. 문단 아래로 들여 쓴 하위 블록은 그 문단과 한 블록입니다. */
export function groupsOf(doc: JSONContent): Group[] {
  const groups: JSONContent[][] = [];
  for (const node of doc.content ?? []) {
    if (node.type === 'indent' && groups.length) groups.at(-1)!.push(node);
    else groups.push([node]);
  }
  return groups.map((nodes) => ({ nodes, md: one(nodes) }));
}
export const blocksOf = (doc: JSONContent) => groupsOf(doc).map((g) => g.md);

const BLANK = /^(<br\s*\/?>)?$/;
export const isBlank = (md: string) => BLANK.test(md);

/** 사진의 크기와 설명은 주석 안에 접어 저장합니다. AI에게는 읽을 수 있게 펴서 보여 주고, 받은 글은 다시 접습니다. */
export const readable = (md: string) => md.replace(/<!--photo:([\w.%~]+)-->/g, (all, code) => {
  try {
    return `<!--photo:${decodeURIComponent(code)}-->`;
  } catch {
    return all;
  }
});
export const stored = (md: string) => md.replace(/<!--photo:(\{.*?\})-->/g, (_, json) => {
  try {
    return photoComment(JSON.parse(json));
  } catch {
    return '';
  }
});

export type BlockOp =
  | { do: 'replace'; from: number; to: number; markdown: string }
  | { do: 'insert'; after: number; markdown: string }
  | { do: 'move'; from: number; to: number; after: number }
  | { do: 'delete'; from: number; to: number };

/** 번호는 1부터. 하나라도 없는 블록을 가리키거나 앞의 일과 겹치면 null */
function step(asked: string[], ops: BlockOp[]) {
  const out = asked.map((md) => [md]);
  const after: string[][] = Array.from({ length: asked.length + 1 }, () => []);
  const taken = new Set<number>();
  for (const op of ops) {
    if (op.do !== 'insert') {
      if (!(op.from >= 1 && op.to >= op.from && op.to <= asked.length)) return null;
      for (let i = op.from; i <= op.to; i++) {
        if (taken.has(i)) return null;
        taken.add(i);
      }
    }
    if ('after' in op && !(op.after >= 0 && op.after <= asked.length)) return null;
    if (op.do === 'move' && op.after >= op.from && op.after <= op.to) return null;
    const fresh = 'markdown' in op ? blocksOf(markdownToDoc(stored(op.markdown))).filter((md) => !isBlank(md)) : [];
    if ('markdown' in op && !fresh.length) return null;
    if (op.do !== 'insert') for (let i = op.from; i <= op.to; i++) out[i - 1] = [];
    if (op.do === 'replace') out[op.from - 1] = fresh;
    if (op.do === 'insert') after[op.after].push(...fresh);
    if (op.do === 'move') after[op.after].push(...asked.slice(op.from - 1, op.to));
  }
  const next = [...after[0], ...out.flatMap((mds, i) => [...mds, ...after[i + 1]])];
  // 빈 페이지에 처음 넣는 글이면 앞뒤의 빈 줄을 남기지 않습니다.
  return asked.every(isBlank) && next.some((md) => !isBlank(md)) ? next.filter((md) => !isBlank(md)) : next;
}

/** 글에 없던 그림 주소를 지어냈거나, 지키기로 한 문장을 건드린 일은 뺍니다. */
export function planBlocks(asked: string[], ops: BlockOp[], keep: string[] = []) {
  const all = asked.join('\n\n');
  const kept = keep.map((k) => k.trim()).filter((k) => k && all.includes(k));
  const good: BlockOp[] = [];
  let next = asked;
  for (const op of ops) {
    if ('markdown' in op && [...op.markdown.matchAll(/draft-image:\w+/g)].some(([src]) => !all.includes(src))) continue;
    const tried = step(asked, [...good, op]);
    if (!tried || kept.some((k) => !tried.join('\n\n').includes(k))) continue;
    good.push(op);
    next = tried;
  }
  return { blocks: next, done: good, dropped: ops.length - good.length };
}

/** 두 목록에서 그대로인 블록끼리 짝지은 자리 (가장 긴 공통 부분) */
function pairs(a: string[], b: string[]): [number, number][] {
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const n = a.length - head - tail;
  const m = b.length - head - tail;
  const len = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i][j] = a[head + i] === b[head + j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  const out: [number, number][] = [];
  for (let i = 0; i < head; i++) out.push([i, i]);
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[head + i] === b[head + j]) out.push([head + i++, head + j++]);
    else if (len[i + 1][j] >= len[i][j + 1]) i++;
    else j++;
  }
  for (let i = tail; i > 0; i--) out.push([a.length - i, b.length - i]);
  return out;
}

/** 지금 글의 [from, to) 번째 블록을 blocks 로 바꿉니다. 0부터 셉니다. */
export type Change = { from: number; to: number; blocks: string[] };

/** before 를 after 로 바꾼 일을 now 에 옮깁니다. 그 사이에 고친 블록에 걸린 일은 하지 않고 missed 로 셉니다. */
export function carry(before: string[], after: string[], now: string[]): { changes: Change[]; missed: number } {
  const here = new Map(pairs(before, now));
  const same = [...pairs(before, after), [before.length, after.length] as [number, number]];
  const changes: Change[] = [];
  let missed = 0;
  let [i, j] = [0, 0];
  for (const [x, y] of same) {
    // 블록 수가 그대로면 하나씩 나눠서, 고친 블록 하나 때문에 옆의 일까지 멈추지 않게 합니다.
    const parts = x - i === y - j ? Array.from({ length: x - i }, (_, k) => [i + k, i + k + 1, j + k, j + k + 1]) : [[i, x, j, y]];
    for (const [a, b, c, d] of parts) {
      if (a === b && c === d) continue;
      const at = Array.from({ length: b - a }, (_, k) => here.get(a + k));
      if (at.some((v, k) => v === undefined || v !== at[0]! + k)) {
        missed++;
        continue;
      }
      let from = at[0];
      if (from === undefined) {
        // 넣기만 하는 일은 바로 앞 블록 뒤에, 그것이 바뀌었으면 바로 뒤 블록 앞에 둡니다.
        const left = here.get(a - 1);
        const right = here.get(a);
        from = left !== undefined ? left + 1 : right ?? (a === 0 ? 0 : a >= before.length ? now.length : undefined);
        if (from === undefined) {
          missed++;
          continue;
        }
      }
      changes.push({ from, to: from + (b - a), blocks: after.slice(c, d) });
    }
    [i, j] = [x + 1, y + 1];
  }
  return { changes, missed };
}

/* ── 그림 ── */

export type Shown = { id: string; src: string; alt: string; /** 1부터 세는 블록 번호 */ block: number };

const walk = (nodes: JSONContent[] | undefined, see: (n: JSONContent) => void) => nodes?.forEach((n) => (see(n), walk(n.content, see)));
const HTML_SRC = /(<img\b[^>]*?\ssrc=)(["'])(.*?)\2/gi;

/** 글에 든 그림들. 같은 그림을 두 번 썼으면 하나로 봅니다. */
export function picturesOf(blocks: string[]): Shown[] {
  const out: Shown[] = [];
  blocks.forEach((md, i) => {
    if (!/!\[|<img/i.test(md)) return;
    walk(markdownToDoc(md).content, (n) => {
      const found = n.type === 'image' ? [[n.attrs?.src, n.attrs?.alt]] : [...String(n.attrs?.html ?? '').matchAll(HTML_SRC)].map((m) => [m[3], '']);
      for (const [src, alt] of found) if (src && !out.some((p) => p.src === src)) out.push({ id: `g${out.length + 1}`, src: String(src), alt: String(alt ?? ''), block: i + 1 });
    });
  });
  return out;
}

const ABOUT_PICTURE = /그림|사진|이미지|스크린\s?샷|스샷|캡[처쳐]|가려|가리|모자이크|블러|민감/;
/** 부탁을 보니 처음부터 함께 보내야 하는 그림. 고른 곳에 그림이 있으면 그 그림만 봅니다. 여기서 놓쳐도 AI가 보여 달라고 할 수 있습니다. */
export function wantedPictures(pictures: Shown[], ask: string, picked = '', most = 8) {
  const here = pictures.filter((p) => picked.includes(p.src));
  const list = here.length ? here : ABOUT_PICTURE.test(ask) ? pictures : [];
  return list.length <= most ? list.map((p) => p.id) : [];
}

/** 그림을 새 그림으로 바꿔 끼웁니다. 잘라 냈으면(reshaped) 예전 크기에 맞춘 자르기 값은 버립니다. */
export function swapPictures(blocks: string[], swaps: { from: string; to: string; reshaped: boolean }[]) {
  return blocks.map((md) => {
    if (!swaps.some((s) => md.includes(s.from))) return md;
    const doc = markdownToDoc(md);
    walk(doc.content, (n) => {
      if (n.type === 'image') {
        const s = swaps.find((x) => x.from === n.attrs?.src);
        if (!s) return;
        const { crop, ratio, ...photo } = n.attrs!.photo ?? {};
        n.attrs = { ...n.attrs, src: s.to, originalHtml: null, photo: s.reshaped ? photo : n.attrs!.photo };
      } else if (typeof n.attrs?.html === 'string') {
        n.attrs = { ...n.attrs, html: n.attrs.html.replace(HTML_SRC, (all: string, head: string, q: string, src: string) => {
          const s = swaps.find((x) => x.from === src);
          return s ? head + q + s.to + q : all;
        }) };
      }
    });
    return one(doc.content ?? []);
  });
}
