'use client';
/**
 * 첫 화면의 그림책.
 * 한 장에 한 시기씩 그림과 짧은 글이 있고, 넘기면 종이가 왼쪽 등을 축으로 넘어갑니다.
 * 버튼, 점, 화살표 키, 옆으로 밀기로 넘길 수 있고, 건너뛰기를 누르면 바로 아래 작업 소개로 내려갑니다.
 */
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import Doodle from './Doodle';
import HeroSketch from './HeroSketch';
import ProjectLogo from './ProjectLogo';
import { STORY_PAGES } from '@/data/resume';
import { track } from '@/scripts/analytics';
import s from './StoryBook.module.css';

const INK = '#2a2824';
const PAPER = '#f1ebdd';
const BLUE = '#5b74d6';

function Art({ art }: { art: (typeof STORY_PAGES)[number]['art'] }) {
  if (art === 'game') return <HeroSketch />;
  if (art === 'likelion' || art === 'knot')
    return (
      <div className={clsx(s.logoArt, 'dance-on-hover')}>
        <Doodle name={art === 'knot' ? 'layers' : 'bubble'} ink={INK} paper={PAPER} tint={BLUE} weight={3.2} boil="always" className={s.logoBack} />
        <ProjectLogo id={art} className={clsx(s.logo, 'dancer')} />
      </div>
    );
  return <Doodle name={art} ink={INK} paper={PAPER} tint={BLUE} weight={4} boil="always" className={s.doodle} />;
}

export default function StoryBook() {
  const N = STORY_PAGES.length;
  const [i, setI] = useState(0);
  const [from, setFrom] = useState<{ index: number; dir: 1 | -1 } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const startX = useRef<number | null>(null);

  const go = (n: number, how: string) => {
    if (n === i || n < 0 || n >= N) return;
    setFrom({ index: i, dir: n > i ? 1 : -1 });
    setI(n);
    track('story_page', { page: n + 1, how });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFrom(null), 660);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <section className={s.book} aria-roledescription="그림책" aria-label="소개 그림책">
      <div
        className={s.stack}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(i + 1, 'key');
          if (e.key === 'ArrowLeft') go(i - 1, 'key');
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button, a')) return;
          startX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          const dx = e.clientX - startX.current;
          startX.current = null;
          if (Math.abs(dx) > 48) go(i + (dx < 0 ? 1 : -1), 'swipe');
        }}
      >
        {STORY_PAGES.map((p, k) => (
          <article
            key={p.title}
            className={clsx(
              s.page,
              'story-page',
              k === i && s.current,
              k === i && from?.dir === -1 && s.inBack,
              from && k === from.index && (from.dir === 1 ? s.outFwd : s.outBack),
            )}
            aria-hidden={k !== i}
            aria-label={`${k + 1}장 ${p.title}`}
          >
            <div className={s.art}>
              <Art art={p.art} />
            </div>
            <div className={s.text}>
              <p className={clsx(s.when, 'hand')}>{p.when}</p>
              <h2 className={s.title}>{p.title}</h2>
              <p className={s.body}>{p.text}</p>
            </div>
            <span className={clsx(s.pageNo, 'hand')} aria-hidden="true">
              {k + 1} / {N}
            </span>
          </article>
        ))}
      </div>

      <div className={s.nav}>
        <button type="button" className={s.arrow} onClick={() => go(i - 1, 'prev')} disabled={i === 0} aria-label="이전 장">
          ←
        </button>
        <div className={s.dots} role="tablist" aria-label="장 고르기">
          {STORY_PAGES.map((p, k) => (
            <button key={p.title} type="button" role="tab" aria-selected={k === i} aria-label={`${k + 1}장 ${p.when}`} className={clsx(s.dot, k === i && s.on)} onClick={() => go(k, 'dot')} />
          ))}
        </div>
        <button type="button" className={clsx(s.arrow, s.arrowNext)} onClick={() => go(i + 1, 'next')} disabled={i === N - 1} aria-label="다음 장">
          →
        </button>
        <a href="#work" className={s.skip} data-ph="story_skip">
          건너뛰기 ↓
        </a>
      </div>
    </section>
  );
}
