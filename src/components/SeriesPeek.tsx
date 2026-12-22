'use client';
/**
 * 글 왼쪽 정보 칸의 시리즈 이름. 누르면 다른 페이지로 옮겨 가지 않고, 그 자리에서 시리즈 카드가 펼쳐집니다.
 * - 카드는 이름 아래에서 종이가 펴지듯 열리고, 화살표나 손가락으로 넘겨 봅니다. 다음 편부터 보여 줍니다.
 * - 넓은 화면에서는 화면 왼쪽 끝과 본문 사이의 가운데에 두어, 본문에도 화면 끝에도 붙지 않게 합니다.
 * - 스스로 누른 카드라서 "오늘은 그만 보기"는 두지 않습니다. 그 자리에는 서재로 가는 길을 둡니다.
 * - 바깥을 누르거나 Esc 를 누르면 접힙니다. 조금 내리는 동안에는 곁에 머물고, 첫 문단을 지나 글을 읽기 시작하면 스스로 접힙니다.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import PencilUnderline from './PencilUnderline';
import ReadDeck from './ReadDeck';
import { track } from '@/scripts/analytics';
import type { NextItem } from '@/lib/related';
import s from './SeriesPeek.module.css';

/** 접히는 움직임이 끝나는 시간(ms) */
const FOLD = 220;
/** 글을 읽기 시작했다고 보는 때. 첫 문단이 화면 위쪽 이 자리(화면 높이에 대한 비율)를 지나고, 연 자리에서 그만큼 더 내려왔을 때입니다. */
const READING = { line: 0.2, away: 0.5 };
/** 넓은 화면에서 카드의 폭과, 본문에서 떨어뜨리는 가장 넓은 틈(px) */
const WIDTH = { max: 272, min: 232 };
const GAP = { max: 88, min: 24 };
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

  // 카드 자리를 잡고, 글을 읽기 시작하면 접습니다.
  useLayoutEffect(() => {
    const el = card.current;
    const at = root.current;
    if (!open || !el || !at) return;
    const wide = matchMedia('(min-width: 861px)');
    const body = at.closest('aside')?.nextElementSibling;
    const words = body?.querySelector('.prose p') ?? body;
    const from = scrollY;
    let frame = 0;

    /** 본문과 화면 왼쪽 끝 사이의 가운데. 여백이 아주 넓으면 본문 쪽에 가까이 둡니다. */
    const aside = () => {
      if (!wide.matches || !body) {
        el.style.removeProperty('--x');
        el.style.removeProperty('--w');
        return;
      }
      const room = body.getBoundingClientRect().left;
      const w = Math.max(WIDTH.min, Math.min(WIDTH.max, room - GAP.min - EDGE));
      const left = Math.max(EDGE, (room - w) / 2, room - GAP.max - w);
      el.style.setProperty('--w', w + 'px');
      el.style.setProperty('--x', left - at.getBoundingClientRect().left + 'px');
    };
    /** 화면 아래로 넘치면 그만큼 끌어올립니다. 내리는 동안에는 이름이 올라간 만큼 풀어 줍니다. */
    const lift = () => {
      const top = at.getBoundingClientRect().bottom + 12;
      const over = top + el.offsetHeight + EDGE - innerHeight;
      el.style.setProperty('--up', Math.max(0, Math.min(over, top - HEAD)) + 'px');
    };
    const reading = () => {
      // 좁은 화면에서는 카드가 글과 함께 올라가므로, 화면 밖으로 나가면 접습니다.
      if (!wide.matches) return el.getBoundingClientRect().bottom < 0;
      return scrollY - from > innerHeight * READING.away && !!words && words.getBoundingClientRect().bottom < innerHeight * READING.line;
    };
    const fit = () => {
      aside();
      lift();
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        if (reading()) shut();
        else if (wide.matches) lift();
      });
    };
    const outside = (e: PointerEvent) => {
      if (!at.contains(e.target as Node)) shut();
    };

    fit();
    el.focus({ preventScroll: true });
    addEventListener('resize', fit);
    addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerdown', outside);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', fit);
      removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerdown', outside);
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
        <PencilUnderline seed={`series:${title}`} className={s.name}>
          {title}
        </PencilUnderline> <span className="faint">{place}</span>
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
            <Link href={`/shelf/${id}`} className={s.toShelf} data-ph="series_peek_shelf">
              서재에서 시리즈 보기 <span aria-hidden="true">→</span>
            </Link>
          </ReadDeck>
        </div>
      )}
    </span>
  );
}
