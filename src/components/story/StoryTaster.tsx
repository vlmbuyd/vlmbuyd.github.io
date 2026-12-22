'use client';
/**
 * 첫 화면의 이야기 그림책. 소개 페이지의 이야기 여덟 장을 그림 한 장씩 넘겨 봅니다. 장마다 첫머리만 들려주고, 뒷이야기는 소개 페이지로 이어집니다.
 * - 그림은 소개 페이지의 이야기와 같은 칸(app/about/toon)이라, 책장을 넘기면 붓이 지나간 자리부터 드러나고 그 안에서 사람들이 움직입니다.
 * - 그림을 누르거나 밀거나, 방향키나 단추로 넘깁니다. 누를 자리(점선 동그라미)가 있는 그림은 그 자리에서 장면이 이어집니다.
 * - 때와 제목은 소개 페이지의 글 하나를 함께 씁니다.
 * 스크립트가 없으면 여덟 장이 아래로 이어지고, 움직임 줄이기 설정이거나 WebGL 이 없으면 멈춘 그림(public/about/still-번호.webp)이 보입니다.
 */
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import type { Stage } from '@/app/about/toon/engine';
import { CHAPTERS } from '@/data/about';
import copy from '@/data/page-copy.json';
import { vars } from '@/lib/css';
import { underlinePath } from '@/lib/handmark';
import { track } from '@/scripts/analytics';
import s from './taster.module.css';

const story = copy['/about'];
const home = copy['/'];
const COUNT = CHAPTERS.length;
const TURN = 900; // 책장이 넘어가는 시간. taster.module.css 의 --turn 과 같습니다
type Chapter = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/** 낱말마다 순서를 매겨 하나씩 스며들게 합니다. key 는 연필로 밑줄을 긋는 말입니다. */
function Words({ text, field, from, mark }: { text: string; field?: string; from: number; mark?: string }) {
  let i = from;
  const words = (part: string) =>
    part.split(/( )/).map((w, j) =>
      w.trim() ? (
        <span key={j} className={s.w} style={vars({ '--i': i++ })}>
          {w}
        </span>
      ) : (
        w
      ),
    );
  return (
    <span data-page-field={field}>
      {text.split('\n').map((line, k) => {
        const at = mark ? line.indexOf(mark) : -1;
        return (
          <Fragment key={k}>
            {k > 0 && <br />}
            {at < 0 ? (
              words(line)
            ) : (
              <>
                {words(line.slice(0, at))}
                <span className={s.mark}>
                  {words(mark!)}
                  <svg aria-hidden="true" viewBox="0 0 100 12" preserveAspectRatio="none">
                    <path d={underlinePath(mark!)} pathLength="1" />
                  </svg>
                </span>
                {words(line.slice(at + mark!.length))}
              </>
            )}
          </Fragment>
        );
      })}
    </span>
  );
}

const arrow = (
  <svg viewBox="0 0 40 24" aria-hidden="true">
    <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
  </svg>
);
const two = (n: number) => String(n).padStart(2, '0');

