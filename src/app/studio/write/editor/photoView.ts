import Image from '@tiptap/extension-image';
import { NodeSelection, Plugin } from '@tiptap/pm/state';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import { closeHistory } from '@tiptap/pm/history';
import { applyPhotoLayout, type PhotoOptions } from '@/lib/photoLayout';
import { imageURL } from '../lib/store';
import { isPhotoCarousel, isPhotoRow, removeFromRow } from './photoRows';

export function photoWidth(frame: HTMLElement, photo: PhotoOptions | null) {
  if (photo?.width) return photo.width;
  if (frame.closest('.img-row')) return 100;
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
  const row = frame.closest('.img-row');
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
    };
  },
  addKeyboardShortcuts() {
    const remove = () => {
      const { state, view } = this.editor;
      const sel = state.selection;
      if (!(sel instanceof NodeSelection) || sel.node.type.name !== 'image') return false;
      const tr = removeFromRow(state, sel.from);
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
            const rows: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (node.type.name !== 'paragraph') return;
              if (isPhotoRow(node)) {
                const name = isPhotoCarousel(node) ? 'img-row ed-carousel' : 'img-row';
                rows.push(Decoration.node(pos, pos + node.nodeSize, { class: name }));
              }
              return false;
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
        frame.style.setProperty('--image-aspect', String(img.naturalWidth / img.naturalHeight));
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
        if (n.attrs.width && !n.attrs.photo) frame.style.setProperty('--original-width', n.attrs.width + 'px');
        else frame.style.removeProperty('--original-width');
        if (next === src) return;
        src = next;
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
