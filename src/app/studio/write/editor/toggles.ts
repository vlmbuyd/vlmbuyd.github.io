/**
 * 토글을 접고 펼친 상태. 노션처럼 편집 화면에서만 기억하고 글에는 적지 않습니다.
 * 접힌 토글 안으로 커서가 들어가면(되돌리기, 찾기, 방향키) 저절로 펼칩니다.
 */
import { Extension } from '@tiptap/react';
import type { Node as PMNode, ResolvedPos } from '@tiptap/pm/model';
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';

type Meta = { open?: number[]; close?: number[]; all?: boolean };
const key = new PluginKey<number[]>('toggle-open');
/** 화면 밖의 코드(읽던 자리 맞추기, 찾기)가 토글을 펼칠 때 토글에 보내는 이벤트 */
export const OPEN_TOGGLE = 'blog-writer:open-toggle';

export const isToggle = (node: PMNode | null | undefined) => node?.type.name === 'accordion';
const isBlank = (node: PMNode | null | undefined) => node?.type.name === 'paragraph' && !node.childCount;
/** 제목 말고는 빈 줄 하나뿐인 토글 */
export const isHollow = (toggle: PMNode) => toggle.childCount === 2 && isBlank(toggle.child(1));

export const openToggles = (state: EditorState) => key.getState(state) ?? [];
export const isOpen = (state: EditorState, pos: number) => key.getState(state)?.includes(pos) ?? true;
/** 이 바꿈이 끝난 뒤 pos 의 토글을 펼쳐 둡니다. */
export function openToggle(tr: Transaction, ...pos: number[]) {
  const meta = (tr.getMeta(key) ?? {}) as Meta;
  return tr.setMeta(key, { ...meta, open: [...(meta.open ?? []), ...pos] });
}

/** $pos 를 품은 토글. 제목 줄은 접혀도 보이므로 본문에 있을 때만 셉니다. */
function hiddenBy($pos: ResolvedPos, all = false) {
  const out: number[] = [];
  for (let d = $pos.depth; d > 0; d--) if (isToggle($pos.node(d)) && (all || $pos.index(d) > 0)) out.push($pos.before(d));
  return out;
}

export function switchToggle(view: EditorView, pos: number, open = !isOpen(view.state, pos)) {
  const { state } = view;
  const node = state.doc.nodeAt(pos);
  if (!node || !isToggle(node)) return;
  const tr = state.tr.setMeta(key, open ? { open: [pos] } : { close: [pos] }).setMeta('addToHistory', false);
  // 접히는 곳에 커서가 있으면 제목 끝으로 옮겨 보이지 않는 글을 고치지 않게 합니다.
  const { from, to } = state.selection;
  const title = pos + 1 + node.firstChild!.nodeSize;
  if (!open && to >= title && from < pos + node.nodeSize && !(from <= pos && to >= pos + node.nodeSize)) tr.setSelection(TextSelection.create(state.doc, title - 1));
  view.dispatch(tr);
}
/** 커서가 든 가장 안쪽 토글 (노션의 ⌘↵) */
export function switchCurrent(view: EditorView) {
  const pos = hiddenBy(view.state.selection.$from, true)[0] ?? (isToggle(view.state.doc.nodeAt(view.state.selection.from)) ? view.state.selection.from : undefined);
  if (pos == null) return false;
  switchToggle(view, pos);
  return true;
}
/** 모든 토글을 펼치고, 모두 펼쳐져 있으면 접습니다. (노션의 ⌘⌥T) */
export function switchAll(view: EditorView) {
  const all: number[] = [];
  view.state.doc.descendants((node, pos) => { if (isToggle(node)) all.push(pos); });
  if (!all.length) return false;
  const close = all.every((pos) => isOpen(view.state, pos));
  const tr = view.state.tr.setMeta(key, close ? { all: false } : { all: true, open: all }).setMeta('addToHistory', false);
  const outer = hiddenBy(view.state.selection.$from).at(-1);
  if (close && outer != null) tr.setSelection(TextSelection.create(tr.doc, outer + 1 + tr.doc.nodeAt(outer)!.firstChild!.nodeSize - 1));
  view.dispatch(tr);
  return true;
}
/** 가려진 자리를 드러냅니다. */
export function revealAt(view: EditorView, pos: number) {
  const closed = hiddenBy(view.state.doc.resolve(pos)).filter((at) => !isOpen(view.state, at));
  if (closed.length) view.dispatch(openToggle(view.state.tr, ...closed).setMeta('addToHistory', false));
}

export const Toggles = Extension.create({
  name: 'toggles',
  addProseMirrorPlugins: () => [
    new Plugin<number[]>({
      key,
      state: {
        init: () => [],
        apply(tr, prev, _old, state) {
          const meta = tr.getMeta(key) as Meta | undefined;
          if (!meta && !tr.docChanged && !tr.selectionSet) return prev;
          const next = new Set(meta?.all === false ? [] : prev.map((pos) => (tr.docChanged ? tr.mapping.map(pos, 1) : pos)));
          for (const pos of meta?.open ?? []) next.add(pos);
          for (const pos of meta?.close ?? []) next.delete(pos);
          if (!meta?.close && meta?.all !== false) for (const pos of [...hiddenBy(state.selection.$head), ...hiddenBy(state.selection.$anchor)]) next.add(pos);
          return [...next].filter((pos) => pos < tr.doc.content.size && isToggle(tr.doc.nodeAt(pos)));
        },
      },
      props: {
        decorations(state) {
          const open = key.getState(state)!;
          const at = state.selection.$from;
          const out: Decoration[] = [];
          state.doc.descendants((node, pos) => {
            if (node.isTextblock) return false;
            if (!isToggle(node)) return true;
            const shown = open.includes(pos);
            if (shown) out.push(Decoration.node(pos, pos + node.nodeSize, { class: 'is-open' }));
            const title = node.firstChild!;
            if (!title.childCount) out.push(Decoration.node(pos + 1, pos + 1 + title.nodeSize, { class: 'ed-hint', 'data-hint': '토글' }));
            const body = pos + 1 + title.nodeSize;
            if (shown && isHollow(node) && !node.child(1).attrs.guide && !(at.pos > body && at.pos <= body + 2)) {
              out.push(Decoration.node(body, body + node.child(1).nodeSize, { class: 'ed-hint', 'data-hint': '빈 토글이에요. 눌러서 내용을 적어요.' }));
            }
            return true;
          });
          return out.length ? DecorationSet.create(state.doc, out) : null;
        },
      },
    }),
  ],
});
