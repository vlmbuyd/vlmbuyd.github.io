/**
 * 코드 블록을 그리는 방법.
 * 언어가 sketch 인 블록은 블로그와 똑같은 손그림 도표를 위에 보여 주고, JSON 설계도는 접어 둡니다.
 * 커서가 블록 안으로 들어오거나 '설계도' 를 누르면 설계도가 펼쳐지고, 고치는 대로 그림이 다시 그려집니다.
 * 다른 언어는 원래 코드 블록(<pre><code>)과 똑같이 그립니다.
 */
import CodeBlock from '@tiptap/extension-code-block';
import type { Editor } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import type { NodeView, ViewMutationRecord } from '@tiptap/pm/view';
import { sketchBlockHtml } from '@/lib/visuals';
import { MapCode, isMapBlock } from './mapView';

/** 편집기 밖(Edit.tsx)에서 본문 그림 창을 열 때 쓰는 이벤트 */
export const SKETCH_EVENT = 'blog-writer:sketch';
export type SketchEventDetail = { pos: number; source: string };

const isSketch = (n: PMNode) => n.attrs.language === 'sketch';

class PlainCode implements NodeView {
  dom: HTMLElement;
  contentDOM: HTMLElement;
  constructor(private node: PMNode) {
    this.dom = document.createElement('pre');
    this.contentDOM = document.createElement('code');
    this.setLang(node);
    this.dom.append(this.contentDOM);
  }
  private setLang(node: PMNode) {
    this.contentDOM.className = node.attrs.language ? `language-${node.attrs.language}` : '';
  }
  update(node: PMNode) {
    if (node.type !== this.node.type || isSketch(node) || isMapBlock(node)) return false;
    this.node = node;
    this.setLang(node);
    return true;
  }
}

class SketchCode implements NodeView {
  dom: HTMLElement;
  contentDOM: HTMLElement;
  private figure: HTMLElement;
  private toggle: HTMLButtonElement;
  private pinned = false;
  private drawn = '';
  private timer = 0;
  private onSelection = () => this.syncOpen();

  constructor(
    private node: PMNode,
    private editor: Editor,
    private getPos: () => number | undefined,
  ) {
    this.dom = document.createElement('div');
    this.dom.className = 'ed-sketch';

    this.figure = document.createElement('div');
    this.figure.className = 'ed-sketch-figure';
    this.figure.contentEditable = 'false';

    const bar = document.createElement('div');
    bar.className = 'ed-sketch-bar';
    bar.contentEditable = 'false';
    const label = document.createElement('span');
    label.textContent = '본문 그림';
    this.toggle = this.button('설계도', () => {
      this.pinned = !this.pinned;
      this.syncOpen();
      if (this.pinned) this.focusCode();
    });
    const redraw = this.button('다시 그리기', () => {
      const pos = this.getPos();
      if (pos == null) return;
      window.dispatchEvent(new CustomEvent<SketchEventDetail>(SKETCH_EVENT, { detail: { pos, source: this.node.textContent } }));
    });
    const remove = this.button('지우기', () => {
      const pos = this.getPos();
      if (pos == null) return;
      this.editor.chain().focus().deleteRange({ from: pos, to: pos + this.node.nodeSize }).run();
    });
    bar.append(label, this.toggle, redraw, remove);

    const pre = document.createElement('pre');
    pre.className = 'ed-sketch-code';
    this.contentDOM = document.createElement('code');
    this.contentDOM.className = 'language-sketch';
    pre.append(this.contentDOM);

    this.dom.append(this.figure, bar, pre);
    // 그림을 누르면 설계도를 펼치고 바로 고칠 수 있게 합니다.
    this.figure.addEventListener('mousedown', (e) => e.preventDefault());
    this.figure.addEventListener('click', () => {
      this.pinned = true;
      this.syncOpen();
      this.focusCode();
    });
    this.draw();
    editor.on('selectionUpdate', this.onSelection);
    editor.on('focus', this.onSelection);
    editor.on('blur', this.onSelection);
  }

