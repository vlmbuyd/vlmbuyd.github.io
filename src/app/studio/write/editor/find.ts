/**
 * 본문에서 찾기와 바꾸기.
 * 찾은 자리는 편집기 위에 칠만 하고 글은 건드리지 않습니다. 바꿀 때는 그 자리에 걸린 굵게나 링크를 그대로 둡니다.
 * 본문 그림과 컨셉 맵의 설계도는 화면에 보이지 않는 글이라 찾지 않습니다.
 */
import { Extension } from '@tiptap/react';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, TextSelection, type EditorState } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import { showAt } from './fold';

export type Match = { from: number; to: number };
export type FindState = { query: string; exact: boolean; matches: Match[]; index: number };
type Meta = { query?: string; exact?: boolean; index?: number };

export const findKey = new PluginKey<FindState>('find-in-body');
const NONE: FindState = { query: '', exact: false, matches: [], index: 0 };
const HIDDEN = new Set(['sketch', 'canvas']);

/** 대소문자를 맞추지 않을 때도 글자 수가 달라지지 않게 한 글자씩 소문자로 바꿉니다. */
const lower = (text: string) => Array.from({ length: text.length }, (_, i) => {
  const c = text[i].toLowerCase();
  return c.length === 1 ? c : text[i];
}).join('');

export function findMatches(doc: PMNode, query: string, exact = false): Match[] {
  if (!query) return [];
  const want = exact ? query : lower(query);
  const out: Match[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    if (HIDDEN.has(node.attrs.language)) return false;
    // 사진이나 줄바꿈 자리는 찾을 수 없는 글자로 채워 자리 셈을 맞춥니다.
    const raw = node.textBetween(0, node.content.size, undefined, (leaf) => '\uFFFC'.repeat(leaf.nodeSize));
    const text = exact ? raw : lower(raw);
    for (let at = text.indexOf(want); at >= 0; at = text.indexOf(want, at + want.length)) {
      out.push({ from: pos + 1 + at, to: pos + 1 + at + want.length });
    }
    return false;
  });
  return out;
}

const firstFrom = (matches: Match[], pos: number) => Math.max(0, matches.findIndex((m) => m.to > pos));

export const FindInBody = Extension.create({
  name: 'findInBody',
  addProseMirrorPlugins() {
    return [
      new Plugin<FindState>({
        key: findKey,
        state: {
          init: () => NONE,
          apply(tr, prev) {
            const meta = tr.getMeta(findKey) as Meta | undefined;
            if (!meta && (!tr.docChanged || !prev.query)) return prev;
            const query = meta?.query ?? prev.query;
            const exact = meta?.exact ?? prev.exact;
            const fresh = tr.docChanged || query !== prev.query || exact !== prev.exact;
            const matches = fresh ? findMatches(tr.doc, query, exact) : prev.matches;
            const now = prev.matches[prev.index];
            let index = meta?.index ?? prev.index;
            if (fresh && meta?.index == null) index = firstFrom(matches, now && query === prev.query ? tr.mapping.map(now.from) : tr.selection.from);
            return { query, exact, matches, index: matches.length ? ((index % matches.length) + matches.length) % matches.length : 0 };
          },
        },
        props: {
          decorations(state) {
            const found = findKey.getState(state);
            if (!found?.matches.length) return null;
            return DecorationSet.create(state.doc, found.matches.map((m, i) => Decoration.inline(m.from, m.to, { class: i === found.index ? 'ed-found is-now' : 'ed-found' })));
          },
        },
      }),
    ];
  },
});

export const readFind = (state: EditorState) => findKey.getState(state) ?? NONE;
const send = (view: EditorView, meta: Meta) => view.dispatch(view.state.tr.setMeta(findKey, meta).setMeta('addToHistory', false));

/** 지금 찾은 자리를 화면 가운데로 옮깁니다. 커서는 찾기 칸에 그대로 둡니다. */
function reveal(view: EditorView) {
  const { matches, index } = readFind(view.state);
  const hit = matches[index];
  if (!hit) return;
  showAt(view, hit.from);
  const { node } = view.domAtPos(hit.from);
  const el = node instanceof Element ? node : node.parentElement;
  for (let box = el?.closest('details'); box; box = box.parentElement?.closest('details')) box.open = true;
  view.dom.querySelector('.ed-found.is-now')?.scrollIntoView({ block: 'center', inline: 'nearest' });
}

export function search(view: EditorView, query: string, exact: boolean) {
  send(view, { query, exact });
  reveal(view);
}
export function step(view: EditorView, by: 1 | -1) {
  send(view, { index: readFind(view.state).index + by });
  reveal(view);
}
export function replaceOne(view: EditorView, text: string) {
  const { matches, index } = readFind(view.state);
  const hit = matches[index];
  if (!hit) return;
  // 바꾼 글자에 찾는 말이 또 들어 있어도 같은 자리를 맴돌지 않게 바꾼 곳 다음부터 봅니다.
  const tr = view.state.tr;
  if (text) tr.insertText(text, hit.from, hit.to);
  else tr.delete(hit.from, hit.to);
  tr.setSelection(TextSelection.near(tr.doc.resolve(hit.from + text.length)));
  view.dispatch(tr);
  const next = readFind(view.state).matches;
  const at = next.findIndex((m) => m.from >= hit.from + text.length);
  send(view, { index: at < 0 ? 0 : at });
  reveal(view);
}
export function replaceAll(view: EditorView, text: string) {
  const { matches } = readFind(view.state);
  const tr = view.state.tr;
  for (const m of matches.toReversed()) {
    if (text) tr.insertText(text, m.from, m.to);
    else tr.delete(m.from, m.to);
  }
  if (matches.length) view.dispatch(tr);
  return matches.length;
}
/** 찾기를 닫으면 마지막으로 본 자리를 골라 바로 이어 고칠 수 있게 합니다. */
export function closeFind(view: EditorView) {
  const { matches, index } = readFind(view.state);
  const hit = matches[index];
  const tr = view.state.tr.setMeta(findKey, { query: '' });
  if (hit) tr.setSelection(TextSelection.create(tr.doc, hit.from, hit.to));
  view.dispatch(tr);
  view.focus();
}
