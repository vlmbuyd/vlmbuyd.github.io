/** 채팅에서 고른 블록을 읽고, AI가 한 일을 글에 넣고 되돌립니다. 계산은 lib/blockPlan.ts 에 있습니다. */
import type { Editor } from '@tiptap/react';
import { closeHistory } from '@tiptap/pm/history';
import type { Node as PMNode } from '@tiptap/pm/model';
import { NodeSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { carry, groupsOf, isBlank } from '../lib/blockPlan';
import { calm } from '../lib/leave';
import { docToMarkdown, markdownToDoc } from '../lib/markdown';
import { isPicked } from './blockSelection';
import { nodesOf } from './blocks';
import { topUnits } from './nest';

/** 고른 글. 블록이나 그림을 골랐으면 그 블록의 마크다운이고, 글자를 골랐으면 그 글자입니다. */
export function pickedText(state: EditorState): string {
  const { selection: sel, doc } = state;
  if (sel.empty) return '';
  if (sel instanceof NodeSelection && sel.node.isInline) return sel.node.type.name === 'image' ? docToMarkdown({ type: 'doc', content: [{ type: 'paragraph', content: [sel.node.toJSON()] }] }).trim() : '';
  if (isPicked(state)) return docToMarkdown({ type: 'doc', content: nodesOf(doc, topUnits(state)).map((n) => n.toJSON()) }).trim();
  return doc.textBetween(sel.from, sel.to, '\n', (n) => (n.type.name === 'image' ? `![${n.attrs.alt ?? ''}](${n.attrs.src})` : '')).trim();
}

/** 블록마다 글에서 시작하고 끝나는 자리 */
function spans(doc: PMNode) {
  const out: { from: number; to: number }[] = [];
  doc.forEach((node, pos) => {
    if (node.type.name === 'indent' && out.length) out.at(-1)!.to = pos + node.nodeSize;
    else out.push({ from: pos, to: pos + node.nodeSize });
  });
  return out;
}

/** 고른 글이 몇 번째 블록에 있는지 (1부터). 붙여 둔 뒤에 커서를 옮겼으면 글자로 찾습니다. */
export function pickedBlocks(state: EditorState, text: string, blocks: string[]): [number, number] | undefined {
  if (!text) return;
  if (pickedText(state) === text) {
    const { from, to } = state.selection;
    const inside = spans(state.doc).flatMap((x, i) => (x.from < to && from < x.to ? [i + 1] : []));
    if (inside.length) return [inside[0], inside.at(-1)!];
  }
  const found = blocks.flatMap((md, i) => (md.includes(text) ? [i + 1] : []));
  return found.length === 1 ? [found[0], found[0]] : undefined;
}

/** 한 블록만 바뀌었으면 달라진 글자만 갈아 끼웁니다. 그 블록에 커서가 있어도 제자리에 남습니다. */
function swap(tr: Transaction, from: number, old: PMNode, next: PMNode) {
  const start = old.content.findDiffStart(next.content);
  if (start === null) return;
  let { a, b } = old.content.findDiffEnd(next.content)!;
  const over = start - Math.min(a, b);
  if (over > 0) [a, b] = [a + over, b + over];
  tr.replace(from + 1 + start, from + 1 + a, next.slice(start, b));
}

/**
 * before 를 after 로 바꾼 일을 지금 글에 넣습니다. ⌘Z 한 번으로 되돌아갑니다. missed 는 그 사이에 글이 바뀌어 넣지 못한 곳의 수
 * quiet 이면 바뀐 곳으로 데려가지 않습니다. 글쓴이가 다른 곳을 읽거나 쓰고 있을 때 씁니다.
 */
export function putWork(editor: Editor, before: string[], after: string[], quiet = false) {
  const { state, view } = editor;
  const was = groupsOf(state.doc.toJSON()).map((g) => g.md);
  const { changes, missed } = carry(before, after, was);
  if (!changes.length) return { done: 0, missed, was, now: was };
  const at = spans(state.doc);
  const tr = state.tr;
  for (const c of [...changes].reverse()) {
    const nodes = c.blocks.flatMap((md) => (isBlank(md) ? [{ type: 'paragraph' }] : markdownToDoc(md).content ?? [])).map((j) => {
      const node = state.schema.nodeFromJSON(j);
      node.check();
      return node;
    });
    const from = at[c.from]?.from ?? state.doc.content.size;
    const to = c.to > c.from ? at[c.to - 1].to : from;
    const old = to > from ? state.doc.nodeAt(from) : null;
    if (quiet && nodes.length === 1 && old && old.nodeSize === to - from && old.isTextblock && old.sameMarkup(nodes[0])) {
      swap(tr, from, old, nodes[0]);
      continue;
    }
    if (!nodes.length && from === 0 && to === tr.doc.content.size) nodes.push(state.schema.nodes.paragraph.create());
    if (nodes.length) tr.replaceWith(from, to, nodes);
    else tr.delete(from, to);
  }
  view.dispatch(closeHistory(tr));
  view.dispatch(closeHistory(view.state.tr));

  // 바뀐 곳으로 데려가고 잠깐 옅게 칠해, 어디가 달라졌는지 알아보게 합니다.
  const now = groupsOf(view.state.doc.toJSON()).map((g) => g.md);
  const places = spans(view.state.doc);
  const fresh = new Set(changes.flatMap((c) => c.blocks));
  const old = new Set(before);
  const doms = now.flatMap((md, i) => (fresh.has(md) && !old.has(md) ? [view.nodeDOM(places[i].from)] : [])).filter((x): x is HTMLElement => x instanceof HTMLElement);
  if (!quiet) doms[0]?.scrollIntoView({ block: 'center', behavior: calm() ? 'instant' : 'smooth' });
  for (const dom of doms) dom.animate([{ backgroundColor: 'color-mix(in srgb, var(--accent) 16%, transparent)' }, { backgroundColor: 'transparent' }], { duration: 1800, easing: 'ease-out' });
  return { done: changes.length, missed, was, now };
}
