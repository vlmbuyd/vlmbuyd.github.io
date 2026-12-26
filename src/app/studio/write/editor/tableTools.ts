/** 표의 줄과 칸을 다루는 규칙. 마크다운 표에 맞춰 첫 줄은 늘 제목 줄로 남기고, 칸 정렬도 칸과 함께 옮깁니다. */
import { Extension, type Editor } from '@tiptap/react';
import { Fragment, type Node as PMNode } from '@tiptap/pm/model';
import { Plugin, TextSelection, type EditorState } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export type Align = 'left' | 'center' | 'right' | null;
export type Cell = { table: PMNode; pos: number; row: number; col: number; rows: number; cols: number };
export type TableAction = 'rowAbove' | 'rowBelow' | 'rowUp' | 'rowDown' | 'rowDelete' | 'colLeft' | 'colRight' | 'colBefore' | 'colAfter' | 'colDelete';

/** at 이 든 표의 칸 */
export function cellAt(state: EditorState, at = state.selection.from): Cell | null {
  if (at < 0 || at > state.doc.content.size) return null;
  const $at = state.doc.resolve(at);
  for (let d = $at.depth; d > 0; d--) {
    const table = $at.node(d);
    if (table.type.name !== 'table' || $at.depth < d + 2) continue;
    return { table, pos: $at.before(d), row: $at.index(d), col: $at.index(d + 1), rows: table.childCount, cols: table.child(0).childCount };
  }
  return null;
}

export const alignsOf = (table: PMNode, cols: number): Align[] => Array.from({ length: cols }, (_, i) => (table.attrs.align as Align[] | null)?.[i] ?? null);

export function canDo({ row, col, rows, cols }: Cell, action: TableAction) {
  switch (action) {
    case 'rowAbove': return row > 0;
    case 'rowUp': return row > 1;
    case 'rowDown': return row > 0 && row < rows - 1;
    case 'rowDelete': return row > 0;
    case 'colLeft': return col > 0;
    case 'colRight': return col < cols - 1;
    case 'colDelete': return cols > 1;
    default: return true;
  }
}

function insideCell(table: PMNode, pos: number, row: number, col: number) {
  let at = pos + 1;
  for (let i = 0; i < row; i++) at += table.child(i).nodeSize;
  at += 1;
  for (let i = 0; i < col; i++) at += table.child(row).child(i).nodeSize;
  return at + 2;
}

const swap = <T>(list: T[], a: number, b: number) => list.map((x, i) => (i === a ? list[b] : i === b ? list[a] : x));
const childrenOf = (node: PMNode) => Array.from({ length: node.childCount }, (_, i) => node.child(i));

export function tableAction(editor: Editor, cell: Cell, action: TableAction) {
  if (!canDo(cell, action)) return;
  const { state, view } = editor;
  const { table, pos, row, col, rows, cols } = cell;
  const { tableRow, tableCell, tableHeader } = state.schema.nodes;
  const empty = (r: number) => (r === 0 ? tableHeader : tableCell).createAndFill()!;
  let lines = childrenOf(table).map(childrenOf);
  let align = alignsOf(table, cols);
  let to = { row, col };
  const add = (at: number) => {
    lines = lines.map((line, r) => line.toSpliced(at, 0, empty(r)));
    align = align.toSpliced(at, 0, null);
    to = { row, col: at };
  };
  switch (action) {
    case 'rowAbove':
    case 'rowBelow': {
      const at = row + (action === 'rowBelow' ? 1 : 0);
      lines = lines.toSpliced(at, 0, Array.from({ length: cols }, () => empty(at)));
      to = { row: at, col: 0 };
      break;
    }
    case 'rowUp':
    case 'rowDown': {
      const at = row + (action === 'rowUp' ? -1 : 1);
      lines = swap(lines, row, at);
      to = { row: at, col };
      break;
    }
    case 'rowDelete':
      lines = lines.toSpliced(row, 1);
      to = { row: Math.min(row, rows - 2), col };
      break;
    case 'colBefore':
      add(col);
      break;
    case 'colAfter':
      add(col + 1);
      break;
    case 'colLeft':
    case 'colRight': {
      const at = col + (action === 'colLeft' ? -1 : 1);
      lines = lines.map((line) => swap(line, col, at));
      align = swap(align, col, at);
      to = { row, col: at };
      break;
    }
    case 'colDelete':
      lines = lines.map((line) => line.toSpliced(col, 1));
      align = align.toSpliced(col, 1);
      to = { row, col: Math.min(col, cols - 2) };
      break;
  }
  const next = table.type.create({ ...table.attrs, align }, Fragment.from(lines.map((line, i) => tableRow.create(table.child(Math.min(i, rows - 1)).attrs, line))));
  const tr = state.tr.replaceWith(pos, pos + table.nodeSize, next);
  tr.setSelection(TextSelection.near(tr.doc.resolve(insideCell(next, pos, to.row, to.col))));
  view.dispatch(tr.scrollIntoView());
  view.focus();
}

export function setAlign(editor: Editor, { table, pos, col, cols }: Cell, value: Align) {
  const align = alignsOf(table, cols);
  align[col] = align[col] === value ? null : value;
  editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...table.attrs, align }));
  editor.view.focus();
}

/** 칸 정렬은 표 한 곳에 적혀 있어서, 편집 화면에서는 칸마다 칠해 보여 줍니다. */
export const TableAlign = Extension.create({
  name: 'tableAlign',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          decorations(state) {
            const out: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (node.type.name !== 'table') return !node.isTextblock;
              const align = node.attrs.align as Align[] | null;
              if (!align?.some(Boolean)) return false;
              node.forEach((line, offset) => line.forEach((cell, at, col) => {
                const from = pos + 1 + offset + 1 + at;
                if (align[col]) out.push(Decoration.node(from, from + cell.nodeSize, { style: `text-align: ${align[col]}` }));
              }));
              return false;
            });
            return out.length ? DecorationSet.create(state.doc, out) : null;
          },
        },
      }),
    ];
  },
});
