'use client';

import Link from 'next/link';
import { useLayoutEffect, useState, type ReactNode } from 'react';
import { underlinePath } from '@/lib/handmark';
import s from './library.module.css';

const shelves = [
  { id: 'dev', title: '개발 노트', path: 'M11 9 4 15l7 6m10-12 7 6-7 6M18 5l-4 21' },
  { id: 'records', title: '서평', path: 'M16 9Q11 5 3 7v17q8-2 13 2 6-4 13-2V7q-7-2-13 2v17M23 5v11l-2-2-2 2V6' },
  { id: 'reviews', title: '감상평', path: 'M4 13l24-1 1 15-24 1zM4 13 3 8l23-6 1 5zM9 7l4 4m4-6 4 4m-7 8 7 3-7 4z' },
  { id: 'diary', title: '생각들', path: 'M22 6V4L6 5Q4 5 4 8v17q0 3 3 3l17-1v-9M9 5l1 22M14 21l1-5L26 5l3 3-11 12zM23 8l3 3' },
] as const;

type Shelf = (typeof shelves)[number]['id'];
type Panel = Exclude<Shelf, 'diary'>;

// 일기는 날짜별 주소와 검색 제외 설정을 유지하도록 별도 페이지에서 같은 탭을 씁니다.
export function ShelfHeader({ active, choose }: { active: Shelf; choose?: (id: Panel) => void }) {
  return (
    <header className={s.top}>
      <h1>서재</h1>
      <div role="tablist" aria-label="서재 분류" className={s.tabs}>
        {shelves.map(({ id, title, path }, i) => (
          <Link
            key={id}
            id={'tab-' + id}
            href={id === 'diary' ? '/diary/' : '/shelf/#' + id}
            role="tab"
            data-ph="shelf_switch"
            data-ph-shelf={id}
            aria-controls={active === id ? 'panel-' + id : undefined}
            aria-selected={active === id}
            tabIndex={active === id ? 0 : -1}
            onNavigate={(e) => {
              if (active === id) return e.preventDefault();
              if (choose && id !== 'diary') {
                e.preventDefault();
                choose(id);
              }
            }}
            onKeyDown={(e) => {
              const n = shelves.length;
              const target = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1, ' ': i }[e.key];
              if (target === undefined || e.altKey || e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              const tab = document.getElementById('tab-' + shelves[target].id);
              tab?.focus();
              tab?.click();
            }}
          >
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
              <path d={path} />
            </svg>
            {title}
            <svg className={s.stroke} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
              <path d={underlinePath(id)} pathLength={1} />
            </svg>
          </Link>
        ))}
      </div>
    </header>
  );
}

export default function Shelves(panels: Record<Panel, ReactNode>) {
  const [active, setActive] = useState<Panel>('dev');
  useLayoutEffect(() => {
    const sync = () => {
      const hash = location.hash.slice(1);
      setActive(hash === 'records' || hash === 'reviews' ? hash : 'dev');
    };
    sync();
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  function choose(id: Panel) {
    setActive(id);
    history.pushState(null, '', '#' + id);
  }

  return (
    <>
      <ShelfHeader active={active} choose={choose} />
      {shelves.map(({ id }) => id !== 'diary' && (
        <section key={id} id={'panel-' + id} role="tabpanel" aria-labelledby={'tab-' + id} hidden={active !== id} className={s.panel}>
          {panels[id]}
        </section>
      ))}
    </>
  );
}
