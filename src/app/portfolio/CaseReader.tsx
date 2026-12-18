'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import SketchFrame from '@/components/sketch/SketchFrame';
import InkText from '@/components/sketch/InkText';
import { markPath } from '@/lib/pencilFrame';

export type ReaderCase = { id: string; no: string; label: string; tag: string };

/**
 * 프로젝트 페이지 안에서 다섯 사례를 차례로 이어 보여 줍니다.
 * 넓은 화면에서는 왼쪽 목차가, 좁은 화면에서는 위쪽 칩 줄이 따라와서 어느 사례에서든 다른 사례로 바로 건너갈 수 있습니다.
 * 글 목차(TocRail)와 같은 연필 세로 선, 지금 읽는 자리의 획과 밑줄을 씁니다.
 */
export default function CaseReader({ cases, children }: { cases: ReaderCase[]; children: ReactNode }) {
  const [active, setActive] = useState(-1);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const sections = cases.map((c) => document.getElementById(c.id));
    let ticking = false;
    const read = () => {
      ticking = false;
      // 화면 위쪽 3분의 1 지점을 지난 마지막 사례를 지금 읽는 사례로 봅니다.
      const line = window.innerHeight * 0.33;
      let current = -1;
      sections.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top < line) current = i;
      });
      const last = sections[sections.length - 1];
      if (last && last.getBoundingClientRect().bottom < line * 0.6) current = -1;
      setActive(current);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [cases]);

  // 좁은 화면의 칩 줄은 가로로 넘치므로, 지금 읽는 칩이 보이도록 줄만 옆으로 밉니다.
  useEffect(() => {
    const list = listRef.current;
    if (!list || active < 0 || list.scrollWidth <= list.clientWidth) return;
    const item = list.children[active] as HTMLElement | undefined;
    if (!item) return;
    const left = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [active]);

  return (
    <div className="pf-reader">
      <nav className="pf-rail" aria-label="사례 목차">
        <p className="pf-rail-title">사례 {cases.length}가지</p>
        <div className="pf-rail-list">
          <SketchFrame seed="knot-cases" kind="vline" className="pf-rail-line" />
          <ol ref={listRef}>
            {cases.map((c, i) => (
              <li key={c.id}>
                <a href={`#${c.id}`} aria-current={i === active ? 'location' : undefined} data-ph="portfolio_case" data-ph-section={c.id}>
                  <SketchFrame seed={`knot-chip-${c.id}`} radius={18} fill className="pf-rail-chip" />
                  <svg className="pf-rail-mark" viewBox="0 0 8 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <path pathLength={1} d={markPath(c.id)} />
                  </svg>
                  <span className="pf-rail-no mono">{c.no}</span>
                  <InkText seed={c.id} on={i === active} className="pf-rail-label">
                    {c.label}
                  </InkText>
                  <span className="pf-rail-tag">{c.tag}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <a className="pf-rail-pdf" href="/portfolio/kim-yean-knot.pdf" download="김예안_knot_포트폴리오.pdf" data-ph="portfolio_download">
          PDF로 받기 <span aria-hidden="true">↓</span>
        </a>
      </nav>
      <div className="pf-reader-body">{children}</div>
    </div>
  );
}
