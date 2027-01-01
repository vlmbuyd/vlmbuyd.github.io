'use client';
/**
 * 첫 화면. 짧은 연필 선반 하나에 액자, 오브제, 나와 고양이가 옹기종기 모여 있고, 아래에는 이름과 손으로 두른 상자 속 말 한 줄만 둡니다.
 * - 가운데에 온 오브제만 완성된 그림입니다. 획이 차례로 그어지고, 색연필로 칠해지고, 그 문장다운 몸짓을 한 번 합니다(drawings.ts 의 act).
 * - 문장이나 가운데 그림을 누르면 옆으로 한 칸 넘어갑니다. 기다리는 그림을 누르거나 옆으로 밀면 그쪽으로 넘어갑니다.
 * - 가만히 두면 저절로 넘어갑니다. 문장에 손을 올리거나 글자판으로 짚고 있으면 읽는 동안 기다리고, 직접 넘긴 뒤에는 조금 더 오래 머뭅니다.
 * - 선반 왼쪽 끝에는 사진 액자, 오른쪽 끝에는 목도리를 두른 나와 고양이(Pair.tsx)가 있습니다.
 * 자리와 크기는 oneline.module.css 의 [data-slot] 에서 고칩니다. CSS transition 이 이어 주므로, 빨리 눌러도 지금 자리에서 이어 갑니다.
 * 문장은 src/data/page-copy.json 의 '/' 에 있고, 글쓴이가 고른 말만 적습니다.
 */
import Link from 'next/link';
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as Press } from 'react';
import copy from '@/data/page-copy.json';
import { ME, SITE } from '@/data/site';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import { lineBreaks } from '../Lines';
import { DRAWINGS, type Drawing, type Part } from './drawings';
import { Cat, Me } from './Pair';
import s from './oneline.module.css';

const home = copy['/'];
/** 문장마다 놓을 오브제. 글은 page-copy.json 의 '한 줄 번호'에 있습니다. */
const LINES = [
  { n: 1, draw: 'easel' },
  { n: 2, draw: 'laptop' },
  { n: 3, draw: 'scale' },
  { n: 4, draw: 'horse' },
  { n: 5, draw: 'map' },
  { n: 6, draw: 'target' },
] as const satisfies { n: number; draw: keyof typeof DRAWINGS }[];
const COUNT = LINES.length;

/** i 번째 오브제가 at 에서 몇 칸 떨어졌는지. 가운데가 0 이고 양옆에 두 개씩 보입니다. 3 은 선반 밖입니다. */
const away = (i: number, at: number) => ((i - at + COUNT + 2) % COUNT) - 2;

const STAY = 5600; // 저절로 넘어가기까지 머무는 시간(ms). 그림이 다 그려지는 데 2.4초쯤 걸립니다
const LINGER = 9500; // 직접 넘긴 그림이 머무는 시간(ms)
const SLIDE = 900; // 한 칸 넘어가는 시간(ms). oneline.module.css 의 --slide 와 같습니다
const shelf = (bow: number) => `path("M-470 2Q-235 ${-2 + bow} 0 ${bow}T470 1")`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 면을 덮는 색연필 자국. 왼쪽부터 비스듬히 오가며 칠합니다. */
function scribble(d: string) {
  const xy = d.replace(/A\S+ \S+ \S+ \S+ \S+ /g, 'L').match(/-?[\d.]+/g)!.map(Number);
  const [xs, ys] = [0, 1].map((k) => xy.filter((_, i) => i % 2 === k));
  const tall = d.includes('A') ? Math.max(...xs) - Math.min(...xs) : 0;
  const [left, right, top, bottom] = [Math.min(...xs) - 6, Math.max(...xs) + 6, Math.min(...ys) - tall / 2 - 6, Math.max(...ys) + tall / 2 + 6];
  const lean = (bottom - top) * 0.3;
  let path = '';
  for (let x = left - lean, up = false; x < right + 8; x += 5.4, up = !up) path += `${path ? 'L' : 'M'}${(up ? x + lean : x).toFixed(1)} ${up ? top : bottom}`;
  return path;
}

