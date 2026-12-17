'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export type CaseTab = { id: string; no: string; label: string; tag: string; visual: ReactNode; panel: ReactNode };

/**
 * 프로젝트 페이지 안의 포트폴리오. 사례 다섯 개를 한 줄로 길게 잇지 않고,
 * 위의 카드에서 고른 사례 하나만 펼쳐 보여 줍니다. 주소의 #stream 같은 앵커로 들어와도 그 사례를 엽니다.
 */
export default function CaseTabs({ cases }: { cases: CaseTab[] }) {
  const [active, setActive] = useState(cases[0].id);
  const panels = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (cases.some((c) => c.id === id)) {
        setActive(id);
        requestAnimationFrame(() => panels.current?.scrollIntoView({ block: 'start' }));
      }
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [cases]);

  function choose(id: string) {
    setActive(id);
    history.replaceState(null, '', `#${id}`);
    const top = panels.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) panels.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  return (
    <div className="pf-tabs-wrap">
      <div className="pf-tabs" role="tablist" aria-label="knot 포트폴리오 사례">
        {cases.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            id={`${c.id}-tab`}
            aria-controls={`${c.id}-panel`}
            aria-selected={c.id === active}
            className="pf-tab"
            data-ph="portfolio_case"
            data-ph-section={c.id}
            onClick={() => choose(c.id)}
          >
            <span className="pf-tab-visual">{c.visual}</span>
            <span className="pf-tab-text">
              <span className="pf-case-no mono">{c.no}</span>
              <span className="pf-tab-label">{c.label}</span>
              <strong>{c.tag}</strong>
            </span>
          </button>
        ))}
      </div>
      <div ref={panels} className="pf-panels">
        {cases.map((c) => (
          <div key={c.id} role="tabpanel" id={`${c.id}-panel`} aria-labelledby={`${c.id}-tab`} hidden={c.id !== active}>
            {c.panel}
          </div>
        ))}
      </div>
    </div>
  );
}
