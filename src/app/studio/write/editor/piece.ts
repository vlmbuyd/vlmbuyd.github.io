/** 채팅에서 써 준 글을 본문에 넣고, 그 자리에서 되돌립니다. */
import type { Editor } from '@tiptap/react';
import { closeHistory } from '@tiptap/pm/history';
import type { Node } from '@tiptap/pm/model';
import { markdownToDoc } from '../lib/markdown';

/** 넣은 바로 뒤의 문서. 그대로면 ⌘Z 한 번과 같게 되돌립니다. */
const after = new WeakMap<Editor, { md: string; doc: Node }>();

const cut = (editor: Editor) => editor.view.dispatch(closeHistory(editor.state.tr));

export function insertPiece(editor: Editor, md: string) {
  // 바로 앞뒤에 쓴 글과 한 번에 되돌아가지 않게 나눕니다.
  cut(editor);
  // 골라 둔 글이 있으면 지우지 않고 그 뒤에 넣습니다.
  editor.chain().focus().setTextSelection(editor.state.selection.to).insertContent(markdownToDoc(md).content ?? []).run();
  cut(editor);
  after.set(editor, { md, doc: editor.state.doc });
}

/** 넣은 글을 뺍니다. 넣은 뒤에 고쳐서 찾을 수 없으면 false */
export function removePiece(editor: Editor, md: string) {
  const { state } = editor;
  const last = after.get(editor);
  if (last?.md === md && state.doc.eq(last.doc)) return editor.commands.undo();
  const nodes = (markdownToDoc(md).content ?? []).map((j) => state.schema.nodeFromJSON(j));
  const kids: { node: Node; pos: number }[] = [];
  state.doc.forEach((node, pos) => void kids.push({ node, pos }));
  const like = (a: Node, b: Node) => a.type === b.type && a.content.eq(b.content);
  const at = kids.findIndex((_, i) => nodes.length > 0 && nodes.every((n, k) => kids[i + k] && like(kids[i + k].node, n)));
  if (at < 0) return false;
  const end = kids[at + nodes.length - 1];
  cut(editor);
  editor.view.dispatch(state.tr.delete(kids[at].pos, end.pos + end.node.nodeSize));
  return true;
}
