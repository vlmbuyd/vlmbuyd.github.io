'use client';
/**
 * 발표용 슬라이드 한 벌.
 * - 오른쪽 화살표, 스페이스, 화면 누르기로 한 단계씩 나아가고, 왼쪽 화살표로 한 단계 돌아갑니다. F 는 전체 화면, N 은 메모 창입니다.
 * - 한 장 안의 내용은 말하는 차례대로 나타납니다. 몇 단계인지는 slideSteps.ts 의 stepsOf 가 정합니다.
 * - S 는 글과 나란히 보기입니다. 슬라이드를 넘기면 옆의 글도 그 장이 가리키는 제목(see)으로 따라갑니다.
 * - Esc 는 전체 화면이든 아니든 발표를 닫고 글로 돌아갑니다. F 로 끄면 전체 화면만 꺼집니다.
 * - 메모 창은 같은 주소를 ?memo 로 연 작은 창입니다. 두 창은 BroadcastChannel 로 같은 자리를 봅니다.
 */
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as KeyPress, type PointerEvent as Press, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import { CAME_FROM } from '@/components/SlidesPeek';
import { stepsOf } from '@/lib/slideSteps';
import type { Slide } from '@/lib/slidesSchema';
import { track } from '@/scripts/analytics';
import { vars } from '@/lib/css';
import SlideView, { heading } from './SlideView';
import s from './slides.module.css';

type Spot = { at: number; step: number };
type Props = { id: string; title: string; back: string; slides: Slide[]; /** 나란히 볼 노트 */ note: ReactNode };
type Say = { spot?: Spot; ask?: true };

/** 옆으로 이만큼(px) 밀면 넘깁니다. */
const SWIPE = 40;
/** 나란히 볼 때 슬라이드가 차지하는 너비의 비율 */
const SPLIT = { start: 0.64, min: 0.4, max: 0.78, key: 'slides-split' };
/** 전체 화면에서 이만큼(ms) 손을 멈추면 조작 줄과 커서를 숨깁니다. */
const IDLE = 2400;
/** 메모 창을 열면 브라우저가 전체 화면을 끕니다. 그때 발표까지 닫지 않도록 기다리는 시간(ms) */
const MEMO_GRACE = 1500;

