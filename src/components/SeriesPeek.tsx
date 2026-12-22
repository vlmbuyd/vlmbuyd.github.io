'use client';
/**
 * 글 왼쪽 정보 칸의 시리즈 이름. 누르면 다른 페이지로 옮겨 가지 않고, 그 자리에서 시리즈 카드가 펼쳐집니다.
 * - 카드는 이름 옆에서 종이가 펴지듯 열리고, 그 안에서 시리즈의 책등이 한 권씩 꽂힙니다. 책등이나 화살표로 넘겨 봅니다.
 * - 다음 편부터 보여 줍니다. 지금 읽는 글의 책등에는 책갈피가 꽂혀 있습니다.
 * - 스스로 누른 카드라서 "오늘은 그만 보기"는 두지 않습니다. 그 자리에는 서재로 가는 길을 둡니다.
 * - 바깥을 누르거나, Esc 를 누르거나, 글을 읽어 내려가면 접힙니다.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import ReadDeck from './ReadDeck';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import type { NextItem } from '@/lib/related';
import s from './SeriesPeek.module.css';

/** 접히는 움직임이 끝나는 시간(ms) */
const FOLD = 220;
/** 이만큼(px) 읽어 내려가면 접습니다. 좁은 화면에서는 카드가 글과 함께 움직이므로 더 멀리 두고 접습니다. */
const AWAY = { wide: 240, narrow: 720 };
/** 머리글과 화면 아래에서 띄우는 틈(px) */
const HEAD = 72;
const EDGE = 16;

export default function SeriesPeek({ id, title, place, reading, items }: { id: string; title: string; place: string; reading: string; items: NextItem[] }) {
  const now = Math.max(0, items.findIndex((x) => x.id === reading));
  const first = now + 1 < items.length ? now + 1 : Math.max(0, now - 1);
  const [state, setState] = useState<'shut' | 'open' | 'folding'>('shut');
  const [at, setAt] = useState(first);
  const [dir, setDir] = useState(0);
  const root = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const panel = useId();
  const open = state === 'open';

  const show = () => {
    setAt(first);
    setDir(0);
    setState('open');
    track('series_peek', { series: id });
  };
  const shut = (back?: boolean) => {
    setState((v) => (v === 'open' ? 'folding' : v));
    if (back) trigger.current?.focus({ preventScroll: true });
  };
  const go = (next: number, step: number) => {
    setDir(step);
    setAt((next + items.length) % items.length);
  };

  // 화면 아래로 넘치면 그만큼 끌어올립니다.
  useLayoutEffect(() => {
    const el = card.current;
    if (!open || !el || !root.current) return;
    const fit = () => {
      const top = root.current!.getBoundingClientRect().bottom + 12;
      const over = top + el.offsetHeight + EDGE - innerHeight;
      el.style.setProperty('--up', Math.max(0, Math.min(over, top - HEAD)) + 'px');
    };
    fit();
    el.focus({ preventScroll: true });
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const from = scrollY;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) shut();
    };
    const onScroll = () => {
      if (Math.abs(scrollY - from) > (innerWidth > 860 ? AWAY.wide : AWAY.narrow)) shut();
    };
    document.addEventListener('pointerdown', outside);
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', outside);
      removeEventListener('scroll', onScroll);
    };
  }, [open]);

  useEffect(() => {
    if (state !== 'folding') return;
    const t = window.setTimeout(() => setState('shut'), FOLD);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <span
      ref={root}
      className={s.root}
      data-peek={state === 'shut' ? undefined : ''}
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === 'Escape') shut(true);
        if (items.length > 1 && e.key === 'ArrowRight') go(at + 1, 1);
        if (items.length > 1 && e.key === 'ArrowLeft') go(at - 1, -1);
      }}
    >
      <button ref={trigger} type="button" className={s.trigger} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? panel : undefined} onClick={() => (open ? shut() : show())}>
        <span className={s.name}>{title}</span> <span className="faint">{place}</span>
        {/* 나란히 꽂힌 책 세 권. 손을 올리면 한 권이 기울어 나옵니다. */}
        <svg className={s.books} viewBox="0 0 20 18" aria-hidden="true">
          <path d="M4 3.2C4.2 7 3.8 11 4.1 15.4" />
          <path d="M9 2.4C8.8 7 9.2 11 9 15.5" />
          <path className={s.pull} d="M14 4C13.8 8 14.2 11.6 14 15.4" />
        </svg>
      </button>
      {state !== 'shut' && (
        <div ref={card} id={panel} className={s.card} role="dialog" aria-label={`${title} 시리즈`} tabIndex={-1} data-state={state}>
          <ReadDeck items={items} at={at} dir={dir} onFlip={(step) => go(at + step, step)} onClose={() => shut(true)} lead={`${title} 시리즈`} noun="시리즈 글" ph="series_peek_read" reading={reading}>
            {items.length > 1 && (
              <div className={s.shelf} role="group" aria-label="시리즈에서 고르기">
                {items.map((x, i) => (
                  <button
                    key={x.id}
                    type="button"
                    className={clsx(s.spine, i === at && s.out)}
                    style={vars({ '--i': Math.min(i, 14), '--h': `${[84, 100, 90, 96][i % 4]}%` })}
                    aria-label={`${i + 1}번째, ${x.title}${x.id === reading ? ', 지금 읽고 있는 글' : ''}`}
                    aria-current={i === at || undefined}
                    data-reading={x.id === reading ? '' : undefined}
                    onClick={() => i !== at && go(i, i > at ? 1 : -1)}
                  >
                    <span />
                  </button>
                ))}
              </div>
            )}
            <Link href={`/shelf/${id}`} className={s.toShelf} data-ph="series_peek_shelf">
              서재에서 시리즈 보기 <span aria-hidden="true">→</span>
            </Link>
          </ReadDeck>
        </div>
      )}
    </span>
  );
}
