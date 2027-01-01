'use client';
/**
 * 첫 화면. 연필 선 한 줄이 화면을 가로지르고, 가운데에서 지금 문장에 맞는 그림이 됩니다. 아래에는 이름과 나를 소개하는 짧은 말 한 줄만 둡니다.
 * - 문장이나 그림을 누르면 줄이 팽팽하게 당겨져 튕겼다가, 줄이 이어지며 다음 그림이 됩니다(drawings.ts).
 * - 그림 곁에는 목도리를 두른 나와 고양이가 아주 작게 앉아 있습니다(Pair.tsx). 그림 쪽으로 고개를 돌리고, 줄이 튕기면 함께 들썩이며, 손을 올리면 고양이가 돌아봅니다.
 * - 처음에는 저절로 한 바퀴만 넘어갑니다. 한 번이라도 누르거나 손을 올려 두면 멈춥니다.
 * 움직임은 화면마다 그리지 않고 el.animate() 로 한 번에 맡겨, 스크롤을 붙잡지 않고 세션 리플레이에도 남습니다.
 * 문장은 src/data/page-copy.json 의 '/' 에 있고, 글이나 일기에 실제로 있는 이야기만 짧게 줄여 적습니다.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  { n: 2, draw: 'vector', href: '/posts/실패하는-테스트부터/' },
  { n: 3, draw: 'scale', href: '/posts/우테코-레벨2-회고-함께-얘기하고-싶은-사람/' },
  { n: 4, draw: 'horse', href: '/diary/2021/#2021-11-16' },
  { n: 5, draw: 'boat', href: '/diary/2023/#2023-05-27' },
  { n: 6, draw: 'baseball', href: '/posts/ai-시대에-이렇게-죽을-순-없어/' },
  { n: 7, draw: 'laptop', href: '/diary/2026/#2026-08-27' },
] as const satisfies { n: number; draw: keyof typeof DRAWINGS; href: string }[];

const FLOOR = 220;
const PULL = 460; // 줄이 당겨져 튕기는 시간(ms)
const STAY = 8000; // 저절로 넘어가기까지 한 문장이 머무는 시간(ms)
const PACE = 'cubic-bezier(0.45, 0.05, 0.35, 1)';
const STEPS = 32;
const flat = (bow: number) => `path("M0 ${FLOOR}Q200 ${FLOOR + bow} 400 ${FLOOR}")`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function OneLine() {
  const [at, setAt] = useState(0);
  const [drawn, setDrawn] = useState(false); // 한 번이라도 넘겼는지. 처음 그림은 스크립트를 기다리지 않고 CSS 가 그립니다
  const [touched, setTouched] = useState(false);
  const [seen, setSeen] = useState(false); // 손을 올리면 고양이가 돌아봅니다
  const root = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const art = useRef<SVGGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const floor = useRef<SVGPathElement>(null);
  const pair = useRef<SVGGElement>(null);
  const running = useRef<Animation[]>([]);
  const pulling = useRef(false);
  const held = useRef(false);

  const { n, draw } = LINES[at];
  const { tint, fill, marks, line: d } = DRAWINGS[draw] as Drawing;

  /** 나와 고양이가 차례로 들썩입니다. */
  const hop = useCallback((high: number) => {
    if (calm()) return;
    [...(pair.current?.children ?? [])].forEach((el, i) =>
      el.animate([0, -high, 0, -high * 0.16, 0].map((y) => ({ transform: `translateY(${y}px)`, easing: 'ease-in-out' })), { duration: 380 + high * 6, delay: i * 90 }),
    );
  }, []);

  const next = useCallback(
    (how: string) => {
      if (pulling.current) return;
      const to = (at + 1) % LINES.length;
      track('home_line', { line: LINES[to].n, how });
      const turn = () => {
        pulling.current = false;
        setDrawn(true);
        setAt(to);
      };
      if (calm() || !art.current) return turn();
      pulling.current = true;
      running.current.forEach((a) => a.cancel());
      // 그림은 바닥으로 눌리고, 남은 줄은 고무줄처럼 몇 번 튕깁니다.
      const down = art.current.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(1.04)', offset: 0.18 }, { transform: 'scaleY(0)' }], { duration: PULL * 0.56, easing: 'ease-in', fill: 'forwards' });
      const twang = floor.current!.animate([{ opacity: 1, d: flat(0) }, { opacity: 1, d: flat(-15) }, { opacity: 1, d: flat(11) }, { opacity: 1, d: flat(-6) }, { opacity: 1, d: flat(3) }, { opacity: 1, d: flat(0) }] as Keyframe[], { duration: PULL, fill: 'forwards' });
      running.current = [down, twang];
      setTimeout(() => hop(7), PULL * 0.4);
      twang.finished.then(turn, () => (pulling.current = false));
    },
    [at, hop],
  );

  // 줄이 왼쪽에서부터 이어지며 새 그림이 됩니다. 아직 닿지 않은 바닥 줄이 같은 박자로 비켜 줍니다.
  useLayoutEffect(() => {
    const path = line.current;
    if (!drawn || !path || calm()) return;
    running.current.forEach((a) => a.cancel());
    const total = path.getTotalLength();
    const spots = Array.from({ length: STEPS + 1 }, (_, i) => path.getPointAtLength((total * i) / STEPS));
    let far = 0;
    const ahead = spots.map((p) => (far = Math.max(far, p.x)));
    const time = { duration: Math.min(2100, 700 + total * 0.9), easing: PACE, fill: 'backwards' as const };
    const list = [
      path.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], time),
      floor.current!.animate(ahead.map((x) => ({ opacity: 1, strokeDasharray: '400 400', strokeDashoffset: -x })), time),
    ];
    const late = (el: Element, i: number, frames: Keyframe[]) => list.push(el.animate(frames, { duration: 420, delay: time.duration * 0.82 + i * 130, easing: 'ease-out', fill: 'backwards' }));
    art.current!.querySelectorAll('[data-mark]').forEach((el, i) => late(el, i, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }]));
    art.current!.querySelectorAll('[data-fill]').forEach((el) => late(el, 1, [{ opacity: 0 }, { opacity: 1 }]));
    running.current = list;
  }, [at, drawn]);

  // 처음 한 바퀴는 저절로 넘어갑니다. 화면 밖이거나 손을 올려 두면 기다립니다.
  useEffect(() => {
    if (touched || (drawn && at === 0) || calm()) return;
    const id = setInterval(() => {
      const r = root.current?.getBoundingClientRect();
      if (!document.hidden && !held.current && r && r.bottom > innerHeight * 0.4) next('auto');
    }, STAY);
    return () => clearInterval(id);
  }, [at, drawn, touched, next]);

  // 나와 고양이는 마우스 쪽으로 고개를 조금 기울입니다.
  useEffect(() => {
    if (calm()) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const box = pair.current?.getBoundingClientRect();
        if (!box?.width || box.bottom < 0) return;
        const turn = Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / 420));
        pair.current!.style.setProperty('--head', `${(turn * 9).toFixed(1)}deg`);
        pair.current!.style.setProperty('--peer', `${(turn * 12).toFixed(1)}deg`);
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
    };
  }, []);

  const press = (how: string) => () => {
    setTouched(true);
    next(how);
  };
  const hold = (on: boolean) => () => {
    held.current = on;
  };

  return (
    <section ref={root} className={s.hero} aria-labelledby="intro-title" data-first={!drawn || undefined} style={vars({ '--tint': `var(--pencil-${tint})` })}>
      <svg ref={svg} className={s.sheet} viewBox="-700 20 1800 222" aria-hidden="true" onPointerEnter={hold(true)} onPointerLeave={hold(false)}>
        <g filter="url(#pencil)">
          <path d="M-700 222Q-560 217 -420 221T-160 219T0 220" />
          <path d="M400 220Q520 217 660 221T900 218T1100 221" />
        </g>
        <g filter="url(#pencil)">
          <path ref={floor} className={s.floor} d={`M0 ${FLOOR}Q200 ${FLOOR} 400 ${FLOOR}`} />
          <g ref={art} className={s.art}>
            <path key={`${draw}:fill`} className={s.fill} data-fill="" d={fill} />
            <path key={draw} ref={line} className={s.line} pathLength={1} d={d} />
            {marks.map((m, i) => (
              <g key={draw + i} className={m.accent ? s.accent : undefined}>
                <path className={s.mark} data-mark="" pathLength={1} d={m.d} style={vars({ strokeWidth: m.w ? m.w * 3 : undefined, '--i': i })} />
              </g>
            ))}
          </g>
        </g>
        <g ref={pair} className={s.pair} data-look={seen || undefined}>
          <g>
            <g transform="translate(394 219) scale(0.34)">
              <Me />
            </g>
          </g>
          <g>
            <g transform="translate(358 219) scale(0.34)">
              <Cat />
            </g>
          </g>
        </g>
        <rect className={`${s.hit} ${s.pick}`} x="80" y="40" width="250" height="200" onClick={press('drawing')} />
        <rect className={s.hit} x="340" y="164" width="106" height="62" onPointerEnter={() => setSeen(true)} onPointerLeave={() => setSeen(false)} onClick={() => (hop(16), track('home_pair'))} />
      </svg>

      <div className={`wrap ${s.words}`}>
        <h1 id="intro-title">{SITE.name}</h1>
        <p className={s.role} data-page-field="자기소개">{lineBreaks(home['자기소개'])}</p>
        <button type="button" className={s.say} onClick={press('sentence')} onPointerEnter={hold(true)} onPointerLeave={hold(false)} aria-describedby="line-hint">
          <span className={s.stack} aria-live={touched ? 'polite' : 'off'}>
            {LINES.map(({ n: k }) => (
              <span key={k} className={s.sentence} data-on={k === n || undefined} aria-hidden={k !== n}>
                <span data-page-field={`한 줄 ${k}`}>{lineBreaks(home[`한 줄 ${k}`])}</span>
                <svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                  <path pathLength={1} d={underlinePath(`line${k}`)} />
                </svg>
              </span>
            ))}
          </span>
          <span id="line-hint" className="sr-only">누르면 다른 문장으로 바뀝니다.</span>
        </button>
        <p className={s.stack}>
          {LINES.map(({ n: k, href }) => (
            <Link key={k} href={href} className={s.from} data-on={k === n || undefined} data-ph="home_line_source" data-ph-line={k} prefetch={false}>
              <span data-page-field={`한 줄 ${k} 출처`}>{home[`한 줄 ${k} 출처`]}</span> <span className="arrow">→</span>
            </Link>
          ))}
        </p>
      </div>
    </section>
  );
}
