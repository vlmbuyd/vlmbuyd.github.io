'use client';

/** ⌘K 로 여는 찾기 창. 내 페이지는 본문까지, 블로그 글은 제목으로 찾고, 자주 하는 일도 여기서 고릅니다. */
import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { useLeave } from '../lib/leave';
import Icon from './icons';
import { search, type Entry } from './search';
import { toOf, type To } from './useDesk';
import s from './workspace.module.css';

export type { Entry };

export default function QuickOpen({ entries, onClose }: { entries: Entry[]; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useLeave(root);
  const found = useMemo(() => search(entries, query), [entries, query]);
  useEffect(() => setAt(0), [query]);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [at, found]);
  const pick = (entry?: Entry, to?: To) => {
    if (!entry) return;
    onClose();
    entry.run(to);
  };
  return (
    <div ref={root} className={s.quick} role="dialog" aria-modal="true" aria-label="찾아서 열기" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={s.quickCard}>
        <label className={s.quickInput}>
          <Icon name="search" />
          <input
            id="quick-open"
            autoFocus
            value={query}
            placeholder="페이지, 글, 할 일 찾기"
            aria-label="페이지, 글, 할 일 찾기"
            aria-controls="quick-list"
            aria-activedescendant={found[at] ? `quick-${at}` : undefined}
            spellCheck={false}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return;
              const n = found.length;
              if (e.key === 'ArrowDown' && n) setAt((at + 1) % n);
              else if (e.key === 'ArrowUp' && n) setAt((at - 1 + n) % n);
              else if (e.key === 'Enter') pick(found[at], toOf(e));
              else if (e.key === 'Escape') onClose();
              else return;
              e.preventDefault();
              e.stopPropagation();
            }}
          />
        </label>
        <ul id="quick-list" ref={list} role="listbox" aria-label="찾은 것">
          {found.map((e, i) => (
            <li key={e.id} id={`quick-${i}`} role="option" aria-selected={i === at} className={clsx(i === at && s.on)} onMouseMove={() => i !== at && setAt(i)} onClick={(click) => pick(e, toOf(click))}>
              <Icon name={e.icon} />
              <b>{e.title}</b>
              {e.hint && <span>{e.hint}</span>}
            </li>
          ))}
          {!found.length && <li className={s.none}>찾은 것이 없어요.</li>}
        </ul>
      </div>
    </div>
  );
}
