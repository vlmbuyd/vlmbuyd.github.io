'use client';
/**
 * 첫 화면. 언덕에 앉은 나와 고양이, 이름, 그동안 적은 말 한 줄을 둡니다.
 * - 목도리 끝에서 풀린 올 한 가닥이 바람을 타고 지금 문장에 맞는 그림이 됩니다(drawings.ts).
 * - 실 끝의 손잡이를 당기거나, 그림이나 문장을 누르면 실이 팽팽해졌다가 풀리며 다음 그림으로 모양을 바꿉니다.
 * - 나와 고양이는 마우스가 있는 쪽으로 고개를 기울이고, 그림에 손이 닿으면 실이 떨립니다.
 * - 처음에는 저절로 한 바퀴만 넘어갑니다. 한 번이라도 누르거나 손을 올려 두면 멈춥니다.
 * 실은 모양이 바뀌는 1초 남짓만 그리고, 나머지 움직임은 CSS 가 맡아 스크롤을 붙잡지 않습니다.
 * 문장은 src/data/page-copy.json 의 '/' 에 있고, 글쓴이가 쓴 말만 적습니다.
 */
import { useCallback, useEffect, useRef, useState, type PointerEvent as Press } from 'react';
import Link from 'next/link';
import copy from '@/data/page-copy.json';
import { SITE } from '@/data/site';
import { vars } from '@/lib/css';
import { underlinePath } from '@/lib/handmark';
import { track } from '@/scripts/analytics';
import { lineBreaks } from '../Lines';
import { DRAWINGS, type Drawing } from './drawings';
import { Cat, Me } from './Pair';
import s from './oneline.module.css';

const home = copy['/'];
/** 문장마다 그릴 그림과 그 말이 적힌 곳. 글은 '한 줄 번호'와 '한 줄 번호 출처'에 있습니다. */
const LINES = [
  { n: 1, draw: 'gamepad', href: '/diary/2026/#2026-11-25' },
  { n: 2, draw: 'laptop', href: '/diary/2026/#2026-08-27' },
  { n: 3, draw: 'baseball', href: '/posts/ai-시대에-이렇게-죽을-순-없어/' },
  { n: 4, draw: 'photo', href: '/diary/2023/#2023-05-27' },
  { n: 5, draw: 'bicycle', href: '/diary/2026/#2026-10-19' },
  { n: 6, draw: 'clapper', href: '/diary/2026/#2026-12-10' },
  { n: 7, draw: 'mountain', href: '/diary/2024/#2024-03-13' },
] as const satisfies { n: number; draw: keyof typeof DRAWINGS; href: string }[];
const COUNT = LINES.length;

/** 사진 그림에 널어 두는 내 사진. 사진첩에도 있는 사진입니다. */
const PHOTO = '/photos/review/mongolia-hill.webp';
const STAY = 8000; // 저절로 넘어가기까지 한 문장이 머무는 시간(ms)
const TURN = 1250; // 실이 다음 그림이 되기까지(ms)
const DOTS = 200; // 실을 나눠 옮기는 점의 수
const PULL = 34; // 손잡이를 당길 수 있는 길이
/** 잘 정리된 별 몇 개 */
const STARS = [
  [70, -322, 9],
  [168, -372, 6],
  [-96, -300, 6],
  [486, -322, 8],
  [-20, -236, 4],
] as const;

type Pt = { x: number; y: number };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const span = (from: number, to: number, t: number) => ease(clamp((t - from) / (to - from)));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function dots(d: string): Pt[] {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  const total = path.getTotalLength();
  return Array.from({ length: DOTS + 1 }, (_, i) => path.getPointAtLength((total * i) / DOTS));
}
/** 손잡이를 y 만큼 당긴 모습. 줄은 위가 묶인 채 늘어나고 손잡이는 그만큼 내려갑니다. */
const CORD = 66;
const pulled = (y: number) => ({ cord: `scaleY(${((CORD + y) / CORD).toFixed(3)})`, knob: `translateY(${y.toFixed(1)}px)` });
const thread = (points: Pt[]) => points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
/** 팽팽해진 실. 들어오는 곳과 나가는 곳을 잇고, 바람에 조금 출렁입니다. */
const taut = (u: number, t: number): Pt => ({ x: mix(-12, 262, u), y: mix(234, 190, u) + Math.sin(u * Math.PI) * (14 + 9 * Math.sin(u * 9 - t * 16)) });

