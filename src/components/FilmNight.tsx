'use client';
/**
 * 서재 감상평에서 뒤돌아 앉아 영화를 보는 작은 사람(Sitter 와 같은 사람).
 * 스크린에는 첫 화면의 영화 보는 밤과 함께 쓰는 컷(film/cuts.ts)이 섞인 순서로 돌아갑니다. 한 바퀴를 다 돌 때까지 같은 컷은 다시 나오지 않습니다.
 * 한 컷이 끝나면 저절로 다음 컷으로 넘어가고, 누르면 바로 넘어갑니다. 화면에 보이지 않으면 멈춥니다.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { vars } from '@/lib/css';
import type { CutName, Palette } from './film/cuts';
import { LINE, Stroke, tones } from './sketch/PencilStroke';
import s from './FilmNight.module.css';

/** 스크린 안쪽 좌표는 왼쪽 위가 (0, 0), 오른쪽 아래가 (216, 128)입니다. */
const SCREEN = 'M2 1L215 -2L217 127L0 129Z';
/** Sitter 와 같은, 목덜미까지 짧게 다듬은 머리 */
const HAIR = 'M34 -84C29 -90 24 -96 22 -104C18 -122 32 -139 56 -139C80 -139 94 -122 90 -104C88 -96 83 -90 78 -84C70 -79 42 -79 34 -84Z';
/** 머리와 몸의 크기는 옆모습으로 앉은 Sitter 의 비율(머리 너비가 몸 높이의 절반 남짓)에 맞춥니다. */
const HEAD = 'translate(56 -80) scale(0.72) translate(-56 80)';
const BODY = 'translate(56 0) scale(0.88 1) translate(-56 0)';
const FRAME = 'translate(97 -188)';

function Layer({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg className={clsx(s.layer, className)} viewBox="-10 -198 332 206" aria-hidden="true">
      <g filter="url(#pencil)">{children}</g>
    </svg>
  );
}

/** 컷을 칠할 색. 화면 색을 바꾸면 스크린도 따라가도록 이 그림에 쓰는 색을 그대로 읽습니다. */
function palette(film: HTMLElement): Palette {
  const css = getComputedStyle(film);
  const pick = (name: string) => css.getPropertyValue(name).trim();
  const [base, text] = [pick('--surface'), pick('--text')];
  const soft = (name: string) => `color-mix(in oklab, ${pick(`--pencil-${name}`)} ${pick('--press')}, ${base})`;
  return { dark: pick('--bg'), base, text, ochre: soft('ochre'), clay: soft('clay'), blue: soft('blue'), lavender: soft('lavender'), sage: soft('sage'), red: 'rgb(222 96 82)', green: 'rgb(150 226 150)' };
}

/** 스크린에 필름을 겁니다. 그림은 스크린이 처음 보일 때 받습니다. */
function useReel() {
  const film = useRef<HTMLButtonElement>(null);
  const screen = useRef<HTMLCanvasElement>(null);
  const next = useRef(() => {});
  const [name, setName] = useState('');

  useEffect(() => {
    const [box, canvas] = [film.current, screen.current];
    if (!box || !canvas) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let [raf, last, at, drawn, seen, dead] = [0, 0, 0, 0, false, false];
    let show: { draw(): void; end: number } | null = null;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const gap = Math.min(now - (last || now), 80);
      last = now;
      if (!show || document.querySelector('[data-settling]')) return;
      at += gap / 1000;
      if (at >= show.end) next.current();
      // 필름처럼 1초에 24칸
      if (now - drawn < 1000 / 24 - 4) return;
      drawn = now;
      show.draw();
    };
    const wake = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!show || !seen) return;
      if (calm.matches) show.draw();
      else raf = requestAnimationFrame(tick);
    };
    const open = async () => {
      const { Bag, CUT, CUTS, Projector } = await import('./film/cuts');
      if (dead || show) return;
      const bag = new Bag(Object.keys(CUTS) as CutName[]);
      const projector = new Projector(canvas, 3, palette(box));
      let cut = bag.next();
      show = { draw: () => projector.draw(cut, calm.matches ? CUTS[cut].still : at), end: CUT };
      next.current = () => {
        cut = bag.next();
        at = 0;
        setName(CUTS[cut].name);
        if (calm.matches) show?.draw();
      };
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      retint = () => {
        projector.tones = palette(box);
        show?.draw();
      };
      setName(CUTS[cut].name);
      wake();
    };
    let retint = () => {};
    const theme = new MutationObserver(() => retint());
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !show) open();
      wake();
    });
    io.observe(canvas);
    calm.addEventListener('change', wake);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      theme.disconnect();
      calm.removeEventListener('change', wake);
    };
  }, []);

  return { film, screen, name, next: () => next.current() };
}

