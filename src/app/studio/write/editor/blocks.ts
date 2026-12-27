/**
 * 노션처럼 블록을 다루는 규칙: 블록 한 칸이 무엇인지, 블록 메뉴와 끌어 놓기가 쓰는 자리 계산.
 * 들여쓰기, 종류 바꾸기, Enter 와 Backspace 는 nest.ts 가 맡습니다.
 *
 * 블록 한 칸(unit)
 *   - 문단, 제목, 코드, 표, 사진 줄 하나
 *   - 목록 항목 하나 (하위 블록을 품은 채로. 목록 전체는 칸이 아닙니다)
 *   - 토글, 콜아웃, 인용 하나. 토글의 제목과 콜아웃, 인용의 첫 문단은 그 블록의 글이고, 나머지는 저마다 한 칸입니다.
 *   - 들여쓰기 묶음(indent)은 칸이 아니고 안의 블록들이 칸입니다.
 */
import type { Node as PMNode, ResolvedPos } from '@tiptap/pm/model';
import { NodeSelection, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import { isToggle } from './toggles';

export type Unit = { pos: number; node: PMNode; depth: number };

export const isList = (n: PMNode) => n.type.name === 'bulletList' || n.type.name === 'orderedList';
export const isItem = (n: PMNode) => n.type.name === 'listItem';
export const isIndent = (n: PMNode) => n.type.name === 'indent';
export const isPanel = (n: PMNode) => n.type.name === 'blockquote' || n.type.name === 'questionCallout';
/** 블록을 품는 블록 */
export const isHolder = (n: PMNode) => isToggle(n) || isPanel(n) || isIndent(n);
const isParagraph = (n: PMNode) => n.type.name === 'paragraph';

/** parent 의 index 번째 블록이 따로 한 칸인지. 아니면 품은 블록의 글이거나 묶음입니다. */
function standsAlone(node: PMNode, parent: PMNode, index: number) {
  if (isItem(node)) return true;
  if (isList(node) || isIndent(node)) return false;
  if (parent.type.name === 'doc' || isIndent(parent)) return true;
  if (isItem(parent) || isToggle(parent)) return index > 0;
  return isPanel(parent) && (index > 0 || !isParagraph(node));
}

/** $pos 가 든 블록 한 칸 */
export function unitAt($pos: ResolvedPos): Unit | null {
  for (let d = $pos.depth; d > 0; d--) {
    if (standsAlone($pos.node(d), $pos.node(d - 1), $pos.index(d - 1))) return { pos: $pos.before(d), node: $pos.node(d), depth: d };
  }
  return null;
}

/** 지금 선택이 든 블록 한 칸 */
export function currentUnit(state: EditorState): Unit | null {
  const sel = state.selection;
  if (sel instanceof NodeSelection && sel.node.isBlock && !isList(sel.node) && !isIndent(sel.node)) {
    return { pos: sel.from, node: sel.node, depth: state.doc.resolve(sel.from).depth + 1 };
  }
  return unitAt(sel.$from);
}

/** 문서의 모든 블록 칸을 깊이와 함께 늘어놓습니다. 손잡이와 끌어 놓기가 씁니다. */
export function allUnits(doc: PMNode): Unit[] {
  const out: Unit[] = [];
  const walk = (node: PMNode, pos: number, depth: number) => {
    node.forEach((child, offset, index) => {
      const at = pos + offset;
      if (standsAlone(child, node, index)) out.push({ pos: at, node: child, depth: depth + 1 });
      if (isList(child) || isItem(child) || isHolder(child)) walk(child, at + 1, depth + 1);
    });
  };
  walk(doc, 0, 0);
  return out;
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

/** 품고 있는 마지막 하나를 빼도 상자는 남아야 해서 빈 줄을 채웁니다. 들여쓰기 묶음과 목록은 함께 없앱니다. */
export function removeUnit(tr: Transaction, pos: number, end = pos + tr.doc.nodeAt(pos)!.nodeSize) {
  let $pos = tr.doc.resolve(pos);
  if ($pos.parent.isTextblock) return tr.delete(pos, end);
  while ((isIndent($pos.parent) || isList($pos.parent)) && $pos.start() === pos && $pos.end() === end) {
    pos = $pos.before();
    end = $pos.after();
    $pos = tr.doc.resolve(pos);
  }
  const rest = $pos.parent.childCount - (tr.doc.resolve(end).index() - $pos.index());
  const least = isToggle($pos.parent) ? 1 : 0;
  if (rest <= least) tr.replaceWith(pos, end, tr.doc.type.schema.nodes.paragraph.create());
  else tr.delete(pos, end);
  return tr;
}

/**
 * 목록 항목 사이(boundary)에 목록이 아닌 블록을 넣습니다. 목록을 그 자리에서 둘로 나누고 사이에 둡니다.
 * 목록의 처음이나 끝이면 나누지 않고 목록 앞이나 뒤에 둡니다.
 */
export function insertBetweenItems(tr: Transaction, boundary: number, nodes: PMNode | PMNode[]): { tr: Transaction; pos: number } | null {
  const $b = tr.doc.resolve(boundary);
  const list = $b.parent;
  if (!isList(list)) return null;
  const index = $b.index();
  if (index === 0) {
    const at = $b.before();
    tr.insert(at, nodes);
    return { tr, pos: at };
  }
  if (index >= list.childCount) {
    const at = $b.after();
    tr.insert(at, nodes);
    return { tr, pos: at };
  }
  tr.split(boundary, 1);
  const at = boundary + 1;
  // 번호 목록이면 나뉜 뒤쪽 목록의 시작 번호를 이어 줍니다.
  if (list.type.name === 'orderedList') tr.setNodeMarkup(at, undefined, { ...list.attrs, start: (list.attrs.start ?? 1) + index });
  tr.insert(at, nodes);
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
    // 접힌 토글 안의 블록은 화면에 없습니다.
    if (!rect.height || (!includeGaps && (y < rect.top || y >= rect.bottom))) continue;
    // 문단 사이의 여백도 가까운 블록에 붙입니다. 겹치는 영역은 안쪽 블록이 우선입니다.
    let gap = Math.max(rect.top - y, y - rect.bottom, 0);
    // 토글과 콜아웃은 첫 줄과 아래 테두리 근처에서만 상자 자신이고, 그 사이 여백은 안의 블록 차지입니다.
    if (includeGaps && gap === 0 && isHolder(u.node)) {
      const line = holderLine(view, u);
      if (line && y > line.bottom && y < rect.bottom - 10) gap = Math.min(y - line.bottom, rect.bottom - y);
    }
    const inner = best && (u.depth > best.unit.depth || (u.depth === best.unit.depth && rect.height < best.rect.height));
    if (gap < distance || (gap === 0 && inner)) {
      best = { unit: u, rect };
      distance = gap;
    }
  }
  return best;
}

/** 토글의 제목 줄이나 콜아웃, 인용의 첫 문단이 놓인 자리 */
function holderLine(view: EditorView, u: Unit) {
  const dom = view.nodeDOM(u.pos + 1);
  return dom instanceof HTMLElement ? dom.getBoundingClientRect() : null;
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
  const line = isToggle(u.node) || isPanel(u.node) ? view.nodeDOM(u.pos + 1) : null;
  const first = isItem(u.node) ? ((dom.firstElementChild as HTMLElement | null) ?? dom) : line instanceof HTMLElement ? line : dom;
  const rect = first.getBoundingClientRect();
  const style = getComputedStyle(first);
  const top = rect.top + (parseFloat(style.paddingTop) || 0);
  return { top: rect.top, mid: top + Math.min(parseFloat(style.lineHeight) || 28, rect.height) / 2 };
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
  // 펼친 토글의 제목 아래에 놓으면 그 토글의 첫 블록이 됩니다.
  const title = isToggle(unit.node) && unit.pos !== source.pos ? holderLine(view, unit) : null;
  if (title && y < rect.bottom - 10) {
    const top = y < title.top + title.height / 2;
    const opened = unit.node.childCount > 1 && !!(view.nodeDOM(unit.pos + 1 + unit.node.firstChild!.nodeSize) as HTMLElement | null)?.getBoundingClientRect().height;
    if (!top && opened) return { unit, where: 'child', top: title.bottom, left: title.left, width: root.right - title.left };
    return { unit, where: top ? 'before' : 'after', top: top ? rect.top : rect.bottom, left, width: root.right - left };
  }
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
        const listType = state.doc.resolve(isItem(item) ? unit.pos : source.pos).parent.type;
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
  if ((srcItem || isIndent($src.parent)) && $src.parent.childCount === 1) {
    from = $src.before();
    to = $src.after();
  }
  const mFrom = tr.mapping.map(from, 1);
  const mTo = tr.mapping.map(to, -1);
  // 넣은 자리가 빼는 범위 안이면(빈 목록을 통째로 지우는 경우 등) 그만둡니다.
  const mPlaced = placedAt;
  if (mPlaced >= mFrom && mPlaced < mTo) return null;
  removeUnit(tr, mFrom, mTo);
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
