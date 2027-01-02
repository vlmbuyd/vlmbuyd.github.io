/** 글자에 입힌 표시(굵게, 밑줄, 색연필…)를 켜고 끄는 규칙. 단추의 불과 실제로 하는 일이 늘 같은 답을 씁니다. */
import type { CommandProps } from '@tiptap/react';
import type { EditorState } from '@tiptap/pm/state';

export const INKS = ['bold', 'italic', 'strike', 'code', 'handShade', 'handUnder', 'handCircle', 'handBracket'] as const;
export type InkName = (typeof INKS)[number];

/** 고른 글자마다 names 가운데 하나라도 입고 있는지. 빈칸은 저장할 때 표시 밖으로 빠지므로 세지 않습니다. */
function each(state: EditorState, names: readonly InkName[]) {
  const { doc, schema, selection, storedMarks } = state;
  if (selection.empty) {
    const marks = storedMarks ?? selection.$from.marks();
    return [marks.some((mark) => names.includes(mark.type.name as InkName))];
  }
  const out: boolean[] = [];
  for (const { $from, $to } of selection.ranges) {
    doc.nodesBetween($from.pos, $to.pos, (node, pos, parent) => {
      if (!node.isText || !names.some((name) => parent!.type.allowsMarkType(schema.marks[name]))) return;
      if (!node.text!.slice(Math.max(0, $from.pos - pos), $to.pos - pos).trim()) return;
      out.push(node.marks.some((mark) => names.includes(mark.type.name as InkName)));
    });
  }
  return out;
}

export function isInked(state: EditorState, name: InkName) {
  const letters = each(state, [name]);
  return letters.length > 0 && letters.every(Boolean);
}

export const hasInk = (state: EditorState) => each(state, INKS).some(Boolean);

/** 고른 글자가 모두 입고 있으면 벗기고, 하나라도 아니면 모두에게 입힙니다. */
export const flipInk = (name: InkName) => () => ({ state, commands }: CommandProps) =>
  isInked(state, name) ? commands.unsetMark(name) : commands.setMark(name);

export const clearInk = () => ({ commands }: CommandProps) => INKS.map((name) => commands.unsetMark(name)).some(Boolean);
