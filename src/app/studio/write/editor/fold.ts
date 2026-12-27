/**
 * 쓰는 동안만 제목 아래를 접어 두기.
 * 블로그 글에는 접히는 제목이 없어서, 접은 상태는 글에 적지 않고 편집 화면에서만 가립니다.
 * 발행된 글에서도 접히게 하려면 제목 아래를 접기 블록으로 묶습니다(wrapSection).
 */
import { Extension } from '@tiptap/react';
import { Fragment, type Node as PMNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import { openToggle } from './toggles';

const key = new PluginKey<number[]>('heading-fold');

/** 맨 바깥 제목부터 같은 크기나 더 큰 제목이 나오기 전까지의 블록 */
export function sectionOf(doc: PMNode, pos: number) {
  const head = pos < doc.content.size ? doc.nodeAt(pos) : null;
  if (!head || head.type.name !== 'heading' || doc.resolve(pos).depth !== 0) return null;
  const from = pos + head.nodeSize;
  let to = from;
  let count = 0;
  for (let i = doc.resolve(pos).index() + 1; i < doc.childCount; i++) {
    const node = doc.child(i);
    if (node.type.name === 'heading' && node.attrs.level <= head.attrs.level) break;
    // 문서 끝에 늘 붙어 있는 입력용 빈 줄은 접지 않습니다.
    if (i === doc.childCount - 1 && node.type.name === 'paragraph' && !node.childCount) break;
    to += node.nodeSize;
    count++;
  }
  return { head, from, to, count };
}

export const foldedAt = (state: EditorState, pos: number) => key.getState(state)?.includes(pos) ?? false;
export const anyFolded = (state: EditorState) => !!key.getState(state)?.length;

export function toggleFold(view: EditorView, pos: number) {
  const { state } = view;
  const section = sectionOf(state.doc, pos);
  if (!section?.count) return;
  const open = foldedAt(state, pos);
  const tr = state.tr.setMeta(key, { toggle: pos }).setMeta('addToHistory', false);
  // 접히는 곳에 커서가 있으면 제목 끝으로 옮겨 보이지 않는 글을 고치지 않게 합니다.
  const { from, to } = state.selection;
  if (!open && to > section.from && from < section.to) tr.setSelection(TextSelection.create(state.doc, section.from - 1));
  view.dispatch(tr);
}
export function foldAll(view: EditorView, fold: boolean) {
  const all: number[] = [];
  if (fold) view.state.doc.forEach((node, pos) => {
    if (node.type.name === 'heading' && sectionOf(view.state.doc, pos)?.count) all.push(pos);
  });
  const tr = view.state.tr.setMeta(key, { all }).setMeta('addToHistory', false);
  if (all.length) tr.setSelection(TextSelection.near(tr.doc.resolve(0)));
  view.dispatch(tr);
}
/** pos 를 가린 제목을 모두 펼칩니다. */
export function showAt(view: EditorView, pos: number) {
  const hiding = key.getState(view.state)?.filter((at) => {
    const s = sectionOf(view.state.doc, at);
    return s && pos >= s.from && pos < s.to;
  }) ?? [];
  for (const at of hiding) toggleFold(view, at);
}

/** 제목과 그 아래를 발행된 글에서도 접히는 접기 블록으로 묶습니다. */
export function wrapSection(state: EditorState, pos: number): Transaction | null {
  const section = sectionOf(state.doc, pos);
  if (!section?.count) return null;
  const { head, from, to } = section;
  const { accordion, accordionTitle } = state.schema.nodes;
  const title = accordionTitle.create(null, head.textContent ? state.schema.text(head.textContent) : null);
  const box = accordion.createChecked(null, Fragment.from(title).append(state.doc.slice(from, to).content));
  const tr = state.tr.replaceWith(pos, to, box);
  return openToggle(tr.setSelection(TextSelection.create(tr.doc, pos + 2 + title.content.size)), pos);
}

function toggleButton(pos: number, folded: boolean, count: number) {
  return (view: EditorView) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.contentEditable = 'false';
    b.className = folded ? 'ed-fold is-folded' : 'ed-fold';
    b.setAttribute('aria-expanded', String(!folded));
    b.title = folded ? '펼치기' : '쓰는 동안 접어 두기. 발행된 글에는 펼쳐져 보여요';
    b.textContent = folded ? `블록 ${count}개 펼치기` : '접어 두기';
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => toggleFold(view, pos));
    return b;
  };
}

export const HeadingFold = Extension.create({
  name: 'headingFold',
  addProseMirrorPlugins() {
    return [
      new Plugin<number[]>({
        key,
        state: {
          init: () => [],
          apply(tr, prev, _old, state) {
            const meta = tr.getMeta(key) as { toggle?: number; all?: number[] } | undefined;
            let next = tr.docChanged && prev.length
              ? prev.flatMap((pos) => {
                  const r = tr.mapping.mapResult(pos, 1);
                  return !r.deletedAfter && sectionOf(tr.doc, r.pos)?.count ? [r.pos] : [];
                })
              : prev;
            if (meta?.all) next = meta.all;
            if (meta?.toggle != null) next = next.includes(meta.toggle) ? next.filter((x) => x !== meta.toggle) : [...next, meta.toggle];
            // 되돌리기나 방향키로 가려진 곳에 커서가 들어가면 그 제목을 펼칩니다.
            if (next.length && !meta) {
              const at = state.selection.from;
              next = next.filter((pos) => {
                const s = sectionOf(tr.doc, pos);
                return s && !(at > s.from && at < s.to);
              });
            }
            return next;
          },
        },
        props: {
          decorations(state) {
            const folded = key.getState(state) ?? [];
            const out: Decoration[] = [];
            state.doc.forEach((node, pos) => {
              if (node.type.name !== 'heading' || !node.childCount) return;
              const s = sectionOf(state.doc, pos);
              if (!s?.count) return;
              const on = folded.includes(pos);
              out.push(Decoration.widget(s.from - 1, toggleButton(pos, on, s.count), { side: 1, key: `fold:${pos}:${on ? s.count : 'open'}`, ignoreSelection: true, stopEvent: () => true }));
              if (!on) return;
              for (let at = s.from; at < s.to;) {
                const child = state.doc.nodeAt(at)!;
                out.push(Decoration.node(at, at + child.nodeSize, { class: 'ed-folded' }));
                at += child.nodeSize;
              }
            });
            return DecorationSet.create(state.doc, out);
          },
        },
      }),
    ];
  },
});
