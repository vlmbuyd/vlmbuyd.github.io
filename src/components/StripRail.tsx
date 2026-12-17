'use client';
/**
 * 세로로 긴 띠가 나란히 꽂힌 선반.
 * 모든 띠가 흑백으로 한 번에 보이고, 띠마다 번호와 이름이 세로로 적혀 있어 들춰 보지 않아도 무엇인지 알 수 있습니다.
 * 마우스를 올리거나 키보드로 고른 띠만 색이 돌아오며 넓어지고, 아래 설명 칸이 그 책으로 바뀝니다.
 * 띠를 누르면 바로 그 기록으로 들어갑니다. 터치 화면에서는 처음 누르면 고르고, 한 번 더 누르면 들어갑니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from './Doodle';
import BookCover from './BookCover';
import { underlinePath } from '@/lib/handmark';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import type { ShelfItem } from '@/lib/shelf';
import s from './StripRail.module.css';

type Tone = 'dev' | 'rec';

/** 밑줄 그을 앞 구절: 첫 쉼표나 마침표까지, 길면 열여섯 글자 근처에서 끊습니다. */
function head(text: string) {
  const cut = text.search(/[,.!?，。]/);
  if (cut >= 6 && cut <= 24) return [text.slice(0, cut), text.slice(cut)] as const;
  const sp = text.indexOf(' ', 14);
  const n = sp > 0 && sp < 26 ? sp : Math.min(16, text.length);
  return [text.slice(0, n), text.slice(n)] as const;
}

const num = (k: number) => String(k + 1).padStart(2, '0');

