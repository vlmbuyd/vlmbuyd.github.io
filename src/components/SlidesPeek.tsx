'use client';
/**
 * 글 왼쪽 정보 칸의 발표 슬라이드. 누르면 시리즈 카드처럼 그 자리에서 펼쳐져, 슬라이드를 훑어보고 어떻게 볼지 고릅니다.
 * - 전체 화면: 누르는 순간 화면을 가득 채워 발표를 시작합니다.
 * - 글과 나란히: 슬라이드를 크게 두고 옆에 노트를 띄웁니다.
 */
import { useEffect, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import SketchFrame from './sketch/SketchFrame';
import PencilUnderline from './PencilUnderline';
import { usePeek } from './usePeek';
import { track } from '@/scripts/analytics';
import { stepsOf } from '@/lib/slideSteps';
import type { Slide } from '@/lib/slidesSchema';
import card from './SeriesPeek.module.css';
import s from './SlidesPeek.module.css';

const SlideView = dynamic(() => import('@/app/slides/SlideView'), { ssr: false });

/** 미리 보기가 다음 장으로 저절로 넘어가는 시간(ms) */
const TURN = 2600;
/** 슬라이드에서 돌아올 때 읽던 자리로 되돌리려고 남기는 표시 */
export const CAME_FROM = 'slides-from';

export default function SlidesPeek({ id, slides }: { id: string; slides: Slide[] }) {
  const { state, open, show, shut, root, trigger, card: ref, panel } = usePeek();
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const go = (step: number) => {
    setHeld(true);
    setAt((v) => (v + step + slides.length) % slides.length);
  };

  useEffect(() => {
    if (!open || held || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setAt((v) => (v + 1) % slides.length), TURN);
    return () => clearInterval(t);
  }, [open, held, slides.length]);

  const leave = (e: MouseEvent, how: string, full = false) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    sessionStorage.setItem(CAME_FROM, id);
    // 전체 화면은 누른 그 순간에만 켤 수 있어, 옮겨 가기 전에 부릅니다.
    if (full) void document.documentElement.requestFullscreen?.().catch(() => {});
    track('slides_enter', { deck: id, how });
  };
  const start = at ? `#${at + 1}` : '';

  return (
    <span
      ref={root}
      className={card.root}
      data-peek={state === 'shut' ? undefined : ''}
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === 'Escape') shut(true);
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={`${card.trigger} ${s.trigger}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panel : undefined}
        onClick={() => {
          if (open) return shut();
          setAt(0);
          setHeld(false);
          show();
          track('slides_peek', { deck: id });
        }}
      >
        <PencilUnderline seed={`slides:${id}`} className={card.name}>슬라이드</PencilUnderline> <span className="faint">{slides.length}장</span>
        {/* 겹쳐 둔 슬라이드 세 장. 손을 올리면 부채처럼 펼쳐지고, 맨 앞 장에 선이 그어집니다. */}
        <svg className={s.sheets} viewBox="0 0 26 20" aria-hidden="true">
          <path className={s.third} d="M5.2 4.2C11 3.7 16 4.3 21 4C21.3 8 20.8 12 21.1 15.8C16 16.2 10 15.7 5 16C4.8 12 5.3 8 5.2 4.2Z" />
          <path className={s.second} d="M5.2 4.2C11 3.7 16 4.3 21 4C21.3 8 20.8 12 21.1 15.8C16 16.2 10 15.7 5 16C4.8 12 5.3 8 5.2 4.2Z" />
          <g className={s.first}>
            <path d="M5.2 4.2C11 3.7 16 4.3 21 4C21.3 8 20.8 12 21.1 15.8C16 16.2 10 15.7 5 16C4.8 12 5.3 8 5.2 4.2Z" />
            <path className={s.ink} pathLength={1} d="M8.4 8.6C11 8.1 13 8.9 17.4 8.3M8.6 11.8C10.4 11.4 12 12 14 11.6" />
          </g>
        </svg>
      </button>
      {state !== 'shut' && (
        <div ref={ref} id={panel} className={card.card} role="dialog" aria-label="발표 슬라이드" tabIndex={-1} data-state={state}>
          <div className={s.sheet}>
            <SketchFrame seed="slides:sheet" radius={18} fill />
            <div className={s.screen} onClick={() => go(1)}>
              <SlideView key={at} slide={slides[at]} step={stepsOf(slides[at])} />
            </div>
            <div className={s.pager}>
              <button type="button" onClick={() => go(-1)} aria-label="이전 슬라이드">←</button>
              <span aria-live={held ? 'polite' : undefined}>
                <b>{at + 1}</b> / {slides.length}
              </span>
              <button type="button" onClick={() => go(1)} aria-label="다음 슬라이드">→</button>
            </div>
            <Link href={`/slides/${id}/${start}`} className={s.way} onClick={(e) => leave(e, 'full', true)}>
              <SketchFrame seed="slides:full" radius={12} fill />
              <svg viewBox="0 0 24 20" aria-hidden="true">
                <path d="M8 3.2C6 3 4.4 3.3 3 3.1C3.2 4.6 2.9 6 3.1 7.4M16 3.1C18 3.3 19.6 3 21 3.2C20.8 4.7 21.1 6 20.9 7.5M8 17C6 16.8 4.5 17.1 3.1 16.9C3 15.4 3.2 14 3 12.6M16 16.9C18 17.1 19.5 16.8 20.9 17C21.1 15.5 20.8 14 21 12.5" />
              </svg>
              <span>
                <b>전체 화면</b>
                <small>바로 발표를 시작합니다</small>
              </span>
            </Link>
            <Link href={`/slides/${id}/?view=split${start}`} className={s.way} onClick={(e) => leave(e, 'split')}>
              <SketchFrame seed="slides:split" radius={12} fill />
              <svg viewBox="0 0 24 20" aria-hidden="true">
                <path d="M3 3.2C9 2.8 15 3.4 21 3C21.2 8 20.8 12 21 16.9C15 17.2 9 16.7 3.1 17C2.9 12 3.2 8 3 3.2ZM15 3.4C14.8 8 15.2 12 15 16.7M17 7.2C17.8 7 18.4 7.3 19.2 7.1M17 10.2C17.8 10 18.4 10.3 19.2 10.1" />
              </svg>
              <span>
                <b>글과 나란히</b>
                <small>슬라이드를 넘기면 글도 따라옵니다</small>
              </span>
            </Link>
          </div>
        </div>
      )}
    </span>
  );
}
