import type { NodeViewRenderer } from '@tiptap/core';
import { DOMSerializer, type DOMOutputSpec, type Node as PMNode } from '@tiptap/pm/model';
import { TextSelection, type EditorState } from '@tiptap/pm/state';
import { closeHistory } from '@tiptap/pm/history';
import { BOX_COLORS, CALLOUTS, type CalloutKind } from '@/lib/writingBoxes';
import { OPEN_TOGGLE, switchToggle } from './toggles';

export const EDIT_BOX = 'blog-writer:edit-box';
export const STUDY = '스터디에서 나눈 이야기';
export const isBox = (node: PMNode | null) => node?.type.name === 'accordion' || node?.type.name === 'questionCallout' || node?.type.name === 'blockquote';
export const boxKind = (value: string): CalloutKind => Object.hasOwn(CALLOUTS, value) ? value as CalloutKind : 'question';
export const boxColor = (value?: string) => BOX_COLORS.find(c => c === value) ?? null;

/** 복사할 때는 본문과 이름표만 가져가고 편집 단추는 빼 둡니다. */
export function boxSpec(node: PMNode, editing = false): DOMOutputSpec {
  const { tag, color, label } = node.attrs;
  const tint = { 'data-box-color': boxColor(color) };
  if (node.type.name === 'blockquote') {
    return editing
      ? ['blockquote', tint, ['div', { class: 'ed-quote-tools', contenteditable: 'false' }], ['div', { class: 'ed-quote-body' }, 0]]
      : ['blockquote', tint, 0];
  }
  if (node.type.name === 'accordion') {
    const title = node.firstChild!.textContent;
    const attrs = { ...tint, class: title === STUDY ? 'book-summary study-talk' : 'book-summary' };
    // 쓰는 동안에는 제목 줄까지 본문으로 다룹니다. 화살표와 꼬리표, 설정 단추만 따로 그립니다.
    if (editing) {
      return ['div', attrs,
        ['div', { class: 'ed-toggle-tools', contenteditable: 'false' },
          ['button', { type: 'button', class: 'ed-toggle-arrow', 'aria-label': '토글 접고 펼치기', title: '접고 펼치기 (⌘↵)' }],
          ...(tag ? [['span', { class: 'book-summary-tag hand' }, tag] as DOMOutputSpec] : [])],
        ['div', { class: 'book-summary-body ed-toggle-body' }, 0]];
    }
    return ['details', { ...attrs, 'data-box-title': title, 'data-box-tag': tag }, 0];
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
    // 토글의 제목은 상자에 붙은 이름이라 내용만 남길 때 함께 걷어 냅니다.
    const body = node.type.name === 'accordion' ? node.content.cut(node.firstChild!.nodeSize) : node.content;
    if (!$pos.parent.canReplace($pos.index(), $pos.index() + 1, body)) return null;
    tr.replaceWith(pos, pos + node.nodeSize, body);
  } else {
    tr.delete(pos, pos + node.nodeSize);
  }
  return tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)))).scrollIntoView();
}

/** 상자의 머리(이름표, 설정 단추)와 본문. 토글은 화살표로 접고 펼칩니다. */
export const boxView: NodeViewRenderer = ({ node, editor, getPos }) => {
  const render = (n: PMNode) => DOMSerializer.renderSpec(document, boxSpec(n, true)).dom as HTMLElement;
  const dom = render(node);
  const contentDOM = dom.lastElementChild as HTMLElement;
  const toggle = node.type.name === 'accordion';
  let current = node;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ed-box-edit';
  button.contentEditable = 'false';
  button.textContent = '•••';
  button.title = toggle ? '토글 설정' : node.type.name === 'blockquote' ? '인용문 설정' : '콜아웃 설정';
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-expanded', 'false');
  button.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const pos = getPos();
    if (pos != null) dom.dispatchEvent(new CustomEvent(EDIT_BOX, { bubbles: true, detail: pos }));
  });
  dom.firstElementChild!.append(button);

  if (toggle) {
    // 단추를 눌러도 쓰던 자리의 커서를 잃지 않습니다.
    dom.addEventListener('mousedown', e => { if ((e.target as Element).closest('.ed-toggle-arrow')?.closest('.book-summary') === dom) e.preventDefault(); });
    const flip = (open?: boolean) => {
      const pos = getPos();
      if (pos != null) switchToggle(editor.view, pos, open);
    };
    dom.addEventListener('click', e => { if ((e.target as Element).closest('.ed-toggle-arrow')?.closest('.book-summary') === dom) flip(); });
    dom.addEventListener(OPEN_TOGGLE, e => {
      e.stopPropagation();
      flip(true);
    });
  }
  return {
    dom,
    contentDOM,
    update(next) {
      if (next.type !== node.type) return false;
      // 접힘 표시처럼 편집기가 붙인 클래스는 건드리지 않습니다.
      if (toggle) dom.classList.toggle('study-talk', next.firstChild!.textContent === STUDY);
      if (!next.sameMarkup(current)) {
        // 본문 DOM을 그대로 두어 실행 취소 시에도 입력 위치가 유지됩니다.
        const updated = render(next);
        for (const attr of ['data-box-color', 'data-callout', 'data-box-label', 'aria-label']) {
          const value = updated.getAttribute(attr);
          if (value == null) dom.removeAttribute(attr);
          else dom.setAttribute(attr, value);
        }
        if (!toggle) dom.className = updated.className;
        updated.firstElementChild!.append(button);
        dom.firstElementChild!.replaceWith(updated.firstElementChild!);
      }
      current = next;
      return true;
    },
    stopEvent: event => !contentDOM.contains(event.target as Node),
    ignoreMutation: mutation => !contentDOM.contains(mutation.target),
  };
};
