import type { NodeViewRenderer } from '@tiptap/core';
import { DOMSerializer, type DOMOutputSpec, type Node as PMNode } from '@tiptap/pm/model';
import { NodeSelection, TextSelection, type EditorState } from '@tiptap/pm/state';
import { closeHistory } from '@tiptap/pm/history';
import { BOX_COLORS, CALLOUTS, type CalloutKind } from '@/lib/writingBoxes';

export const EDIT_BOX = 'blog-writer:edit-box';
export const isBox = (node: PMNode | null) => node?.type.name === 'accordion' || node?.type.name === 'questionCallout' || node?.type.name === 'blockquote';
export const boxKind = (value: string): CalloutKind => Object.hasOwn(CALLOUTS, value) ? value as CalloutKind : 'question';
export const boxColor = (value?: string) => BOX_COLORS.find(c => c === value) ?? null;

/** 복사할 때는 본문과 이름표만 가져가고 편집 단추는 빼 둡니다. */
export function boxSpec(node: PMNode, editing = false): DOMOutputSpec {
  const { title, tag, color, label } = node.attrs;
  const tint = { 'data-box-color': boxColor(color) };
  if (node.type.name === 'blockquote') {
    return editing
      ? ['blockquote', tint, ['div', { class: 'ed-quote-tools', contenteditable: 'false' }], ['div', { class: 'ed-quote-body' }, 0]]
      : ['blockquote', tint, 0];
  }
  if (node.type.name === 'accordion') {
    const study = title === '스터디에서 나눈 이야기';
    return [
      'details', { ...tint, class: study ? 'book-summary study-talk' : 'book-summary', 'data-box-title': title, 'data-box-tag': tag },
      ['summary', { contenteditable: 'false' },
        ['span', { class: 'book-summary-title' }, title || '펼쳐 보기'],
        ...(tag ? [['span', { class: 'book-summary-tag hand' }, tag] as DOMOutputSpec] : []),
        ['span', { class: 'book-summary-hint hand', 'aria-hidden': 'true' }, '눌러서 펼치기']],
      ['div', { class: 'book-summary-body' }, 0],
    ];
  }
  const kind = boxKind(node.attrs.kind);
  const preset = CALLOUTS[kind];
  const name = label || preset.label;
  return [
    'aside', { ...tint, class: 'study-question callout callout-' + kind, 'data-callout': kind, 'data-box-label': label, 'aria-label': name },
    ['div', { class: 'question-label hand', contenteditable: 'false' },
      ['http://www.w3.org/2000/svg svg', { viewBox: '0 0 32 32', 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter: 'url(#pencil)' },
        ['path', { d: preset.icon }]], name],
    ['div', { 'data-callout-body': '' }, 0],
  ];
}

/** 같은 종류의 상자가 중첩돼도 선택한 한 겹만 벗깁니다. */
export function removeBox(state: EditorState, pos: number, keepBody: boolean) {
  const node = state.doc.nodeAt(pos);
  if (!node || !isBox(node)) return null;
  const tr = closeHistory(state.tr);
  if (keepBody) {
    const $pos = state.doc.resolve(pos);
    if (!$pos.parent.canReplace($pos.index(), $pos.index() + 1, node.content)) return null;
    tr.replaceWith(pos, pos + node.nodeSize, node.content);
  } else {
    tr.delete(pos, pos + node.nodeSize);
  }
  return tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)))).scrollIntoView();
}

/** 접힌 상태는 글에 저장하지 않습니다. 새 블록에 커서가 들어가면 펼치고, 제목을 눌러 접으면 커서도 꺼냅니다. */
export const boxView: NodeViewRenderer = ({ node, editor, getPos }) => {
  const render = (n: PMNode) => DOMSerializer.renderSpec(document, boxSpec(n, true)).dom as HTMLElement;
  const dom = render(node);
  const contentDOM = dom.lastElementChild as HTMLElement;
  const details = dom instanceof HTMLDetailsElement ? dom : null;
  let current = node;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ed-box-edit';
  button.contentEditable = 'false';
  button.textContent = '•••';
  button.title = details ? '접기 블록 설정' : node.type.name === 'blockquote' ? '인용문 설정' : '콜아웃 설정';
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const pos = getPos();
    if (pos != null) dom.dispatchEvent(new CustomEvent(EDIT_BOX, { bubbles: true, detail: pos }));
  });
  dom.firstElementChild!.append(button);

  const cursorInside = () => {
    const pos = getPos();
    const { from, to } = editor.state.selection;
    return pos != null && from > pos && to < pos + current.nodeSize;
  };
  const reveal = () => {
    if (details && !details.open && editor.isFocused && cursorInside()) details.open = true;
  };
  if (details) {
    editor.on('selectionUpdate', reveal);
    editor.on('focus', reveal);
    details.addEventListener('toggle', () => {
      if (details.open || !details.isConnected || editor.isDestroyed || !cursorInside()) return;
      const pos = getPos();
      if (pos != null) editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
    });
  }
  return {
    dom,
    contentDOM,
    update(next) {
      if (next.type !== node.type) return false;
      if (!next.sameMarkup(current)) {
        // 본문 DOM과 열림 상태를 그대로 두어 실행 취소 시에도 입력 위치가 유지됩니다.
        const updated = render(next);
        for (const attr of ['data-box-color', 'data-callout', 'data-box-label', 'data-box-title', 'data-box-tag', 'aria-label']) {
          const value = updated.getAttribute(attr);
          if (value == null) dom.removeAttribute(attr);
          else dom.setAttribute(attr, value);
        }
        dom.className = updated.className;
        updated.firstElementChild!.append(button);
        dom.firstElementChild!.replaceWith(updated.firstElementChild!);
      }
      current = next;
      return true;
    },
    stopEvent: event => !contentDOM.contains(event.target as Node),
    ignoreMutation: mutation => !contentDOM.contains(mutation.target),
    destroy() {
      editor.off('selectionUpdate', reveal);
      editor.off('focus', reveal);
    },
  };
};
