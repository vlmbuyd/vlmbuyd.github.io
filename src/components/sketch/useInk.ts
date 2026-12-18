'use client';
/**
 * 지금 화면 테마의 잉크 색(--accent)을 읽습니다.
 * 데이터 URL로 만드는 연필 밑줄은 CSS 변수를 못 읽으므로, 색을 여기서 읽어 넘깁니다.
 * 테마가 바뀌면 다시 읽고, 관찰자는 페이지에 하나만 둡니다.
 */
import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;
let cached = '';

function read() {
  cached = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!observer) {
    read();
    observer = new MutationObserver(() => {
      const before = cached;
      read();
      if (before !== cached) listeners.forEach((l) => l());
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'class'] });
  }
  return () => {
    listeners.delete(fn);
    if (!listeners.size && observer) {
      observer.disconnect();
      observer = null;
    }
  };
}

export default function useInk() {
  return useSyncExternalStore(
    subscribe,
    () => (cached || (read(), cached)),
    () => '',
  );
}