export default function Deck({ id, title, back, slides, note }: Props) {
  const router = useRouter();
  const [spot, setSpot] = useState<Spot>({ at: 0, step: 0 });
  const [memo, setMemo] = useState(false);
  const [split, setSplit] = useState(false);
  const [ratio, setRatio] = useState(SPLIT.start);
  const [idle, setIdle] = useState(false);
  const desk = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLElement>(null);
  const fromNote = useRef(false);
  /** 이 시각까지는 전체 화면이 꺼져도 발표를 닫지 않습니다. */
  const stay = useRef(0);
  const now = useRef(spot);
  const channel = useRef<BroadcastChannel | null>(null);
  const touch = useRef<number | undefined>(undefined);
  const { at, step } = spot;

  const put = useCallback((next: Spot, tell = true) => {
    now.current = next;
    setSpot(next);
    history.replaceState(history.state, '', next.at ? `#${next.at + 1}` : location.pathname + location.search);
    if (tell) channel.current?.postMessage({ spot: next } satisfies Say);
  }, []);
  const next = useCallback(() => {
    const { at, step } = now.current;
    if (step < stepsOf(slides[at])) put({ at, step: step + 1 });
    else if (at < slides.length - 1) put({ at: at + 1, step: 0 });
  }, [put, slides]);
  const prev = useCallback(() => {
    const { at, step } = now.current;
    if (step > 0) put({ at, step: step - 1 });
    else if (at > 0) put({ at: at - 1, step: stepsOf(slides[at - 1]) });
  }, [put, slides]);
  const openMemo = useCallback(() => {
    stay.current = Date.now() + MEMO_GRACE;
    window.open(location.pathname + '?memo', `memo-${id}`, 'width=560,height=640');
  }, [id]);
  const full = useCallback(() => {
    if (document.fullscreenElement) {
      stay.current = Date.now() + MEMO_GRACE;
      void document.exitFullscreen();
    } else void document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);
  /** 발표를 닫고 글로 돌아갑니다. 글에서 왔으면 읽던 자리로 되돌아갑니다. */
  const leave = useCallback(() => {
    if (fromNote.current) router.back();
    else router.push(back);
  }, [router, back]);
  const toggleSplit = useCallback(() => {
    setSplit((on) => {
      const at = now.current.at;
      history.replaceState(history.state, '', location.pathname + (on ? '' : '?view=split') + (at ? `#${at + 1}` : ''));
      return !on;
    });
  }, []);
  const widen = (next: number) => {
    const v = Math.min(SPLIT.max, Math.max(SPLIT.min, next));
    setRatio(v);
    localStorage.setItem(SPLIT.key, String(v));
  };

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const isMemo = query.has('memo');
    if (sessionStorage.getItem(CAME_FROM) === id) fromNote.current = true;
    sessionStorage.removeItem(CAME_FROM);
    const from = Math.min(slides.length, Math.max(1, Number(location.hash.slice(1)) || 1)) - 1;
    const line = 'BroadcastChannel' in window ? new BroadcastChannel(`slides:${id}`) : null;
    channel.current = line;
    if (line) {
      line.onmessage = ({ data }: MessageEvent<Say>) => {
        if (data.spot) put(data.spot, false);
        else if (data.ask && !isMemo) line.postMessage({ spot: now.current } satisfies Say);
      };
      if (isMemo) line.postMessage({ ask: true } satisfies Say);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMemo(isMemo);
    setSplit(query.get('view') === 'split');
    setRatio(Number(localStorage.getItem(SPLIT.key)) || SPLIT.start);
    if (from) put({ at: from, step: 0 }, false);
    if (!isMemo) track('slides_open', { deck: id });
    return () => line?.close();
  }, [id, put, slides.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // 단추에 초점이 있을 때의 스페이스와 엔터는 그 단추를 누르는 데 씁니다.
      const el = e.target as HTMLElement;
      if ((e.key === ' ' || e.key === 'Enter') && el.closest?.('a, button, summary')) return;
      // 옆의 글을 읽는 중이면 글을 내리는 글쇠는 글에 맡깁니다.
      if ([' ', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key) && pane.current?.contains(el)) return;
      const act = {
        ArrowRight: next, PageDown: next, ' ': next, Enter: next,
        ArrowLeft: prev, PageUp: prev,
        Home: () => put({ at: 0, step: 0 }),
        End: () => put({ at: slides.length - 1, step: 0 }),
        Escape: memo ? () => window.close() : leave,
        s: toggleSplit, S: toggleSplit, ㄴ: toggleSplit,
        f: full, F: full, ㄹ: full, n: openMemo, N: openMemo, ㅜ: openMemo,
      }[e.key];
      if (!act) return;
      e.preventDefault();
      act();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [next, prev, put, openMemo, full, leave, toggleSplit, memo, slides.length]);

  // 전체 화면에서 Esc 를 누르면 브라우저가 글쇠를 알려 주지 않고 전체 화면만 끕니다. 그래서 꺼지는 순간을 보고 발표를 닫습니다.
  useEffect(() => {
    if (memo) return;
    const onChange = () => {
      if (!document.fullscreenElement && Date.now() > stay.current) leave();
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [memo, leave]);
  // 다른 길로 발표를 떠나도 전체 화면이 남지 않게 합니다.
  useEffect(() => () => {
    if (document.fullscreenElement && !location.pathname.startsWith('/slides/')) void document.exitFullscreen();
  }, []);

  useEffect(() => {
    let timer = 0;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(!!document.fullscreenElement), IDLE);
    };
    wake();
    addEventListener('pointermove', wake);
    addEventListener('focusin', wake);
    return () => {
      clearTimeout(timer);
      removeEventListener('pointermove', wake);
      removeEventListener('focusin', wake);
    };
  }, []);

  // 슬라이드를 넘기면 옆의 글도 그 제목으로 따라갑니다.
  const see = slides[at].see;
  useEffect(() => {
    const box = pane.current;
    if (!split || !box) return;
    const target = see ? [...box.querySelectorAll<HTMLElement>('h2, h3, .book-summary-title')].find((h) => h.textContent?.trim() === see) : undefined;
    if (!target && at) return;
    target?.setAttribute('data-now', '');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = target ? target.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 56 : 0;
    box.scrollTo({ top, behavior: calm ? 'instant' : 'smooth' });
    return () => target?.removeAttribute('data-now');
  }, [split, at, see]);

  const drag = (e: Press<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !desk.current) return;
    const box = desk.current.getBoundingClientRect();
    widen((e.clientX - box.left) / box.width);
  };
  const nudge = (e: KeyPress) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    e.nativeEvent.stopImmediatePropagation();
    widen(ratio + (e.key === 'ArrowRight' ? 0.03 : -0.03));
  };

  const slide = slides[at];
  const steps = stepsOf(slide);

  if (memo) {
    const after = slides[at + 1];
    return (
      <div className={s.memo}>
        <p className={s.memoTop}>
          <span>{at + 1} / {slides.length}{slide.part && `, ${slide.part}`}</span>
          <span>{steps ? `${step} / ${steps} 단계` : ''}</span>
        </p>
        <h1 dangerouslySetInnerHTML={{ __html: heading(slide) }} />
        <p className={s.memoText}>{slide.memo}</p>
        {after && (
          <p className={s.memoNext}>
            다음 장 <span dangerouslySetInnerHTML={{ __html: heading(after) }} />
          </p>
        )}
        <div className={s.memoButtons}>
          <button type="button" onClick={prev}>이전</button>
          <button type="button" onClick={next}>다음</button>
        </div>
      </div>
    );
  }

  return (
    <div className={s.deck} data-idle={(idle && !split) || undefined} data-split={split || undefined} style={vars({ '--split': ratio })}>
      <div ref={desk} className={s.desk}>
      <div
        className={s.stage}
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest('a, button') && !getSelection()?.toString()) next();
        }}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          const moved = e.changedTouches[0].clientX - (touch.current ?? 0);
          if (Math.abs(moved) < SWIPE) return;
          e.preventDefault();
          if (moved < 0) next();
          else prev();
        }}
      >
        <SlideView key={at} slide={slide} step={step} label={`${at + 1}번째 슬라이드`} />
      </div>
      {split && (
        <div
          className={s.grip}
          role="separator"
          aria-orientation="vertical"
          aria-label="슬라이드와 글의 너비"
          aria-valuenow={Math.round(ratio * 100)}
          aria-valuemin={SPLIT.min * 100}
          aria-valuemax={SPLIT.max * 100}
          tabIndex={0}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.dataset.drag = ''; }}
          onPointerMove={drag}
          onLostPointerCapture={(e) => { delete e.currentTarget.dataset.drag; }}
          onDoubleClick={() => widen(SPLIT.start)}
          onKeyDown={nudge}
        />
      )}
      {/* 글은 처음부터 두고 감춰만 둡니다. 낙서와 접는 칸을 움직이는 스크립트가 페이지를 열 때 한 번만 찾기 때문입니다. */}
      <aside
        ref={pane}
        className={s.pane}
        hidden={!split}
        aria-label="정리한 글"
        tabIndex={0}
        onClickCapture={(e) => {
          const a = (e.target as HTMLElement).closest('a');
          // 발표하는 자리를 지키도록 다른 글과 바깥 링크는 새 탭에서 엽니다.
          if (a && !a.getAttribute('href')?.startsWith('#')) a.target = '_blank';
        }}
      >
        {note}
      </aside>
      </div>
      <nav className={s.bar} aria-label="발표 조작">
        <Link href={back} title="Esc" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); leave(); }}>← {title}</Link>
        <button type="button" onClick={toggleSplit} title="S" aria-pressed={split}>글과 나란히</button>
        <button type="button" onClick={openMemo} title="N" className={s.wide}>메모 창</button>
        <button type="button" onClick={full} title="F" className={s.wide}>전체 화면</button>
        <button type="button" onClick={prev} disabled={!at && !step} aria-label="이전">←</button>
        <span className={s.count}>{at + 1} / {slides.length}</span>
        <button type="button" onClick={next} disabled={at === slides.length - 1 && step === steps} aria-label="다음">→</button>
      </nav>
    </div>
  );
}
