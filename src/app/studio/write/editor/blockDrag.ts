import { NodeSelection } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import { currentUnit, dropAt, edgeSpeed, moveUnit, photoUnit, type Unit } from './blocks';
import { BlockSelection } from './blockSelection';
import { frameOf, scrolledIn, scrollIn } from '../lib/scroller';
import { clearDetachedCarousel, photoRowState, placeBeside } from './photoRows';
import s from '../write.module.css';

function imagePosition(view: EditorView, dom: Element) {
  const parent = dom.parentNode;
  return parent ? view.posAtDOM(parent, Array.prototype.indexOf.call(parent.childNodes, dom)) : -1;
}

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
  const pos = imagePosition(view, el.closest('.photo-frame, .ed-ihtml--img') ?? el);
  const unit = photoUnit(view.state, pos);
  if (unit) return { unit, photoPos: pos };
}

/** 사진 양옆의 좁은 영역만 가로 배치로 봅니다. 위아래 모서리에서는 문단 사이에 놓습니다. */
function besideAt(view: EditorView, from: number, x: number, y: number) {
  const target = document.elementFromPoint(x, y)?.closest('.photo-frame');
  if (!target || !view.dom.contains(target)) return null;
  const rect = (target.querySelector('.photo-clip') ?? target).getBoundingClientRect();
  const edge = Math.min(76, rect.width * 0.28);
  if (y < rect.top + rect.height * 0.15 || y > rect.bottom - rect.height * 0.15) return null;
  if (x > rect.left + edge && x < rect.right - edge) return null;
  const to = imagePosition(view, target);
  if (to === from || to < 0) return null;
  const side = x < rect.left + edge ? 'left' : 'right';
  const tr = placeBeside(view.state, from, to, side);
  return tr && { tr, left: rect[side], top: rect.top, height: rect.height };
}

function preview(view: EditorView, units: Unit[], photoPos?: number) {
  const [unit] = units;
  const dom = view.nodeDOM(photoPos ?? unit.pos);
  const photo = dom instanceof HTMLImageElement ? dom : dom instanceof HTMLElement && dom.querySelector('img[src]');
  const ghost = document.createElement('div');
  ghost.className = s.dragPreview;
  ghost.setAttribute('aria-hidden', 'true');
  if (photo) ghost.append(photo.cloneNode());
  else ghost.textContent = (unit.node.textContent.trim().slice(0, 48) || '⋮⋮') + (units.length > 1 ? ` 외 ${units.length - 1}개` : '');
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
    // 여러 블록을 골라 두고 그중 하나의 손잡이를 끌면 고른 블록이 모두 따라옵니다.
    const { selection } = view.state;
    const picked = selection instanceof BlockSelection && photoPos == null ? selection.units : [];
    const units = picked.some((u) => unit.pos >= u.pos && unit.pos < u.pos + u.node.nodeSize) ? picked : [unit];
    const single = photoPos ?? (unit.node.childCount === 1 && unit.node.firstChild?.type.name === 'image' ? unit.pos + 1 : null);
    const from = single != null && photoRowState(view.state, single).count ? single : null;
    const { pointerId, clientX: startX, clientY: startY } = event;
    const touch = event.pointerType === 'touch';
    const doc = view.state.doc;
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    const startScroll = scrolledIn(view.dom);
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
      area.classList.remove(s.dragging, s.copying);
      onHold(false);
      cancel = undefined;
    };
    cancel = stop;

    // 키보드, 상하단 도구 막대가 가리지 않는 범위와 매번 달라지는 문단 좌표를 함께 봅니다.
    const measure = () => {
      const vv = window.visualViewport;
      const offset = vv?.offsetTop ?? 0;
      const frame = frameOf(view.dom);
      const top = Math.max(offset, bar?.getBoundingClientRect().bottom ?? 0);
      const bottom = Math.min(offset + (vv?.height ?? innerHeight), mobile?.getBoundingClientRect().top || innerHeight);
      const rect = view.dom.getBoundingClientRect();
      const near = x >= rect.left - 160 && x <= rect.right + 60 && x >= frame.left && x < frame.right && y >= frame.top && y < frame.bottom;
      const targetY = Math.min(bottom - 2, Math.max(top + 2, y));
      const beside = near && from != null ? besideAt(view, from, x, targetY) : null;
      const drop = !beside && near && targetY >= rect.top - 40 && targetY <= rect.bottom + 40 ? dropAt(view, x, targetY, units) : null;
      return { top, bottom, rect, drop, beside, near };
    };
    const update = (now: number) => {
      frame = 0;
      if (!ghost || view.isDestroyed || view.state.doc !== doc) return stop();
      const { top, bottom, rect, drop, beside, near } = measure();
      const dt = !lastTime || now - lastTime > 100 ? 16 : Math.min(40, now - lastTime);
      lastTime = now;
      const velocity = near ? edgeSpeed(y, top, bottom) : 0;
      const delta = velocity * dt / 1000 + remainder;
      const amount = Math.trunc(delta);
      remainder = velocity ? delta - amount : 0;
      const step = Math.max(Math.min(0, Math.ceil(rect.top - top - 24)), Math.min(Math.max(0, Math.floor(rect.bottom - bottom)), amount));
      const before = scrolledIn(view.dom);
      if (step) scrollIn(view.dom, step);
      const scrolled = scrolledIn(view.dom) - before;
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
      line.hidden = !drop && !beside;
      line.style.height = beside ? beside.height + 'px' : '';
      if (beside) {
        line.classList.remove(s.dropChild);
        line.style.left = (beside.left - 1.5) + 'px';
        line.style.top = (beside.top - scrolled) + 'px';
        line.style.width = '3px';
      }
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
        if (Math.hypot(x - startX, y - startY) < 5 && Math.abs(scrolledIn(view.dom) - startScroll) < 5) return;
        area.setPointerCapture(pointerId);
        area.classList.add(s.dragging);
        ghost = preview(view, units, photoPos);
        document.body.append(line);
      }
      if (!frame) frame = requestAnimationFrame(update);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      x = e.clientX;
      y = e.clientY;
      track();
      area.classList.toggle(s.copying, !!ghost && e.altKey && photoPos == null);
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
      const { drop, beside } = measure();
      // 노션처럼 ⌥ 를 누른 채 놓으면 옮기지 않고 복제합니다.
      const tr = beside?.tr ?? (drop && moveUnit(view.state, units, drop, e.altKey && photoPos == null));
      if (!tr) return;
      if (!beside && from != null) clearDetachedCarousel(tr, from);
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
    window.addEventListener('scroll', track, { ...options, passive: true });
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