/** 오브제 하나. 기다리는 연필 선과 완성된 그림을 겹쳐 두고, 차례가 오면 바꿔 보여 줍니다. */
const Thing = memo(function Thing({ draw }: { draw: keyof typeof DRAWINGS }) {
  const { parts } = DRAWINGS[draw] as Drawing;
  const flatten = (ps: Part[]): Part[] => ps.flatMap((p) => [p, ...flatten(p.parts ?? [])]);
  let n = 0;
  const group = (p: Part, key: string) => (
    <g key={key} className={p.act && s[p.act]}>
      {p.paint && (
        <>
          <clipPath id={`paint-${key}`}>
            <path d={p.paint} clipRule="evenodd" />
          </clipPath>
          <g clipPath={`url(#paint-${key})`}>
            <path className={s.paint} pathLength={1} d={scribble(p.paint)} />
          </g>
        </>
      )}
      {p.strokes.map((k, i) => (
        <path key={i} className={`${s.stroke} ${k.accent ? s.accent : ''} ${k.full ? s.full : ''}`} pathLength={1} d={k.d} style={vars({ '--n': n++, strokeWidth: k.w && `${k.w}em` })} />
      ))}
      {p.parts?.map((c, i) => group(c, `${key}-${i}`))}
    </g>
  );
  return (
    <>
      <svg className={s.rough} viewBox="-110 -200 220 206" aria-hidden="true">
        <path filter="url(#pencil)" d={flatten(parts).flatMap((p) => p.strokes.map((k) => k.d)).join('')} />
      </svg>
      <svg className={s.done} viewBox="-110 -200 220 206" aria-hidden="true">
        <g filter="url(#pencil)">{parts.map((p, i) => group(p, `${draw}-${i}`))}</g>
      </svg>
    </>
  );
});

