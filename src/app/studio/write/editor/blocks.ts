/**
 * 노션처럼 블록을 다루는 규칙: 블록 한 칸이 무엇인지, 들여쓰기(Tab, Shift-Tab), 목록 항목을 다른 블록으로 바꾸기, 끌어 놓기.
 *
 * 블로그 글은 마크다운이라 들여쓰기는 목록 안에서만 됩니다. 그래서 노션의 "블록 아래 블록" 은
 * "목록 항목 안의 블록" 으로 옮겨 적습니다. 목록 항목 안에는 첫 문단 뒤로 코드, 인용, 문단, 하위 목록이 들어갈 수 있고,
 * 마크다운으로도 그대로 들여 써져 블로그에서도 같은 자리에 그려집니다.
 *
 * 블록 한 칸(unit)
 *   - 맨 위의 블록 하나 (문단, 제목, 코드, 인용, 표, 목록 전체는 아님)
 *   - 목록 항목 하나 (하위 항목을 품은 채로)
 *   - 목록 항목 안에서 첫 문단 뒤에 오는 블록 하나 (코드, 인용, 문단 등. 하위 목록 자체는 칸이 아니고 그 항목들이 칸입니다)
 */
import type { Node as PMNode, ResolvedPos, Schema } from '@tiptap/pm/model';
import { Fragment } from '@tiptap/pm/model';
import { NodeSelection, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';

export type Unit = { pos: number; node: PMNode; depth: number };

const isList = (n: PMNode) => n.type.name === 'bulletList' || n.type.name === 'orderedList';
const isItem = (n: PMNode) => n.type.name === 'listItem';

/** $pos 가 든 블록 한 칸 */
export function unitAt($pos: ResolvedPos): Unit | null {
  for (let d = $pos.depth; d > 0; d--) {
    const node = $pos.node(d);
    const parent = $pos.node(d - 1);
    if (isItem(node)) return { pos: $pos.before(d), node, depth: d };
    if (isItem(parent) && $pos.index(d - 1) > 0 && !isList(node)) return { pos: $pos.before(d), node, depth: d };
    if (d === 1 && !isList(node)) return { pos: $pos.before(d), node, depth: d };
  }
  return null;
}

/** 지금 선택이 든 블록 한 칸 */
export function currentUnit(state: EditorState): Unit | null {
  const sel = state.selection;
  if (sel instanceof NodeSelection && sel.node.isBlock && !isList(sel.node)) {
    return { pos: sel.from, node: sel.node, depth: state.doc.resolve(sel.from).depth + 1 };
  }
  return unitAt(sel.$from);
}

/** 문서의 모든 블록 칸을 깊이와 함께 늘어놓습니다. 손잡이와 끌어 놓기가 씁니다. */
export function allUnits(doc: PMNode): Unit[] {
  const out: Unit[] = [];
  const walk = (node: PMNode, pos: number, depth: number, inItem: boolean) => {
    node.forEach((child, offset, index) => {
      const at = pos + offset;
      if (isList(child)) {
        walk(child, at + 1, depth + 1, false);
      } else if (isItem(child)) {
        out.push({ pos: at, node: child, depth: depth + 1 });
        walk(child, at + 1, depth + 1, true);
      } else if (!inItem || index > 0) {
        out.push({ pos: at, node: child, depth: depth + 1 });
      }
    });
  };
  walk(doc, 0, 0, false);
  return out;
}

/* ───────────────────────── 목록 항목을 다른 블록으로 ───────────────────────── */

/**
 * 목록 항목을 같은 들여쓰기의 다른 블록으로 바꿉니다. 노션에서 글머리 항목을 코드나 글로 바꿀 때처럼
 * 앞뒤 항목은 목록으로 남고, 바뀐 블록은 그 사이 같은 자리에 들어갑니다. 항목이 품고 있던 하위 블록은 바로 뒤에 둡니다.
 */
export function turnItemInto(tr: Transaction, itemPos: number, make: (first: PMNode, schema: Schema) => PMNode, caret?: number): Transaction | null {
  const item = tr.doc.nodeAt(itemPos);
  if (!item || !isItem(item)) return null;
  const $item = tr.doc.resolve(itemPos);
  const list = $item.parent;
  const listPos = $item.before();
  const index = $item.index();
  const before: PMNode[] = [];
  const after: PMNode[] = [];
  list.forEach((c, _o, i) => (i < index ? before : i > index ? after : []).push(c));
  const block = make(item.firstChild!, tr.doc.type.schema);
  const rest: PMNode[] = [];
  item.forEach((c, _o, i) => i > 0 && rest.push(c));
  const parts: PMNode[] = [];
  if (before.length) parts.push(list.type.create(list.attrs, before));
  parts.push(block, ...rest);
  if (after.length) parts.push(list.type.create({ ...list.attrs, ...(list.attrs.start != null ? { start: (list.attrs.start ?? 1) + index + 1 } : {}) }, after));
  tr.replaceWith(listPos, listPos + list.nodeSize, Fragment.from(parts));
  const blockPos = listPos + (before.length ? parts[0].nodeSize : 0);
  const inside = Math.min(blockPos + 1 + (caret ?? 0), blockPos + block.nodeSize - 1);
  if (block.type.name === 'accordion' || block.type.name === 'questionCallout') {
    tr.setSelection(TextSelection.near(tr.doc.resolve(inside + 1)));
  } else {
    tr.setSelection(block.isTextblock ? TextSelection.create(tr.doc, inside) : NodeSelection.create(tr.doc, blockPos));
  }
  return tr;
}

/** 지금 커서가 목록 항목의 첫 문단에 있으면 그 항목 자리 */
export function itemOfFirstParagraph(state: EditorState): number | null {
  const { $from } = state.selection;
  const d = $from.depth;
  if (d < 2 || !$from.parent.isTextblock) return null;
  const item = $from.node(d - 1);
  if (!isItem(item) || $from.index(d - 1) !== 0) return null;
  return $from.before(d - 1);
}

/* ───────────────────────── 들여쓰기와 내어쓰기 ───────────────────────── */

/** 바로 앞 형제가 목록이면, 이 블록을 그 목록 마지막 항목의 하위 블록으로 넣습니다. (노션의 Tab) */
export function indentUnit(state: EditorState): Transaction | null {
  const u = currentUnit(state);
  if (!u || isItem(u.node)) return null;
  const $u = state.doc.resolve(u.pos);
  const index = $u.index();
  if (index === 0) return null;
  const prev = $u.parent.child(index - 1);
  if (!isList(prev)) return null;
  // 앞 목록은 u.pos 에서 끝납니다. 목록 닫기(1)와 마지막 항목 닫기(1) 안쪽이 마지막 항목의 끝입니다.
  const insertAt = u.pos - 2;
  const tr = state.tr.delete(u.pos, u.pos + u.node.nodeSize).insert(insertAt, u.node);
  const offset = state.selection.from - u.pos;
  tr.setSelection(state.selection instanceof NodeSelection ? NodeSelection.create(tr.doc, insertAt) : TextSelection.near(tr.doc.resolve(insertAt + offset)));
  return tr;
}

/** 목록 항목 안의 하위 블록을 그 항목 바로 뒤, 한 단계 바깥으로 꺼냅니다. (노션의 Shift-Tab) */
export function outdentUnit(state: EditorState): Transaction | null {
  const u = currentUnit(state);
  if (!u || isItem(u.node)) return null;
  const $u = state.doc.resolve(u.pos);
  if (!isItem($u.parent)) return null;
  const itemPos = $u.before();
  const item = $u.parent;
  const offset = state.selection.from - u.pos;
  // 항목 뒤 칸에 넣기: 목록을 그 항목 뒤에서 나누고 사이에 둡니다.
  let tr = state.tr.delete(u.pos, u.pos + u.node.nodeSize);
  const boundary = tr.mapping.map(itemPos + item.nodeSize);
  const placed = insertBetweenItems(tr, boundary, u.node);
  if (!placed) return null;
  tr = placed.tr;
  tr.setSelection(state.selection instanceof NodeSelection ? NodeSelection.create(tr.doc, placed.pos) : TextSelection.near(tr.doc.resolve(placed.pos + offset)));
  return tr;
}

/**
 * 목록 항목 사이(boundary)에 목록이 아닌 블록을 넣습니다. 목록을 그 자리에서 둘로 나누고 사이에 둡니다.
 * 목록의 처음이나 끝이면 나누지 않고 목록 앞이나 뒤에 둡니다.
 */
function insertBetweenItems(tr: Transaction, boundary: number, node: PMNode): { tr: Transaction; pos: number } | null {
  const $b = tr.doc.resolve(boundary);
  const list = $b.parent;
  if (!isList(list)) return null;
  const index = $b.index();
  if (index === 0) {
    const at = $b.before();
    tr.insert(at, node);
    return { tr, pos: at };
  }
  if (index >= list.childCount) {
    const at = $b.after();
    tr.insert(at, node);
    return { tr, pos: at };
  }
  tr.split(boundary, 1);
  const at = boundary + 1;
  tr.insert(at, node);
  // 번호 목록이면 나뉜 뒤쪽 목록의 시작 번호를 이어 줍니다.
  const second = tr.doc.nodeAt(at + node.nodeSize);
  if (second && second.type.name === 'orderedList') tr.setNodeMarkup(at + node.nodeSize, undefined, { ...second.attrs, start: (list.attrs.start ?? 1) + index });
  return { tr, pos: at };
}

/* ───────────────────────── 끌어 놓기 ───────────────────────── */

/** 속도는 초당 픽셀입니다. 가장자리 쪽으로 갈수록 빨라집니다. */
export function edgeSpeed(y: number, top: number, bottom: number) {
  const band = Math.min(96, (bottom - top) / 5);
  if (band <= 0) return 0;
  const strength = (distance: number) => Math.max(0, 1 - Math.max(0, distance) / band) ** 2;
  return 1050 * (strength(bottom - y) - strength(y - top));
}

export type Drop = { unit: Unit; where: 'before' | 'after' | 'child'; top: number; left: number; width: number };

/** 화면 좌표에 있는 가장 안쪽 블록 칸. 줄의 왼쪽 여백(손잡이 자리)에서도 잡힙니다. */
export function unitAtPoint(view: EditorView, y: number, includeGaps = false): { unit: Unit; rect: DOMRect } | null {
  let best: { unit: Unit; rect: DOMRect } | null = null;
  let distance = Infinity;
  for (const u of allUnits(view.state.doc)) {
    const dom = view.nodeDOM(u.pos);
    if (!(dom instanceof HTMLElement)) continue;
    const rect = dom.getBoundingClientRect();
    if (!includeGaps && (y < rect.top || y >= rect.bottom)) continue;
    // 문단 사이의 여백도 가까운 블록에 붙입니다. 겹치는 영역은 안쪽 블록이 우선입니다.
    const gap = Math.max(rect.top - y, y - rect.bottom, 0);
    const inner = best && (u.depth > best.unit.depth || (u.depth === best.unit.depth && rect.height < best.rect.height));
    if (gap < distance || (gap === 0 && inner)) {
      best = { unit: u, rect };
      distance = gap;
    }
  }
  return best;
}

/** 블록 칸 DOM 에서 손잡이와 놓을 선이 붙을 왼쪽 끝. 목록 항목은 글머리표 앞에서 시작합니다. */
export function unitLeft(view: EditorView, u: Unit, rect = (view.nodeDOM(u.pos) as HTMLElement).getBoundingClientRect()) {
  if (!isItem(u.node)) return rect.left;
  const list = (view.nodeDOM(u.pos) as HTMLElement).parentElement;
  return list ? list.getBoundingClientRect().left : rect.left;
}

/** 첫 줄 높이. 목록 항목은 하위 항목을 빼고 첫 문단만 봅니다. */
export function firstLineBox(view: EditorView, u: Unit) {
  const dom = view.nodeDOM(u.pos) as HTMLElement;
  const first = isItem(u.node) ? ((dom.firstElementChild as HTMLElement | null) ?? dom) : dom;
  const rect = first.getBoundingClientRect();
  const line = parseFloat(getComputedStyle(first).lineHeight) || 28;
  return { top: rect.top, mid: rect.top + Math.min(line, rect.height) / 2 };
}

/**
 * 끌고 있는 블록을 놓을 자리. 블록의 위쪽 절반이면 앞, 아래쪽 절반이면 뒤.
 * 목록 항목 뒤에 놓을 때 글머리표보다 한 칸 넘게 오른쪽으로 끌면 그 항목의 하위로 들어갑니다(노션처럼).
 */
export function dropAt(view: EditorView, x: number, y: number, source: Unit): Drop | null {
  const hit = unitAtPoint(view, y, true);
  if (!hit) return null;
  const root = view.dom.getBoundingClientRect();
  let { unit, rect } = hit;
  // 목록 항목은 첫 문단 줄을 기준으로 위아래를 가릅니다. 하위 항목 위라면 이미 더 안쪽 칸이 잡혀 있습니다.
  const first = isItem(unit.node) ? (view.nodeDOM(unit.pos) as HTMLElement).firstElementChild?.getBoundingClientRect() ?? rect : rect;
  let where: Drop['where'] = y < first.top + first.height / 2 ? 'before' : 'after';
  // 자기 자신이나 자기 안쪽에는 놓지 않습니다. 끌고 있는 블록 위라면 그 자리 그대로입니다.
  if (unit.pos >= source.pos && unit.pos < source.pos + source.node.nodeSize) {
    unit = source;
    rect = (view.nodeDOM(source.pos) as HTMLElement).getBoundingClientRect();
    where = y < rect.top + rect.height / 2 ? 'before' : 'after';
  }
  const left = unitLeft(view, unit, rect);
  if (isItem(unit.node) && where === 'after') {
    const text = (view.nodeDOM(unit.pos) as HTMLElement).getBoundingClientRect().left;
    const hasKids = unit.node.childCount > 1;
    // 하위 항목이 있는 항목 아래 = 하위 목록의 맨 앞, 또는 글머리표 오른쪽으로 끌었을 때
    if (y < rect.bottom && (hasKids || x > text + 24) && unit.pos !== source.pos) {
      return { unit, where: 'child', top: first.bottom, left: text, width: root.right - text };
    }
    return { unit, where, top: hasKids ? rect.bottom : first.bottom, left, width: root.right - left };
  }
  return { unit, where, top: where === 'before' ? rect.top : rect.bottom, left, width: root.right - left };
}

const isPhoto = (n: PMNode | null) => n?.type.name === 'image' || (n?.type.name === 'inlineHtml' && /^\s*<img\b/i.test(n.attrs.html));
const isBreak = (n: PMNode | null) => n?.type.name === 'softBreak' || n?.type.name === 'hardBreak';

/** 사진만 있는 문단은 통째로 옮기고, 다른 내용이 함께 있으면 사진 한 장만 꺼냅니다. */
export function photoUnit(state: EditorState, pos: number): Unit | null {
  if (pos < 0 || pos >= state.doc.content.size) return null;
  const node = state.doc.nodeAt(pos);
  if (!node || !isPhoto(node)) return null;
  const $pos = state.doc.resolve(pos);
  const unit = unitAt($pos);
  if (unit?.node === $pos.parent && unit.node.type.name === 'paragraph' && unit.node.childCount === 1) return unit;
  return { pos, node, depth: $pos.depth + 1 };
}

/** 놓기: 원래 자리에서 빼고 새 자리에 넣는 한 번의 바꿈 */
export function moveUnit(state: EditorState, source: Unit, drop: Drop): Transaction | null {
  const { unit, where } = drop;
  if (unit.pos === source.pos && where !== 'child') return null;
  if (unit.pos > source.pos && unit.pos < source.pos + source.node.nodeSize) return null;
  const tr = state.tr;
  const photo = isPhoto(source.node);
  const node = photo ? state.schema.nodes.paragraph.create(null, source.node) : source.node;
  const srcItem = isItem(node);

  // 1. 넣기 (원래 문서의 자리로 계산한 뒤, 빼는 자리를 매핑합니다)
  let placedAt = -1;
  if (where === 'child') {
    const item = unit.node;
    const inner = unit.pos + 1 + item.firstChild!.nodeSize; // 첫 문단 바로 뒤
    const second = item.childCount > 1 ? item.child(1) : null;
    if (srcItem) {
      if (second && isList(second)) {
        tr.insert(inner + 1, node);
        placedAt = inner + 1;
      } else {
        const $u = state.doc.resolve(unit.pos);
        const listType = $u.parent.type;
        tr.insert(inner, listType.create(listType.name === 'orderedList' ? { start: 1, tight: true } : { tight: true }, node));
        placedAt = inner + 1;
      }
    } else {
      tr.insert(inner, node);
      placedAt = inner;
    }
  } else {
    const at = where === 'before' ? unit.pos : unit.pos + unit.node.nodeSize;
    const $at = state.doc.resolve(at);
    if (isList($at.parent)) {
      if (srcItem) {
        tr.insert(at, node);
        placedAt = at;
      } else {
        const r = insertBetweenItems(tr, at, node);
        if (!r) return null;
        placedAt = r.pos;
      }
    } else if (srcItem) {
      // 목록 밖으로 꺼낸 항목은 원래 목록 종류의 목록 하나로 감쌉니다. 앞뒤가 같은 목록이면 잇습니다.
      const $s = state.doc.resolve(source.pos);
      const listType = $s.parent.type;
      const prev = $at.nodeBefore;
      const next = $at.nodeAfter;
      if (prev && prev.type === listType) {
        tr.insert(at - 1, node);
        placedAt = at - 1;
      } else if (next && next.type === listType) {
        tr.insert(at + 1, node);
        placedAt = at + 1;
      } else {
        tr.insert(at, listType.create(listType.name === 'orderedList' ? { start: 1, tight: true } : { tight: true }, node));
        placedAt = at + 1;
      }
    } else {
      tr.insert(at, node);
      placedAt = at;
    }
  }

  // 2. 빼기. 목록에서 마지막 항목이었으면 빈 목록이 남지 않게 목록째 뺍니다.
  let from = source.pos;
  let to = source.pos + source.node.nodeSize;
  const $src = state.doc.resolve(source.pos);
  if (photo) {
    // 다른 줄의 글이나 사진은 그대로 두고, 사진 한 장이 차지하던 줄만 정리합니다.
    const prev = $src.nodeBefore;
    const next = state.doc.resolve(to).nodeAfter;
    if (isBreak(next) && (!prev || isBreak(prev))) to++;
    else if (!next && isBreak(prev)) from--;
  }
  if (srcItem && $src.parent.childCount === 1) {
    from = $src.before();
    to = $src.after();
  }
  const mFrom = tr.mapping.map(from, 1);
  const mTo = tr.mapping.map(to, -1);
  // 넣은 자리가 빼는 범위 안이면(빈 목록을 통째로 지우는 경우 등) 그만둡니다.
  const mPlaced = placedAt;
  if (mPlaced >= mFrom && mPlaced < mTo) return null;
  tr.delete(mFrom, mTo);
  const afterDelete = tr.mapping.slice(tr.mapping.maps.length - 1).map(mPlaced);
  // 블록이 빠진 자리에서 같은 종류 목록 둘이 맞붙으면 하나로 잇습니다. (마크다운에서도 붙은 목록은 하나로 읽힙니다)
  const steps = tr.mapping.maps.length;
  joinLists(tr);
  const final = Math.min(tr.mapping.slice(steps).map(afterDelete), tr.doc.content.size);
  const moved = tr.doc.nodeAt(final);
  if (moved?.childCount === 1 && isPhoto(moved.firstChild)) tr.setSelection(NodeSelection.create(tr.doc, final + 1));
  else if (moved) tr.setSelection(moved.isTextblock ? TextSelection.create(tr.doc, final + 1) : NodeSelection.create(tr.doc, final));
  return tr;
}

/** 같은 종류 목록 둘이 맞붙어 있으면 하나로 잇습니다. */
function joinLists(tr: Transaction) {
  const seen = new Set<number>();
  for (let pass = 0; pass < 8; pass++) {
    let joined = false;
    tr.doc.descendants((node, at) => {
      if (joined) return false;
      if (!node.isBlock || node.isTextblock) return false;
      let off = 0;
      for (let i = 0; i < node.childCount - 1; i++) {
        const a = node.child(i);
        const b = node.child(i + 1);
        off += a.nodeSize;
        const gap = at + 1 + off;
        if (isList(a) && a.type === b.type && !seen.has(gap)) {
          tr.join(gap);
          seen.add(gap);
          joined = true;
          return false;
        }
      }
      return true;
    });
    if (!joined) break;
  }
}

/* ───────────────────────── 바꾸기 메뉴 ───────────────────────── */

export type TurnId = 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'quote' | 'question' | 'accordion' | 'code';
const TURN_IDS: readonly string[] = ['p', 'h1', 'h2', 'h3', 'h4', 'quote', 'question', 'accordion', 'code'];
export const isTurnId = (id: string): id is TurnId => TURN_IDS.includes(id);

/** 목록 항목을 노션처럼 같은 들여쓰기의 글, 제목, 인용, 궁금한 점, 코드로 바꿉니다. */
export function turnItemTo(state: EditorState | Transaction, itemPos: number, id: TurnId, language: string | null = null): Transaction | null {
  const tr = 'steps' in state ? state : state.tr;
  const caret = 'steps' in state ? 0 : state.selection.$from.parentOffset;
  return turnItemInto(
    tr,
    itemPos,
    (first, schema) => {
      const n = schema.nodes;
      switch (id) {
        case 'p':
          return first;
        case 'h1':
        case 'h2':
        case 'h3':
        case 'h4':
          return n.heading.create({ level: Number(id[1]) }, first.content);
        case 'quote':
          return n.blockquote.create(null, first);
        case 'accordion':
          return n.accordion.create(null, first);
        case 'question':
          return n.questionCallout.create(null, first);
        case 'code':
          return n.codeBlock.create({ language }, first.textContent ? schema.text(first.textContent) : null);
      }
    },
    id === 'code' ? 0 : caret,
  );
}
