'use client';
/**
 * 첫 화면의 이야기 맛보기. 한 화면에서 여덟 장을 넘깁니다. 장마다 첫머리만 들려주고, 뒷이야기는 소개 페이지의 웹툰(app/about/toon)으로 이어집니다.
 * 넘기면 칠판을 지우듯 배경이 슥슥 지워지고, 다음 이야기의 풍경이 붓질로 다시 칠해지고, 그 위로 토막극과 글이 차례로 나타납니다.
 * 장마다 그 이야기에서 벌어진 일을 작은 사람들이 되풀이해 보여 줍니다(app/about/puppet/scenes.ts).
 * 때와 제목은 소개 페이지의 글 하나를 함께 씁니다. 배경 그림은 scripts/paint/scenes.py 가 만든 public/about/bg-*.webp 입니다.
 * 스크립트가 없으면 모든 장이 아래로 이어지고, 움직임 줄이기 설정이면 배경이 바로 바뀌고 멈춘 그림이 보입니다.
 */
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import { CHAPTERS } from '@/data/about';
import copy from '@/data/page-copy.json';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import { play, type Show } from '@/app/about/puppet/run';
import { SCENES, VIEW } from '@/app/about/puppet/scenes';
import { loadImage, repaint } from '@/lib/repaint';
import s from './taster.module.css';

const story = copy['/about'];
const home = copy['/'];
const COUNT = CHAPTERS.length;
type Chapter = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
const load = (i: number) => loadImage(src(i));
const src = (i: number) => `/about/bg-${CHAPTERS[i].bg}.webp`;

