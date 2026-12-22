'use client';
/**
 * 글을 끝까지 읽으면 왼쪽 아래에서 떠오르는 추천 카드 한 장. 읽는 동안에는 아무것도 띄우지 않습니다.
 *
 * 움직임은 한 번만, 차례대로 일어납니다. 카드가 아래에서 떠오르고 → 연필 테두리가 그어지고 → 추천하는 글의 낙서가 펜으로 그려지고 → 제목과 단추가 이어 나타납니다.
 * 넘겨 보기와 읽으러 가기를 나눕니다. 추천이 여러 편이면 그림 양옆의 화살표나 그림을 눌러(휴대폰은 옆으로 밀어) 다음 추천을 보고,
 * 글로 옮겨 가는 것은 제목과 "이 글 읽기"를 눌렀을 때뿐입니다.
 * 뜨는 때는 마지막 줄이 보일 때가 아니라 마무리 문단에 들어섰을 때입니다(LEAD).
 * 본문으로 한참 되돌아가면 스스로 비켜나고, 닫으면 이 글에서는 다시 뜨지 않습니다. "오늘은 그만 보기"는 하루 동안 모든 글에서 쉽니다.
 */
import { useEffect, useRef, useState } from 'react';
import ReadDeck from './ReadDeck';
import { track } from '@/scripts/analytics';
import type { NextReads } from '@/lib/related';
import s from './NextRead.module.css';

/** 글이 이만큼 남았을 때 띄웁니다. 화면 높이의 몇 배(screen)와 글 길이의 몇 할(share) 가운데 작은 쪽입니다. 좁은 화면은 카드가 글을 가리므로 조금 늦게 띄웁니다. */
const LEAD = { screen: 0.6, narrow: 0.25, share: 0.1 };
/** 마무리 문단이 보인 뒤 카드가 뜨기까지의 숨 고르기(ms)와, 비켜나는 움직임이 끝나는 시간(ms). */
const PAUSE = 420;
const LEAVE = 240;
/** 바닥글에 밀려 올라가도 머리글과 겹치지 않게 비워 두는 높이(px) */
const HEADROOM = 76;
const OFF_KEY = 'next-read-off';
const today = () => new Date().toLocaleDateString('sv');

function restingToday() {
  try {
    return localStorage.getItem(OFF_KEY) === today();
  } catch {
    return false;
  }
}

export default function NextRead({ reads }: { reads: NextReads }) {
  const { lead, items } = reads;
  const [state, setState] = useState<'away' | 'here' | 'leaving'>('away');
  const [at, setAt] = useState(0);
  /** 넘긴 방향. 처음 뜬 카드는 0 입니다. */
  const [dir, setDir] = useState(0);
  const closed = useRef(false);
  const card = useRef<HTMLElement>(null);

  useEffect(() => {
    const end = document.querySelector('[data-read-end]');
    if (!end || restingToday()) return;
    let wait = 0;
    let ticking = 0;
    const check = () => {
      ticking = 0;
      if (closed.current) return;
      const top = end.getBoundingClientRect().top;
      const length = top + scrollY;
      const lead = Math.min(innerHeight * (innerWidth < 1280 ? LEAD.narrow : LEAD.screen), length * LEAD.share);
      // 짧은 글이 열리자마자 뜨지 않도록, 조금이라도 읽어 내려온 뒤에만 띄웁니다.
      if (top < innerHeight + lead && scrollY > 160) {
        wait ||= window.setTimeout(() => setState('here'), PAUSE);
      } else if (top > innerHeight * 2.2) {
        clearTimeout(wait);
        wait = 0;
        setState((v) => (v === 'here' ? 'leaving' : v));
      }
    };
    const onScroll = () => {
      ticking ||= requestAnimationFrame(check);
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      removeEventListener('scroll', onScroll);
      cancelAnimationFrame(ticking);
      clearTimeout(wait);
    };
  }, []);

  // 바닥글이 화면에 올라오면 그만큼 함께 밀려 올라가, 바닥글을 가리지 않고 그 위에 멈춥니다. 머리글 아래까지만 올라갑니다.
  useEffect(() => {
    const el = card.current;
    const foot = document.querySelector('footer');
    if (state === 'away' || !el || !foot) return;
    let frame = 0;
    const lift = () => {
      frame = 0;
      const rest = parseFloat(getComputedStyle(el).bottom) || 0;
      const room = innerHeight - rest - el.offsetHeight - HEADROOM;
      el.style.setProperty('--lift', Math.max(0, Math.min(room, innerHeight - foot.getBoundingClientRect().top)) + 'px');
    };
    const ask = () => {
      frame ||= requestAnimationFrame(lift);
    };
    lift();
    const size = new ResizeObserver(ask);
    size.observe(el);
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
    };
  }, [state]);

  useEffect(() => {
    if (state !== 'leaving') return;
    const t = window.setTimeout(() => setState('away'), LEAVE);
    return () => clearTimeout(t);
  }, [state]);

  if (state === 'away') return null;

  const close = (rest?: boolean) => {
    closed.current = true;
    setState('leaving');
    track('next_read_close', { rest: !!rest });
    if (!rest) return;
    try {
      localStorage.setItem(OFF_KEY, today());
    } catch {}
  };

  const many = items.length > 1;
  const flip = (step: number) => {
    setDir(step);
    setAt((i) => (i + step + items.length) % items.length);
    track('next_read_flip', { step });
  };

  return (
    <aside
      ref={card}
      className={s.card}
      data-state={state}
      aria-label={lead}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
        if (many && e.key === 'ArrowRight') flip(1);
        if (many && e.key === 'ArrowLeft') flip(-1);
      }}
    >
      <ReadDeck items={items} at={at} dir={dir} onFlip={flip} onClose={() => close()} lead={lead} noun="추천" ph="next_read">
        <button type="button" className={s.rest} onClick={() => close(true)}>
          오늘은 그만 보기
        </button>
      </ReadDeck>
    </aside>
  );
}
