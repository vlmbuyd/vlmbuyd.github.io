import { NodeSelection } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import { currentUnit, dropAt, edgeSpeed, moveUnit, photoUnit, type Unit } from './blocks';
import s from '../write.module.css';

function sourceAt(view: EditorView, event: PointerEvent) {
  const el = event.target;
  if (!(el instanceof HTMLElement)) return;
  const button = el.closest<HTMLElement>('[data-drag-pos]');
  if (button) {
    const pos = Number(button.dataset.dragPos);
    if (pos < 0 || pos >= view.state.doc.content.size) return;
    const sel = view.state.selection;
    if (event.pointerType === 'touch' && sel instanceof NodeSelection && currentUnit(view.state)?.pos === pos) {
      const unit = photoUnit(view.state, sel.from);
      if (unit) return { unit, photoPos: sel.from };
    }
    const node = view.state.doc.nodeAt(pos);
    if (node) return { unit: { pos, node, depth: view.state.doc.resolve(pos).depth + 1 } };
  }
  // 휴대폰에서는 사진을 쓸어 스크롤할 수 있게 손잡이만 끌 수 있습니다.
  if (event.pointerType === 'touch' || !(el instanceof HTMLImageElement) || !view.dom.contains(el)) return;
  const dom = el.closest('.ed-ihtml--img') ?? el;
  const parent = dom.parentNode;
  if (!parent) return;
  const pos = view.posAtDOM(parent, Array.prototype.indexOf.call(parent.childNodes, dom));
  const unit = photoUnit(view.state, pos);
  if (unit) return { unit, photoPos: pos };
}

function preview(view: EditorView, unit: Unit, photoPos?: number) {
  const dom = view.nodeDOM(photoPos ?? unit.pos);
  const photo = dom instanceof HTMLImageElement ? dom : dom instanceof HTMLElement && dom.querySelector('img[src]');
  const ghost = document.createElement('div');
  ghost.className = s.dragPreview;
  ghost.setAttribute('aria-hidden', 'true');
  if (photo) ghost.append(photo.cloneNode());
  else ghost.textContent = unit.node.textContent.trim().slice(0, 48) || '⋮⋮';
  document.body.append(ghost);
  return ghost;
}

