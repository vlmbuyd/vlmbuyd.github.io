'use client';
/**
 * 글을 끝까지 읽으면 왼쪽 아래에서 떠오르는 추천 카드 한 장. 읽는 동안에는 아무것도 띄우지 않습니다.
 *
 * 움직임은 한 번만, 차례대로 일어납니다. 카드가 아래에서 떠오르고 → 연필 테두리가 그어지고 → 추천하는 글의 낙서가 펜으로 그려지고 → 제목과 단추가 이어 나타납니다.
 * 추천이 여러 편이면 뒤에 겹쳐 둔 종이를 앞으로 꺼내듯 넘깁니다.
 * 본문으로 한참 되돌아가면 스스로 비켜나고, 닫으면 이 글에서는 다시 뜨지 않습니다. "오늘은 그만 보기"는 하루 동안 모든 글에서 쉽니다.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import Thumbnail from './Thumbnail';
import SketchFrame from './sketch/SketchFrame';
import { track } from '@/scripts/analytics';
import type { NextReads } from '@/lib/related';
import s from './NextRead.module.css';

/** 마지막 줄이 보인 뒤 카드가 뜨기까지의 숨 고르기(ms)와, 비켜나는 움직임이 끝나는 시간(ms). */
const PAUSE = 420;
const LEAVE = 240;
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
  const closed = useRef(false);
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
      // 짧은 글이 열리자마자 뜨지 않도록, 조금이라도 읽어 내려온 뒤에만 띄웁니다.
      if (top < innerHeight - 24 && scrollY > 160) {
        wait ||= window.setTimeout(() => setState('here'), PAUSE);
      } else if (top > innerHeight * 1.6) {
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

  return (
    <aside
      className={s.card}
      data-state={state}
      aria-label={lead}
      onKeyDown={(e) => e.key === 'Escape' && close()}
    >
      {items.length > 1 && (
        <span className={s.behind} aria-hidden="true">
          <SketchFrame seed="next:behind" radius={18} fill />
        </span>
      )}
      <div className={s.sheet}>
        <SketchFrame seed={'next:' + item.id} radius={18} fill className={s.frame} />
        {/* 넘길 때마다 새 글의 낙서와 제목이 처음부터 다시 나타나도록 글마다 새로 만듭니다. */}
        <Link key={item.id} href={`/posts/${item.id}`} className={clsx(s.link, 'dance-on-hover')} data-ph="next_read" data-ph-post={item.id}>
          <span className={clsx(s.lead, s.step)}>{lead}</span>
          <span className={clsx(s.art, 'is-in')} data-draw="">
            <Thumbnail art={item.art} logo={item.logo} shape="wide" draw />
          </span>
          <span className={s.text}>
            <span className={clsx(s.label, s.step)}>{item.label}</span>
            <span className={clsx(s.title, s.step)}>{item.title}</span>
            {item.description && <span className={clsx(s.desc, s.step)}>{item.description}</span>}
          </span>
          <span className={clsx(s.go, s.step)}>
            이어서 읽기
            <svg viewBox="0 0 24 14" aria-hidden="true">
              <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
            </svg>
          </span>
        </Link>
        <div className={s.foot}>
          {items.length > 1 && (
            <button type="button" onClick={() => setAt((i) => (i + 1) % items.length)}>
              다른 글 보기
            </button>
          )}
          <button type="button" onClick={() => close(true)}>
            오늘은 그만 보기
          </button>
        </div>
        <button type="button" className={s.close} onClick={() => close()} aria-label="추천 닫기">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5.4C8.4 8.4 11.8 11.6 15.2 14.8M14.8 5C11.6 8.2 8.4 11.4 5.2 15" />
          </svg>
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {items.length > 1 ? `${items.length}편 가운데 ${at + 1}번째, ${item.title}` : ''}
      </span>
    </aside>
  );
}
