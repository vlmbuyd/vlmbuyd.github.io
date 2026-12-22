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
import Link from 'next/link';
import clsx from 'clsx';
import Thumbnail from './Thumbnail';
import SketchFrame from './sketch/SketchFrame';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import type { NextReads } from '@/lib/related';
import s from './NextRead.module.css';

/** 글이 이만큼 남았을 때 띄웁니다. 화면 높이의 몇 배(screen)와 글 길이의 몇 할(share) 가운데 작은 쪽입니다. 좁은 화면은 카드가 글을 가리므로 조금 늦게 띄웁니다. */
const LEAD = { screen: 0.6, narrow: 0.25, share: 0.1 };
/** 옆으로 이만큼(px) 밀면 넘깁니다. */
const SWIPE = 36;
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
  const swipe = useRef<number | undefined>(undefined);
  const closed = useRef(false);
  const card = useRef<HTMLElement>(null);
  const item = items[at];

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
  const art = <Thumbnail art={item.art} logo={item.logo} shape="wide" draw />;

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
      {many && (
        <span className={s.behind} aria-hidden="true">
          <SketchFrame seed="next:behind" radius={18} fill />
        </span>
      )}
      <div
        className={s.sheet}
        data-flip={dir || undefined}
        style={vars({ '--dir': dir })}
        onPointerDown={(e) => {
          swipe.current = many && e.pointerType === 'touch' ? e.clientX : undefined;
        }}
        onPointerUp={(e) => {
          const moved = e.clientX - (swipe.current ?? e.clientX);
          swipe.current = undefined;
          if (Math.abs(moved) > SWIPE) flip(moved < 0 ? 1 : -1);
        }}
      >
        <SketchFrame seed="next:sheet" radius={18} fill className={s.frame} />
        <p className={clsx(s.lead, s.step)}>{lead}</p>
        {/* 넘길 때마다 새 글의 낙서와 제목이 처음부터 다시 나타나도록 글마다 새로 만듭니다. */}
        <div key={'art:' + item.id} className={clsx(s.art, 'is-in')} data-draw="" aria-hidden="true">
          {many ? (
            <span className={s.flipArea} onClick={() => flip(1)}>
              {art}
            </span>
          ) : (
            <Link href={`/posts/${item.id}`} tabIndex={-1} data-ph="next_read" data-ph-post={item.id}>
              {art}
            </Link>
          )}
        </div>
        {many && (
          <div className={s.pager} role="group" aria-label="추천 넘겨 보기">
            <button type="button" onClick={() => flip(-1)} aria-label="이전 추천">
              <SketchFrame seed="next:prev" radius={12} fill />
              <svg viewBox="0 0 24 14" aria-hidden="true">
                <path d="M22 7.4C17 6.6 11.5 7.6 3.5 6.9M8.8 2.6C6.6 4.6 4.8 6 2.8 7.1C5 8.4 6.8 9.8 8.4 11.6" />
              </svg>
            </button>
            <span className={s.count} aria-hidden="true">
              <b>{at + 1}</b> / {items.length}
            </span>
            <button type="button" onClick={() => flip(1)} aria-label="다음 추천">
              <SketchFrame seed="next:next" radius={12} fill />
              <svg viewBox="0 0 24 14" aria-hidden="true">
                <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
              </svg>
            </button>
          </div>
        )}
        <Link key={item.id} href={`/posts/${item.id}`} className={s.link} data-ph="next_read" data-ph-post={item.id}>
          <span className={s.text}>
            <span className={clsx(s.label, s.step)}>{item.label}</span>
            <span className={clsx(s.title, s.step)}>{item.title}</span>
            {item.description && <span className={clsx(s.desc, s.step)}>{item.description}</span>}
          </span>
          <span className={clsx(s.go, s.step)}>
            <SketchFrame seed="next:go" radius={12} fill />
            <span>이 글 읽기</span>
            <svg viewBox="0 0 24 14" aria-hidden="true">
              <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
            </svg>
          </span>
        </Link>
        <button type="button" className={s.rest} onClick={() => close(true)}>
          오늘은 그만 보기
        </button>
        <button type="button" className={s.close} onClick={() => close()} aria-label="추천 닫기">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5.4C8.4 8.4 11.8 11.6 15.2 14.8M14.8 5C11.6 8.2 8.4 11.4 5.2 15" />
          </svg>
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {many ? `${items.length}편 가운데 ${at + 1}번째, ${item.title}` : ''}
      </span>
    </aside>
  );
}
