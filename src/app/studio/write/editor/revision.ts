/**
 * 퇴고 제안을 글 위에 바로 보여 주는 플러그인.
 * 고칠 부분에는 취소선을, 그 뒤에는 바꿀 말과 받기, 두기 단추를 붙입니다.
 * 제안을 받은 뒤 글이 바뀌어도 위치는 따라가고, 원래 말이 사라지면 '지나간 제안'이 됩니다.
 */
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import { closeHistory } from '@tiptap/pm/history';
import { Fragment, Node as PMNode } from '@tiptap/pm/model';
import { Extension } from '@tiptap/react';
import type { JSONContent } from '@tiptap/core';
import { sentences } from '../lib/diff';
import { inlineToMarkdown, markdownToDoc } from '../lib/markdown';

export type Status = 'pending' | 'accepted' | 'rejected' | 'stale';
export type Suggestion = { id: string; original: string; replacement: string; reason: string; status: Status; undo?: Undo };
/** 받기 전과 뒤의 문단. 그 자리에서 되돌리거나 ⌘Z 로 돌아온 것을 알아보는 데 씁니다. */
type Undo = { pos: number; before: Fragment; after: Fragment };
export type RevisionState = { from: number; to: number; items: Suggestion[]; focus?: string };

export const revisionKey = new PluginKey<RevisionState>('revision');
const EMPTY: RevisionState = { from: 0, to: 0, items: [] };

type Meta = { set: RevisionState } | { status: { id: string; status: Status; undo?: Undo } } | { focus: string | undefined } | { clear: true };

/* ── 글자 위치 지도 ── */

/** 마크다운 조각을 보이는 글자만 남긴 글로 바꿉니다. */
export function plainOf(md: string) {
  const doc = markdownToDoc(md);
  let out = '';
  const walk = (n: JSONContent) => {
    if (n.type === 'text') out += n.text ?? '';
    else if (n.type === 'softBreak' || n.type === 'hardBreak') out += ' ';
    n.content?.forEach(walk);
    if (n.type === 'paragraph' || n.type === 'heading') out += ' ';
  };
  walk(doc);
  return out.replace(/\s+/g, ' ').trim();
}

/** 문장으로 나눕니다. 마침표가 없는 제목이나 목록 한 줄이 다음 문장에 붙지 않게 줄마다 나눠 봅니다. */
export const sentencesOf = (md: string) => md.split(/\n+/).flatMap((line) => sentences(plainOf(line)));

type Spot = { pos: number; node: PMNode; text: string; at: number[] };

/** 범위 안 글 덩어리마다 글자와 문서 위치를 짝지어 둡니다. 띄어쓰기 여러 개는 하나로 봅니다. */
function spots(doc: PMNode, from: number, to: number): Spot[] {
  const out: Spot[] = [];
  doc.nodesBetween(Math.max(0, from), Math.min(doc.content.size, to), (node, pos) => {
    if (!node.isTextblock) return true;
    if (node.type.spec.code) return false;
    let text = '';
    const at: number[] = [];
    node.forEach((child, offset) => {
      const start = pos + 1 + offset;
      if (child.isText) {
        const t = child.text ?? '';
        for (let i = 0; i < t.length; i++) {
          const c = /\s/.test(t[i]) ? ' ' : t[i];
          if (c === ' ' && text.endsWith(' ')) continue;
          text += c;
          at.push(start + i);
        }
      } else if (child.type.name === 'softBreak' || child.type.name === 'hardBreak') {
        if (!text.endsWith(' ')) {
          text += ' ';
          at.push(start);
        }
      } else {
        text += '\uFFFC';
        at.push(start);
      }
    });
    out.push({ pos, node, text, at });
    return false;
  });
  return out;
}

export type Found = { spot: Spot; from: number; to: number };

/** 제안의 원래 말이 지금 글의 어디에 있는지 찾습니다. */
export function locate(state: EditorState, s: Suggestion, r = revisionKey.getState(state) ?? EMPTY): Found | null {
  const want = plainOf(s.original);
  if (!want) return null;
  for (const spot of spots(state.doc, r.from, r.to)) {
    const i = spot.text.indexOf(want);
    if (i < 0) continue;
    const last = i + want.length - 1;
    return { spot, from: spot.at[i], to: spot.at[last] + 1 };
  }
  return null;
}

