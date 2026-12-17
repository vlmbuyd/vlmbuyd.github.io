'use client';
/**
 * 가는 세로선과 몇 개의 막대가 나란히 서 있다가, 누른 하나만 둥근 카드로 천천히 펼쳐집니다.
 * 카드를 한 번 더 누르면 그 기록 안으로 들어갑니다. 다른 선을 누르면 앞의 카드는 다시 접힙니다.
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

/** 몇 번째 선이 막대가 되는지, 막대는 어떤 색인지. 선 둘에 막대 하나씩 번갈아 놓습니다. */
const BAR_TONES = ['oat', 'blue', 'rose'] as const;
function strip(k: number) {
  if (k % 3 !== 2) return { bar: false, tone: 'oat', skew: k % 2 === 0 ? 1.4 : -1.2 };
  return { bar: true, tone: BAR_TONES[Math.floor(k / 3) % 3], skew: 0 };
}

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
        <div className={s.empty}>
          <p className="hand">{empty ?? '아직 채워진 기록이 없습니다.'}</p>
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
          const st = strip(k);
          return (
            <div
              key={it.id}
              role="listitem"
              className={clsx(s.slot, on && s.active, st.bar ? s.bar : s.lines, s[st.tone])}
              style={vars({ '--skew': `${st.skew}deg` })}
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
                title={it.title}
                tabIndex={on ? -1 : 0}
              >
                <span className={s.spineTitle}>{it.title}</span>
              </button>

              <Link href={it.href} className={s.card} tabIndex={on ? 0 : -1} aria-hidden={!on} data-ph="shelf_book" data-ph-title={it.title}>
                <span className={s.cardHead}>
                  <span className={s.kind}>
                    <span className={s.kindIcon} aria-hidden="true">
                      <Doodle name={it.motif} ink="currentColor" paper="transparent" tint="transparent" weight={9} boil="none" />
                    </span>
                    {it.kind}
                  </span>
                  <span className={clsx(s.date, 'mono')}>
                    {it.meta}
                    {it.sub ? ` / ${it.sub}` : ''}
                  </span>
                </span>
                <span className={s.cardBody}>
                  <span className={s.title}>{it.title}</span>
                  <span className={clsx(s.line, 'hand')}>{it.line}</span>
                  {it.quote && (
                    <span className={s.quote}>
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
                <span className={s.art} aria-hidden="true">
                  <Doodle name={it.motif} ink="var(--text)" paper="var(--surface)" tint="var(--accent)" weight={4.2} boil="always" offset={3} />
                </span>
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
