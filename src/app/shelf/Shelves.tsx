'use client';

import { useLayoutEffect, useState, type ReactNode } from 'react';
import { underlinePath } from '@/lib/handmark';
import s from './library.module.css';

const shelves = [
  { id: 'dev', title: '개발 공부', path: 'M11 9 4 15l7 6m10-12 7 6-7 6M18 5l-4 21' },
  { id: 'records', title: '읽고 본 것', path: 'M16 9Q11 5 3 7v17q8-2 13 2 6-4 13-2V7q-7-2-13 2v17M23 5v11l-2-2-2 2V6' },
] as const;

export default function Shelves({ dev, records }: { dev: ReactNode; records: ReactNode }) {
  const [active, setActive] = useState(0);
  useLayoutEffect(() => {
    const sync = () => setActive(location.hash === '#records' ? 1 : 0);
    sync();
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  function choose(index: number) {
    if (index === active) return;
    setActive(index);
    history.pushState(null, '', '#' + shelves[index].id);
  }

  return (
    <>
      <header className={s.top}>
        <h1>공부와 독서</h1>
        <div role="tablist" aria-label="공부와 독서 분류" className={s.tabs}>
          {shelves.map(({ id, title, path }, i) => (
            <button
              key={id}
              id={'tab-' + id}
              role="tab"
              data-ph="shelf_switch"
              data-ph-shelf={id}
              type="button"
              aria-controls={'panel-' + id}
              aria-selected={i === active}
              tabIndex={i === active ? 0 : -1}
              onClick={() => choose(i)}
              onKeyDown={(e) => {
                const target = { ArrowRight: 1 - i, ArrowLeft: 1 - i, Home: 0, End: 1 }[e.key];
                if (target === undefined) return;
                e.preventDefault();
                choose(target);
                document.getElementById('tab-' + shelves[target].id)?.focus();
              }}
            >
              <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
                <path d={path} />
              </svg>
              {title}
              <svg className={s.stroke} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                <path d={underlinePath(id)} pathLength={1} />
              </svg>
            </button>
          ))}
        </div>
      </header>
      {shelves.map(({ id }, i) => (
        <section key={id} id={'panel-' + id} role="tabpanel" aria-labelledby={'tab-' + id} hidden={active !== i} className={s.panel}>
          {i ? records : dev}
        </section>
      ))}
    </>
  );
}
