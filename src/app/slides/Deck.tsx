'use client';
/**
 * 발표용 슬라이드 한 벌.
 * - 오른쪽 화살표, 스페이스, 화면 누르기로 한 단계씩 나아가고, 왼쪽 화살표로 한 단계 돌아갑니다. F 는 전체 화면, N 은 메모 창입니다.
 * - 한 장 안의 내용은 말하는 차례대로 나타납니다. 몇 단계인지는 slideSteps.ts 의 stepsOf 가 정합니다.
 * - 메모 창은 같은 주소를 ?memo 로 연 작은 창입니다. 두 창은 BroadcastChannel 로 같은 자리를 봅니다.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import SketchFrame from '@/components/sketch/SketchFrame';
import { stepsOf } from '@/lib/slideSteps';
import type { Slide } from '@/lib/slidesSchema';
import { track } from '@/scripts/analytics';
import s from './slides.module.css';

type Spot = { at: number; step: number };
type Props = { id: string; title: string; back: string; slides: Slide[] };
type Say = { spot?: Spot; ask?: true };

/** 옆으로 이만큼(px) 밀면 넘깁니다. */
const SWIPE = 40;

export default function Deck({ id, title, back, slides }: Props) {
  const [spot, setSpot] = useState<Spot>({ at: 0, step: 0 });
  const [memo, setMemo] = useState(false);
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
    window.open(location.pathname + '?memo', `memo-${id}`, 'width=560,height=640');
  }, [id]);
  const full = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  };

  useEffect(() => {
    const isMemo = new URLSearchParams(location.search).has('memo');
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
    if (from) put({ at: from, step: 0 }, false);
    if (!isMemo) track('slides_open', { deck: id });
    return () => line?.close();
  }, [id, put, slides.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // 단추에 초점이 있을 때의 스페이스와 엔터는 그 단추를 누르는 데 씁니다.
      if ((e.key === ' ' || e.key === 'Enter') && (e.target as HTMLElement).closest?.('a, button')) return;
      const act = {
        ArrowRight: next, PageDown: next, ' ': next, Enter: next,
        ArrowLeft: prev, PageUp: prev,
        Home: () => put({ at: 0, step: 0 }),
        End: () => put({ at: slides.length - 1, step: 0 }),
        f: full, F: full, ㄹ: full, n: openMemo, N: openMemo, ㅜ: openMemo,
      }[e.key];
      if (!act) return;
      e.preventDefault();
      act();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [next, prev, put, openMemo, slides.length]);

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
    <div className={s.deck}>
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
        <section key={at} className={clsx(s.slide, s[slide.type])} aria-label={`${at + 1}번째 슬라이드`} aria-live="polite">
          {slide.part && <p className={s.part}>{slide.part}</p>}
          <Body slide={slide} step={step} />
        </section>
      </div>
      <nav className={s.bar} aria-label="발표 조작">
        <Link href={back}>{title}</Link>
        <button type="button" onClick={openMemo} title="N" className={s.wide}>메모 창</button>
        <button type="button" onClick={full} title="F" className={s.wide}>전체 화면</button>
        <button type="button" onClick={prev} disabled={!at && !step} aria-label="이전">←</button>
        <span className={s.count}>{at + 1} / {slides.length}</span>
        <button type="button" onClick={next} disabled={at === slides.length - 1 && step === steps} aria-label="다음">→</button>
      </nav>
    </div>
  );
}

const heading = (x: Slide) => (x.type === 'point' ? x.text : x.title);

