'use client';

import Link from 'next/link';
import clsx from 'clsx';
import OwnerEdit, { type WritePreset } from '@/components/OwnerEdit';
import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { underlinePath } from '@/lib/handmark';
import s from './library.module.css';

// 개발은 코드 괄호, 서평은 책갈피 꽂은 책, 감상평은 슬레이트, 생각들은 점점이 떠오르는 생각 구름으로 표시합니다.
// 그림마다 움직이는 조각에 이름을 달아 두면, 손을 올리거나 골랐을 때 그 물건답게 한 번 움직입니다(library.module.css 의 [data-play]).
const shelves = [
  { id: 'dev', title: '개발', parts: [['open', 'M11 9 4 15l7 6'], ['close', 'M21 9l7 6-7 6'], ['slash', 'M18 5l-4 21']] },
  { id: 'records', title: '서평', parts: [['', 'M16 9Q11 5 3 7v17q8-2 13 2 6-4 13-2V7q-7-2-13 2v17'], ['leaf', 'M16 9q6-4 13-2v17q-7-2-13 2'], ['ribbon', 'M23 5v11l-2-2-2 2V6']] },
  { id: 'reviews', title: '감상평', parts: [['', 'M4 13l24-1 1 15-24 1z'], ['clap', 'M4 13 3 8l23-6 1 5zM9 7l4 4m4-6 4 4'], ['play', 'M14 17l7 3-7 4z']] },
  { id: 'diary', title: '생각들', parts: [['cloud', 'M11 20.5Q5.5 21 5 16.5 4.6 12.8 8.4 11.8 8.6 6.4 13.6 6.3 15.8 3.2 20 4.4 24.6 3.8 25.8 8.2 29.6 9.6 28.6 14 29 18.4 24.4 19.6 21.6 22 17.6 20.4 14.6 22.2 11 20.5z'], ['puff2', 'M10.6 25.6a1.9 1.9 0 1 1-3.8.2 1.9 1.9 0 1 1 3.8-.2z'], ['puff1', 'M5.6 29.4a1 1 0 1 1-2 .1 1 1 0 1 1 2-.1z'], ['dot1', 'M13 13.6h.1'], ['dot2', 'M17.5 13.4h.1'], ['dot3', 'M22 13.2h.1']] },
] as const;

/** 이름 옆 그림을 처음부터 한 번 움직입니다. */
function play(tab: HTMLElement | null) {
  const icon = tab?.querySelector('svg');
  if (!icon) return;
  icon.removeAttribute('data-play');
  icon.getBoundingClientRect();
  icon.setAttribute('data-play', '');
}

type Shelf = (typeof shelves)[number]['id'];
type Panel = Exclude<Shelf, 'diary'>;

const writing: Record<Panel, WritePreset> = {
  dev: { category: 'study', label: '새 학습 노트' },
  records: { category: 'review', reviewKind: 'book', label: '서평 남기기' },
  reviews: { category: 'review', reviewKind: 'screen', label: '감상평 남기기' },
};

/**
 * 서재의 틀. 왼쪽에 칸 이름을 세로로 세워 두고, 오른쪽에 고른 칸을 펼칩니다. 내려 읽는 동안에도 이름이 따라와 언제든 다른 칸으로 옮겨 갑니다.
 * 좁은 화면에서는 이름이 위쪽 한 줄로 눕습니다. 일기는 날짜별 주소와 검색 제외 설정을 유지하도록 별도 페이지(/diary)에서 같은 틀을 씁니다.
 */
export function ShelfFrame({ active, choose, children }: { active: Shelf; choose?: (id: Panel) => void; children: ReactNode }) {
  /** 좁은 화면에서 이름 줄이 내용 위에 겹치기 시작했는지. 그때만 바탕을 깝니다. */
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const sync = () => setStuck(window.scrollY > 4);
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, []);
  useEffect(() => play(document.getElementById('tab-' + active)), [active]);
  return (
    <div className={clsx('wrap', s.frame)}>
      <aside className={s.dock} data-stuck={stuck || undefined}>
        <div className={s.stick}>
          <span className="eyebrow">Shelf</span>
          <div role="tablist" aria-label="서재 분류" aria-orientation="vertical" className={s.tabs}>
            {shelves.map(({ id, title, parts }, i) => (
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
                onPointerEnter={(e) => e.pointerType === 'mouse' && play(e.currentTarget)}
                onNavigate={(e) => {
                  if (active === id) return e.preventDefault();
                  if (choose && id !== 'diary') {
                    e.preventDefault();
                    choose(id);
                  }
                }}
                onKeyDown={(e) => {
                  const n = shelves.length;
                  const [next, prev] = [(i + 1) % n, (i + n - 1) % n];
                  const target = { ArrowDown: next, ArrowRight: next, ArrowUp: prev, ArrowLeft: prev, Home: 0, End: n - 1, ' ': i }[e.key];
                  if (target === undefined || e.altKey || e.metaKey || e.ctrlKey) return;
                  e.preventDefault();
                  const tab = document.getElementById('tab-' + shelves[target].id);
                  tab?.focus();
                  tab?.click();
                }}
              >
                <svg className={s.icon} viewBox="0 0 32 32" aria-hidden="true">
                  {parts.map(([part, d]) => (
                    <path key={part} d={d} data-part={part || undefined} />
                  ))}
                </svg>
                <span>
                  {title}
                  <svg className={s.stroke} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                    <path d={underlinePath(id)} pathLength={1} />
                  </svg>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </aside>
      <div className={s.main}>{children}</div>
    </div>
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
    // 내려 읽던 중에 옮기면 새 칸의 처음부터 보여 줍니다.
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  return (
    <ShelfFrame active={active} choose={choose}>
      <OwnerEdit write={writing[active]} from={'/shelf/#' + active} />
      {shelves.map(({ id }) => id !== 'diary' && (
        <section key={id} id={'panel-' + id} role="tabpanel" aria-labelledby={'tab-' + id} hidden={active !== id} className={s.panel}>
          {panels[id]}
        </section>
      ))}
    </ShelfFrame>
  );
}
