'use client';
/**
 * 목차. 평소에는 화면 오른쪽 끝에 짧은 선 몇 개만 조용히 있습니다.
 * 지금 읽는 제목의 선만 길고 진하게 바뀌고, 선에 마우스를 올리면 제목 목록이 펼쳐집니다.
 * 휴대폰에서는 오른쪽 아래 작은 버튼으로 엽니다.
 */
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import type { Heading } from '@/lib/markdown';
import s from './TocRail.module.css';

export default function TocRail({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState(headings[0]?.slug);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const els = headings.map((h) => document.getElementById(h.slug)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-15% 0px -75% 0px' },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [headings]);

  if (headings.length < 2) return null;
  const go = (slug: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(slug)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(history.state, '', `#${slug}`);
    setOpen(false);
  };

  return (
    <nav className={clsx(s.rail, open && s.open)} aria-label="목차" onMouseLeave={() => setOpen(false)}>
      <button type="button" className={s.toggle} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="hand">목차</span>
      </button>
      <ol className={s.ticks} aria-hidden="true" onMouseEnter={() => setOpen(true)}>
        {headings.map((h) => (
          <li key={h.slug} className={clsx(h.depth === 3 && s.sub, active === h.slug && s.on)} />
        ))}
      </ol>
      <div className={s.panel}>
        <p className={clsx(s.panelTitle, 'mono')}>이 글의 흐름</p>
        <ol>
          {headings.map((h) => (
            <li key={h.slug} className={clsx(h.depth === 3 && s.subItem)}>
              <a href={`#${h.slug}`} onClick={go(h.slug)} className={clsx(active === h.slug && s.current)}>
                {h.text}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
