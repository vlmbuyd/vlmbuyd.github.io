'use client';
import { useId, useMemo, useState } from 'react';
import { searchPlaces, type Cities, type Place } from '@/lib/albumEdit';
import s from './edit.module.css';

type Props = { places: Place[]; fresh: Place[]; cities?: Cities; onNeed: () => Promise<unknown>; value?: string; onPick: (place?: Place) => void; onRename: (id: string, name: string) => void };

/** 펼친 목록이 화면 밖에 있으면 보이는 데까지 옮깁니다. */
const reach = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

/** 장소 고르기. 이름을 치면 사진첩에 적어 둔 곳을 먼저, 그다음 도시 표에서 찾습니다. */
export default function PlaceField({ places, fresh, cities, onNeed, value, onPick, onRename }: Props) {
  const id = useId();
  const now = places.find((p) => p.id === value);
  const [query, setQuery] = useState<string>();
  const [at, setAt] = useState(0);
  const found = useMemo(() => (query === undefined ? [] : searchPlaces(query, cities, places)), [query, cities, places]);
  const isNew = now && fresh.some((p) => p.id === now.id);
  const pick = (p?: Place) => {
    onPick(p);
    setQuery(undefined);
  };
  return (
    <div className={s.field}>
      <label htmlFor={id}>장소</label>
      <div className={s.pick}>
        <input
          id={id} role="combobox" aria-expanded={found.length > 0} aria-controls={`${id}-list`} aria-activedescendant={found[at] ? `${id}-${at}` : undefined} autoComplete="off" placeholder="도시 이름"
          value={query ?? now?.name ?? ''}
          onFocus={(e) => { onNeed().catch(() => {}); setAt(0); setQuery(''); e.target.placeholder = now?.name ?? '도시 이름'; }}
          onBlur={() => setQuery(undefined)}
          onChange={(e) => { setQuery(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((k) => (k + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % Math.max(1, found.length)); }
            else if (e.key === 'Enter' && found[at]) { e.preventDefault(); pick(found[at]); e.currentTarget.blur(); }
            else if (e.key === 'Escape') { e.preventDefault(); e.currentTarget.blur(); }
          }}
        />
        {now && query === undefined && <button type="button" onClick={() => pick()}>비우기</button>}
        {query !== undefined && (
          <ul id={`${id}-list`} role="listbox" aria-label="장소" ref={reach}>
            {found.map((p, k) => (
              <li key={p.id} id={`${id}-${k}`} role="option" aria-selected={k === at} onPointerDown={(e) => e.preventDefault()} onClick={() => { pick(p); (document.activeElement as HTMLElement)?.blur(); }}>
                {p.name} <small>{p.country}</small>
              </li>
            ))}
            {!found.length && <li>찾은 곳이 없어요. 가까운 큰 도시로 찾은 뒤 이름을 바꿔 주세요.</li>}
          </ul>
        )}
      </div>
      {isNew && (
        <label className={s.field}>
          <span>처음 적는 곳입니다. 사진첩에 보일 이름</span>
          <input value={now.name} onChange={(e) => onRename(now.id, e.target.value)} />
        </label>
      )}
    </div>
  );
}
