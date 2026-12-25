'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import s from '../../shelf.module.css';

export default function ReadingFlow({ children }: { children: ReactNode }) {
  const flow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = flow.current;
    if (!root || !('IntersectionObserver' in window)) return;
    const pairs = root.querySelectorAll<HTMLElement>('[data-pair]');
    if (!pairs.length) return;

    // 긴 메모도 마지막 줄이 화면을 벗어날 때까지 열어 둔다.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) target.toggleAttribute('data-open', isIntersecting);
      },
      { rootMargin: '0px 0px -92px 0px' },
    );
    pairs.forEach((pair) => observer.observe(pair));
    root.setAttribute('data-ready', '');
    return () => {
      observer.disconnect();
      root.removeAttribute('data-ready');
    };
  }, [children]);

  return (
    <div ref={flow} className={`wrap ${s.flow}`} data-reading-flow="">
      {children}
    </div>
  );
}
