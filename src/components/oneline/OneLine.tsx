'use client';
/**
 * 첫 화면. 연필 한 줄이 화면을 가로지르고, 가운데에서 지금 문장에 맞는 그림이 됩니다. 아래에는 이름과 그동안 글과 일기에 적은 말 한 줄만 둡니다.
 * - 문장이나 그림을 누르면 줄이 팽팽하게 당겨져 튕겼다가, 연필이 떼지 않고 다음 그림을 그립니다(drawings.ts).
 * - 줄 위의 고양이는 마우스를 눈으로 좇고, 그리는 동안에는 연필 끝을 봅니다. 누르면 폴짝 뜁니다.
 * - 처음에는 저절로 한 바퀴만 넘어갑니다. 한 번이라도 누르거나 손을 올려 두면 멈춥니다.
 * 움직임은 화면마다 그리지 않고 el.animate() 로 한 번에 맡겨, 스크롤을 붙잡지 않고 세션 리플레이에도 남습니다.
 * 문장은 src/data/page-copy.json 의 '/' 에 있고, 글쓴이가 쓴 말만 적습니다.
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
import s from './oneline.module.css';

const home = copy['/'];
/** 문장마다 그릴 그림과 그 말이 적힌 곳. 글은 '한 줄 번호'와 '한 줄 번호 출처'에 있습니다. */
const LINES = [
  { n: 1, draw: 'gift', href: '/about#story' },
  { n: 2, draw: 'bin', href: '/diary/2026/#2026-10-19' },
  { n: 3, draw: 'mugs', href: '/posts/우테코-레벨3-회고-부족함을-드러내기/' },
  { n: 4, draw: 'star', href: '/diary/2023/#2023-03-13' },
  { n: 5, draw: 'washer', href: '/posts/이-정도는-다-하는-거지/' },
  { n: 6, draw: 'boat', href: '/posts/우리의-미래는-불확실하기에-더-아름답다/' },
  { n: 7, draw: 'flower', href: '/diary/2023/#2023-04-14' },
] as const satisfies { n: number; draw: keyof typeof DRAWINGS; href: string }[];

const FLOOR = 220;
const CAT: [number, number] = [392, 168]; // 고양이 눈의 자리
const PULL = 460; // 줄이 당겨져 튕기는 시간(ms)
const STAY = 8000; // 저절로 넘어가기까지 한 문장이 머무는 시간(ms)
const PACE = 'cubic-bezier(0.45, 0.05, 0.35, 1)';
const STEPS = 48;
const flat = (bow: number) => `path("M0 ${FLOOR}Q200 ${FLOOR + bow} 400 ${FLOOR}")`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 눈동자를 (x, y) 쪽으로 옮깁니다. */
const look = (x: number, y: number) => {
  const [dx, dy] = [x - CAT[0], y - CAT[1]];
  const far = Math.max(40, Math.hypot(dx, dy));
  return `translate(${((dx / far) * 2.6).toFixed(2)}px, ${((dy / far) * 2.4).toFixed(2)}px)`;
};

export default function OneLine() {
  const [at, setAt] = useState(0);
  const [drawn, setDrawn] = useState(false); // 한 번이라도 넘겼는지. 처음 그림은 스크립트를 기다리지 않고 CSS 가 그립니다
  const [touched, setTouched] = useState(false);
  const root = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const art = useRef<SVGGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const floor = useRef<SVGPathElement>(null);
  const pen = useRef<SVGGElement>(null);
  const cat = useRef<SVGGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const running = useRef<Animation[]>([]);
  const pulling = useRef(false);
  const held = useRef(false);

  const { n, draw } = LINES[at];
  const { tint, fill, marks, spin, line: d } = DRAWINGS[draw] as Drawing;

  const hop = useCallback((high: number) => {
    if (!calm()) cat.current?.animate([0, -high, 0, -high * 0.16, 0].map((y) => ({ transform: `translateY(${y}px)`, easing: 'ease-in-out' })), { duration: 380 + high * 6 });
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
      setTimeout(() => hop(9), PULL * 0.4);
      twang.finished.then(turn, () => (pulling.current = false));
    },
    [at, hop],
  );

  // 새 그림을 연필로 긋습니다. 연필, 아직 긋지 않은 바닥 줄, 고양이의 눈이 같은 박자로 움직입니다.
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
      pen.current!.animate(spots.map((p, i) => ({ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`, opacity: i < 2 || i > STEPS - 3 ? 0 : 1 })), time),
      eyes.current!.animate(spots.map((p) => ({ transform: look(p.x, p.y) })), time),
    ];
    const late = (el: Element, i: number, frames: Keyframe[]) => list.push(el.animate(frames, { duration: 420, delay: time.duration * 0.82 + i * 130, easing: 'ease-out', fill: 'backwards' }));
    art.current!.querySelectorAll('[data-mark]').forEach((el, i) => late(el, i, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }]));
    art.current!.querySelectorAll('[data-fill], [data-spin]').forEach((el) => late(el, 1, [{ opacity: 0 }, { opacity: 1 }]));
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

  useEffect(() => {
    if (calm()) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const box = svg.current?.getBoundingClientRect();
        if (!box?.width || box.bottom < 0 || !eyes.current) return;
        const k = box.width / 1800;
        eyes.current.style.transform = look((e.clientX - box.left) / k - 700, (e.clientY - box.top) / k + 20);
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
            {spin && (
              <g data-spin="" className={s.mark}>
                <path className={s.spin} d={spin.d} style={{ transformOrigin: `${spin.x}px 50px` }} />
              </g>
            )}
          </g>
        </g>
        <g ref={pen} className={s.pen}>
          <path d="M0 0L5 -15L44 -60L55 -51L17 -6Z" />
          <path d="M5 -15L17 -6M38 -53L49 -44" />
          <path className={s.lead} d="M0 0L2 -6L7 -2Z" />
        </g>
        <g className={s.spot} transform="translate(343 125)">
          <g ref={cat} className={s.cat} filter="url(#pencil)">
            <path className={s.tail} d="M68 91C90 93 97 74 86 62Q80 54 86 47" />
            <path d="M31 95C25 72 30 58 40 52L58 52C70 58 73 76 70 95Z" />
            <path d="M27 34L21 3L38 18Q49 14 60 18L77 3L71 34C71 48 62 54 49 54C36 54 27 48 27 34Z" />
            <path className={s.ear} d="M26 10L36 20L29 27ZM72 10L62 20L69 27Z" />
            <path className={s.scarf} d="M33 50Q49 58 65 50L67 58Q49 66 31 58ZM54 60L64 58L67 76L57 78Z" />
            <path d="M43 95L44 80M56 95L55 82" />
            <g className={s.blink}>
              <path className={s.white} d="M33 34A6.500 7 0 1 0 46 34A6.500 7 0 1 0 33 34M52 34A6.500 7 0 1 0 65 34A6.500 7 0 1 0 52 34" />
              <g ref={eyes}>
                <path className={s.pupil} d="M37 34A2.600 3 0 1 0 42.200 34A2.600 3 0 1 0 37 34M56 34A2.600 3 0 1 0 61.200 34A2.600 3 0 1 0 56 34" />
              </g>
            </g>
          </g>
        </g>
        <rect className={s.hit} x="80" y="30" width="245" height="200" onClick={press('drawing')} />
        <rect className={s.hit} x="355" y="120" width="85" height="110" onClick={() => (hop(34), track('home_cat'))} />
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
