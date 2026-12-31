/**
 * 편집기 안의 컨셉 맵 블록(```canvas).
 * 블로그와 같은 함수로 같은 지도를 그려 두고, 지도를 누르면 전체 화면 편집기가 열립니다. (Edit.tsx 가 MAP_EVENT 를 받아 엽니다)
 * 블록 안의 JSON 은 접어 두고, '원본' 을 누르면 펼쳐서 직접 고칠 수도 있습니다.
 */
import type { Editor } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import type { NodeView, ViewMutationRecord } from '@tiptap/pm/view';
import { CANVAS_LANG, conceptMapHtml, mapFromElement } from '@/lib/conceptMap';

/** 편집기 밖(Edit.tsx)에서 전체 화면 지도 편집기를 열 때 쓰는 이벤트 */
export const MAP_EVENT = 'blog-writer:concept-map';
/** ai 면 전체 화면 편집기 대신 'AI 로 고치기' 창을 엽니다. */
export type MapEventDetail = { pos: number; ai?: boolean; /** 여러 글을 함께 열었을 때 어느 글에서 눌렀는지 */ editor: Editor };

export const isMapBlock = (n: PMNode) => n.type.name === 'codeBlock' && n.attrs.language === CANVAS_LANG;

/** 문서에서 이 글을 담은 지도 블록의 자리. 자리가 밀렸어도 내용으로 다시 찾습니다. */
export function findMapBlock(doc: PMNode, hint: number, source?: string) {
  const at = hint >= 0 && hint < doc.content.size ? doc.nodeAt(hint) : null;
  if (at && isMapBlock(at) && (source == null || at.textContent === source)) return { pos: hint, node: at };
  let found: { pos: number; node: PMNode } | undefined;
  doc.descendants((node, pos) => {
    if (found) return false;
    if (isMapBlock(node) && (source == null || node.textContent === source)) found = { pos, node };
    return !found;
  });
  return found;
}

export class MapCode implements NodeView {
  dom: HTMLElement;
  contentDOM: HTMLElement;
  private figure: HTMLElement;
  private toggle: HTMLButtonElement;
  private pinned = false;
  private drawn: string | null = null;
  private timer = 0;
  private unmount?: () => void;
  private alive = true;
  private onSelection = () => this.syncOpen();

  constructor(
    private node: PMNode,
    private editor: Editor,
    private getPos: () => number | undefined,
  ) {
    this.dom = document.createElement('div');
    this.dom.className = 'ed-sketch ed-map';

    this.figure = document.createElement('div');
    this.figure.className = 'ed-sketch-figure ed-map-figure';
    this.figure.contentEditable = 'false';
    this.figure.setAttribute('role', 'button');
    this.figure.tabIndex = 0;
    this.figure.setAttribute('aria-label', '컨셉 맵을 전체 화면에서 고치기');

    const bar = document.createElement('div');
    bar.className = 'ed-sketch-bar';
    bar.contentEditable = 'false';
    const label = document.createElement('span');
    label.textContent = '컨셉 맵';
    const edit = this.button('크게 열어 고치기', () => this.open());
    const ai = this.button('AI 로 고치기', () => this.open(true));
    ai.dataset.mapAi = '';
    this.toggle = this.button('원본', () => {
      this.pinned = !this.pinned;
      this.syncOpen();
    });
    const remove = this.button('지우기', () => {
      const pos = this.getPos();
      if (pos == null) return;
      this.editor.chain().focus().deleteRange({ from: pos, to: pos + this.node.nodeSize }).run();
    });
    bar.append(label, edit, ai, this.toggle, remove);

    const pre = document.createElement('pre');
    pre.className = 'ed-sketch-code';
    this.contentDOM = document.createElement('code');
    this.contentDOM.className = 'language-canvas';
    pre.append(this.contentDOM);

    this.dom.append(this.figure, bar, pre);
    this.figure.addEventListener('mousedown', (e) => e.preventDefault());
    this.figure.addEventListener('click', () => this.open());
    this.figure.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.open();
      }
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

  private open(ai = false) {
    const pos = this.getPos();
    if (pos == null) return;
    window.dispatchEvent(new CustomEvent<MapEventDetail>(MAP_EVENT, { detail: { pos, ai, editor: this.editor } }));
  }

  /** 원본을 펼쳐 두었거나 커서가 블록 안으로 들어오면 JSON 을 보여 줍니다. 보이지 않는 곳에 글자가 들어가지 않게 합니다. */
  private syncOpen() {
    const pos = this.getPos();
    const { from, to } = this.editor.state.selection;
    const inside = pos != null && this.editor.isFocused && from > pos && to < pos + this.node.nodeSize;
    const open = this.pinned || inside;
    this.dom.classList.toggle('is-open', open);
    this.toggle.setAttribute('aria-pressed', String(open));
    this.toggle.textContent = open ? '원본 접기' : '원본';
  }

  /** 블로그(src/lib/markdown-shared.ts)와 같은 함수로 밑그림을 그리고, 그 위에 같은 뷰어로 실제 지도를 올립니다. */
  private draw() {
    const source = this.node.textContent;
    if (source === this.drawn) return;
    this.drawn = source;
    this.unmount?.();
    this.unmount = undefined;
    this.figure.innerHTML = conceptMapHtml(source);
    const fig = this.figure.querySelector<HTMLElement>('figure.concept-map');
    const host = fig?.querySelector<HTMLElement>('.concept-map-view');
    const map = fig && mapFromElement(fig);
    if (!host || !map?.nodes.length) return;
    import('@/components/ConceptMapView').then(({ mountInlineMap }) => {
      if (!this.alive || this.drawn !== source || !host.isConnected) return;
      this.unmount = mountInlineMap(host, map, { still: true }).off;
    });
  }

  update(node: PMNode) {
    if (node.type !== this.node.type || !isMapBlock(node)) return false;
    this.node = node;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.draw(), 200);
    return true;
  }

  stopEvent(e: Event) {
    return !this.contentDOM.contains(e.target as Node);
  }

  ignoreMutation(m: ViewMutationRecord) {
    return !this.contentDOM.contains(m.target);
  }

  destroy() {
    this.alive = false;
    this.editor.off('selectionUpdate', this.onSelection);
    this.editor.off('focus', this.onSelection);
    this.editor.off('blur', this.onSelection);
    window.clearTimeout(this.timer);
    this.unmount?.();
  }
}
