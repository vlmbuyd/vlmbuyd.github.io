'use client';
/**
 * 사례를 읽는 동안 위쪽에 따라오는 얇은 목차. 어느 사례에서든 다른 사례로 바로 건너갑니다.
 * 스크립트가 없어도 링크로 쓸 수 있고, 지금 읽는 자리의 밑줄만 스크립트가 긋습니다.
 */
import { useEffect, useRef, useState } from 'react';
import InkText from '@/components/sketch/InkText';
import s from './CaseRail.module.css';

export type RailItem = { id: string; no?: string; label: string };

export default function CaseRail({ items, label }: { items: RailItem[]; label: string }) {
  const [active, setActive] = useState(-1);
  const [stuck, setStuck] = useState(false);
  const rail = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const sections = items.map((c) => document.getElementById(c.id));
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = rail.current;
      if (el) setStuck(el.getBoundingClientRect().top <= parseFloat(getComputedStyle(el).top) + 1);
      const line = window.innerHeight * 0.33;
      setActive(sections.findLastIndex((el) => !!el && el.getBoundingClientRect().top < line));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [items]);

  // 좁은 화면에서는 목차가 옆으로 넘치므로, 지금 읽는 이름이 보이게 목차만 옆으로 밉니다.
  useEffect(() => {
    const ol = list.current;
    const item = ol?.children[active] as HTMLElement | undefined;
    if (!ol || !item || ol.scrollWidth <= ol.clientWidth) return;
    ol.scrollTo({ left: Math.max(0, item.offsetLeft - (ol.clientWidth - item.offsetWidth) / 2), behavior: 'smooth' });
  }, [active]);

  return (
    <nav ref={rail} data-stuck={stuck || undefined} className={s.rail} aria-label={label}>
      <ol ref={list}>
        {items.map((c, i) => (
          <li key={c.id}>
            <a href={`#${c.id}`} aria-current={i === active ? 'location' : undefined} data-ph="portfolio_case" data-ph-section={c.id}>
              {c.no && <span className={s.no}>{c.no}</span>}
              <InkText seed={c.id} on={i === active}>
                {c.label}
              </InkText>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
