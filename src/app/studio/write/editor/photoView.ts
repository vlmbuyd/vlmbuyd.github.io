import Image from '@tiptap/extension-image';
import { NodeSelection, Plugin } from '@tiptap/pm/state';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import { closeHistory } from '@tiptap/pm/history';
import { applyPhotoLayout, type PhotoOptions } from '@/lib/photoLayout';
import { keptId } from '../lib/images';
import { imageURL } from '../lib/store';
import { photoParagraphs, removeFromRow } from './photoRows';
import { deleteUnits } from './pick';

const multiRow = '.img-row:not([data-count="1"])';

export function photoWidth(frame: HTMLElement, photo: PhotoOptions | null) {
  if (photo?.width) return photo.width;
  if (frame.closest(multiRow)) return 100;
  const space = frame.closest('p')?.clientWidth || frame.clientWidth || 1;
  return Math.max(10, Math.min(100, Math.round(frame.getBoundingClientRect().width * 100 / space)));
}

/** 한 번 끌면 한 번에 되돌릴 수 있게 놓을 때만 문서를 바꿉니다. */
function beginResize(view: EditorView, pos: number, frame: HTMLElement, side: number, e: PointerEvent) {
  const node = view.state.doc.nodeAt(pos);
  if (node?.type.name !== 'image') return;
  const grip = e.currentTarget as HTMLElement;
  e.preventDefault();
  e.stopPropagation();
  const initial: PhotoOptions | null = node.attrs.photo;
  const base = photoWidth(frame, initial);
  const width = frame.closest('p')?.clientWidth || frame.clientWidth || 1;
  const row = frame.closest(multiRow);
  const factor = row ? row.querySelectorAll('.photo-frame').length * 2 : !initial?.align || initial.align === 'center' ? 2 : 1;
  const ctl = new AbortController();
  const opts = { signal: ctl.signal };
  let size = base;
  const restore = () => {
    if (ctl.signal.aborted) return;
    ctl.abort();
    if (grip.hasPointerCapture(e.pointerId)) grip.releasePointerCapture(e.pointerId);
    delete frame.dataset.resizing;
    if (!view.isDestroyed && pos < view.state.doc.content.size && view.state.doc.nodeAt(pos) === node) applyPhotoLayout(frame, initial);
  };
  const change = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId) return;
    size = Math.min(100, Math.max(10, Math.round(base + side * (ev.clientX - e.clientX) * factor * 100 / width)));
    applyPhotoLayout(frame, { ...initial, width: size });
    frame.dataset.resizing = size + '%';
  };
  const commit = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId) return;
    restore();
    if (view.isDestroyed || pos >= view.state.doc.content.size || view.state.doc.nodeAt(pos) !== node) return;
    const tr = view.state.tr;
    if (size !== base) tr.setNodeMarkup(pos, undefined, { ...node.attrs, photo: { ...initial, width: size } });
    view.dispatch(closeHistory(tr.setSelection(NodeSelection.create(tr.doc, pos))));
    view.focus();
  };
  grip.setPointerCapture(e.pointerId);
  grip.addEventListener('pointermove', change, opts);
  grip.addEventListener('pointerup', commit, opts);
  grip.addEventListener('lostpointercapture', restore, opts);
  grip.addEventListener('pointercancel', restore, opts);
  window.addEventListener('blur', restore, opts);
  window.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    ev.preventDefault();
    ev.stopPropagation();
    restore();
  }, { ...opts, capture: true });
  return restore;
}

export const BlogImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      photo: { default: null, rendered: false },
      originalHtml: { default: null, rendered: false },
      afterText: { default: false, rendered: false },
    };
  },
  addKeyboardShortcuts() {
    const remove = () => {
      const { state, view } = this.editor;
      const sel = state.selection;
      if (!(sel instanceof NodeSelection) || sel.node.type.name !== 'image') return false;
      // 사진만 있는 줄이면 빈 줄을 남기지 않고 블록째 지웁니다.
      const tr = sel.$from.parent.childCount === 1 ? deleteUnits(state) : removeFromRow(state, sel.from);
      if (!tr) return false;
      view.dispatch(tr);
      return true;
    };
    return { ...this.parent?.(), Backspace: remove, Delete: remove };
  },
  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() ?? []),
      new Plugin({
        props: {
          decorations(state) {
            const rows = photoParagraphs(state.doc).map(({ node, pos, count, stack, carousel, plain }) => {
              const attrs: Record<string, string> = { 'data-photo-row': '' };
              if (stack || count > 1) {
                attrs.class = carousel ? 'img-row ed-carousel' : 'img-row';
                attrs['data-count'] = String(count);
                if (stack) attrs['data-stack'] = '';
                if (plain) attrs['data-plain'] = '';
                if (carousel) attrs['data-film'] = '';
              }
              return Decoration.node(pos, pos + node.nodeSize, attrs);
            });
            return DecorationSet.create(state.doc, rows);
          },
        },
      }),
    ];
  },
  addNodeView() {
    return ({ node, getPos, view }) => {
      const frame = document.createElement('span');
      frame.className = 'photo-frame';
      const clip = document.createElement('span');
      clip.className = 'photo-clip';
      const img = document.createElement('img');
      img.addEventListener('load', () => {
        frame.style.setProperty('--image-width', img.naturalWidth + 'px');
        frame.style.setProperty('--ar', String(img.naturalWidth / img.naturalHeight));
      });
      clip.append(img);
      frame.append(clip);
      let src: string | undefined;
      let cancelResize: (() => void) | undefined;
      for (const edge of ['left', 'right']) {
        const grip = document.createElement('span');
        grip.dataset.photoGrip = edge;
        grip.setAttribute('aria-hidden', 'true');
        grip.addEventListener('pointerdown', e => {
          if (!e.isPrimary || e.button !== 0) return;
          const pos = getPos();
          if (pos == null) return;
          cancelResize?.();
          cancelResize = beginResize(view, pos, frame, edge === 'left' ? -1 : 1, e);
        });
        frame.append(grip);
      }
      const set = (n: PMNode) => {
        const next = String(n.attrs.src ?? '');
        img.alt = n.attrs.alt ?? '';
        if (n.attrs.title) img.title = n.attrs.title;
        else img.removeAttribute('title');
        applyPhotoLayout(frame, n.attrs.photo);
        if (next === src) return;
        src = next;
        frame.style.removeProperty('--image-width');
        frame.style.removeProperty('--ar');
        img.classList.remove('is-missing', 'is-draft');
        img.removeAttribute('data-img');
        if (next.startsWith('draft-image:')) {
          img.removeAttribute('src');
          img.classList.add('is-draft');
          imageURL(next.slice('draft-image:'.length)).then(url => {
            if (src !== next) return;
            if (url) img.src = url;
            else img.classList.add('is-missing');
          });
        } else {
          img.src = next;
          // 막 발행한 사진은 사이트에 올라가기 전이라, 받지 못하면 이 기기에 있는 원본을 보여 줍니다.
          const id = keptId(next);
          img.onerror = id ? () => { img.onerror = null; void imageURL(id).then(url => { if (url && src === next) img.src = url; }); } : null;
        }
      };
      set(node);
      return {
        dom: frame,
        update(n) {
          if (n.type !== node.type) return false;
          set(n);
          return true;
        },
        stopEvent: e => (e.target as HTMLElement | null)?.hasAttribute('data-photo-grip') ?? false,
        destroy() {
          src = undefined;
          cancelResize?.();
        },
      };
    };
  },
}).configure({ inline: true, allowBase64: false });