/* ── 받기 ── */

/** 제안 하나를 글에 넣습니다. 굵게나 밑줄 같은 표시는 마크다운으로 바꿔 끼운 뒤 다시 읽어 살립니다. */
export function applySuggestion(state: EditorState, s: Suggestion): Transaction | null {
  const f = locate(state, s);
  if (!f) return null;
  const { spot } = f;
  const tr = state.tr;
  const md = inlineToMarkdown(spot.node.toJSON().content);
  const i = md.indexOf(s.original);
  if (i >= 0 && md.indexOf(s.original, i + 1) < 0) {
    const next = md.slice(0, i) + s.replacement + md.slice(i + s.original.length);
    const parsed = markdownToDoc(next).content ?? [];
    if (parsed.length === 1 && parsed[0].type === 'paragraph') {
      const inline = (parsed[0].content ?? []).map((j) => state.schema.nodeFromJSON(j));
      tr.replaceWith(spot.pos + 1, spot.pos + spot.node.nodeSize - 1, Fragment.from(inline));
      return tr;
    }
  }
  // 마크다운으로 맞출 수 없으면 글자만 바꿉니다. 앞 글자의 표시를 이어받습니다.
  tr.insertText(plainOf(s.replacement), f.from, f.to);
  return tr;
}

export function setStatus(view: EditorView, id: string, status: Status) {
  view.dispatch(view.state.tr.setMeta(revisionKey, { status: { id, status } } satisfies Meta));
}

/** 받기: 글을 바꾸고 상태를 바꿉니다. 원래 말이 없으면 false */
export function accept(view: EditorView, id: string) {
  const r = revisionKey.getState(view.state);
  const s = r?.items.find((x) => x.id === id);
  if (!s) return false;
  const tr = applySuggestion(view.state, s);
  if (!tr) {
    setStatus(view, id, 'stale');
    return false;
  }
  const { spot } = locate(view.state, s)!;
  const undo = { pos: spot.pos, before: spot.node.content, after: tr.doc.nodeAt(spot.pos)!.content };
  tr.setMeta(revisionKey, { status: { id, status: 'accepted', undo } } satisfies Meta);
  tr.setMeta('revision:accept', s);
  // 바로 앞뒤에 쓴 글과 한 번에 되돌아가지 않게 나눕니다.
  view.dispatch(closeHistory(tr));
  return true;
}

/** 받은 제안을 그 자리에서 되돌립니다. 그 문장을 다시 고쳤으면 건드리지 않고 false */
export function takeBack(view: EditorView, id: string) {
  const { state } = view;
  const s = revisionKey.getState(state)?.items.find((x) => x.id === id);
  if (!s?.undo) return false;
  const { pos, before, after } = s.undo;
  const node = pos < state.doc.content.size ? state.doc.nodeAt(pos) : null;
  // 문단이 받았을 때와 같으면 통째로, 다른 곳을 더 고쳤으면 그 말만 되돌립니다.
  const tr = node?.content.eq(after)
    ? state.tr.replaceWith(pos + 1, pos + 1 + after.size, before)
    : plainOf(s.replacement) ? applySuggestion(state, { ...s, original: s.replacement, replacement: s.original }) : null;
  if (!tr) return false;
  tr.setMeta(revisionKey, { status: { id, status: 'pending' } } satisfies Meta);
  tr.setMeta('revision:back', s);
  view.dispatch(closeHistory(tr));
  return true;
}

