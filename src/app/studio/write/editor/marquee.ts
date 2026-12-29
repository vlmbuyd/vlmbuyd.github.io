/** 노션처럼 글 양옆의 빈 여백에서 끌면 지나간 블록을 통째로 고릅니다. */
import type { EditorView } from '@tiptap/pm/view';
import { edgeSpeed, unitAtPoint } from './blocks';
import { BlockSelection, pick } from './blockSelection';
import { enterUnit } from './pick';
import { frameOf, paneOf, scrolledIn, scrollIn } from '../lib/scroller';
import s from '../write.module.css';

export function bindMarquee(view: EditorView) {
  let cancel: (() => void) | undefined;

  /** 단추나 글자가 아닌, 본문과 같은 높이의 양옆 여백인지 */
  const onMargin = (e: PointerEvent) => {
    const el = e.target;
    if (!(el instanceof Element) || !el.contains(view.dom) || e.clientX >= frameOf(view.dom).inner) return false;
    // 나란히 놓인 다른 칸이나 칸 사이를 누른 것은 이 글의 여백이 아닙니다.
    const pane = paneOf(view.dom);
    if (pane && !pane.contains(el)) return false;
    const box = view.dom.getBoundingClientRect();
    const { paddingLeft, paddingRight } = getComputedStyle(view.dom);
    const last = view.dom.lastElementChild?.getBoundingClientRect().bottom ?? box.bottom;
    return e.clientY >= box.top && e.clientY <= last && (e.clientX < box.left + parseFloat(paddingLeft) || e.clientX > box.right - parseFloat(paddingRight));
  };

  const start = (e: PointerEvent) => {
    if (cancel || e.pointerType !== 'mouse' || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || !view.editable || !onMargin(e)) return;
    const anchor = unitAtPoint(view, e.clientY, true)?.unit.pos;
    if (anchor == null) return;
    const { doc } = view.state;
    const from = { x: e.clientX, y: e.clientY + scrolledIn(view.dom) };
    const at = { x: e.clientX, y: e.clientY };
    const listeners = new AbortController();
    const options = { signal: listeners.signal, capture: true };
    let box: HTMLElement | undefined;
    let frame = 0;
    let time = 0;
    let head = -1;
    const stop = () => {
      listeners.abort();
      cancelAnimationFrame(frame);
      box?.remove();
      cancel = undefined;
    };
    cancel = stop;
    const draw = (now: number) => {
      frame = 0;
      if (!box || view.isDestroyed || view.state.doc !== doc) return stop();
      const { top, bottom } = frameOf(view.dom);
      const speed = edgeSpeed(at.y, top + 60, bottom);
      if (speed) scrollIn(view.dom, (speed * Math.min(40, now - time)) / 1000);
      time = now;
      const y = from.y - scrolledIn(view.dom);
      box.style.transform = `translate(${Math.min(from.x, at.x)}px, ${Math.min(y, at.y)}px)`;
      box.style.width = `${Math.abs(at.x - from.x)}px`;
      box.style.height = `${Math.abs(at.y - y)}px`;
      const hit = unitAtPoint(view, at.y, true)?.unit.pos;
      if (hit != null && hit !== head) {
        head = hit;
        view.dispatch(view.state.tr.setSelection(pick(doc, anchor, head)));
      }
      if (speed) frame = requestAnimationFrame(draw);
    };
    window.addEventListener('pointermove', (m) => {
      at.x = m.clientX;
      at.y = m.clientY;
      if (!box) {
        if (Math.hypot(at.x - from.x, at.y - (from.y - scrolledIn(view.dom))) < 5) return;
        box = document.createElement('div');
        box.className = s.marquee;
        box.setAttribute('aria-hidden', 'true');
        document.body.append(box);
        time = performance.now();
        view.focus();
      }
      frame ||= requestAnimationFrame(draw);
    }, options);
    // 여백에서 시작한 끌기가 글자 선택으로 번지지 않게 합니다.
    window.addEventListener('mousedown', (m) => m.preventDefault(), { ...options, once: true });
    window.addEventListener('pointerup', () => {
      const dragged = !!box;
      stop();
      if (dragged || view.isDestroyed) return;
      // 끌지 않고 누르기만 했으면 고른 블록을 풉니다.
      const tr = view.state.selection instanceof BlockSelection ? enterUnit(view.state) : null;
      if (tr) view.dispatch(tr);
      view.dom.blur();
    }, options);
    window.addEventListener('pointercancel', stop, options);
    window.addEventListener('blur', stop, options);
  };

  document.addEventListener('pointerdown', start);
  return () => {
    cancel?.();
    document.removeEventListener('pointerdown', start);
  };
}