export default function OneLine() {
  const [at, setAt] = useState(0);
  const [moved, setMoved] = useState(false); // 한 번이라도 넘겼는지. 처음 그림은 스크립트를 기다리지 않고 CSS 가 그립니다
  const [touched, setTouched] = useState(false);
  const root = useRef<HTMLElement>(null);
  const line = useRef<SVGPathElement>(null);
  const cord = useRef<SVGPathElement>(null);
  const knob = useRef<SVGGElement>(null);
  const raf = useRef(0);
  const turning = useRef(false);
  const held = useRef(false);
  const grip = useRef<{ y: number; far: number; now: number } | null>(null);
  const dragged = useRef(false);

  const { n, draw } = LINES[at];
  const { tint, fill, marks, spin, clap, photo, line: d } = DRAWINGS[draw] as Drawing;

  /** 줄과 손잡이를 ys 차례로 출렁이게 합니다. */
  const yank = useCallback((ys: number[], duration: number) => {
    const options = { duration, easing: 'ease-in-out' };
    cord.current?.animate(ys.map((y) => ({ transform: pulled(y).cord })), options);
    knob.current?.animate(ys.map((y) => ({ transform: pulled(y).knob })), options);
  }, []);

  const go = useCallback(
    (step: number, how: string) => {
      if (turning.current) return;
      const to = (at + step + COUNT) % COUNT;
      track('home_line', { line: LINES[to].n, how });
      cancelAnimationFrame(raf.current);
      const land = () => {
        setMoved(true);
        setAt(to);
      };
      const path = line.current;
      if (calm() || !path) {
        path?.setAttribute('d', DRAWINGS[LINES[to].draw].line);
        return land();
      }
      turning.current = true;
      const [from, next] = [dots(DRAWINGS[LINES[at].draw].line), dots(DRAWINGS[LINES[to].draw].line)];
      root.current!.dataset.turning = '';
if (how !== 'pull') yank([0, PULL * 0.7, -7, 0], 620);
      const t0 = performance.now();
      let changed = false;
      let drawnAt = 0;
      const frame = (now: number) => {
        const t = (now - t0) / TURN;
        if (t >= 0.42 && !changed) {
          changed = true;
          land(); // 실이 가장 팽팽할 때 문장과 색을 바꿉니다
        }
        if (t >= 1) {
          path.setAttribute('d', DRAWINGS[LINES[to].draw].line);
          delete root.current?.dataset.turning;
          turning.current = false;
          return;
        }
        // 손그림 만화처럼 초당 서른 장쯤만 그립니다.
        if (now - drawnAt > 30) {
          drawnAt = now;
          path.setAttribute(
            'd',
            thread(
              from.map((a, i) => {
                const u = i / DOTS;
                const b = next[i];
                const pull = span((1 - u) * 0.16, 0.26 + (1 - u) * 0.16, t); // 당긴 쪽부터 팽팽해지고
                const bloom = span(0.4 + u * 0.2, 0.78 + u * 0.2, t); // 목도리 쪽부터 그림이 됩니다
                const mid = taut(u, t);
                const shake = Math.sin(u * 26 - t * 22) * 7 * Math.sin(bloom * Math.PI);
                return { x: mix(mix(a.x, mid.x, pull), b.x, bloom) + shake, y: mix(mix(a.y, mid.y, pull), b.y, bloom) - shake };
              }),
            ),
          );
        }
        raf.current = requestAnimationFrame(frame);
      };
      raf.current = requestAnimationFrame(frame);
    },
    [at, yank],
  );
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /** 그림에 손이 닿으면 실이 바르르 떨립니다. */
  const shiver = () => {
    const path = line.current;
    if (turning.current || calm() || !path) return;
    cancelAnimationFrame(raf.current);
    const base = dots(d);
    const t0 = performance.now();
    let drawnAt = 0;
    const frame = (now: number) => {
      const t = (now - t0) / 700;
      if (t >= 1) return path.setAttribute('d', d);
      if (now - drawnAt > 30) {
        drawnAt = now;
        const big = 5 * (1 - t) ** 2;
        path.setAttribute('d', thread(base.map(({ x, y }, i) => ({ x: x + Math.sin(i * 0.19 - t * 30) * big, y: y + Math.cos(i * 0.16 - t * 26) * big }))));
      }
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  };

  // 처음 한 바퀴는 저절로 넘어갑니다. 화면 밖이거나 손을 올려 두면 기다립니다.
  useEffect(() => {
    if (touched || (moved && at === 0) || calm()) return;
    const id = setInterval(() => {
      const r = root.current?.getBoundingClientRect();
      if (!document.hidden && !held.current && r && r.bottom > innerHeight * 0.4) go(1, 'auto');
    }, STAY);
    return () => clearInterval(id);
  }, [at, moved, touched, go]);

  // 마우스가 있는 쪽으로 고개를 기울입니다.
  useEffect(() => {
    if (calm()) return;
    let wait = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || wait) return;
      wait = window.setTimeout(() => {
        wait = 0;
        const el = root.current;
        if (!el || el.getBoundingClientRect().bottom < 0) return;
        const turn = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.5) * 2));
        el.style.setProperty('--head', `${(turn * 6).toFixed(1)}deg`);
        el.style.setProperty('--peer', `${(turn * 10).toFixed(1)}deg`);
      }, 120);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      clearTimeout(wait);
      window.removeEventListener('pointermove', move);
    };
  }, []);

  const press = (how: string, step = 1) => () => {
    setTouched(true);
    go(step, how);
  };
  const hold = (on: boolean) => () => {
    held.current = on;
  };

  // 손잡이는 누르기만 해도 되고, 잡아당겼다 놓아도 됩니다.
  const stretch = (y: number) => {
    if (cord.current) cord.current.style.transform = y ? pulled(y).cord : '';
    if (knob.current) knob.current.style.transform = y ? pulled(y).knob : '';
  };
  const grab = (e: Press<HTMLButtonElement>) => {
    dragged.current = false;
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { y: e.clientY, far: 0, now: 0 };
  };
  const drag = (e: Press<HTMLButtonElement>) => {
    const hand = grip.current;
    if (!hand) return;
    const far = Math.max(0, e.clientY - hand.y);
    hand.far = Math.max(hand.far, far);
    hand.now = PULL * (1 - Math.exp(-far / PULL)) * 1.5;
    stretch(hand.now);
  };
  const drop = () => {
    const hand = grip.current;
    grip.current = null;
    if (!hand || hand.far <= 4) return stretch(0);
    dragged.current = true; // 뒤따라오는 click 으로 한 번 더 넘기지 않습니다
    stretch(0);
    if (!calm()) yank([hand.now, -9, 4, 0], 480);
    setTouched(true);
    go(1, 'pull');
  };
  const tap = () => {
    if (!dragged.current) press('handle')();
    dragged.current = false;
  };

  return (
    <section ref={root} className={s.hero} aria-labelledby="intro-title" data-first={!moved || undefined} style={vars({ '--tint': `var(--pencil-${tint})` })}>
      <div className={`wrap ${s.scene}`}>
        <div className={s.words}>
          <p className={s.hi} data-page-field="인사">{home['인사']}</p>
          <h1 id="intro-title">{SITE.name}입니다.</h1>
          <p className={s.role} data-page-field="자기소개">{lineBreaks(home['자기소개'])}</p>
          <div className={s.quote} onPointerEnter={hold(true)} onPointerLeave={hold(false)}>
            <button type="button" className={`${s.say} ${s.stack}`} onClick={press('sentence')} aria-live={touched ? 'polite' : 'off'} title="다음 문장">
              {LINES.map(({ n: k }) => (
                <span key={k} className={s.sentence} data-on={k === n || undefined} aria-hidden={k !== n}>
                  <span data-page-field={`한 줄 ${k}`}>{lineBreaks(home[`한 줄 ${k}`])}</span>
                </span>
              ))}
            </button>
            <svg key={n} className={s.under} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
              <path pathLength={1} d={underlinePath(`line${n}`)} />
            </svg>
            <div className={s.foot}>
              <span className={s.stack}>
                {LINES.map(({ n: k, href }) => (
                  <Link key={k} href={href} className={s.from} data-on={k === n || undefined} data-ph="home_line_source" data-ph-line={k} prefetch={false}>
                    <span data-page-field={`한 줄 ${k} 출처`}>{home[`한 줄 ${k} 출처`]}</span> <span className="arrow">→</span>
                  </Link>
                ))}
              </span>
              <span className={s.nav}>
                <button type="button" onClick={press('prev', -1)} aria-label="이전 문장">
                  <svg viewBox="0 0 40 24" aria-hidden="true"><path d="M37 13q-15-5-34 0m9-10-9 10 10 8" /></svg>
                </button>
                <span className={s.count}>{n} / {COUNT}</span>
                <button type="button" onClick={press('next')} aria-label="다음 문장">
                  <svg viewBox="0 0 40 24" aria-hidden="true"><path d="M2 14q11-6 34-2M26 4l10 8-12 7" /></svg>
                </button>
              </span>
            </div>
          </div>
        </div>

        <div className={s.stage} onPointerEnter={hold(true)} onPointerLeave={hold(false)}>
          <svg className={s.sheet} viewBox="-150 -390 660 440" aria-hidden="true">
            <g filter="url(#pencil)">
              {STARS.map(([x, y, r], i) => (
                <path key={x} className={s.star} style={vars({ '--k': i })} d={`M${x} ${y - r}Q${x + 1} ${y - 1} ${x + r} ${y}Q${x + 1} ${y + 1} ${x} ${y + r}Q${x - 1} ${y + 1} ${x - r} ${y}Q${x - 1} ${y - 1} ${x} ${y - r}Z`} />
              ))}
            </g>
            <g filter="url(#pencil)">
              <path className={s.grass} d="M-250 42C-170 34 -110 12 0 10S190 24 300 42" />
              <path d="M-2000 46Q-1500 42 -1000 45T-420 41C-280 40 -190 2 -20 0C140 -2 220 34 372 40Q620 46 900 41T1500 44T2100 42" />
              <path className={s.blade} d="M-176 20l-6 -13M-168 18l2 -15M-160 16l8 -11M232 22l-5 -12M239 24l4 -14M-330 38l-5 -10M-323 38l3 -12M330 37l6 -11" />
            </g>

            <g transform="translate(190 -330)">
              <g className={s.art}>
                {fill && (
                  <g filter="url(#pencil)" key={`${draw}:fill`} className={s.fill}>
                    <path d={fill} />
                  </g>
                )}
                {photo && (
                  <g key="photo" className={s.photo}>
                    <path className={s.paper} d="M78 62L190 58L195 206L83 210Z" />
                    <svg x="86" y="68" width="100" height="118" viewBox="0 0 900 1062" preserveAspectRatio="none">
                      <image href={PHOTO} width="900" height="1601" y="-539" />
                    </svg>
                    <path className={s.clip} filter="url(#pencil)" d="M95 48L103 48L104 74L96 74ZM170 44L178 44L179 70L171 70Z" />
                  </g>
                )}
                <g filter="url(#pencil)" key={`${draw}:marks`}>
                  {marks.map((m, i) => (
                    <path key={m.d} className={`${s.mark} ${m.accent ? s.accent : ''} ${m.thin ? s.thin : ''}`} pathLength={1} d={m.d} style={vars({ '--i': i })} />
                  ))}
                  {spin?.map(({ x, y, r }) => (
                    <g key={x} className={s.mark}>
                      <path className={`${s.spin} ${s.thin}`} style={{ transformOrigin: `${x}px ${y}px` }} d={`M${x - r} ${y}L${x + r} ${y}M${x - r / 2} ${y - r * 0.87}L${x + r / 2} ${y + r * 0.87}M${x + r / 2} ${y - r * 0.87}L${x - r / 2} ${y + r * 0.87}`} />
                    </g>
                  ))}
                  {clap && (
                    <g className={s.mark}>
                      <path className={s.clap} d={clap} />
                    </g>
                  )}
                </g>
              </g>
              <g filter="url(#pencil)">
                {/* d 는 처음 한 번만 적고, 그다음부터는 go 가 바꿉니다 */}
                <path ref={line} className={s.line} pathLength={1} d={DRAWINGS[LINES[0].draw].line} />
              </g>
              <rect className={s.hit} x="0" y="20" width="250" height="190" onPointerEnter={shiver} onClick={press('drawing')} />
            </g>

            <g className={s.hang}>
              <g filter="url(#pencil)">
                <path ref={cord} className={s.cord} d="M452 -140Q449 -118 454 -100T453 -74" />
                <g ref={knob}>
                  <path className={s.knob} d="M444 -73Q453 -79 462 -73L466 -46Q453 -38 440 -46Z" />
                  <path className={s.fray} d="M445 -44l-2 10M453 -42l0 11M461 -44l2 10" />
                </g>
              </g>
            </g>

            <path className={s.point} data-off={touched || undefined} d="M386 -46Q408 -34 428 -46M418 -54L429 -46L421 -35" />

            <Me yarn />
            <g transform="translate(-106 11)">
              <Cat />
            </g>
          </svg>
          <button type="button" className={s.pull} onPointerDown={grab} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop} onClick={tap} aria-label="실을 당겨 다음 이야기 보기" />
          <p className={s.nudge} data-off={touched || undefined} data-page-field="당김 안내">{home['당김 안내']}</p>
        </div>
      </div>
    </section>
  );
}