export function startRevision(view: EditorView, from: number, to: number, items: Suggestion[]) {
  view.dispatch(view.state.tr.setMeta(revisionKey, { set: { from, to, items } } satisfies Meta));
}
export function clearRevision(view: EditorView) {
  view.dispatch(view.state.tr.setMeta(revisionKey, { clear: true } satisfies Meta));
}
export function focusSuggestion(view: EditorView, id: string | undefined) {
  view.dispatch(view.state.tr.setMeta(revisionKey, { focus: id } satisfies Meta));
  if (!id) return;
  const r = revisionKey.getState(view.state);
  const s = r?.items.find((x) => x.id === id);
  const f = s && locate(view.state, s);
  if (f) {
    const dom = view.domAtPos(f.from).node as HTMLElement;
    (dom.nodeType === 1 ? dom : dom.parentElement)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

/* ── 플러그인 ── */

function widget(s: Suggestion, focused: boolean) {
  return (view: EditorView) => {
    const box = document.createElement('span');
    box.className = 'rv-ins' + (focused ? ' is-focus' : '');
    box.contentEditable = 'false';
    box.dataset.id = s.id;
    const text = document.createElement('span');
    text.className = 'rv-text';
    text.textContent = plainOf(s.replacement) || '(지우기)';
    box.title = s.reason;
    const yes = document.createElement('button');
    yes.type = 'button';
    yes.className = 'rv-yes';
    yes.textContent = '✓';
    yes.setAttribute('aria-label', '이 제안 받기');
    const no = document.createElement('button');
    no.type = 'button';
    no.className = 'rv-no';
    no.textContent = '✕';
    no.setAttribute('aria-label', '이 제안 두기');
    for (const b of [yes, no]) b.addEventListener('mousedown', (e) => e.preventDefault());
    yes.addEventListener('click', () => accept(view, s.id));
    no.addEventListener('click', () => setStatus(view, s.id, 'rejected'));
    text.addEventListener('click', () => focusSuggestion(view, s.id));
    box.append(text, yes, no);
    return box;
  };
}

export const Revision = Extension.create({
  name: 'revision',
  addProseMirrorPlugins() {
    return [
      new Plugin<RevisionState>({
        key: revisionKey,
        state: {
          init: () => EMPTY,
          apply(tr, prev) {
            const meta = tr.getMeta(revisionKey) as Meta | undefined;
            let next = prev;
            if (tr.docChanged && prev.items.length) next = { ...prev, from: tr.mapping.map(prev.from, -1), to: tr.mapping.map(prev.to, 1) };
            if (tr.docChanged && next.items.some((x) => x.undo)) {
              const undone = !!tr.getMeta('history$');
              next = { ...next, items: next.items.map((x) => {
                if (!x.undo) return x;
                const undo = { ...x.undo, pos: tr.mapping.map(x.undo.pos, -1) };
                // ⌘Z 로 받기 전 글이 돌아왔으면 다시 고를 수 있게 합니다.
                const back = undone && x.status === 'accepted' && tr.doc.nodeAt(Math.min(undo.pos, tr.doc.content.size))?.content.eq(undo.before);
                return back ? { ...x, status: 'pending' as const, undo: undefined } : { ...x, undo };
              }) };
            }
            if (!meta) return next;
            if ('clear' in meta) return EMPTY;
            if ('set' in meta) return meta.set;
            if ('focus' in meta) return { ...next, focus: meta.focus };
            if ('status' in meta) return { ...next, items: next.items.map((x) => (x.id === meta.status.id ? { ...x, status: meta.status.status, undo: meta.status.undo } : x)) };
            return next;
          },
        },
        props: {
          decorations(state) {
            const r = revisionKey.getState(state);
            if (!r || !r.items.some((x) => x.status === 'pending')) return null;
            const decos: Decoration[] = [];
            const taken: [number, number][] = [];
            for (const s of r.items) {
              if (s.status !== 'pending') continue;
              const f = locate(state, s, r);
              if (!f || taken.some(([a, b]) => f.from < b && a < f.to)) continue;
              taken.push([f.from, f.to]);
              const focused = r.focus === s.id;
              decos.push(Decoration.inline(f.from, f.to, { class: 'rv-del' + (focused ? ' is-focus' : ''), 'data-rv': s.id }));
              decos.push(Decoration.widget(f.to, widget(s, focused), { side: 1, key: `rv-${s.id}-${focused}-${s.replacement}`, ignoreSelection: true }));
            }
            return DecorationSet.create(state.doc, decos);
          },
        },
      }),
    ];
  },
});