export default function FilmNight() {
  const { film, screen, name, next } = useReel();
  return (
    <button ref={film} type="button" className={clsx(tones.sheet, s.film)} onClick={next} aria-label={name ? `상영 중인 장면은 ${name}, 누르면 다음 장면` : '영화 상영 중, 누르면 다음 장면'}>
      <Layer>
        <Stroke d="M-4 1C60 -2 130 3 200 0S290 1 316 -1" w={0.7} className={s.ground} />
        <Stroke d="M205 -58L205 -16M205 -24L180 -1M205 -24L231 -1" w={0.8} />
        {/* 필름이 걸리기 전에 비치는 첫 칸. 연필 결 사이로 비치므로 필름이 돌면 치웁니다. */}
        <g transform={FRAME}>
          <path className={tones.paper} d={SCREEN} />
          {!name && <path d="M146 64A38 38 0 1 1 70 64A38 38 0 1 1 146 64ZM138 64A30 30 0 1 1 78 64A30 30 0 1 1 138 64ZM0 64H217M108 0V128" strokeWidth={LINE * 0.5} />}
        </g>
      </Layer>
      <canvas ref={screen} className={s.screen} aria-hidden="true" />
      <Layer>
        <g transform={FRAME}>
          <path className={clsx(tones.paper, s.flicker)} d={SCREEN} />
          <path d={SCREEN} strokeWidth={LINE} />
        </g>
      </Layer>
      <Layer>
        {[120, 129, 138].map((x, i) => (
          <g key={x} className={s.corn} style={vars({ '--k': i })}>
            <Stroke d={`M${x + 5} ${i === 1 ? -34 : -31}a5 5 0 1 1 -10 0a5 5 0 1 1 10 0Z`} w={0.6} fill="ochre" />
          </g>
        ))}
        <Stroke d="M112 -27L146 -28L140 -1L118 -1Z" w={0.85} fill="paper" />
        <path className={tones.clay} d="M121 -27L128 -27L127 -1L123 -1ZM134 -27L141 -27L137 -1L132 -1Z" />
      </Layer>
      <Layer className={s.back}>
        <g transform={BODY}>
          <Stroke d="M40 -72C22 -64 14 -42 12 -16C2 -16 -2 -4 7 -1L105 -1C114 -4 110 -16 100 -16C98 -42 90 -64 73 -72Z" fill="paper" />
          <Stroke d="M27 -44C24 -34 24 -26 25 -16M85 -44C88 -34 88 -26 87 -16" w={0.75} />
        </g>
      </Layer>
      <Layer className={s.head}>
        <g transform={HEAD}>
          <path className={s.hair} d={HAIR} strokeWidth={LINE} />
          <path className={tones.light} d="M36 -124C31 -117 30 -109 32 -101M46 -127C43 -121 42 -114 43 -108" strokeWidth={LINE * 0.9} />
        </g>
      </Layer>
      <Layer className={s.back}>
        <g transform={BODY}>
          <Stroke d="M61 -66L76 -68C80 -56 80 -46 78 -34L65 -34C67 -46 65 -56 61 -66Z" w={0.9} fill="ochre" />
          <path className={tones.light} d="M67.5 -48L78 -48.5M67 -42.5L77.5 -43" strokeWidth={LINE * 0.55} />
          <Stroke d="M34 -85C46 -77 68 -77 79 -85C85 -80 84 -70 78 -67C66 -62 46 -62 35 -67C29 -71 29 -80 34 -85Z" w={1} fill="ochre" />
        </g>
      </Layer>
    </button>
  );
}
