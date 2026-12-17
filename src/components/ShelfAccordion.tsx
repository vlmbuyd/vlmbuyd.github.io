'use client';
/**
 * 연필로 그린 책장.
 * 얇은 책등이 줄지어 꽂혀 있고, 누른 한 권만 천천히 펼쳐져 표지를 보여 줍니다.
 * 표지를 한 번 더 누르면 그 책의 기록으로 들어갑니다. 다른 책등을 누르면 앞의 책은 다시 꽂힙니다.
 */
import { useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from './Doodle';
import { underlinePath } from '@/lib/handmark';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import type { ShelfItem } from '@/lib/shelf';
import s from './ShelfAccordion.module.css';

const INK = '#1C1B19';
const PAPER = '#F3EEE3';

/** 밑줄 그을 앞 구절: 첫 쉼표나 마침표까지, 길면 열여섯 글자 근처에서 끊습니다. */
function head(text: string) {
  const cut = text.search(/[,.!?，。]/);
  if (cut >= 6 && cut <= 24) return [text.slice(0, cut), text.slice(cut)] as const;
  const sp = text.indexOf(' ', 14);
  const n = sp > 0 && sp < 26 ? sp : Math.min(16, text.length);
  return [text.slice(0, n), text.slice(n)] as const;
}

export default function ShelfAccordion({ items, label, empty, initial = 0 }: { items: ShelfItem[]; label: string; empty?: string; initial?: number }) {
  const [active, setActive] = useState(Math.min(initial, Math.max(0, items.length - 1)));
  const spines = useRef<(HTMLButtonElement | null)[]>([]);

  if (items.length === 0) {
    return (
      <div className={s.wrap}>
        <div className={s.emptyShelf}>
          <p className="hand">{empty ?? '아직 꽂힌 책이 없습니다.'}</p>
        </div>
        <div className={s.board}>
          <span className={clsx(s.boardLabel, 'hand')}>{label}</span>
        </div>
      </div>
    );
  }

  const pick = (k: number, how: string) => {
    if (k === active) return;
    setActive(k);
    track('shelf_open', { shelf: label, book: items[k].title, how });
  };

  return (
    <div className={s.wrap}>
      <div
        className={s.shelf}
        role="list"
        aria-label={label}
        onKeyDown={(e) => {
          const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (!d) return;
          const k = Math.max(0, Math.min(items.length - 1, active + d));
          pick(k, 'key');
          spines.current[k]?.focus();
        }}
      >
        {items.map((it, k) => {
          const on = k === active;
          const [lead, rest] = it.quote ? head(it.quote) : ['', ''];
          return (
            <div
              key={it.id}
              role="listitem"
              className={clsx(s.slot, on && s.active)}
              style={vars({ '--tint': it.color, '--w': `${it.width}px`, '--h': it.height, '--lean': `${((k * 7) % 5) - 2}deg` })}
            >
              <button
                ref={(el) => {
                  spines.current[k] = el;
                }}
                type="button"
                className={s.spine}
                onClick={() => pick(k, 'spine')}
                aria-expanded={on}
                aria-label={`${it.kind} ${it.title} 펼치기`}
                tabIndex={on ? -1 : 0}
              >
                <span className={s.rim} aria-hidden="true" />
                <span className={s.mini} aria-hidden="true">
                  <Doodle name={it.motif} ink={INK} paper={PAPER} tint={PAPER} weight={7} boil="none" />
                </span>
                <span className={s.spineTitle}>{it.title}</span>
                <span className={s.spineBand} aria-hidden="true" />
              </button>

              <Link href={it.href} className={s.card} tabIndex={on ? 0 : -1} aria-hidden={!on} data-ph="shelf_book" data-ph-title={it.title}>
                <span className={s.cover} aria-hidden="true">
                  <span className={s.coverArt}>
                    <Doodle name={it.motif} ink={INK} paper={PAPER} tint={PAPER} weight={4.2} boil="always" />
                  </span>
                  <span className={clsx(s.stamp, 'mono')}>{it.kind}</span>
                </span>
                <span className={s.label}>
                  <span className={clsx(s.meta, 'mono')}>
                    {it.meta}
                    {it.sub ? ` / ${it.sub}` : ''}
                  </span>
                  <span className={s.title}>{it.title}</span>
                  <span className={clsx(s.line, 'hand')}>{it.line}</span>
                  {it.quote && (
                    <span className={s.quote}>
                      <span className={s.mark} aria-hidden="true">
                        “
                      </span>
                      <span className={s.uline}>
                        {lead}
                        <svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                          <path pathLength={1} d={underlinePath(it.id)} />
                        </svg>
                      </span>
                      {rest.length > 60 ? `${rest.slice(0, 58)}…` : rest}
                    </span>
                  )}
                  <span className={s.go}>
                    펼쳐 읽기 <span aria-hidden="true">→</span>
                  </span>
                </span>
              </Link>
            </div>
          );
        })}
      </div>
      <div className={s.board}>
        <span className={clsx(s.boardLabel, 'hand')}>{label}</span>
      </div>
    </div>
  );
}
