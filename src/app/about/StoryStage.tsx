'use client';
/**
 * 소개 페이지의 이야기 무대. 스크롤 대신 한 화면에서 장을 넘깁니다.
 * 넘기면 칠판을 지우듯 배경이 슥슥 지워지고, 다음 이야기의 풍경이 붓질로 다시 칠해지고, 그 위로 연필 그림과 글이 차례로 나타납니다.
 * 배경 그림은 scripts/paint/scenes.py 가 만든 public/about/bg-*.webp 입니다. 칠하는 붓은 그 그림을 물감 삼아 캔버스에 긋습니다.
 * 스크립트가 없으면 여섯 장이 아래로 이어지고, 움직임 줄이기 설정이면 배경이 바로 바뀝니다.
 */
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import { CHAPTERS } from '@/data/about';
import copy from '@/data/page-copy.json';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import StoryArt from './StoryArt';
import s from './story.module.css';

const text = copy['/about'];
type Field = keyof typeof text;
const COUNT = CHAPTERS.length;
const src = (i: number) => `/about/bg-${CHAPTERS[i].bg}.webp`;

/** 낱말마다 순서를 매겨 하나씩 스며들게 합니다. */
function Words({ field, from }: { field: Field; from: number }) {
  let i = from;
  const lines = text[field].split('\n');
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

const images = new Map<number, Promise<HTMLImageElement>>();
function load(i: number) {
  if (!images.has(i))
    images.set(
      i,
      new Promise((ok, fail) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => {
          images.delete(i);
          fail(new Error(src(i)));
        };
        im.src = src(i);
      }),
    );
  return images.get(i)!;
}

type Dab = { t: number; x: number; y: number; a: number; len: number; w: number; done: number };
const WIPE = 560;
const COVER = 1150;

/** 캔버스를 지우고 다음 그림으로 다시 칠합니다. 멈추는 함수를 돌려줍니다. */
function repaint(ctx: CanvasRenderingContext2D, next: HTMLCanvasElement) {
  const { width: W, height: H } = ctx.canvas;
  const paint = ctx.createPattern(next, 'no-repeat')!;
  const rows = 5;
  const path = Array.from({ length: rows * 2 + 1 }, (_, i) => [i % 2 ? -W * 0.04 : W * 1.04, (H * (i * 0.5)) / rows] as const);
  const spread = Math.hypot(W, H);
  const dabs: Dab[] = [];
  for (const [count, size, late] of [[34, 0.17, 0], [60, 0.1, 0.22], [70, 0.055, 0.42]]) {
    for (let i = 0; i < count; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const order = (x / W) * 0.55 + (1 - y / H) * 0.25 + Math.random() * 0.2;
      dabs.push({ x, y, t: (late + order * 0.62) * COVER, a: -0.35 + (Math.random() - 0.5) * 0.7, len: spread * size * (1.4 + Math.random()), w: spread * size * 0.42, done: 0 });
    }
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let raf = 0;
  let wiped = 0;
  const t0 = performance.now();
  const at = (u: number) => {
    const k = Math.min(path.length - 1.001, u * (path.length - 1));
    const [a, b, f] = [path[Math.floor(k)], path[Math.floor(k) + 1], k % 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] as const;
  };
  const tick = (now: number) => {
    const t = Math.max(0, now - t0);
    if (wiped < 1) {
      const to = Math.min(1, t / WIPE);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = (H / rows) * 1.12;
      ctx.beginPath();
      for (let k = 0; k <= 8; k++) ctx.lineTo(...at(wiped + ((to - wiped) * k) / 8));
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      wiped = to;
    }
    ctx.strokeStyle = paint;
    for (const d of dabs) {
      const u = Math.min(1, (t - WIPE * 0.62 - d.t) / 190);
      if (u <= d.done || d.done === 1) continue;
      const [c, sn] = [Math.cos(d.a), Math.sin(d.a)];
      for (let b = -2; b <= 2; b++) {
        // 붓털 다섯 갈래. 갈래마다 끝나는 자리가 달라 붓자국이 남습니다.
        const off = (b / 5) * d.w;
        const lag = 1 - Math.abs(Math.sin(b * 7.3 + d.x)) * 0.16;
        const [p, q] = [(d.done - 0.5) * d.len * lag, (u - 0.5) * d.len * lag];
        ctx.lineWidth = d.w / 3.2;
        ctx.beginPath();
        ctx.moveTo(d.x + c * p - sn * off, d.y + sn * p + c * off);
        ctx.lineTo(d.x + c * q - sn * off, d.y + sn * q + c * off);
        ctx.stroke();
      }
      d.done = u;
    }
    const end = (t - WIPE * 0.62 - COVER) / 420;
    if (end > 0) {
      ctx.globalAlpha = Math.min(1, 0.06 + end * 0.3);
      ctx.drawImage(next, 0, 0);
      ctx.globalAlpha = 1;
    }
    if (end < 1) raf = requestAnimationFrame(tick);
    else ctx.drawImage(next, 0, 0);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

export default function StoryStage({ style, children }: { style?: CSSProperties; children?: ReactNode }) {
  const [index, setIndex] = useState(0);
  const [awake, setAwake] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef(0);
  const swipe = useRef<number | null>(null);
  const last = index === COUNT - 1;

  const go = useCallback(
    (to: number, how: string) => {
      if (to < 0 || to >= COUNT || to === index) return;
      setIndex(to);
      track('about_story_page', { page: to + 1, how });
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
          stop = repaint(ctx, fitted(im));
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
      aria-label="만드는 사람이 되기까지"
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
        <img src={src(0)} alt="" width={1600} height={900} loading="lazy" decoding="async" />
        <canvas ref={canvas} />
      </div>
      {children}
      <a href="#me" className={s.skip} data-ph="about_story_skip" data-ph-page={index + 1}>
        이야기 건너뛰기
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3q1 8 0 16M5 13l7 7 7-8" />
        </svg>
      </a>
      <div className={clsx('wrap', s.pages)}>
        {CHAPTERS.map(({ links }, i) => {
          const [when, title, tale] = [`${i + 1}장 때`, `${i + 1}장 제목`, `${i + 1}장 이야기`] as Field[];
          const count = (f: Field) => text[f].split(/\s+/).length;
          return (
            <article key={i} className={s.page} data-on={i === index} aria-label={`${i + 1}번째 이야기`}>
              <div className={s.words}>
                <p className={s.when}>
                  <Words field={when} from={0} />
                </p>
                <h2>
                  <Words field={title} from={2} />
                </h2>
                <p className={s.tale}>
                  <Words field={tale} from={count(title) + 5} />
                </p>
                <p className={s.doors} style={vars({ '--i': count(title) + count(tale) + 6 })}>
                  {links.map((l) => (
                    <Link key={l.href} href={l.href} data-ph="about_door" data-ph-to={l.href}>
                      {l.label}
                    </Link>
                  ))}
                </p>
              </div>
              <div className={s.canvas}>{Math.abs(i - index) < 2 ? <StoryArt page={i} /> : <noscript><StoryArt page={i} /></noscript>}</div>
            </article>
          );
        })}
      </div>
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
          <a href="#me" className={s.next} data-ph="about_story_end">
            저는 이런 사람입니다
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3q1 8 0 16M5 13l7 7 7-8" />
            </svg>
          </a>
        ) : (
          <button type="button" className={s.next} onClick={() => go(index + 1, 'next')}>
            다음 이야기
            <svg viewBox="0 0 40 24" aria-hidden="true">
              <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
            </svg>
          </button>
        )}
      </nav>
    </section>
  );
}
