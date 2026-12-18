'use client';

import { useEffect, useState } from 'react';
import { SITE } from '@/data/site';

export default function CaseNav({ chapters }: { chapters: readonly (readonly [string, string])[] }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const sheets = chapters.map(([id]) => document.getElementById(id));
    const read = () => {
      let current = 0;
      sheets.forEach((sheet, i) => {
        if (sheet && sheet.getBoundingClientRect().top < window.innerHeight * 0.35) current = i;
      });
      setActive(current);
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, [chapters]);

  return (
    <aside className="pf-index">
      <div className="pf-identity">
        <strong>{SITE.name}</strong> {SITE.role}
      </div>
      <nav aria-label="포트폴리오 목차">
        {chapters.map(([id, label], i) => (
          <a href={`#${id}`} key={id} data-ph="portfolio_chapter" data-ph-section={id} aria-current={i === active ? 'location' : undefined}>
            <span>0{i + 1}</span>
            {label}
          </a>
        ))}
      </nav>
      <a className="pf-download" data-ph="portfolio_download" href="/portfolio/kim-yean-knot.pdf" download="김예안_knot_포트폴리오.pdf">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path filter="url(#pencil)" d="M12 2L12 15m-6-6 6 6 6-6M3 16l.3 5 17.7-.3V16" />
        </svg>
        PDF 저장
      </a>
    </aside>
  );
}
