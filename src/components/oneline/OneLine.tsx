'use client';
/**
 * 첫 화면. 화면을 끝까지 가로지르는 연필 선 한가운데에 오브제가 옹기종기 모여 있고, 아래에는 사진(누르면 소개 페이지)과 이름, 짧은 인사, 귀퉁이를 접은 쪽지 속 말 한 줄만 둡니다.
 * - 가운데에 온 오브제만 완성된 그림입니다. 획이 차례로 그어지고, 색연필로 칠해지고, 그 문장다운 몸짓을 한 번 합니다(drawings.ts 의 act).
 * - 문장이나 가운데 그림을 누르면 옆으로 한 칸 넘어갑니다. 기다리는 그림을 누르거나 옆으로 밀면 그쪽으로 넘어갑니다.
 * - 가만히 두면 저절로 넘어갑니다. 문장에 손을 올리거나 글자판으로 짚고 있으면 읽는 동안 기다리고, 직접 넘긴 뒤에는 조금 더 오래 머뭅니다.
 * - 선의 오른쪽 끝쪽에는 엎드려 책을 읽다가 누워서 생각하는 작은 내가 있습니다(Sitter.tsx 의 lounge). 누르면 돌아눕습니다.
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
import Sitter from '../Sitter';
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
/** 화면 끝까지 이어지는 연필 선. 오브제가 선 가운데는 평평하고 양옆은 느리게 물결칩니다. bow 는 가운데가 휘는 정도입니다. */
const LEFT = [-700, -960, -1260, -1540, -1900];
const line = (bow: number) => {
  const side = (way: 1 | -1) => LEFT.map((x, i) => [x * -way, [5, -3, 4, -2, 2][i] * way] as const);
  const curve = (from: readonly [number, number], to: readonly [number, number]) => {
    const mid = (from[0] + to[0]) / 2;
    return `C${mid} ${from[1]} ${mid} ${to[1]} ${to[0]} ${to[1]}`;
  };
  const points = [...side(-1).reverse(), [-400, 0] as const, [0, bow] as const, [400, 0] as const, ...side(1)];
  return points.map((p, i) => (i ? curve(points[i - 1], p) : `M${p[0]} ${p[1]}`)).join('');
};
const CYCLE = 22000; // 끝쪽의 내가 한 바퀴 도는 시간(ms). Sitter.module.css 의 .lounge 와 같습니다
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
  const root = useRef<HTMLElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const floor = useRef<SVGPathElement>(null);
  const me = useRef<HTMLDivElement>(null);
  const was = useRef(0);
  const held = useRef(false);
  const grip = useRef<number | null>(null);
  const swiped = useRef(false);

  const { n, draw } = LINES[at];

  /** 누르면 기다리지 않고 바로 돌아눕거나 다시 엎드립니다. 겹마다 같은 시계를 쓰므로 모두 같은 만큼 당깁니다. */
  const rollOver = () => {
    track('home_me');
    if (calm()) return;
    const all = me.current!.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().duration === CYCLE);
    const clock = all.find((a) => !a.effect!.getTiming().delay);
    const now = Number(clock?.currentTime ?? 0) % CYCLE;
    const reading = now < CYCLE * 0.54;
    if (!reading && (now < CYCLE * 0.584 || now > CYCLE * 0.93)) return; // 이미 돌아눕는 중입니다
    const by = CYCLE * (reading ? 0.54 : 0.93) - now;
    all.forEach((a) => (a.currentTime = Number(a.currentTime) + by));
  };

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
    floor.current?.animate([0, 6, -4, 2, 0].map((bow) => ({ d: `path("${line(bow)}")` })) as Keyframe[], { duration: 520, delay: SLIDE * 0.62 });
  }, [at]);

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
              <path ref={floor} d={line(0)} />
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
        <div ref={me} className={s.me} onClick={rollOver}>
          <Sitter doing="lounge" />
        </div>
      </div>

      <div className={`wrap ${s.words}`}>
        <div className={s.card}>
          <Link className={s.photo} href="/about/" aria-label="소개 페이지로 가기" onClick={() => track('home_photo')}>
            <img {...ME} loading="lazy" decoding="async" />
            <svg viewBox="0 0 120 150" aria-hidden="true">
              <path filter="url(#pencil)" d="M-5 -4L124 -6L126 154L-6 155Z" />
            </svg>
          </Link>
          <div>
            <h1 id="intro-title">{SITE.name}</h1>
            <p className={s.role} data-page-field="첫인사">{lineBreaks(home['첫인사'])}</p>
          </div>
        </div>
        <button type="button" className={s.say} onClick={press(1, 'sentence')} onPointerDown={() => (swiped.current = false)} onPointerEnter={(e) => (held.current = e.pointerType !== 'touch')} onPointerLeave={hold(false)} onFocus={(e) => (held.current = e.target.matches(':focus-visible'))} onBlur={hold(false)} aria-describedby="line-hint">
          <svg className={s.fold} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M1 23Q3.4 11.6 3 3Q12 3.6 23 1Z" />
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
