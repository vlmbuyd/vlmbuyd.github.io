/**
 * 고른 블록을 통째로 다루는 노션의 키: 넓히기, 옮기기, 복제, 삭제, 붙여 넣기.
 * 블록을 하나 골랐을 때도, 여러 개를 골랐을 때도, 커서만 있을 때도 같은 규칙으로 움직입니다. 화면 없이 바꿈만 만듭니다.
 */
import { type Node as PMNode, type Slice } from '@tiptap/pm/model';
import { NodeSelection, Selection, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { allUnits, insertBlocks, insideOut, isIndent, isItem, isList, isPanel, joinLists, keepOpen, listLike, nodesOf, removeUnit, topsIn, unitEnd, type Unit } from './blocks';
import { BlockSelection, isPicked, pick } from './blockSelection';
import { insertBelow, putCaret, topUnits } from './nest';
import { isOpen, isToggle } from './toggles';

const isParagraph = (n?: PMNode | null) => n?.type.name === 'paragraph';

/** 접힌 토글 안에 가려진 것을 뺀 블록들 */
const visible = (state: EditorState) => allUnits(state.doc).filter((u) => {
  const $pos = state.doc.resolve(u.pos);
  for (let d = $pos.depth; d > 0; d--) if (isToggle($pos.node(d)) && !isOpen(state, $pos.before(d))) return false;
  return true;
});

/** 지금 블록을, 글을 여러 블록에 걸쳐 골랐으면 그 블록들을 통째로 고릅니다. (Esc) */
export function pickHere(state: EditorState): Transaction | null {
  const units = topUnits(state);
  return units.length ? state.tr.setSelection(pick(state.doc, units[0].pos, units.at(-1)!.pos)) : null;
}
/** 글 전체의 블록을 고릅니다. (⌘A 두 번) */
export function pickAll(state: EditorState): Transaction {
  const units = topsIn(state.doc, 0, state.doc.content.size);
  return state.tr.setSelection(pick(state.doc, units[0].pos, units.at(-1)!.pos));
}

/** 고른 블록에서 위아래 블록으로 옮겨 갑니다. (방향키) */
export function stepUnit(state: EditorState, dir: 1 | -1): Transaction | null {
  if (!isPicked(state)) return null;
  const units = visible(state);
  const tops = topUnits(state);
  const next = units[units.findIndex((u) => u.pos === tops.at(dir > 0 ? -1 : 0)!.pos) + dir];
  return next ? state.tr.setSelection(pick(state.doc, next.pos)).scrollIntoView() : null;
}

/** 고른 범위를 블록 하나씩 넓히고 줄입니다. (Shift 방향키) */
export function extendPick(state: EditorState, dir: 1 | -1): Transaction | null {
  if (!isPicked(state)) return null;
  const { selection: sel, doc } = state;
  const anchor = sel.anchor;
  const head = sel instanceof BlockSelection ? sel.head : anchor;
  const tops = topUnits(state);
  const units = visible(state);
  const shrink = dir > 0 ? head < anchor : head > anchor;
  const next = shrink ? tops.at(dir > 0 ? 1 : -2) : dir > 0 ? units.find((u) => u.pos >= sel.to) : units.findLast((u) => u.pos < sel.from);
  if (!next) return null;
  return state.tr.setSelection(pick(doc, anchor, next.pos)).scrollIntoView();
}

/** 고른 블록의 글 끝으로 들어갑니다. 글이 없는 블록이면 그만둡니다. (Enter, Esc 한 번 더) */
export function enterUnit(state: EditorState): Transaction | null {
  if (!isPicked(state)) return null;
  const { selection: sel, tr } = state;
  putCaret(tr, sel instanceof BlockSelection ? sel.head : sel.from, Infinity);
  return tr.selection instanceof TextSelection ? tr : null;
}

/** 고른 블록 아래에 빈 줄을 만들고 들어갑니다. */
export function writeBelow(state: EditorState): Transaction | null {
  const last = topUnits(state).at(-1);
  if (!last) return null;
  const { tr } = state;
  const list = isItem(last.node) && state.doc.resolve(last.pos).parent;
  const id = !list ? 'p' : last.node.attrs.checked != null ? 'task' : list.type.name === 'orderedList' ? 'ol' : 'ul';
  const at = insertBelow(tr, false, last.pos, id);
  return at == null ? null : putCaret(tr, at);
}

/**
 * 블록을 고른 채 글을 치면 블록을 지우지 않고 그 블록의 끝에서 이어 씁니다.
 * 한글 입력기는 글자를 바로 화면에 쓰므로, 첫 글쇠가 눌릴 때 커서를 먼저 옮겨 둡니다.
 */
export function typeInto(state: EditorState): Transaction | null {
  return isPicked(state) ? enterUnit(state) ?? writeBelow(state) : null;
}

/** 복사한 블록을 고른 블록 바로 아래에 놓습니다. 놓인 블록들이 새로 골라집니다. */
export function pasteBelow(state: EditorState, slice: Slice): Transaction | null {
  const last = topUnits(state).at(-1);
  const nodes = [...slice.content.content];
  if (!last || !nodes.length || !nodes.every((n) => n.isBlock && !isItem(n))) return null;
  return place(state, unitEnd(state.doc, last.pos), nodes);
}

function place(state: EditorState, at: number, nodes: PMNode[], from: Unit[] = []): Transaction | null {
  const { tr } = state;
  const put = insertBlocks(tr, at, nodes);
  if (!put) return null;
  const steps = tr.mapping.maps.length;
  const units = topsIn(tr.doc, put.from, put.to).map((u) => u.pos);
  joinLists(tr);
  const placed = units.map((pos) => tr.mapping.slice(steps).map(pos));
  keepOpen(state, tr, from, placed);
  return placed.length ? tr.setSelection(pick(tr.doc, placed[0], placed.at(-1))) : tr;
}

/** 고른 블록을 하위까지 그대로 아래에 하나 더 놓습니다. 커서만 있었으면 새 블록의 같은 글자 앞으로 갑니다. (⌘D) */
export function duplicateUnits(state: EditorState): Transaction | null {
  const { selection: sel, doc } = state;
  const units = topUnits(state);
  if (!units.length) return null;
  const tr = place(state, unitEnd(doc, units.at(-1)!.pos), nodesOf(doc, units), units);
  if (!tr || !(sel instanceof TextSelection) || units.length > 1) return tr;
  const shift = tr.selection.from - units[0].pos;
  return tr.setSelection(TextSelection.create(tr.doc, sel.anchor + shift, sel.head + shift));
}

/** 고른 블록을 하위까지 지웁니다. */
export function deleteUnits(state: EditorState): Transaction | null {
  const { tr, doc } = state;
  const units = topUnits(state);
  if (!units.length) return null;
  for (const u of insideOut(units)) removeUnit(tr, u.pos, unitEnd(doc, u.pos));
  const at = tr.mapping.map(units[0].pos, -1);
  const steps = tr.mapping.maps.length;
  joinLists(tr);
  return tr.setSelection(Selection.near(tr.doc.resolve(Math.min(tr.mapping.slice(steps).map(at), tr.doc.content.size))));
}

/** 품은 블록의 글이 놓인 첫 줄 수. 하위 블록은 그 위로 올라가지 않습니다. */
const ownLines = (n: PMNode) => (isToggle(n) || isItem(n) || (isPanel(n) && isParagraph(n.firstChild)) ? 1 : 0);

/** 옮길 블록들이 놓인 [from, to] 의 바로 위나 아래에 있는 블록 하나를 넘어간 자리 */
function beyond(doc: PMNode, edge: number, dir: 1 | -1): number | null {
  let $at = doc.resolve(edge);
  for (;;) {
    const { parent } = $at;
    const more = dir < 0 ? $at.index() > ownLines(parent) : $at.index() < parent.childCount;
    if (more) {
      const next = (dir < 0 ? $at.nodeBefore : $at.nodeAfter)!;
      // 목록은 통째로 넘지 않고 항목 하나씩 넘습니다.
      if (isList(next)) return $at.pos + dir * (1 + (dir < 0 ? next.lastChild! : next.firstChild!).nodeSize);
      if (dir > 0) return unitEnd(doc, $at.pos);
      const at = $at.pos - next.nodeSize;
      return isIndent(next) ? at - doc.resolve(at).nodeBefore!.nodeSize : at;
    }
    if (!$at.depth) return null;
    $at = doc.resolve(dir < 0 ? $at.before() : $at.after());
    // 상자나 품은 항목의 처음이나 끝에서 더 옮기면 그 밖으로 나옵니다.
    if (!isList(parent) && (dir > 0 || !isIndent(parent))) return $at.pos;
  }
}

/** 고른 블록들을 한 칸 위나 아래로 옮깁니다. 깊이가 다른 블록을 함께 골랐으면 모두를 품은 바깥 블록째 옮깁니다. (⌘⇧↑ ⌘⇧↓) */
export function shiftUnits(state: EditorState, dir: 1 | -1): Transaction | null {
  const { doc, tr, selection: sel } = state;
  const units = topUnits(state);
  if (!units.length) return null;
  const $first = doc.resolve(units[0].pos);
  const $last = doc.resolve(unitEnd(doc, units.at(-1)!.pos));
  const depth = $first.sharedDepth($last.pos);
  let from = $first.depth === depth ? $first.pos : $first.before(depth + 1);
  const to = $last.depth === depth ? $last.pos : $last.after(depth + 1);
  if (isIndent(doc.nodeAt(from)!)) from -= doc.resolve(from).nodeBefore!.nodeSize;
  const at = beyond(doc, dir < 0 ? from : to, dir);
  if (at == null) return null;
  const { parent } = $first.depth === depth ? $first : doc.resolve(from);
  const blocks = doc.slice(from, to).content.content;
  const nodes = isList(parent) ? [listLike(parent, [...blocks])] : [...blocks];
  const put = insertBlocks(tr, at, nodes);
  if (!put) return null;
  // 새 목록에 담겨 놓였으면 첫 항목은 목록 안쪽에 있습니다.
  const first = put.from + (isList(parent) && isList(tr.doc.nodeAt(put.from)!) ? 1 : 0);
  const steps = tr.mapping.maps.length;
  const inner = first + units[0].pos - from;
  removeUnit(tr, tr.mapping.map(from, 1), tr.mapping.map(to, -1));
  joinLists(tr);
  const shift = tr.mapping.slice(steps).map(inner) - units[0].pos;
  keepOpen(state, tr, units, units.map((u) => u.pos + shift));
  if (sel instanceof BlockSelection) return tr.setSelection(new BlockSelection(tr.doc, sel.anchor + shift, sel.head + shift));
  if (sel instanceof NodeSelection) return tr.setSelection(NodeSelection.create(tr.doc, sel.from + shift));
  return tr.setSelection(TextSelection.between(tr.doc.resolve(sel.anchor + shift), tr.doc.resolve(sel.head + shift)));
}

/** 고른 할 일을 함께 체크합니다. 모두 끝난 일이면 함께 풉니다. (⌘↵) */
export function checkUnits(state: EditorState): Transaction | null {
  const tasks = topUnits(state).filter((u) => u.node.attrs.checked != null);
  if (!isPicked(state) || !tasks.length) return null;
  const checked = !tasks.every((u) => u.node.attrs.checked);
  const { tr } = state;
  for (const u of tasks) tr.setNodeMarkup(u.pos, undefined, { ...u.node.attrs, checked });
  const { selection: sel } = state;
  return tr.setSelection(pick(tr.doc, sel.anchor, sel instanceof BlockSelection ? sel.head : sel.anchor));
}