export default function OneLine() {
  const [at, setAt] = useState(0);
  const [turned, setTurned] = useState(false); // 한 번이라도 넘겼는지
  const [mine, setMine] = useState(false); // 마지막에 직접 넘겼는지
  const [seen, setSeen] = useState(false); // 손을 올리면 고양이가 돌아봅니다
  const root = useRef<HTMLElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const floor = useRef<SVGPathElement>(null);
  const pair = useRef<SVGGElement>(null);
  const was = useRef(0);
  const held = useRef(false);
  const grip = useRef<number | null>(null);
  const swiped = useRef(false);

  const { n, draw } = LINES[at];

  /** 나와 고양이가 차례로 들썩입니다. */
  const hop = useCallback((high: number, delay = 0) => {
    if (calm()) return;
    [...(pair.current?.children ?? [])].forEach((el, i) =>
      el.animate([0, -high, 0, -high * 0.16, 0].map((y) => ({ transform: `translateY(${y}px)`, easing: 'ease-in-out' })), { duration: 380 + high * 6, delay: delay + i * 90 }),
    );
  }, []);

  const go = useCallback(
    (step: number, how: string) => {
      const to = (at + step + COUNT) % COUNT;
      if (how !== 'auto') track('home_line', { line: LINES[to].n, how });
      setTurned(true);
      setMine(how !== 'auto');
      setAt(to);
    },
    [at],
  );

  // 반대쪽 끝에서 들어올 오브제는 화면을 가로지르지 않도록, 들어올 쪽 바깥에 먼저 옮겨 놓습니다.
  useLayoutEffect(() => {
    const from = was.current;
    was.current = at;
    if (from === at || calm()) return;
    const forward = away(at, from) > 0;
    const moved = ([...row.current!.children] as HTMLElement[]).filter((_, i) => {
      const rel = away(i, at);
      return rel !== 3 && (forward ? rel > away(i, from) : rel < away(i, from));
    });
    const ends = moved.map((el) => el.dataset.slot);
    moved.forEach((el) => {
      el.style.transition = 'none';
      el.dataset.slot = forward ? '3' : '-3';
    });
    void row.current!.offsetWidth;
    moved.forEach((el, i) => {
      el.style.transition = '';
      el.dataset.slot = ends[i];
    });
    // 오브제가 내려앉는 순간 선반이 살짝 휘었다 돌아옵니다.
    floor.current?.animate([0, 6, -4, 2, 0].map((bow) => ({ d: shelf(bow) })) as Keyframe[], { duration: 520, delay: SLIDE * 0.62 });
    hop(8, forward ? SLIDE * 0.2 : SLIDE * 0.1);
  }, [at, hop]);

  // 가만히 두면 저절로 넘어갑니다. 화면 밖이거나 문장을 읽는 중이면 기다립니다.
  useEffect(() => {
    if (calm()) return;
    let id = 0;
    const next = () => {
      const r = root.current?.getBoundingClientRect();
      const busy = document.hidden || held.current || grip.current !== null || !r || r.bottom < innerHeight * 0.4;
      if (busy) id = window.setTimeout(next, 1200);
      else go(1, 'auto');
    };
    id = window.setTimeout(next, mine ? LINGER : STAY);
    return () => clearTimeout(id);
  }, [mine, go]);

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

  const press = (step: number, how: string) => () => {
    if (swiped.current) return;
    go(step, how);
  };
  const hold = (on: boolean) => () => {
    held.current = on;
  };
  const grab = (e: Press) => {
    swiped.current = false;
    grip.current = e.clientX;
  };
  const drop = (e: Press) => {
    const far = grip.current === null ? 0 : e.clientX - grip.current;
    grip.current = null;
    if (Math.abs(far) < 36) return;
    swiped.current = true; // 뒤따라오는 click 으로 한 번 더 넘기지 않습니다
    go(far < 0 ? 1 : -1, 'swipe');
  };

  return (
    <section ref={root} className={s.hero} aria-labelledby="intro-title" data-first={!turned || undefined} style={vars({ '--tint': `var(--pencil-${DRAWINGS[draw].tint})` })}>
      <div className={s.stage}>
        <div className={s.things} aria-hidden="true" onPointerDown={grab} onPointerUp={drop} onPointerLeave={() => (grip.current = null)} onPointerCancel={() => (grip.current = null)}>
          <svg className={s.sheet} viewBox="-500 -200 1000 212">
            <g filter="url(#pencil)">
              <path ref={floor} d="M-470 2Q-235 -2 0 0T470 1" />
              <path className={s.again} d="M-452 6Q-330 4 -250 5" />
            </g>
          </svg>
          <div ref={row}>
            {LINES.map((l, i) => {
              const rel = away(i, at);
              return (
                <div key={l.n} className={s.item} data-slot={rel} data-on={rel === 0 || undefined} style={vars({ '--tint': `var(--pencil-${DRAWINGS[l.draw].tint})`, '--i': Math.abs(rel) })} onClick={press(rel || 1, rel ? 'object' : 'drawing')}>
                  <Thing draw={l.draw} />
                </div>
              );
            })}
          </div>
        </div>
        <Link className={s.frame} href="/about/" onClick={() => track('home_photo')}>
          <img {...ME} loading="lazy" decoding="async" />
          <svg viewBox="0 0 100 124" aria-hidden="true">
            <path filter="url(#pencil)" d="M2 3L98 1L99 122L1 123ZM9 10L91 9L92 114L8 115Z" />
          </svg>
        </Link>
        <svg className={s.pairBox} viewBox="-60 -66 130 70" aria-hidden="true" onPointerEnter={() => setSeen(true)} onPointerLeave={() => setSeen(false)} onClick={() => (hop(14), track('home_pair'))}>
          <rect x="-60" y="-66" width="130" height="70" />
          <g ref={pair} className={s.pair} data-look={seen || undefined}>
            <g>
              <g transform="translate(14 0) scale(0.42)">
                <Me />
              </g>
            </g>
            <g>
              <g transform="translate(-30 0) scale(0.42)">
                <Cat />
              </g>
            </g>
          </g>
        </svg>
      </div>

      <div className={`wrap ${s.words}`}>
        <h1 id="intro-title">{SITE.name}</h1>
        <p className={s.role} data-page-field="자기소개">{lineBreaks(home['자기소개'])}</p>
        <button type="button" className={s.say} onClick={press(1, 'sentence')} onPointerDown={() => (swiped.current = false)} onPointerEnter={(e) => (held.current = e.pointerType !== 'touch')} onPointerLeave={hold(false)} onFocus={(e) => (held.current = e.target.matches(':focus-visible'))} onBlur={hold(false)} aria-describedby="line-hint">
          <svg className={s.box} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-0.8 3Q50 -1 100.7 2M0.3 -4Q-0.3 50 0.5 105M99.7 -5Q100.3 48 99.8 104M-0.5 99Q48 97 100.9 100" />
          </svg>
          <span className={s.stack} aria-live={mine ? 'polite' : 'off'}>
            {LINES.map(({ n: k }) => (
              <span key={k} className={s.sentence} data-on={k === n || undefined} aria-hidden={k !== n}>
                <span data-page-field={`한 줄 ${k}`}>{lineBreaks(home[`한 줄 ${k}`])}</span>
              </span>
            ))}
          </span>
          <span id="line-hint" className="sr-only">누르면 다른 문장으로 바뀝니다.</span>
        </button>
      </div>
    </section>
  );
}
