'use client';

import { useEffect, type RefObject } from 'react';

/** 손을 멈춘 채 이만큼 지나면 도구를 다시 거둡니다. */
const IDLE = 2600;

/**
 * 글을 쓰는 동안 위쪽 막대와 블록 손잡이를 거두고, 마우스나 스크롤을 움직이면 다시 보입니다.
 * 커서가 글에 있을 때만 거두고, held 인 동안(메뉴나 창이 떠 있을 때)에는 늘 보입니다. 모양은 data-quiet 로 CSS 가 바꿉니다.
 */
export function useQuiet(root: RefObject<HTMLElement | null>, held: boolean, event: unknown) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let at = { x: -1, y: -1 };
    const writing = () => {
      const on = document.activeElement;
      return on instanceof HTMLElement && el.contains(on) && (on.isContentEditable || on.matches('textarea, input'));
    };
    const hide = () => {
      clearTimeout(timer);
      if (!held && writing()) el.dataset.quiet = '';
    };
    const reveal = () => {
      delete el.dataset.quiet;
      clearTimeout(timer);
      timer = setTimeout(() => {
        // 막대나 손잡이에 손을 올려 두고 있으면 그대로 둡니다.
        if (el.querySelector('[data-tools]:hover, [data-block-handle]:hover')) reveal();
        else hide();
      }, IDLE);
    };
    const move = (e: PointerEvent) => {
      // 글이 밀려 올라가면 손을 움직이지 않아도 이 신호가 옵니다.
      if (Math.abs(e.clientX - at.x) + Math.abs(e.clientY - at.y) < 3) return;
      at = { x: e.clientX, y: e.clientY };
      reveal();
    };
    reveal();
    const listen = new AbortController();
    const passive = { signal: listen.signal, passive: true };
    el.addEventListener('beforeinput', hide, { signal: listen.signal });
    el.addEventListener('pointermove', move, passive);
    el.addEventListener('pointerdown', reveal, passive);
    el.addEventListener('wheel', reveal, passive);
    el.addEventListener('focusout', reveal, { signal: listen.signal });
    return () => {
      listen.abort();
      clearTimeout(timer);
      delete el.dataset.quiet;
    };
  }, [root, held, event]);
}
