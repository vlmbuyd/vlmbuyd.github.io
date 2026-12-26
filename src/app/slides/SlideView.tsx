'use client';
/** 슬라이드 한 장. 발표 화면(Deck)과 글 옆의 미리 보기 카드(SlidesPeek)가 함께 씁니다. 글자와 간격은 담긴 칸의 크기를 따라 커지고 작아집니다. */
import type { CSSProperties, ReactNode } from 'react';
import clsx from 'clsx';
import SketchFrame from '@/components/sketch/SketchFrame';
import { stepsOf } from '@/lib/slideSteps';
import type { Slide } from '@/lib/slidesSchema';
import s from './slides.module.css';

export default function SlideView({ slide, step, label }: { slide: Slide; step: number; label?: string }) {
  return (
    <section className={clsx(s.slide, s[slide.type])} aria-label={label} aria-live={label ? 'polite' : undefined}>
      {slide.part && <p className={s.part}>{slide.part}</p>}
      <Body slide={slide} step={step} />
    </section>
  );
}

export const heading = (x: Slide) => (x.type === 'point' ? x.text : x.title);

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