/** 낱말마다 순서를 매겨 하나씩 스며들게 합니다. */
function Words({ text, field, from }: { text: string; field?: string; from: number }) {
  let i = from;
  const lines = text.split('\n');
  return (
    <span data-page-field={field}>
      {lines.map((line, k) => (
        <Fragment key={k}>
          {k > 0 && <br />}
          {line.split(' ').map((w, j) => (
            <Fragment key={j}>
              {j > 0 && ' '}
              <span className={s.w} style={vars({ '--i': i++ })}>
                {w}
              </span>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </span>
  );
}

const Still = ({ page }: { page: number }) => <img src={`/about/still-${page + 1}.webp`} data-img="done" width={VIEW.w * 2} height={VIEW.h * 2} alt="" loading="lazy" decoding="async" />;

const arrow = (
  <svg viewBox="0 0 40 24" aria-hidden="true">
    <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
  </svg>
);

export default function StoryTaster({ style, children }: { style?: CSSProperties; children?: ReactNode }) {
  const [index, setIndex] = useState(0);
  const [awake, setAwake] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const actors = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Show | null>(null);
  const [live, setLive] = useState(false);
  const shown = useRef(0);
  const swipe = useRef<number | null>(null);
  const last = index === COUNT - 1;

  const go = useCallback(
    (to: number, how: string) => {
      if (to < 0 || to >= COUNT || to === index) return;
      setIndex(to);
      track('home_story_page', { page: to + 1, how });
    },
    [index],
  );

  // 무대가 보이기 시작하면 첫 장을 그립니다.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setAwake(true);
      io.disconnect();
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // 토막극. 장이 바뀌면 먼저 있던 사람들이 옅어지고, 배경이 어느 정도 칠해지면 새 사람들이 나옵니다.
  useEffect(() => {
    const cv = actors.current;
    if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return play({
      canvas: cv,
      frame: () => {
        const spot = stage.current?.querySelector('[data-on="true"] [data-spot]')?.getBoundingClientRect();
        if (!spot) return null;
        const at = cv.getBoundingClientRect();
        return { x: spot.left - at.left, y: spot.top - at.top, k: spot.width / VIEW.w };
      },
      show: () => scene.current,
      ready: () => setLive(true),
      lost: () => setLive(false),
      ring: 2.6,
      fall: 5,
    }).stop;
  }, []);
  useEffect(() => {
    const cv = actors.current;
    if (!cv || !awake) return;
    const first = !scene.current;
    cv.dataset.hide = '';
    const id = setTimeout(
      () => {
        scene.current = SCENES[index]();
        delete cv.dataset.hide;
      },
      first ? 260 : 820,
    );
    return () => clearTimeout(id);
  }, [index, awake]);

  // 배경 갈아 칠하기
  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    let stop = () => {};
    let dead = false;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    /** 화면을 꽉 채우게 자른 그림 한 장 */
    const fitted = (im: HTMLImageElement) => {
      const c = document.createElement('canvas');
      [c.width, c.height] = [cv.width, cv.height];
      const k = Math.max(c.width / im.width, c.height / im.height);
      const focus = c.width < c.height ? 0.74 : 0.5;
      c.getContext('2d')!.drawImage(im, (c.width - im.width * k) * focus, (c.height - im.height * k) * 0.6, im.width * k, im.height * k);
      return c;
    };
    const size = () => {
      const k = Math.min(1, 1600 / cv.clientWidth);
      const [w, h] = [Math.round(cv.clientWidth * k), Math.round(cv.clientHeight * k)];
      if (cv.width === w && cv.height === h) return false;
      [cv.width, cv.height] = [w, h];
      return true;
    };
    load(index)
      .then((im) => {
        if (dead) return;
        size();
        if (calm || shown.current === index) {
          ctx.drawImage(fitted(im), 0, 0);
        } else {
          stop = repaint(ctx, fitted(im), false);
        }
        shown.current = index;
        cv.dataset.on = '';
        if (index + 1 < COUNT) load(index + 1).catch(() => {});
      })
      .catch(() => {});
    const ro = new ResizeObserver(() => {
      if (cv.dataset.on === undefined) return;
      load(index)
        .then((im) => {
          if (dead || !size()) return;
          stop();
          ctx.drawImage(fitted(im), 0, 0);
        })
        .catch(() => {});
    });
    ro.observe(cv);
    return () => {
      dead = true;
      stop();
      ro.disconnect();
    };
  }, [index]);

  // 무대가 화면을 채우고 있을 때만 방향키로 넘깁니다.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const r = stage.current?.getBoundingClientRect();
      if (!r || e.altKey || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest?.('input, textarea, [contenteditable]')) return;
      if (r.top > innerHeight * 0.4 || r.bottom < innerHeight * 0.6) return;
      if (e.key === 'ArrowRight') go(index + 1, 'key');
      if (e.key === 'ArrowLeft') go(index - 1, 'key');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index]);

  return (
    <section
      ref={stage}
      className={s.stage}
      style={style}
      data-awake={awake}
      id="story"
      aria-labelledby="story-title"
      onPointerDown={(e) => {
        swipe.current = e.pointerType === 'mouse' ? null : e.clientX;
      }}
      onPointerUp={(e) => {
        const dx = swipe.current === null ? 0 : e.clientX - swipe.current;
        swipe.current = null;
        if (Math.abs(dx) > 46) go(index + (dx < 0 ? 1 : -1), 'swipe');
      }}
    >
      <div className={s.scenery} aria-hidden="true">
        <img src={src(0)} data-img="done" alt="" width={1600} height={900} loading="lazy" decoding="async" />
        <canvas ref={canvas} />
      </div>
      {children}
      <div className={clsx('wrap', s.top)}>
        <h2 id="story-title" data-page-field="이야기 제목">
          {home['이야기 제목']}
        </h2>
        <Link href="/about" className={s.skip} data-ph="about_open" data-ph-page={index + 1}>
          <span data-page-field="소개 단추">{home['소개 단추']}</span>
          {arrow}
        </Link>
      </div>
      <div className={clsx('wrap', s.pages)}>
        {CHAPTERS.map((_, i) => {
          const n = (i + 1) as Chapter;
          const [title, tale] = [story[`${n}장 제목`], home[`맛보기 ${n}`]];
          const count = (v: string) => v.split(/\s+/).length;
          return (
            <article key={i} className={s.page} data-on={i === index} aria-label={`${n}번째 이야기`}>
              <div className={s.words}>
                <p className={s.when}>
                  <Words text={story[`${n}장 때`]} from={0} />
                </p>
                <h3>
                  <Words text={title} from={2} />
                </h3>
                <p className={s.tale}>
                  <Words text={tale} field={`맛보기 ${n}`} from={count(title) + 5} />
                </p>
                <p className={s.doors} style={vars({ '--i': count(title) + count(tale) + 6 })}>
                  <Link href={`/about/#story-${n}`} data-ph="about_open_chapter" data-ph-page={n}>
                    <span data-page-field="뒷이야기 단추">{home['뒷이야기 단추']}</span>
                  </Link>
                </p>
              </div>
              <div className={s.canvas}>
                <div className={s.art} data-spot="">
                  {i === index ? !live && <Still page={i} /> : <noscript><Still page={i} /></noscript>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <canvas ref={actors} className={s.actors} data-hide="" aria-hidden="true" />
      <nav className={clsx('wrap', s.nav)} aria-label="이야기 넘기기">
        <button type="button" onClick={() => go(index - 1, 'prev')} disabled={!index} aria-label="이전 이야기">
          <svg viewBox="0 0 40 24" aria-hidden="true">
            <path d="M37 13q-15-5-34 0m9-10-9 10 10 8" />
          </svg>
        </button>
        <span className={s.stars}>
          {CHAPTERS.map((c, i) => (
            <button key={c.bg} type="button" onClick={() => go(i, 'star')} aria-label={`${i + 1}번째 이야기`} aria-current={i === index ? 'step' : undefined} data-past={i <= index}>
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path d="M20 3C22 9 23.500 13 25 15.500C28 16 33 16 37 16.500C33 20 29.500 22.500 27.500 25C28.500 29 30 33 31 37C27 35 23 32 20 30C17 32 13 35 9.500 36.500C10.500 32 12 28.500 12.500 25C10 22.500 6.500 19.500 3 16.500C7.500 16 12 16 15 15.500C16.500 12.500 18 8 20 3Z" />
              </svg>
            </button>
          ))}
        </span>
        {last ? (
          <Link href="/about" className={s.next} data-ph="about_open" data-ph-page="end">
            {home['이야기 끝 단추']}
            {arrow}
          </Link>
        ) : (
          <button type="button" className={s.next} onClick={() => go(index + 1, 'next')}>
            다음 이야기
            {arrow}
          </button>
        )}
      </nav>
    </section>
  );
}