/** 브라우저 기본 드래그는 휠 입력을 막으므로, 편집기 안의 이동만 포인터로 처리합니다. */
export function bindBlockDrag(view: EditorView, area: HTMLElement, onHold: (held: boolean) => void, onMove: () => void) {
  const writer = area.closest('.' + s.writer);
  const bar = writer?.querySelector('.' + s.bar);
  const mobile = writer?.querySelector('.' + s.mobileBar);
  let cancel: (() => void) | undefined;

  const start = (event: PointerEvent) => {
    if (cancel || !event.isPrimary || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || !view.editable) return;
    const source = sourceAt(view, event);
    if (!source) return;
    event.preventDefault();
    const { unit, photoPos } = source;
    const { pointerId, clientX: startX, clientY: startY } = event;
    const touch = event.pointerType === 'touch';
    const doc = view.state.doc;
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    const startScroll = window.scrollY;
    let x = startX;
    let y = startY;
    let frame = 0;
    let lastTime = 0;
    let remainder = 0;
    let ghost: HTMLElement | undefined;
    const line = document.createElement('div');
    line.setAttribute('aria-hidden', 'true');
    line.className = s.dropLine;
    onHold(true);

    const stop = () => {
      listeners.abort();
      cancelAnimationFrame(frame);
      if (area.hasPointerCapture(pointerId)) area.releasePointerCapture(pointerId);
      ghost?.remove();
      line.remove();
      area.classList.remove(s.dragging);
      onHold(false);
      cancel = undefined;
    };
    cancel = stop;

    // 키보드, 상하단 도구 막대가 가리지 않는 범위와 매번 달라지는 문단 좌표를 함께 봅니다.
    const measure = () => {
      const vv = window.visualViewport;
      const offset = vv?.offsetTop ?? 0;
      const top = Math.max(offset, bar?.getBoundingClientRect().bottom ?? 0);
      const bottom = Math.min(offset + (vv?.height ?? innerHeight), mobile?.getBoundingClientRect().top || innerHeight);
      const rect = view.dom.getBoundingClientRect();
      const near = x >= rect.left - 160 && x <= rect.right + 60 && x >= 0 && x < innerWidth && y >= 0 && y < innerHeight;
      const targetY = Math.min(bottom - 2, Math.max(top + 2, y));
      const drop = near && targetY >= rect.top - 40 && targetY <= rect.bottom + 40 ? dropAt(view, x, targetY, unit) : null;
      return { top, bottom, rect, drop, near };
    };
    const update = (now: number) => {
      frame = 0;
      if (!ghost || view.isDestroyed || view.state.doc !== doc) return stop();
      const { top, bottom, rect, drop, near } = measure();
      const dt = !lastTime || now - lastTime > 100 ? 16 : Math.min(40, now - lastTime);
      lastTime = now;
      const velocity = near ? edgeSpeed(y, top, bottom) : 0;
      const delta = velocity * dt / 1000 + remainder;
      const amount = Math.trunc(delta);
      remainder = velocity ? delta - amount : 0;
      const step = Math.max(Math.min(0, Math.ceil(rect.top - top - 24)), Math.min(Math.max(0, Math.floor(rect.bottom - bottom)), amount));
      const before = window.scrollY;
      if (step) window.scrollBy({ top: step, behavior: 'instant' });
      const scrolled = window.scrollY - before;
      const lineTop = drop ? drop.top - scrolled : null;

      // 미리보기와 파란 선이 겹치면 미리보기를 포인터 반대쪽에 둡니다.
      const left = Math.max(6, Math.min(x + 14, innerWidth - ghost.offsetWidth - 6));
      const height = ghost.offsetHeight;
      const above = y - height - 20;
      const below = y + 16;
      const overlap = (at: number) => lineTop != null && lineTop >= at - 3 && lineTop <= at + height + 3;
      const preferAbove = touch ? !overlap(above) : overlap(below);
      const ghostTop = above > top && (preferAbove || below + height > bottom) ? above : below;
      ghost.style.transform = 'translate(' + left + 'px,' + ghostTop + 'px)';
      line.hidden = !drop;
      if (drop && lineTop != null) {
        line.classList.toggle(s.dropChild, drop.where === 'child');
        line.style.left = drop.left + 'px';
        line.style.top = lineTop + 'px';
        line.style.width = drop.width + 'px';
      }
      if (velocity && (scrolled || !amount)) frame = requestAnimationFrame(update);
    };
    const track = () => {
      if (!ghost) {
        if (Math.hypot(x - startX, y - startY) < 5 && Math.abs(scrollY - startScroll) < 5) return;
        area.setPointerCapture(pointerId);
        area.classList.add(s.dragging);
        ghost = preview(view, unit, photoPos);
        document.body.append(line);
      }
      if (!frame) frame = requestAnimationFrame(update);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      x = e.clientX;
      y = e.clientY;
      track();
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      stop();
      if (view.isDestroyed || view.state.doc !== doc) return;
      if (!ghost) {
        if (!touch && photoPos != null) {
          view.dispatch(view.state.tr.setSelection(NodeSelection.create(doc, photoPos)));
          view.focus();
        }
        return;
      }
      x = e.clientX;
      y = e.clientY;
      const { drop } = measure();
      const tr = drop && moveUnit(view.state, unit, drop);
      if (!tr) return;
      view.dispatch(tr);
      view.focus();
      onMove();
    };
    window.addEventListener('pointermove', move, options);
    window.addEventListener('pointerup', end, options);
    area.addEventListener('dragstart', e => {
      e.preventDefault();
      e.stopPropagation();
    }, options);
    window.addEventListener('pointercancel', e => { if (e.pointerId === pointerId) stop(); }, options);
    area.addEventListener('lostpointercapture', e => { if (e.target === area && e.pointerId === pointerId) stop(); }, options);
    window.addEventListener('scroll', track, { signal: listeners.signal, passive: true });
    window.addEventListener('blur', stop, { signal: listeners.signal });
    window.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      stop();
    }, options);
  };

  area.addEventListener('pointerdown', start, true);
  return () => {
    cancel?.();
    area.removeEventListener('pointerdown', start, true);
  };
}
