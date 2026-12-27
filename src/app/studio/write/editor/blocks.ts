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
import { Fragment, type Node as PMNode, type ResolvedPos } from '@tiptap/pm/model';
import { NodeSelection, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import { BlockSelection, pick } from './blockSelection';
import { isToggle, openToggle, openToggles } from './toggles';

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
  if (sel instanceof BlockSelection) return sel.units[0] ?? null;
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

/** 블록 한 칸이 끝나는 자리. 문단에 들여 쓴 하위 블록이 있으면 그 묶음까지입니다. */
export function unitEnd(doc: PMNode, pos: number) {
  const node = doc.nodeAt(pos)!;
  const end = pos + node.nodeSize;
  const next = isParagraph(node) ? doc.resolve(end).nodeAfter : null;
  return next && isIndent(next) ? end + next.nodeSize : end;
}

/** from 과 to 사이에 온전히 든 블록 가운데 가장 바깥 것들 */
export function topsIn(doc: PMNode, from: number, to: number): Unit[] {
  let end = from;
  return allUnits(doc).filter((u) => {
    if (u.pos < end || u.pos >= to) return false;
    const next = unitEnd(doc, u.pos);
    if (next > to) return false;
    end = next;
    return true;
  });
}
/** 뒤에서부터 고치면 앞 블록의 자리가 밀리지 않습니다. */
export const insideOut = (units: Unit[]) => units.toReversed();

/** 목록에서 빼낸 항목들을 담을 같은 종류의 새 목록 */
export const listLike = (list: PMNode, items: PMNode[]) => list.type.create({ ...list.attrs, ...(list.type.name === 'orderedList' ? { start: 1 } : {}) }, items);

/** 고른 블록들을 문서에 바로 놓을 수 있는 모양으로 꺼냅니다. 이어진 목록 항목은 목록 하나로, 문단은 들여 쓴 하위와 함께 나옵니다. */
export function nodesOf(doc: PMNode, units: Unit[]): PMNode[] {
  const out: PMNode[] = [];
  let list: PMNode | null = null;
  for (const { pos, node } of units) {
    const { parent } = doc.resolve(pos);
    if (isItem(node)) {
      const last = out.at(-1);
      if (last && list === parent) out[out.length - 1] = last.copy(last.content.addToEnd(node));
      else out.push(listLike(parent, [node]));
    } else {
      out.push(node);
      const after = pos + node.nodeSize;
      if (unitEnd(doc, pos) > after) out.push(doc.nodeAt(after)!);
    }
    list = isItem(node) ? parent : null;
  }
  return out;
}

/** 블록들을 at 에 놓고 놓인 범위를 돌려줍니다. 같은 종류의 목록 안이면 항목으로 잇고, 다른 블록이면 목록을 나눕니다. */
export function insertBlocks(tr: Transaction, at: number, nodes: PMNode[]): { from: number; to: number } | null {
  const $at = tr.doc.resolve(at);
  const { parent } = $at;
  if (isList(parent) && nodes.every((n) => n.type === parent.type)) {
    const items = nodes.flatMap((n) => [...n.children]);
    tr.insert(at, items);
    return { from: at, to: at + items.reduce((sum, n) => sum + n.nodeSize, 0) };
  }
  const from = isList(parent) ? insertBetweenItems(tr, at, nodes)?.pos : at;
  if (from == null) return null;
  if (!isList(parent)) {
    if (!parent.canReplace($at.index(), $at.index(), Fragment.from(nodes))) return null;
    tr.insert(at, nodes);
  }
  return { from, to: from + nodes.reduce((sum, n) => sum + n.nodeSize, 0) };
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
export function dropAt(view: EditorView, x: number, y: number, sources: Unit[]): Drop | null {
  const hit = unitAtPoint(view, y, true);
  if (!hit) return null;
  const root = view.dom.getBoundingClientRect();
  let { unit, rect } = hit;
  // 목록 항목은 첫 문단 줄을 기준으로 위아래를 가릅니다. 하위 항목 위라면 이미 더 안쪽 칸이 잡혀 있습니다.
  const first = isItem(unit.node) ? (view.nodeDOM(unit.pos) as HTMLElement).firstElementChild?.getBoundingClientRect() ?? rect : rect;
  let where: Drop['where'] = y < first.top + first.height / 2 ? 'before' : 'after';
  // 자기 자신이나 자기 안쪽에는 놓지 않습니다. 끌고 있는 블록 위라면 그 자리 그대로입니다.
  const source = sources.find((u) => unit.pos >= u.pos && unit.pos < unitEnd(view.state.doc, u.pos));
  if (source) {
    unit = source;
    rect = (view.nodeDOM(source.pos) as HTMLElement).getBoundingClientRect();
    where = y < rect.top + rect.height / 2 ? 'before' : 'after';
  }
  const left = unitLeft(view, unit, rect);
  // 펼친 토글의 제목 아래에 놓으면 그 토글의 첫 블록이 됩니다.
  const title = isToggle(unit.node) && !source ? holderLine(view, unit) : null;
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
    if (y < rect.bottom && (hasKids || x > text + 24) && !source) {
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

/** 놓기: 원래 자리에서 빼고 새 자리에 넣는 한 번의 바꿈. copy 면 원래 것도 남깁니다. */
export function moveUnit(state: EditorState, source: Unit | Unit[], drop: Drop, copy = false): Transaction | null {
  const { doc, tr } = state;
  const { unit, where } = drop;
  const units = [source].flat();
  const photo = isPhoto(units[0].node);
  const ranges = units.map((u) => ({ from: u.pos, to: photo ? u.pos + u.node.nodeSize : unitEnd(doc, u.pos) }));
  const nodes = photo ? [state.schema.nodes.paragraph.create(null, units[0].node)] : nodesOf(doc, units);

  let at = where === 'before' ? unit.pos : unit.pos + unit.node.nodeSize;
  if (where === 'child') {
    at = unit.pos + 1 + unit.node.firstChild!.nodeSize;
    // 하위에 같은 종류의 목록이 있으면 그 목록의 맨 앞으로 들어갑니다.
    if (isList(nodes[0]) && nodes.length === 1 && unit.node.maybeChild(1)?.type === nodes[0].type) at += 1;
  } else if (where === 'after' && unitEnd(doc, unit.pos) > at) {
    // 하위가 있는 문단 바로 아래는 첫 번째 하위 자리입니다. 끌고 있는 블록이면 하위까지 지난 자리입니다.
    at = units.some((u) => u.pos === unit.pos) ? unitEnd(doc, unit.pos) : at + 1;
  }
  if (ranges.some(({ from, to }) => at > from && at < to)) return null;
  const joined = ranges.every(({ from }, i) => !i || from === ranges[i - 1].to);
  if (!copy && !photo && joined && at >= ranges[0].from && at <= ranges.at(-1)!.to) return null;

  // 넣은 뒤에 빼면 원래 문서의 자리를 그대로 매핑해 쓸 수 있습니다.
  const put = insertBlocks(tr, at, nodes);
  if (!put) return null;
  let placed = photo ? [put.from] : topsIn(tr.doc, put.from, put.to).map((u) => u.pos);
  const steps = tr.mapping.maps.length;
  if (!copy) {
    for (let { from, to } of ranges.toReversed()) {
      if (photo) {
        // 다른 줄의 글이나 사진은 그대로 두고, 사진 한 장이 차지하던 줄만 정리합니다.
        const prev = doc.resolve(from).nodeBefore;
        const next = doc.resolve(to).nodeAfter;
        if (isBreak(next) && (!prev || isBreak(prev))) to++;
        else if (!next && isBreak(prev)) from--;
      }
      removeUnit(tr, tr.mapping.map(from, 1), tr.mapping.map(to, -1));
    }
  }
  joinLists(tr);
  const { mapping } = tr;
  placed = placed.map((pos) => mapping.slice(steps).map(pos));
  if (!photo) keepOpen(state, tr, units, placed);

  if (units.length > 1) return tr.setSelection(pick(tr.doc, placed[0], placed.at(-1)));
  const moved = tr.doc.nodeAt(placed[0]);
  if (moved?.childCount === 1 && isPhoto(moved.firstChild)) tr.setSelection(NodeSelection.create(tr.doc, placed[0] + 1));
  else if (moved) tr.setSelection(moved.isTextblock ? TextSelection.create(tr.doc, placed[0] + 1) : NodeSelection.create(tr.doc, placed[0]));
  return tr;
}

/** 옮기거나 복제한 블록 안에서 펼쳐져 있던 토글은 펼친 채로 둡니다. */
export function keepOpen(state: EditorState, tr: Transaction, units: Unit[], placed: number[]) {
  const open = openToggles(state);
  units.forEach((u, i) => {
    const inside = open.filter((pos) => pos >= u.pos && pos < unitEnd(state.doc, u.pos));
    if (inside.length && placed[i] != null) openToggle(tr, ...inside.map((pos) => placed[i] + pos - u.pos));
  });
}

/** 같은 종류 목록 둘이 맞붙어 있으면 하나로 잇습니다. */
export function joinLists(tr: Transaction) {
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
