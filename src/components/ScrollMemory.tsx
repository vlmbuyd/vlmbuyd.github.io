'use client';
/**
 * 뒤로 가기로 돌아온 페이지를 떠나기 전에 보던 위치로 되돌립니다.
 * 개념 지도처럼 다른 페이지를 열었다가 돌아와도 읽던 자리에서 이어 볼 수 있게 합니다.
 */
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const KEY = 'scroll-memory';
let popped = false;
if (typeof window !== 'undefined') window.addEventListener('popstate', () => (popped = true));

function readAll(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}
function save(path: string, y: number) {
  const all = readAll();
  all[path] = Math.round(y);
  try {
    sessionStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
}

export default function ScrollMemory() {
  const path = usePathname();
  useEffect(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const back = popped || nav?.type === 'back_forward';
    popped = false;
    const target = readAll()[path];
    let stop = false;
    const cancel = () => (stop = true);
    if (back && target && !location.hash) {
      // 이미지와 카드가 자리를 잡는 동안 높이가 바뀌므로, 잠깐 동안 같은 위치로 여러 번 맞춥니다.
      const start = performance.now();
      let settled = 0;
      const tick = () => {
        if (stop) return;
        const max = document.documentElement.scrollHeight - innerHeight;
        window.scrollTo(0, Math.min(target, max));
        settled = Math.abs(window.scrollY - target) < 2 ? settled + 1 : 0;
        if (settled < 8 && performance.now() - start < 2000) requestAnimationFrame(tick);
      };
      addEventListener('wheel', cancel, { passive: true, once: true });
      addEventListener('touchstart', cancel, { passive: true, once: true });
      addEventListener('keydown', cancel, { once: true });
      requestAnimationFrame(tick);
    }
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => save(path, window.scrollY));
    };
    const onHide = () => save(path, window.scrollY);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('pagehide', onHide);
    return () => {
      stop = true;
      onHide();
      removeEventListener('scroll', onScroll);
      removeEventListener('pagehide', onHide);
      removeEventListener('wheel', cancel);
      removeEventListener('touchstart', cancel);
      removeEventListener('keydown', cancel);
    };
  }, [path]);
  return null;
}