export default function StoryTaster() {
  const [{ index, leaving }, setAt] = useState<{ index: number; leaving: number | null }>({ index: 0, leaving: null });
  const [seen, setSeen] = useState(false);
  const [near, setNear] = useState(false);
  const root = useRef<HTMLElement>(null);
  const stage = useRef<Stage | null>(null);
  const [drawn, setDrawn] = useState(false);
  const swipe = useRef<number | null>(null);
  const last = index === COUNT - 1;

  const go = useCallback(
    (to: number, how: string) => {
      if (to < 0 || to >= COUNT || to === index) return;
      setAt({ index: to, leaving: index });
      track('home_story_page', { page: to + 1, how });
    },
    [index],
  );
  useEffect(() => {
    if (leaving === null) return;
    const id = setTimeout(() => setAt((at) => ({ ...at, leaving: null })), TURN);
    return () => clearTimeout(id);
  }, [index, leaving]);

  // 가까이 오면 붓을 챙기고, 보이는 동안에만 그립니다.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const soon = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '700px 0px' });
    const here = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.2 });
    soon.observe(el);
    here.observe(el);
    return () => {
      soon.disconnect();
      here.disconnect();
    };
  }, []);
  useEffect(() => {
    const el = root.current;
    if (!near || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let dead = false;
    Promise.all([import('@/app/about/toon/engine'), import('@/app/about/toon/panels')]).then(async ([{ mount }, { PANELS }]) => {
      if (dead) return;
      const st = mount(el, PANELS, () => {}, true);
      stage.current = st;
      if ((await st.ready()) && !dead) setDrawn(true);
    });
    return () => {
      dead = true;
      stage.current?.stop();
      stage.current = null;
      setDrawn(false);
    };
  }, [near]);
  const started = useRef(false);
  useEffect(() => {
    if (seen && drawn) started.current = true;
    stage.current?.hold(!seen);
  }, [seen, drawn]);
  const play = drawn && (seen || started.current);
  useEffect(() => {
    const st = stage.current;
    if (!play || !st) return;
    const { cut } = CHAPTERS[index];
    // 책장이 반쯤 들렸을 때부터 새 그림에 붓을 댑니다.
    const id = setTimeout(() => st.on(cut, 13), leaving === null ? 0 : TURN * 0.3);
    if (CHAPTERS[index + 1]) st.warm(CHAPTERS[index + 1].cut);
    return () => {
      clearTimeout(id);
      st.off(cut);
    };
    // leaving 은 넘기는 동안에만 바뀌므로 그림을 다시 시작하지 않습니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, index]);

  // 그림책이 화면을 채우고 있을 때만 방향키로 넘깁니다.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const r = root.current?.getBoundingClientRect();
      if (!r || e.altKey || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest?.('input, textarea, [contenteditable]')) return;
      if (r.top > innerHeight * 0.4 || r.bottom < innerHeight * 0.6) return;
      if (e.key === 'ArrowRight') go(index + 1, 'key');
      if (e.key === 'ArrowLeft') go(index - 1, 'key');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index]);

  const turnOf = (i: number) => {
    if (leaving === null) return undefined;
    if (leaving < index) return i === leaving ? 'away' : i === index ? 'under' : undefined;
    return i === index ? 'back' : i === leaving ? 'covered' : undefined;
  };

  return (
    <section ref={root} className={clsx('wrap', s.story)} id="story" data-drawn={drawn} data-awake={seen || started.current} aria-labelledby="story-title">
      <div className={s.top}>
        <h2 id="story-title" data-page-field="이야기 제목">
          {home['이야기 제목']}
        </h2>
        <Link href="/about" className={s.door} data-ph="about_open" data-ph-page={index + 1}>
          <span data-page-field="소개 단추">{home['소개 단추']}</span>
          {arrow}
        </Link>
      </div>
      <div className={s.book}>
        <span className={s.under} aria-hidden="true" />
        {CHAPTERS.map((chapter, i) => {
          const n = (i + 1) as Chapter;
          const [title, tale] = [story[`${n}장 제목`], home[`맛보기 ${n}`]];
          const count = (v: string) => v.split(/\s+/).length;
          return (
            <article key={i} className={s.spread} data-on={i === index} data-turn={turnOf(i)} aria-label={`${n}번째 이야기`}>
              <div className={s.words}>
                <p className={s.when}>
                  <Words text={story[`${n}장 때`]} from={0} />
                </p>
                <h3>
                  <Words text={title} from={2} mark={chapter.key} />
                </h3>
                <p className={s.tale}>
                  <Words text={tale} field={`맛보기 ${n}`} from={count(title) + 4} />
                </p>
                <p className={s.more} style={vars({ '--i': count(title) + count(tale) + 5 })}>
                  <Link href={`/about/#story-${n}`} data-ph="about_open_chapter" data-ph-page={n}>
                    <span data-page-field="뒷이야기 단추">{home['뒷이야기 단추']}</span>
                  </Link>
                </p>
              </div>
              <div
                className={s.page}
                aria-hidden="true"
                onPointerDown={(e) => {
                  swipe.current = e.isPrimary && !e.button ? e.clientX : null;
                }}
                onPointerCancel={() => {
                  swipe.current = null;
                }}
                onPointerUp={(e) => {
                  const dx = swipe.current === null ? null : e.clientX - swipe.current;
                  swipe.current = null;
                  if (dx === null || i !== index) return;
                  if (Math.abs(dx) > 42) go(index + (dx < 0 ? 1 : -1), 'swipe');
                  else if (Math.abs(dx) < 8 && !stage.current?.target(chapter.cut)) {
                    const r = e.currentTarget.getBoundingClientRect();
                    go(e.clientX - r.left < r.width * 0.27 && index ? index - 1 : index + 1, 'turn');
                  }
                }}
              >
                <div className={s.box} data-panel={chapter.cut}>
                  <img src={`/about/still-${n}.webp`} data-img="done" width={1232} height={926} alt="" loading="lazy" decoding="async" />
                  <canvas />
                </div>
              </div>
            </article>
          );
        })}
        <nav className={s.nav} aria-label="이야기 넘기기">
          <button type="button" onClick={() => go(index - 1, 'prev')} disabled={!index} aria-label="이전 장">
            <svg viewBox="0 0 40 24" aria-hidden="true">
              <path d="M37 13q-15-5-34 0m9-10-9 10 10 8" />
            </svg>
          </button>
          <span className={s.count} aria-live="polite">
            {two(index + 1)} / {two(COUNT)}
          </span>
          {last ? (
            <Link href="/about" data-ph="about_open" data-ph-page="end">
              {home['이야기 끝 단추']}
              {arrow}
            </Link>
          ) : (
            <button type="button" onClick={() => go(index + 1, 'next')}>
              다음 장
              {arrow}
            </button>
          )}
        </nav>
      </div>
    </section>
  );
}
