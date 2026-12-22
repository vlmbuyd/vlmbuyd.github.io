'use client';
/**
 * 표지에서 한 번만 굴리면 '저는 이런 사람입니다'로 미끄러져 내려가고, 그 자리에서 위로 굴리면 표지로 돌아옵니다.
 * 표지가 화면 하나에 들어올 때만 붙잡습니다. 움직임 줄이기 설정이거나 글을 고치는 중이면 여느 페이지처럼 굴러갑니다.
 */
import { useEffect } from 'react';

const MS = 1050;
const curve = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
let raf = 0;
let until = 0; // 미끄러지는 중이거나 관성으로 굴러오는 신호를 흘려보내는 때

const meTop = () => {
  const me = document.getElementById('me');
  return me ? Math.round(me.getBoundingClientRect().top + scrollY) : 0;
};
function glide(to: number) {
  cancelAnimationFrame(raf);
  const from = scrollY;
  const t0 = performance.now();
  until = t0 + MS + 40;
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / MS);
    window.scrollTo({ top: from + (to - from) * curve(t), behavior: 'instant' });
    if (t < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
/** '저는 이런 사람입니다'의 첫머리로 갑니다. */
export function toMe(how: 'glide' | 'instant') {
  if (how === 'glide') glide(meTop());
  else window.scrollTo({ top: meTop(), behavior: 'instant' });
}

/** 이야기가 시작될 때 표지를 화면에 꼭 맞춥니다. */
export const toTop = () => scrollY > 1 && glide(0);

export default function OneScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cover = document.querySelector<HTMLElement>('[data-cover]');
    if (!cover) return;
    /** 지금 자리에서 dir 쪽으로 넘어갈 곳. 없으면 그냥 굴립니다. */
    const goal = (dir: number) => {
      if ('focus' in document.documentElement.dataset || document.querySelector('[data-page-editing], [data-leaving]')) return null;
      const low = meTop();
      if (low > innerHeight * 1.12) return null; // 표지가 화면보다 길면 붙잡지 않습니다
      if (dir > 0 && scrollY < low - 4) return low;
      if (dir < 0 && scrollY > 2 && scrollY <= low + innerHeight * 0.12) return 0;
      return null;
    };
    /** 손을 뗀 뒤의 관성은 점점 작아집니다. 다시 커지거나 잠깐 끊겼을 때만 새로 굴린 것으로 봅니다. */
    let heard = 0;
    let size = 0;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || !e.deltaY) return;
      const now = performance.now();
      const by = Math.abs(e.deltaY);
      const gap = now - heard;
      const fresh = gap > 420 || (gap > 160 && by > size * 0.95) || (by > size * 1.35 && by > 24);
      heard = now;
      size = by;
      if (now < until || 'focus' in document.documentElement.dataset) {
        tail = true;
        return e.preventDefault();
      }
      if (tail && !fresh) return e.preventDefault();
      tail = false;
      const to = goal(e.deltaY);
      if (to === null) return;
      e.preventDefault();
      tail = true;
      glide(to);
    };
    let tail = false;
    let touch: { y: number; done: boolean } | null = null;
    const down = (e: TouchEvent) => {
      touch = e.touches.length === 1 ? { y: e.touches[0].clientY, done: false } : null;
    };
    const move = (e: TouchEvent) => {
      if (!touch) return;
      if (touch.done) return e.cancelable && e.preventDefault();
      const by = touch.y - e.touches[0].clientY;
      if (Math.abs(by) < 7) return;
      const to = goal(by);
      if (to === null || !e.cancelable) return void (touch = null);
      e.preventDefault();
      touch.done = true;
      glide(to);
    };
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest?.('input, textarea, [contenteditable], a, button')) return;
      const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
      const to = dir && performance.now() > until ? goal(dir) : null;
      if (to === null || dir === undefined) return;
      e.preventDefault();
      glide(to as number);
    };
    // 스크롤 막대로 사이에 멈추면 가까운 쪽으로 자리를 잡습니다.
    const settle = () => {
      if (performance.now() < until || touch) return;
      const low = meTop();
      if (scrollY > 2 && scrollY < low - 4 && goal(1) !== null) glide(scrollY > low / 2 ? low : 0);
    };
    const up = () => (touch = null);
    addEventListener('wheel', wheel, { passive: false });
    addEventListener('touchstart', down, { passive: true });
    addEventListener('touchmove', move, { passive: false });
    addEventListener('touchend', up);
    addEventListener('keydown', key);
    addEventListener('scrollend', settle);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('wheel', wheel);
      removeEventListener('touchstart', down);
      removeEventListener('touchmove', move);
      removeEventListener('touchend', up);
      removeEventListener('keydown', key);
      removeEventListener('scrollend', settle);
    };
  }, []);
  return null;
}