export default function StripRail({
  items,
  label,
  tone,
  empty,
  initial = 0,
}: {
  items: ShelfItem[];
  label: string;
  tone: Tone;
  empty?: string;
  initial?: number;
}) {
  const [active, setActive] = useState(Math.min(initial, Math.max(0, items.length - 1)));
  const [edge, setEdge] = useState({ start: true, end: true });
  const view = useRef<HTMLDivElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const frame = useRef(0);

  /** 띠 안쪽 그림을 화면 가운데에서 떨어진 만큼 살짝 밀어, 옆으로 넘길 때 깊이가 느껴지게 합니다. */
  const onScroll = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const v = view.current;
      if (!v) return;
      const box = v.getBoundingClientRect();
      const mid = box.left + box.width / 2;
      for (const a of links.current) {
        if (!a) continue;
        const r = a.getBoundingClientRect();
        const d = (r.left + r.width / 2 - mid) / box.width;
        a.style.setProperty('--px', `${(Math.max(-1, Math.min(1, d)) * -26).toFixed(1)}px`);
      }
      setEdge({
        start: v.scrollLeft < 4,
        end: v.scrollLeft + v.clientWidth > v.scrollWidth - 4,
      });
    });
  }, []);

  useEffect(() => {
    onScroll();
    const ro = new ResizeObserver(onScroll);
    if (view.current) ro.observe(view.current);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [onScroll]);

  if (items.length === 0) {
    return (
      <div className={clsx(s.rail, s[tone])}>
        <p className={clsx(s.empty, 'hand')}>{empty ?? '아직 꽂힌 책이 없습니다.'}</p>
      </div>
    );
  }

  const pick = (k: number, how: string) => {
    if (k === active) return;
    setActive(k);
    track('shelf_open', { shelf: label, book: items[k].title, how });
  };

  const move = (d: number) => {
    const k = Math.max(0, Math.min(items.length - 1, active + d));
    pick(k, 'arrow');
    links.current[k]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  };

  const it = items[active];
  const [lead, rest] = it.quote ? head(it.quote) : ['', ''];

  return (
    <div className={clsx(s.rail, s[tone])}>
      <div className={clsx(s.view, !edge.start && s.fadeStart, !edge.end && s.fadeEnd)} ref={view} onScroll={onScroll}>
        <ol
          className={s.strips}
          aria-label={label}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            const k = Math.max(0, Math.min(items.length - 1, active + d));
            pick(k, 'key');
            links.current[k]?.focus();
          }}
        >
          {items.map((b, k) => (
            <li key={b.id} className={s.cell} data-reveal="" style={vars({ '--d': Math.min(k, 12), '--tint': b.color })}>
              <div className={clsx(s.slot, k === active && s.on)}>
                <Link
                  ref={(el) => {
                    links.current[k] = el;
                  }}
                  href={b.href}
                  className={s.strip}
                  aria-current={k === active ? 'true' : undefined}
                  aria-label={`${num(k)} ${b.kind} ${b.title}`}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') pick(k, 'hover');
                  }}
                  onFocus={() => pick(k, 'focus')}
                  onClick={(e) => {
                    if (k !== active && window.matchMedia('(hover: none)').matches) {
                      e.preventDefault();
                      pick(k, 'tap');
                    }
                  }}
                  data-ph="shelf_book"
                  data-ph-title={b.title}
                >
                  <span className={s.art} aria-hidden="true">
                    {b.cover ? (
                      <BookCover id={b.cover.id} title={b.cover.title} author={b.cover.author} color={b.cover.color} boil="none" className={s.cover} />
                    ) : (
                      <span className={s.plate}>
                        <Doodle name={b.motif} ink="#EDE7DA" paper="transparent" tint="transparent" weight={4.4} boil="none" />
                      </span>
                    )}
                  </span>
                  <span className={clsx(s.no, 'mono')} aria-hidden="true">
                    {num(k)}
                  </span>
                  <span className={s.vt} aria-hidden="true">
                    {b.spine ?? b.title}
                  </span>
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className={s.bar}>
        <div className={s.ticks} aria-hidden="true">
          {items.map((b, k) => (
            <span key={b.id} className={clsx(s.tick, k === active && s.tickOn)} />
          ))}
        </div>
        <span className={clsx(s.count, 'mono')}>
          {num(active)} / {num(items.length - 1)}
        </span>
        <div className={s.arrows}>
          <button type="button" onClick={() => move(-1)} disabled={active === 0} aria-label="앞 권">
            ←
          </button>
          <button type="button" onClick={() => move(1)} disabled={active === items.length - 1} aria-label="다음 권">
            →
          </button>
        </div>
      </div>

      <div className={s.detail} key={it.id} aria-live="polite">
        <div className={s.dHead}>
          <span className={clsx(s.kind, 'mono')}>
            {num(active)} {it.kind}
          </span>
          <Link href={it.href} className={s.dTitle} tabIndex={-1}>
            {it.title}
          </Link>
          <span className={clsx(s.meta, 'mono')}>{[it.sub, it.meta].filter(Boolean).join(' / ')}</span>
        </div>
        <div className={s.dBody}>
          {it.line && <p className={clsx(s.line, tone === 'rec' && 'hand')}>{it.line}</p>}
          {it.quote && (
            <p className={s.quote}>
              <span className={s.uline}>
                {lead}
                <svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                  <path pathLength={1} d={underlinePath(it.id)} />
                </svg>
              </span>
              {rest.length > 70 ? `${rest.slice(0, 68)}…` : rest}
            </p>
          )}
          <div className={s.actions}>
            <Link href={it.href} className={s.go} tabIndex={-1}>
              {tone === 'dev' ? '노트 펼치기' : '기록 읽기'} <span aria-hidden="true">→</span>
            </Link>
            {it.buy && (
              <a className={s.buy} href={it.buy} target="_blank" rel="noopener" title="교보문고에서 찾아보기" data-ph="book_buy" data-ph-title={it.title}>
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 6.5C10.2 5.2 7.8 4.6 4.5 4.8v12.6c3.3-.2 5.7.4 7.5 1.7 1.8-1.3 4.2-1.9 7.5-1.7V4.8c-3.3-.2-5.7.4-7.5 1.7Z" />
                  <path d="M12 6.5v12.6" />
                </svg>
                교보문고
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