  private button(text: string, run: () => void) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', run);
    return b;
  }

  private focusCode() {
    const pos = this.getPos();
    if (pos == null) return;
    this.editor.chain().focus().setTextSelection(pos + 1).run();
  }

  /** 커서가 이 블록 안에 있거나 펼쳐 두었으면 설계도를 보여 줍니다. */
  private syncOpen() {
    const pos = this.getPos();
    const { from, to } = this.editor.state.selection;
    const inside = pos != null && this.editor.isFocused && from > pos && to < pos + this.node.nodeSize;
    const open = this.pinned || inside;
    this.dom.classList.toggle('is-open', open);
    this.toggle.setAttribute('aria-pressed', String(open));
    this.toggle.textContent = open ? '설계도 접기' : '설계도';
  }

  private draw() {
    const source = this.node.textContent;
    if (source === this.drawn) return;
    this.drawn = source;
    // 블로그(src/lib/markdown-shared.ts)와 같은 함수, 같은 옵션으로 그립니다.
    this.figure.innerHTML = source.trim() ? sketchBlockHtml(source) : '<p class="ed-sketch-empty">설계도가 비어 있어요</p>';
  }

  update(node: PMNode) {
    if (node.type !== this.node.type || !isSketch(node)) return false;
    this.node = node;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.draw(), 200);
    return true;
  }

  stopEvent(e: Event) {
    return !this.contentDOM.contains(e.target as Node);
  }

  ignoreMutation(m: ViewMutationRecord) {
    if (m.type === 'selection') return !this.contentDOM.contains(m.target);
    return !this.contentDOM.contains(m.target);
  }

  destroy() {
    window.clearTimeout(this.timer);
    this.editor.off('selectionUpdate', this.onSelection);
    this.editor.off('focus', this.onSelection);
    this.editor.off('blur', this.onSelection);
  }
}

export const BlogCodeBlock = CodeBlock.extend({
  addNodeView() {
    return ({ node, editor, getPos }) =>
      isSketch(node)
        ? new SketchCode(node, editor, getPos as () => number | undefined)
        : isMapBlock(node)
          ? new MapCode(node, editor, getPos as () => number | undefined)
          : new PlainCode(node);
  },
});

/* ── 본문 그림을 넣을 자리와 보낼 문단 ── */

const blockText = (n: PMNode) => (n.type.name === 'codeBlock' ? (isSketch(n) || isMapBlock(n) ? '' : '(코드 생략)') : n.textContent.trim());

/** pos 가 든 맨 위 블록과 그 앞뒤 두 블록씩의 글. 고른 글이 있으면 그것을 가운데에 둡니다. */
export function sketchContext(editor: Editor) {
  const { doc, selection } = editor.state;
  const $end = doc.resolve(selection.to);
  const index = $end.index(0);
  const parts: string[] = [];
  for (let i = Math.max(0, index - 2); i <= Math.min(doc.childCount - 1, index + 2); i++) {
    const t = blockText(doc.child(i));
    if (t) parts.push(t);
  }
  const picked = selection.empty ? '' : doc.textBetween(selection.from, selection.to, '\n').trim();
  const context = picked ? `그림으로 보여 줄 부분:\n${picked}\n\n앞뒤 문단:\n${parts.join('\n\n')}` : parts.join('\n\n');
  // 그림은 고른 곳이 든 블록 바로 뒤에 넣습니다.
  let at = 0;
  for (let i = 0; i <= index && i < doc.childCount; i++) at += doc.child(i).nodeSize;
  return { context, at };
}

/** 다시 그리기: 그 그림 블록 앞뒤의 글 */
export function contextAround(editor: Editor, pos: number) {
  const { doc } = editor.state;
  const index = doc.resolve(pos).index(0);
  const parts: string[] = [];
  for (let i = Math.max(0, index - 2); i <= Math.min(doc.childCount - 1, index + 2); i++) {
    const t = blockText(doc.child(i));
    if (t) parts.push(t);
  }
  return parts.join('\n\n');
}