/** 글쓴이가 content/slides 에 적은 글을 빌드할 때 HTML 로 바꾼 것입니다. */
function Ink({ html, as: Tag = 'span', className }: { html: string; as?: 'span' | 'p' | 'h1' | 'h2' | 'div'; className?: string }) {
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** n 번째 단계에 나타나는 칸. 자리는 처음부터 차지하고 있어 나타날 때 다른 글이 밀리지 않습니다. */
function Step({ n, step, className, children, style }: { n: number; step: number; className?: string; children: ReactNode; style?: CSSProperties }) {
  const on = step >= n;
  return (
    <div className={clsx(s.step, on && s.on, className)} aria-hidden={!on || undefined} style={style}>
      {children}
    </div>
  );
}

function Body({ slide, step }: { slide: Slide; step: number }) {
  const last = stepsOf(slide);
  const end = 'end' in slide && slide.end ? (
    <Step n={last} step={step} className={s.end}><Ink html={slide.end} as="p" /></Step>
  ) : null;

  switch (slide.type) {
    case 'cover':
      return (
        <Step n={0} step={step}>
          <Ink html={slide.title} as="h1" />
          {slide.sub && <Ink html={slide.sub} as="p" className={s.sub} />}
        </Step>
      );
    case 'point':
      return (
        <Step n={0} step={step}>
          <Ink html={slide.text} as="h2" />
          {slide.note && <Ink html={slide.note} as="p" className={s.sub} />}
        </Step>
      );
    case 'compare':
      return (
        <>
          <Ink html={slide.title} as="h2" />
          {slide.note && <Ink html={slide.note} as="p" className={s.sub} />}
          <div className={s.sides}>
            {[slide.left, slide.right].map((x, i) => (
              <Step key={i} n={i + 1} step={step} className={s.side}>
                <SketchFrame seed={`slide:${i}`} radius={18} drawn={step > i} />
                <Ink html={x.name} as="p" className={s.name} />
                {x.lines.map((line, j) => <Ink key={j} html={line} as="p" />)}
              </Step>
            ))}
          </div>
          {end}
        </>
      );
    case 'table':
      return (
        <>
          <Ink html={slide.title} as="h2" />
          <table>
            <thead>
              <tr>{slide.head.map((h, j) => <th key={j} scope="col" className={clsx(slide.by === 'column' && j > 0 && s.step, step >= j && s.on)} dangerouslySetInnerHTML={{ __html: h }} />)}</tr>
            </thead>
            <tbody>
              {slide.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => {
                    const n = slide.by === 'column' ? j : i + 1;
                    return <td key={j} className={clsx(s.step, step >= n && s.on)} style={{ '--late': slide.by === 'column' ? i : j } as CSSProperties} dangerouslySetInnerHTML={{ __html: cell }} />;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {end}
        </>
      );
    case 'flow':
      return (
        <>
          <Ink html={slide.title} as="h2" />
          <div className={s.lanes}>
            <Ink html={slide.from} className={s.actor} />
            <Ink html={slide.to} className={s.actor} />
            <div className={s.talkLines}>
              {slide.messages.map((m, i) => {
                const on = step > i;
                if ('client' in m || 'server' in m) {
                  const here = 'client' in m;
                  return <Step key={i} n={i + 1} step={step} className={clsx(s.event, here && s.here)}><Ink html={here ? m.client : (m as { server: string }).server} as="p" /></Step>;
                }
                const go = 'go' in m;
                return (
                  <Step key={i} n={i + 1} step={step} className={clsx(s.message, !go && s.back, m.lost && s.lost)}>
                    <Ink html={go ? m.go : (m as { back: string }).back} as="p" />
                    <Arrow on={on} />
                    {m.lost && <span className="sr-only">도착하지 못함</span>}
                  </Step>
                );
              })}
            </div>
          </div>
          {end}
        </>
      );
    case 'code':
      return (
        <>
          <Ink html={slide.title} as="h2" />
          <Ink html={slide.code} as="div" className={clsx('prose', s.source)} />
          {end}
        </>
      );
    case 'talk':
      return (
        <>
          <Ink html={slide.title} as="h2" />
          <ol>
            {slide.questions.map((q, i) => (
              <li key={i} className={clsx(s.step, step > i && s.on)}><Ink html={q} /></li>
            ))}
          </ol>
        </>
      );
  }
}

/** 연필로 그은 화살표. 보내는 쪽에서 받는 쪽으로 그어집니다. 사라진 메시지는 가다가 멈추고 가위표가 남습니다. */
function Arrow({ on }: { on: boolean }) {
  return (
    <span className={clsx(s.arrow, on && s.arrowOn)} aria-hidden="true">
      <svg viewBox="0 0 400 12" preserveAspectRatio="none" className={s.line}>
        <path d="M2 6.5C70 4.6 130 7.6 200 6.2S330 5 398 6.4" vectorEffect="non-scaling-stroke" />
      </svg>
      <svg viewBox="0 0 24 24" className={s.tip}>
        <path className={s.head} d="M7 4.5C11 7.6 15 9.8 20 12C15 14.4 11 16.6 7.4 19.8" />
        <path className={s.cross} d="M5 5.4C10 10 14 14 19 19M19.2 5C14 9.6 9.6 14.4 4.8 19.2" />
      </svg>
    </span>
  );
}
