/**
 * 노션의 키보드 규칙. 화면 없이 상태만 받아 바꿈(Transaction)을 만들므로 테스트에서 그대로 돌려 봅니다.
 *
 *   Tab         앞 블록의 하위로. 목록은 마지막 항목 아래, 토글과 콜아웃과 인용은 그 안, 문단은 들여쓰기 묶음(indent) 안.
 *   Shift-Tab   한 단계 바깥으로. 뒤따르던 하위 블록은 보이던 순서 그대로 이 블록 아래에 남습니다.
 *   Enter       토글 제목에서는 펼쳐져 있으면 안으로, 접혀 있으면 새 토글. 인용에서는 인용 밖의 새 문단.
 *               안쪽의 빈 줄에서는 밖으로 나가지 않고 한 줄 더 생깁니다. 인용만은 마지막 빈 줄에서 밖으로 나옵니다.
 *   - 와 1.     인용 안에서는 인용을 둔 채로 그 줄만 목록이 됩니다. Shift-Enter 로 나눈 줄도 한 줄로 봅니다.
 *   Backspace   맨 앞에서 누르면 먼저 본문이 되고, 들여 쓴 마지막 줄이면 한 단계 바깥으로, 그다음에 앞줄과 이어집니다.
 */
import { Fragment, type Node as PMNode, type ResolvedPos, type Schema } from '@tiptap/pm/model';
import { AllSelection, NodeSelection, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { allUnits, currentUnit, insertBetweenItems, isHolder, isIndent, isItem, isList, isPanel, keepOpen, listLike, removeUnit, topsIn, unitAt, unitEnd, type Unit } from './blocks';
import { BlockSelection, isPicked, pick } from './blockSelection';
import { isHollow, isOpen, isToggle, openToggle } from './toggles';

const isParagraph = (n?: PMNode | null) => n?.type.name === 'paragraph';
const isBlank = (n?: PMNode | null) => isParagraph(n) && !n!.childCount;
const childrenOf = (n: PMNode, from = 0, to = n.childCount) => Array.from({ length: Math.max(0, to - from) }, (_, i) => n.child(from + i));
const inTable = (tr: Transaction, pos: number) => {
  const $pos = tr.doc.resolve(pos);
  for (let d = $pos.depth; d > 0; d--) if ($pos.node(d).type.name === 'table') return true;
  return false;
};

/* ───────────────────────── 블록의 글과 하위 블록 ───────────────────────── */

/** 블록의 글이 놓인 줄: 토글은 제목, 목록 항목과 콜아웃과 인용은 첫 문단 */
function lineOf(node: PMNode): PMNode | null {
  if (node.isTextblock) return node.type.name === 'rawBlock' ? null : node;
  if (isItem(node) || isToggle(node)) return node.firstChild;
  return isPanel(node) && isParagraph(node.firstChild) ? node.firstChild : null;
}

type Parts = { node: PMNode; text: Fragment; kids: PMNode[]; end: number };
/** 블록을 글과 하위 블록으로 나눕니다. 문단의 하위 블록은 바로 뒤의 들여쓰기 묶음입니다. */
function partsOf(tr: Transaction, pos: number): Parts | null {
  const node = tr.doc.nodeAt(pos);
  if (!node) return null;
  const line = lineOf(node);
  if (!line && !isPanel(node)) return null;
  let end = pos + node.nodeSize;
  let kids = line === node ? [] : childrenOf(node, line ? 1 : 0);
  if (isParagraph(node)) {
    const next = tr.doc.resolve(end).nodeAfter;
    if (next && isIndent(next)) {
      kids = childrenOf(next);
      end += next.nodeSize;
    }
  }
  if (isToggle(node) && isHollow(node)) kids = [];
  return { node, text: line?.content ?? Fragment.empty, kids, end };
}

export type TurnId = 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'ul' | 'ol' | 'task' | 'quote' | 'question' | 'accordion' | 'code';
const LISTS: readonly string[] = ['ul', 'ol', 'task'];
const TURN_IDS: readonly string[] = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', ...LISTS, 'quote', 'question', 'accordion', 'code'];
export const isTurnId = (id: string): id is TurnId => TURN_IDS.includes(id);

/** 지금 어떤 종류의 블록인지 */
function idOf(tr: Transaction, pos: number): TurnId | null {
  const node = tr.doc.nodeAt(pos);
  switch (node?.type.name) {
    case 'paragraph': return 'p';
    case 'heading': return `h${node.attrs.level}` as TurnId;
    case 'codeBlock': return 'code';
    case 'blockquote': return 'quote';
    case 'questionCallout': return 'question';
    case 'accordion': return 'accordion';
    case 'listItem': return node.attrs.checked != null ? 'task' : tr.doc.resolve(pos).parent.type.name === 'orderedList' ? 'ol' : 'ul';
    default: return null;
  }
}

const indentOf = (schema: Schema, kids: PMNode[]) => (kids.length ? [schema.nodes.indent.create(null, kids)] : []);
const plain = (text: Fragment, line: string) => text.textBetween(0, text.size, '', (leaf) => (leaf.type.name === 'softBreak' || leaf.type.name === 'hardBreak' ? line : ''));
/** 사진처럼 글자가 아닌 것이 있으면 토글 제목이나 코드로 옮길 수 없습니다. */
const onlyText = (text: Fragment) => childrenOf({ childCount: text.childCount, child: (i: number) => text.child(i) } as PMNode).every((n) => n.isText || n.type.name === 'softBreak' || n.type.name === 'hardBreak');

/** 글과 하위 블록으로 id 종류의 블록을 만듭니다. */
function compose(schema: Schema, id: TurnId, text: Fragment, kids: PMNode[], opts: { language?: string | null; checked?: boolean } = {}): PMNode[] {
  const n = schema.nodes;
  const p = n.paragraph.create(null, text);
  switch (id) {
    case 'p':
      return [p, ...indentOf(schema, kids)];
    case 'quote':
      return [n.blockquote.create(null, [p, ...kids])];
    case 'question':
      return [n.questionCallout.create(null, [p, ...kids])];
    case 'accordion': {
      const title = onlyText(text) ? plain(text, ' ') : null;
      const body = title == null ? [p, ...kids] : kids;
      return [n.accordion.create(null, [n.accordionTitle.create(null, title ? schema.text(title) : null), ...(body.length ? body : [n.paragraph.create()])])];
    }
    case 'code': {
      const code = plain(text, '\n');
      return [n.codeBlock.create({ language: opts.language ?? null }, code ? schema.text(code) : null), ...kids];
    }
    case 'ul':
    case 'ol':
    case 'task':
      return [n[id === 'ol' ? 'orderedList' : 'bulletList'].create(null, n.listItem.create({ checked: id === 'task' ? !!opts.checked : null }, [p, ...kids]))];
    default:
      return [n.heading.create({ level: Number(id[1]) }, text), ...kids];
  }
}

/** 코드의 줄바꿈은 본문에서 같은 문단의 줄바꿈이 됩니다. */
function softened(schema: Schema, node: PMNode, text: Fragment) {
  if (node.type.name !== 'codeBlock') return text;
  const out: PMNode[] = [];
  node.textContent.split('\n').forEach((line, i) => {
    if (i) out.push(schema.nodes.softBreak.create());
    if (line) out.push(schema.text(line));
  });
  return Fragment.from(out);
}

export function putCaret(tr: Transaction, pos: number, offset = 0) {
  const node = tr.doc.nodeAt(pos)!;
  const line = lineOf(node);
  if (!line) return tr.setSelection(TextSelection.near(tr.doc.resolve(pos + 1)));
  const at = pos + (line === node ? 1 : 2);
  return tr.setSelection(TextSelection.create(tr.doc, at + Math.min(offset, line.content.size)));
}

/** 새로 놓은 목록이 같은 종류의 목록과 맞붙으면 하나로 잇습니다. 첫 항목의 자리를 돌려줍니다. */
function joinAround(tr: Transaction, listPos: number) {
  const list = tr.doc.nodeAt(listPos)!;
  const end = listPos + list.nodeSize;
  if (tr.doc.resolve(end).nodeAfter?.type === list.type) tr.join(end);
  if (tr.doc.resolve(listPos).nodeBefore?.type !== list.type) return listPos + 1;
  tr.join(listPos);
  return listPos - 1;
}

/** pos 의 블록을 다른 종류로 바꿉니다. 글과 하위 블록은 그대로 따라갑니다. 바뀐 블록의 자리를 돌려줍니다. */
export function turnUnit(tr: Transaction, pos: number, id: TurnId, opts: { language?: string | null; checked?: boolean } = {}): number | null {
  const { schema } = tr.doc.type;
  const parts = partsOf(tr, pos);
  if (!parts || (inTable(tr, pos) && !(id === 'p' || LISTS.includes(id)))) return null;
  const { node, kids, end } = parts;
  const made = compose(schema, id, id === 'code' ? parts.text : softened(schema, node, parts.text), kids, opts);
  const $pos = tr.doc.resolve(pos);
  let at = pos;
  if (isItem(node)) {
    const list = $pos.parent;
    const index = $pos.index();
    if (made[0].type === list.type) {
      tr.setNodeMarkup(pos, undefined, made[0].firstChild!.attrs);
      return pos;
    }
    const before = childrenOf(list, 0, index);
    const after = childrenOf(list, index + 1);
    const nodes = [...made];
    if (before.length) nodes.unshift(list.type.create(list.attrs, before));
    if (after.length) nodes.push(list.type.create({ ...list.attrs, ...(list.type.name === 'orderedList' ? { start: (list.attrs.start ?? 1) + index + 1 } : {}) }, after));
    at = $pos.before();
    tr.replaceWith(at, $pos.after(), nodes);
    if (before.length) at += nodes[0].nodeSize;
  } else {
    if (!$pos.parent.canReplace($pos.index(), tr.doc.resolve(end).index(), Fragment.from(made))) return null;
    tr.replaceWith(pos, end, made);
  }
  if (isList(made[0])) at = joinAround(tr, at);
  if (isToggle(made[0])) openToggle(tr, at);
  return at;
}

/** 선택이 걸친 블록들. 커서만 있으면 그 블록 하나입니다. */
function unitsIn(state: EditorState): Unit[] {
  const { selection: sel, doc } = state;
  if (sel instanceof BlockSelection) return sel.units;
  if (sel instanceof AllSelection) return topsIn(doc, 0, doc.content.size);
  const here = currentUnit(state);
  if (sel instanceof NodeSelection || sel.$from.sameParent(sel.$to)) return here ? [here] : [];
  return allUnits(doc).filter((u) => {
    const line = lineOf(u.node);
    if (!line) return !isPanel(u.node) && u.pos >= sel.from && u.pos + u.node.nodeSize <= sel.to;
    const from = line === u.node ? u.pos : u.pos + 1;
    return from + line.nodeSize > sel.from && from < sel.to;
  });
}

/** 선택이 걸친 블록 가운데 가장 바깥 것들. 하위 블록은 품은 블록을 따라가므로 뺍니다. */
export function topUnits(state: EditorState): Unit[] {
  const units: Unit[] = [];
  for (const u of unitsIn(state)) {
    const top = units.at(-1);
    if (!top || u.pos >= unitEnd(state.doc, top.pos)) units.push(u);
  }
  return units;
}

const isBreak = (n?: PMNode | null) => n?.type.name === 'softBreak' || n?.type.name === 'hardBreak';
/** 커서가 인용에 바로 놓인 문단에 있는지. 인용 안의 목록이나 콜아웃 속 글은 아닙니다. */
export const inQuote = ($pos: ResolvedPos) => $pos.depth > 1 && isParagraph($pos.parent) && $pos.node(-1).type.name === 'blockquote';

/** 인용은 그대로 두고 고른 줄만 목록으로 바꿉니다. 한 문단 안에서 줄바꿈으로 나눈 줄마다 항목 하나가 됩니다. */
function listInQuote(tr: Transaction, id: TurnId, opts?: { checked?: boolean }): Transaction | null {
  const { $from, $to } = tr.selection;
  if (!LISTS.includes(id) || !$from.sameParent($to) || !inQuote($from)) return null;
  const { parent } = $from;
  const { schema } = tr.doc.type;
  const lines: { from: number; to: number }[] = [{ from: 0, to: parent.content.size }];
  parent.forEach((child, offset) => {
    if (!isBreak(child)) return;
    lines.at(-1)!.to = offset;
    lines.push({ from: offset + child.nodeSize, to: parent.content.size });
  });
  const first = lines.findIndex((l) => l.to >= $from.parentOffset);
  const last = lines.findLastIndex((l) => l.from <= $to.parentOffset);
  const made = lines.slice(first, last + 1).map((l) => compose(schema, id, parent.content.cut(l.from, l.to), [], opts)[0]);
  const list = made[0].copy(Fragment.from(made.map((l) => l.firstChild!)));
  const before = first ? [parent.copy(parent.content.cut(0, lines[first - 1].to))] : [];
  const after = lines[last + 1] ? [parent.copy(parent.content.cut(lines[last + 1].from))] : [];
  const start = $from.parentOffset - lines[first].from;
  const end = $to.parentOffset - lines[last].from;
  const pos = $from.before();
  tr.replaceWith(pos, $from.after(), [...before, list, ...after]);
  let at = joinAround(tr, pos + (before[0]?.nodeSize ?? 0));
  const from = putCaret(tr, at, start).selection.from;
  for (let i = first; i < last; i++) at += tr.doc.nodeAt(at)!.nodeSize;
  const to = putCaret(tr, at, end).selection.from;
  return tr.setSelection(TextSelection.create(tr.doc, from, to));
}

/** 콜아웃은 여러 줄을 담는 상자라 첫 줄에서 제목이나 목록을 골라도 상자는 두고 그 줄만 바꿉니다. */
function lineUnit(tr: Transaction, pos: number, id: TurnId) {
  const node = tr.doc.nodeAt(pos)!;
  return node.type.name === 'questionCallout' && isParagraph(node.firstChild) && (/^h\d$/.test(id) || LISTS.includes(id) || id === 'code') ? pos + 1 : pos;
}

/** 선택한 블록들의 종류 바꾸기. 이미 모두 그 종류면 본문으로 되돌립니다. 메뉴에서 골랐으면(keep) 되돌리지 않습니다. */
export function turnSelection(state: EditorState, id: TurnId, keep = false): Transaction | null {
  const { tr } = state;
  const { selection: sel } = state;
  if (sel instanceof TextSelection && listInQuote(tr, id)) return tr;
  const units = unitsIn(state);
  if (!units.length) return null;
  const to = !keep && units.every((u) => idOf(tr, lineUnit(tr, u.pos, id)) === id) ? 'p' : id;
  const offset = isPicked(state) ? 0 : sel.$from.parentOffset;
  const tail = sel.$to.parentOffset;
  let last = 0;
  let first: number | null = null;
  // 뒤에서부터 바꾸면 앞 블록의 자리가 밀리지 않습니다.
  units.toReversed().forEach((u, i) => {
    const at = turnUnit(tr, lineUnit(tr, u.pos, to), to);
    if (at == null) return;
    if (!i) last = tr.doc.content.size - at;
    first = at;
  });
  if (first == null) return null;
  if (units.length === 1) {
    putCaret(tr, first, offset);
    if (sel instanceof BlockSelection) tr.setSelection(pick(tr.doc, first));
    else if (!sel.empty && !(sel instanceof NodeSelection)) {
      const from = tr.selection.from;
      tr.setSelection(TextSelection.create(tr.doc, from, Math.min(from + tail - offset, tr.selection.$from.end())));
    }
  } else if (isPicked(state)) {
    tr.setSelection(pick(tr.doc, first, Math.max(first, tr.doc.content.size - last)));
  } else {
    const end = putCaret(tr, Math.max(first, tr.doc.content.size - last), tail).selection.from;
    const start = putCaret(tr, first, offset).selection.from;
    tr.setSelection(TextSelection.create(tr.doc, start, Math.max(start, end)));
  }
  return tr;
}

/** pos 의 블록 바로 아래에 빈 블록을 넣고 커서를 옮깁니다. 글이 있는 줄에서 / 메뉴를 쓸 때의 노션 동작입니다. */
export function insertBelow(tr: Transaction, open: boolean, pos: number, id: TurnId): number | null {
  const { schema } = tr.doc.type;
  const node = tr.doc.nodeAt(pos)!;
  const [made] = compose(schema, id, Fragment.empty, []);
  let at = partsOf(tr, pos)?.end ?? pos + node.nodeSize;
  if (isToggle(node) && open) {
    at = pos + 1 + node.firstChild!.nodeSize;
    if (isHollow(node)) tr.delete(at, at + 2);
    tr.insert(at, made);
  } else if (isItem(node)) {
    if (tr.doc.resolve(pos).parent.type === made.type) {
      tr.insert(at, made.firstChild!);
      return at;
    }
    const placed = insertBetweenItems(tr, at, made);
    if (!placed) return null;
    at = placed.pos;
  } else {
    if (!tr.doc.resolve(at).parent.canReplaceWith(tr.doc.resolve(at).index(), tr.doc.resolve(at).index(), made.type)) return null;
    tr.insert(at, made);
  }
  if (isList(made)) return joinAround(tr, at);
  if (isToggle(made)) openToggle(tr, at);
  return at;
}

/* ───────────────────────── Tab 과 Shift-Tab ───────────────────────── */

/** at 바로 앞 블록의 하위 맨 끝에 nodes 를 넣습니다. 하위를 가질 수 없는 블록(제목, 코드, 사진, 표)이면 그만둡니다. */
function nestUnder(tr: Transaction, at: number, nodes: PMNode[]): number | null {
  const host = tr.doc.resolve(at).nodeBefore;
  if (!host) return null;
  if (isParagraph(host)) {
    tr.insert(at, tr.doc.type.schema.nodes.indent.create(null, nodes));
    return at + 1;
  }
  if (isToggle(host)) {
    openToggle(tr, at - host.nodeSize);
    const end = at - 1;
    if (isHollow(host)) {
      tr.replaceWith(end - 2, end, nodes);
      return end - 2;
    }
    tr.insert(end, nodes);
    return end;
  }
  if (!isList(host) && !isHolder(host)) return null;
  const inside = isList(host) ? at - 2 : at - 1;
  const last = isList(host) ? host.lastChild!.lastChild! : host.lastChild!;
  // 하위에 같은 종류의 목록이 이미 있으면 그 목록에 잇습니다.
  if (isList(nodes[0]) && last.type === nodes[0].type) {
    tr.insert(inside - 1, nodes[0].content);
    return inside - 2;
  }
  tr.insert(inside, nodes);
  return inside;
}

export function indentUnit(tr: Transaction, pos: number): number | null {
  const $pos = tr.doc.resolve(pos);
  const node = $pos.nodeAfter;
  if (!node) return null;
  const { parent } = $pos;
  const index = $pos.index();
  if (isItem(node)) {
    if (index > 0) {
      const last = $pos.nodeBefore!.lastChild!;
      tr.delete(pos, pos + node.nodeSize);
      if (last.type === parent.type) {
        tr.insert(pos - 2, node);
        return pos - 2;
      }
      tr.insert(pos - 1, listLike(parent, [node]));
      return pos;
    }
    // 목록의 첫 항목은 목록 앞에 있는 블록의 하위로 갑니다.
    const listPos = $pos.before();
    const $list = tr.doc.resolve(listPos);
    const host = $list.nodeBefore;
    if (!host || (isPanel($list.parent) && $list.index() === 1) || (!isParagraph(host) && !isList(host) && !isHolder(host))) return null;
    if (parent.childCount === 1) tr.delete(listPos, listPos + parent.nodeSize);
    else tr.delete(pos, pos + node.nodeSize);
    const at = nestUnder(tr, listPos, [listLike(parent, [node])]);
    return at == null ? null : at + 1;
  }
  // 첫 블록이거나, 앞이 품은 블록의 글이면 이미 그 블록의 하위입니다.
  if (index === 0 || ((isPanel(parent) || isItem(parent)) && index === 1)) return null;
  const host = $pos.nodeBefore!;
  if (!isParagraph(host) && !isList(host) && !isHolder(host)) return null;
  let end = pos + node.nodeSize;
  const next = tr.doc.resolve(end).nodeAfter;
  const nodes = [node];
  if (isParagraph(node) && next && isIndent(next)) {
    nodes.push(next);
    end += next.nodeSize;
  }
  tr.delete(pos, end);
  const at = nestUnder(tr, pos, nodes);
  // 뒤에 있던 들여쓰기와 맞붙으면 하나로 잇습니다.
  if (at != null && isParagraph(host)) {
    const after = pos + tr.doc.nodeAt(pos)!.nodeSize;
    const more = tr.doc.resolve(after).nodeAfter;
    if (more && isIndent(more)) tr.join(after);
  }
  return at;
}

/** 목록 항목에 뒤따르던 항목과 블록을 하위로 붙입니다. */
function adopt(item: PMNode, list: PMNode, items: PMNode[], blocks: PMNode[]) {
  const kids = childrenOf(item);
  if (items.length) {
    const last = kids.at(-1)!;
    if (last.type === list.type) kids[kids.length - 1] = last.copy(last.content.append(Fragment.from(items)));
    else kids.push(listLike(list, items));
  }
  return item.copy(Fragment.from([...kids, ...blocks]));
}

export function outdentUnit(tr: Transaction, pos: number): number | null {
  const { schema } = tr.doc.type;
  const $pos = tr.doc.resolve(pos);
  const node = $pos.nodeAfter;
  if (!node) return null;
  let made: PMNode[]; // 바깥으로 나갈 블록
  let left: PMNode[]; // 안에 남을 앞 블록
  let trail: PMNode[]; // 뒤따르던 블록
  let holderPos: number;
  if (isItem(node)) {
    const list = $pos.parent;
    const $list = tr.doc.resolve($pos.before());
    if ($list.depth === 0) return null;
    const index = $pos.index();
    const items = childrenOf(list, 0, index);
    holderPos = $list.before();
    left = [...childrenOf($list.parent, 0, $list.index()), ...(items.length ? [list.copy(Fragment.from(items))] : [])];
    trail = childrenOf($list.parent, $list.index() + 1);
    const after = childrenOf(list, index + 1);
    if (isItem($list.parent)) {
      made = [listLike(list, [adopt(node, list, after, trail)])];
      trail = [];
    } else if (isIndent($list.parent)) made = [listLike(list, [adopt(node, list, after, [])])];
    else {
      made = [listLike(list, [node])];
      if (after.length) trail.unshift(listLike(list, after));
    }
  } else {
    if ($pos.depth === 0) return null;
    const end = isParagraph(node) ? partsOf(tr, pos)!.end : pos + node.nodeSize;
    const kids = isParagraph(node) ? partsOf(tr, pos)!.kids : [];
    holderPos = $pos.before();
    left = childrenOf($pos.parent, 0, $pos.index());
    trail = childrenOf($pos.parent, tr.doc.resolve(end).index());
    made = [node];
    if (isItem($pos.parent) && !isParagraph(node)) {
      made.push(...trail);
      trail = [];
    } else if (isItem($pos.parent) || isIndent($pos.parent)) {
      made.push(...indentOf(schema, [...kids, ...trail]));
      trail = [];
    } else made.push(...indentOf(schema, kids));
  }
  const holder = tr.doc.nodeAt(holderPos)!;
  if (isIndent(holder)) {
    const parts = [...indentOf(schema, left), ...made, ...indentOf(schema, trail)];
    tr.replaceWith(holderPos, holderPos + holder.nodeSize, parts);
    const at = holderPos + (left.length ? parts[0].nodeSize : 0);
    return isList(made[0]) ? joinAround(tr, at) : at;
  }
  if (isItem(holder)) {
    // 품고 있던 항목 바로 뒤, 같은 목록의 한 자리로 나옵니다. 목록이 아닌 블록이면 목록을 둘로 나눕니다.
    const outer = tr.doc.resolve(holderPos).parent;
    const kept = holder.copy(Fragment.from(left));
    tr.replaceWith(holderPos, holderPos + holder.nodeSize, kept);
    const after = holderPos + kept.nodeSize;
    if (made[0].type === outer.type) {
      tr.insert(after, made[0].firstChild!);
      return after;
    }
    const placed = insertBetweenItems(tr, after, made);
    if (!placed) return null;
    return isList(made[0]) ? placed.pos + 1 : placed.pos;
  }
  if (!isToggle(holder) && !isPanel(holder)) return null;
  // 토글, 콜아웃, 인용에서는 이 블록만 상자 뒤로 나오고 나머지는 상자에 남습니다.
  if (isPanel(holder) && !left.length) return null;
  const rest = [...left, ...trail];
  if (isToggle(holder) && rest.length === 1) rest.push(schema.nodes.paragraph.create());
  const kept = holder.copy(Fragment.from(rest));
  tr.replaceWith(holderPos, holderPos + holder.nodeSize, [kept, ...made]);
  const at = holderPos + kept.nodeSize;
  return isList(made[0]) ? joinAround(tr, at) : at;
}

/** 고른 블록들을 차례로 들여 쓰거나 내어 씁니다. 옮길 수 있는 것이 없으면 null 입니다. */
export function shiftSelection(state: EditorState, dir: 1 | -1): Transaction | null {
  const units = topUnits(state);
  if (!units.length) return null;
  const { tr, selection: sel } = state;
  const placed = units.map(({ pos }) => pos);
  let moved = false;
  // 내어쓰기는 뒤에서부터 해야 앞 블록이 뒤 블록을 하위로 데려가지 않습니다.
  const order = units.map((_, i) => i);
  if (dir < 0) order.reverse();
  for (const i of order) {
    const steps = tr.mapping.maps.length;
    const at = (dir > 0 ? indentUnit : outdentUnit)(tr, placed[i]);
    if (at == null) continue;
    moved = true;
    const { mapping } = tr;
    // 앞쪽 블록의 자리는 뒤쪽을 고쳐도 그대로입니다.
    placed.forEach((pos, k) => { placed[k] = k === i ? at : k < i ? pos : mapping.slice(steps).map(pos); });
  }
  if (!moved) return null;
  keepOpen(state, tr, units, placed);
  const last = units.length - 1;
  if (sel instanceof BlockSelection) return tr.setSelection(pick(tr.doc, placed[0], placed[last]));
  if (sel instanceof NodeSelection) return tr.setSelection(NodeSelection.create(tr.doc, placed[0]));
  const clamp = (pos: number) => Math.max(0, Math.min(tr.doc.content.size, pos));
  const from = clamp(placed[0] + Math.max(1, sel.from - units[0].pos));
  const to = clamp(placed[last] + Math.max(1, sel.to - units[last].pos));
  return tr.setSelection(TextSelection.between(tr.doc.resolve(from), tr.doc.resolve(Math.max(from, to))));
}

/* ───────────────────────── Enter ───────────────────────── */

export function enterKey(state: EditorState): Transaction | null {
  const { tr } = state;
  if (!(state.selection instanceof TextSelection) || inTable(tr, state.selection.from)) return null;
  if (!state.selection.empty) tr.deleteSelection();
  const { $from } = tr.selection;
  const line = $from.parent;
  const { schema } = state;
  const paragraph = (text = Fragment.empty) => schema.nodes.paragraph.create(null, text);
  if ($from.depth < 2) return null;
  const holder = $from.node(-1);
  const index = $from.index(-1);
  const holderPos = $from.before(-1);
  const at = $from.parentOffset;
  const rest = line.content.cut(at);
  const cutRest = () => rest.size && tr.delete($from.pos, $from.end());

  if (line.type.name === 'accordionTitle') {
    if (!line.childCount && isHollow(holder)) {
      const pos = turnUnit(tr, holderPos, 'p');
      return pos == null ? null : putCaret(tr, pos);
    }
    if (at === 0 && line.childCount) return tr.insert(holderPos, paragraph());
    cutRest();
    const body = holderPos + 1 + tr.doc.nodeAt(holderPos)!.firstChild!.nodeSize;
    if (isOpen(state, holderPos)) {
      if (!isHollow(holder)) tr.insert(body, paragraph(rest));
      else if (rest.size) tr.insert(body + 1, rest);
      return openToggle(putCaret(tr, body), holderPos);
    }
    const after = holderPos + tr.doc.nodeAt(holderPos)!.nodeSize;
    const { color } = holder.attrs;
    tr.insert(after, schema.nodes.accordion.create({ color }, [schema.nodes.accordionTitle.create(null, rest), paragraph()]));
    return putCaret(tr, after);
  }

  if (holder.type.name === 'blockquote' && index === 0 && holder.childCount === 1 && isParagraph(line)) {
    if (!line.childCount) {
      const pos = turnUnit(tr, holderPos, 'p');
      return pos == null ? null : putCaret(tr, pos);
    }
    cutRest();
    const after = holderPos + tr.doc.nodeAt(holderPos)!.nodeSize;
    return putCaret(tr.insert(after, paragraph(rest)), after);
  }

  // 인용은 짧은 상자라, 안에 목록이나 줄을 더 적은 뒤 마지막 빈 줄에서 Enter 를 누르면 밖으로 나옵니다.
  if (inQuote($from) && !line.childCount && index > 0 && index === holder.childCount - 1) {
    const pos = outdentUnit(tr, $from.before());
    return pos == null ? null : putCaret(tr, pos);
  }

  // 토글, 콜아웃, 들여쓰기 안의 빈 줄은 밖으로 나가지 않습니다. 목록 항목에 들여 쓴 문단은 새 항목이 아니라 문단으로 이어집니다.
  if ((isParagraph(line) && isHolder(holder) && !line.childCount) || (isItem(holder) && index > 0 && !line.type.spec.code)) {
    return tr.split(tr.selection.from, 1, at === line.content.size ? [{ type: schema.nodes.paragraph }] : undefined);
  }
  return null;
}

/* ───────────────────────── Backspace ───────────────────────── */

/** at 바로 앞에 보이는 마지막 줄 */
function lineBefore(state: EditorState, doc: PMNode, at: number): { end: number; node: PMNode } | null {
  let node = doc.resolve(at).nodeBefore;
  while (node && !node.isTextblock) {
    if (isToggle(node) && !isOpen(state, at - node.nodeSize)) {
      at = at - node.nodeSize + 1 + node.firstChild!.nodeSize;
      node = node.firstChild;
    } else if (isList(node) || isItem(node) || isHolder(node)) {
      at -= 1;
      node = node.lastChild;
    } else return null;
  }
  return node && node.type.name !== 'rawBlock' ? { end: at - 1, node } : null;
}

/** 다른 줄의 글을 line 뒤에 이을 때의 모양. 토글 제목과 코드에는 글자만 들어갑니다. */
function textFor(line: PMNode, text: Fragment) {
  if (isParagraph(line) || line.type.name === 'heading' || !text.size) return text;
  return onlyText(text) ? Fragment.from(line.type.schema.text(plain(text, line.type.name === 'codeBlock' ? '\n' : ' '))) : null;
}

/** 줄 끝에서 Delete 를 누르면 다음에 보이는 블록의 글이 올라옵니다. */
export function deleteKey(state: EditorState): Transaction | null {
  const { tr, selection: sel } = state;
  const { $from } = sel;
  const line = $from.parent;
  if (!(sel instanceof TextSelection) || !sel.empty || $from.parentOffset < line.content.size || line.type.spec.code || line.type.name === 'rawBlock' || inTable(tr, sel.from)) return null;
  const units = allUnits(tr.doc);
  const here = units.findLastIndex((u) => u.pos < sel.from);
  const hidden = isToggle(units[here].node) && !isOpen(state, units[here].pos) ? units[here].pos + units[here].node.nodeSize : 0;
  const next = units.slice(here + 1).find((u) => u.pos >= hidden);
  // 보통 문단끼리와 목록 항목끼리는 편집기의 기본 동작이 잇습니다.
  if (!next || inTable(tr, next.pos) || !lineOf(next.node) || next.node.type.spec.code) return null;
  if ((isParagraph(line) && next.node.isTextblock && next.pos === $from.after()) || (isItem(next.node) && isItem(units[here].node))) return null;
  const text = textFor(line, lineOf(next.node)!.content);
  const at = text && turnUnit(tr, next.pos, 'p');
  if (at == null || !text) return null;
  const end = at + tr.doc.nodeAt(at)!.nodeSize;
  const after = tr.doc.resolve(end).nodeAfter;
  if (after && isIndent(after)) tr.delete(at, end);
  else removeUnit(tr, at);
  if (text.size) tr.insert(sel.from, text);
  return tr.setSelection(TextSelection.create(tr.doc, sel.from));
}

export function backspaceKey(state: EditorState): Transaction | null {
  const { tr, selection: sel } = state;
  if (!(sel instanceof TextSelection) || !sel.empty || sel.$from.parentOffset > 0 || inTable(tr, sel.from)) return null;
  const { $from } = sel;
  const line = $from.parent;
  const unit = unitAt($from);
  if (!unit || line.type.name === 'codeBlock' || line.type.name === 'rawBlock') return null;
  // 1. 글 앞에서 누르면 먼저 본문이 됩니다.
  if (unit.node !== line || line.type.name === 'heading') {
    const pos = turnUnit(tr, unit.pos, 'p');
    return pos == null ? null : putCaret(tr, pos);
  }
  if (!isParagraph(line)) return null;
  // 2. 들여 쓴 블록의 마지막 줄이면 한 단계 바깥으로 나옵니다.
  const $pos = tr.doc.resolve(unit.pos);
  const end = partsOf(tr, unit.pos)!.end;
  if ($pos.depth > 0 && (end === $pos.end() || (isIndent($pos.parent) && $pos.index() === 0))) {
    const at = outdentUnit(tr, unit.pos);
    if (at != null) return putCaret(tr, at);
  }
  // 3. 앞줄과 잇습니다. 앞이 보통 문단이면 편집기의 기본 동작에 맡깁니다.
  const prev = $pos.nodeBefore;
  if (!prev || (prev.isTextblock && prev.type.name !== 'accordionTitle')) return null;
  const before = lineBefore(state, tr.doc, unit.pos);
  if (!before) return null;
  const text = textFor(before.node, line.content);
  if (!text) return null;
  tr.delete(unit.pos, unit.pos + line.nodeSize);
  if (text.size) tr.insert(before.end, text);
  return tr.setSelection(TextSelection.create(tr.doc, before.end));
}

/** 블록 메뉴의 종류 바꾸기. pos 의 블록 하나만 바꿉니다. */
export function turnTo(state: EditorState, pos: number, id: TurnId): Transaction | null {
  const { tr } = state;
  if (idOf(tr, pos) === id) return null;
  const at = turnUnit(tr, pos, id);
  return at == null ? null : putCaret(tr, at, Infinity);
}

/* ───────────────────────── 코드 안의 Tab ───────────────────────── */

/** 코드에서는 고른 줄을 모두 두 칸씩 밀고 당깁니다. 커서만 있으면 그 자리에 두 칸을 넣습니다. */
export function shiftCode(state: EditorState, dir: 1 | -1): Transaction | null {
  const { $from, $to, empty, from, to } = state.selection;
  if (!$from.sameParent($to) || !$from.parent.type.spec.code) return null;
  const { tr } = state;
  if (empty && dir > 0) return tr.insertText('  ');
  const base = $from.start();
  const text = $from.parent.textContent;
  const starts: number[] = [];
  let at = from === base ? 0 : text.lastIndexOf('\n', from - base - 1) + 1;
  while (at >= 0 && (at < to - base || !starts.length)) {
    starts.push(at);
    const next = text.indexOf('\n', at);
    if (next < 0) break;
    at = next + 1;
  }
  for (const start of starts.toReversed()) {
    if (dir > 0) tr.insertText('  ', base + start);
    else {
      const cut = /^(?:\t| {1,2})/.exec(text.slice(start))?.[0].length ?? 0;
      if (cut) tr.delete(base + start, base + start + cut);
    }
  }
  if (!empty) tr.setSelection(TextSelection.create(tr.doc, dir > 0 && from === base + starts[0] ? from : tr.mapping.map(from), tr.mapping.map(to)));
  return tr;
}

/* ───────────────────────── 입력 규칙과 메뉴가 쓰는 입구 ───────────────────────── */

/** 커서가 든 블록을 id 로 바꾸고 커서를 글 맨 앞에 둡니다. */
export function turnHere(tr: Transaction, id: TurnId, opts?: { language?: string | null; checked?: boolean }) {
  const listed = listInQuote(tr, id, opts);
  if (listed) return listed;
  const unit = unitAt(tr.selection.$from);
  const at = unit && turnUnit(tr, unit.pos, id, opts);
  return at == null ? null : putCaret(tr, at);
}

/** / 메뉴에서 고른 블록. 빈 줄이면 그 줄이 바뀌고, 글이 있으면 아래에 새 블록이 생깁니다. `/전환` 으로 고르면 글이 있어도 그 줄이 바뀝니다. */
export function chooseBlock(state: EditorState, id: TurnId, turn: boolean): Transaction | null {
  const { tr } = state;
  const { $from } = tr.selection;
  const unit = unitAt($from);
  if (!unit) return null;
  // 인용의 빈 줄에서 목록을 고르면 인용 안에 생깁니다.
  const blank = (!$from.nodeBefore || isBreak($from.nodeBefore)) && (!$from.nodeAfter || isBreak($from.nodeAfter));
  if ((turn || blank) && listInQuote(tr, id)) return tr;
  const pos = lineUnit(tr, unit.pos, id);
  if (turn || !$from.parent.childCount) {
    const at = idOf(tr, pos) === id ? pos : turnUnit(tr, pos, id);
    return at == null ? null : putCaret(tr, at, $from.parentOffset);
  }
  const at = insertBelow(tr, isToggle(unit.node) && isOpen(state, unit.pos), unit.pos, id);
  return at == null ? null : putCaret(tr, at);
}

/** 토글 제목에서는 사진이나 표를 넣을 수 없어서, 토글을 펼치고 안쪽 첫 줄로 내려갑니다. */
export function leaveTitle(state: EditorState): Transaction | null {
  const { $from } = state.selection;
  if ($from.parent.type.name !== 'accordionTitle') return null;
  const { tr } = state;
  const body = $from.after();
  if (!isBlank(tr.doc.nodeAt(body))) tr.insert(body, state.schema.nodes.paragraph.create());
  return openToggle(putCaret(tr, body), $from.before(-1));
}
