/**
 * 블록 여러 개를 통째로 고른 상태 (노션의 Esc, Shift 방향키, 여백에서 끌기).
 * 글자 선택과 달리 표나 구분선처럼 글이 없는 블록도 고르고, 하위 블록은 품은 블록을 따라 함께 고릅니다.
 * anchor 와 head 는 처음 고른 블록과 마지막에 닿은 블록의 자리입니다.
 */
import { Fragment, Slice, type Node as PMNode, type ResolvedPos } from '@tiptap/pm/model';
import { NodeSelection, Selection, SelectionRange, type EditorState, type Transaction } from '@tiptap/pm/state';
import type { Mappable } from '@tiptap/pm/transform';
import { insideOut, isItem, isList, nodesOf, removeUnit, topsIn, unitEnd } from './blocks';

const blockAt = ($pos: ResolvedPos) => !$pos.parent.isTextblock && !!$pos.nodeAfter?.isBlock;

/** 위에서부터 골라 내려와 토글이나 목록 항목의 안쪽에 닿았으면, 그 토글과 항목을 통째로 고릅니다. */
function wholeEnd(doc: PMNode, from: number, to: number) {
  const $to = doc.resolve(to);
  for (let d = 1; d <= $to.depth; d++) if ($to.before(d) >= from && !isList($to.node(d))) return $to.after(d);
  return to;
}

export class BlockSelection extends Selection {
  constructor(doc: PMNode, anchor: number, head: number) {
    const from = Math.min(anchor, head);
    const to = Math.max(unitEnd(doc, anchor), unitEnd(doc, head), wholeEnd(doc, from, Math.max(anchor, head)));
    super(doc.resolve(anchor), doc.resolve(head), [new SelectionRange(doc.resolve(from), doc.resolve(to))]);
    this.visible = false;
  }
  get doc() {
    return this.$anchor.node(0);
  }
  /** 고른 블록 가운데 가장 바깥 것들 */
  get units() {
    return topsIn(this.doc, this.from, this.to);
  }
  map(doc: PMNode, mapping: Mappable): Selection {
    const $anchor = doc.resolve(mapping.map(this.anchor));
    const $head = doc.resolve(mapping.map(this.head));
    return blockAt($anchor) && blockAt($head) ? new BlockSelection(doc, $anchor.pos, $head.pos) : Selection.near($head);
  }
  eq(other: Selection) {
    return other instanceof BlockSelection && other.anchor === this.anchor && other.head === this.head;
  }
  content() {
    return new Slice(Fragment.from(nodesOf(this.doc, this.units)), 0, 0);
  }
  replace(tr: Transaction, content = Slice.empty) {
    if (content.size) super.replace(tr, content);
    else for (const u of insideOut(this.units)) removeUnit(tr, u.pos, unitEnd(this.doc, u.pos));
  }
  toJSON() {
    return { type: 'blocks', anchor: this.anchor, head: this.head };
  }
  getBookmark() {
    return bookmark(this.anchor, this.head);
  }
}
const bookmark = (anchor: number, head: number) => ({
  map: (mapping: Mappable) => bookmark(mapping.map(anchor), mapping.map(head)),
  resolve: (doc: PMNode): Selection => {
    const clamp = (pos: number) => doc.resolve(Math.min(pos, doc.content.size));
    return blockAt(clamp(anchor)) && blockAt(clamp(head)) ? new BlockSelection(doc, anchor, head) : Selection.near(clamp(head));
  },
});

/** anchor 의 블록부터 head 의 블록까지 고릅니다. 하위가 없는 블록 하나면 보통의 블록 선택입니다. 목록 항목은 복사할 때 어떤 목록인지 남도록 하나여도 이쪽을 씁니다. */
export function pick(doc: PMNode, anchor: number, head = anchor): Selection {
  const alone = anchor === head && !isItem(doc.nodeAt(anchor)!) && unitEnd(doc, anchor) === anchor + doc.nodeAt(anchor)!.nodeSize;
  return alone ? NodeSelection.create(doc, anchor) : new BlockSelection(doc, anchor, head);
}

/** 글자가 아니라 블록을 고른 상태인지 */
export const isPicked = ({ selection: sel }: EditorState) => sel instanceof BlockSelection || (sel instanceof NodeSelection && sel.node.isBlock);
