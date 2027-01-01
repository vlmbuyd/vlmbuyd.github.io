'use client';
/**
 * 첫 화면. 연필 선 한 줄 위에 문장마다 하나씩 짝이 되는 오브제가 늘어서 있고, 아래에는 이름과 나를 소개하는 짧은 말 한 줄만 둡니다.
 * - 가운데에 온 오브제만 색이 칠해진 완성된 그림입니다. 차례가 아닌 것은 작고 옅은 연필 선으로 기다립니다(drawings.ts).
 * - 문장이나 가운데 그림을 누르면 옆으로 한 칸 넘어갑니다. 기다리는 그림을 누르거나 옆으로 밀면 그쪽으로 넘어갑니다.
 * - 가운데 그림 곁에는 목도리를 두른 나와 고양이가 아주 작게 앉아 있습니다(Pair.tsx). 그림이 등 뒤로 지나갈 때 들썩이고, 손을 올리면 고양이가 돌아봅니다.
 * - 처음에는 저절로 한 바퀴만 넘어갑니다. 한 번이라도 누르거나 손을 올려 두면 멈춥니다.
 * 자리와 크기는 CSS transition 이 이어 주므로, 빨리 눌러도 지금 자리에서 이어 갑니다(oneline.module.css).
 * 문장은 src/data/page-copy.json 의 '/' 에 있고, 글쓴이가 고른 말만 적습니다.
 */
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as Press } from 'react';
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
/** 문장마다 놓을 오브제. 글은 page-copy.json 의 '한 줄 번호'에 있습니다. */
const LINES = [
  { n: 1, draw: 'easel' },
  { n: 2, draw: 'pen' },
  { n: 3, draw: 'scale' },
  { n: 4, draw: 'horse' },
  { n: 5, draw: 'boat' },
  { n: 6, draw: 'record' },
] as const satisfies { n: number; draw: keyof typeof DRAWINGS }[];
const COUNT = LINES.length;

/** 가운데(0)에서 좌우로 몇 칸 떨어졌는지에 따른 자리와 크기. 양옆에 두 개씩, 모두 다섯 개가 보이고 세 칸 밖은 숨습니다. */
const SLOTS = [
  { x: 0, size: 1, ink: 1 },
  { x: 328, size: 0.6, ink: 0.62 },
  { x: 522, size: 0.46, ink: 0.34 },
  { x: 690, size: 0.36, ink: 0 },
];
const slot = (rel: number) => {
  const { x, size, ink } = SLOTS[Math.abs(rel)];
  return { '--x': Math.sign(rel) * x, '--size': size, '--ink': ink };
};
/** i 번째 오브제가 at 에서 몇 칸 떨어졌는지. -2 부터 3 까지입니다. */
const away = (i: number, at: number) => ((i - at + COUNT + 2) % COUNT) - 2;

const STAY = 6500; // 저절로 넘어가기까지 한 문장이 머무는 시간(ms)
const SLIDE = 900; // 한 칸 넘어가는 시간(ms). oneline.module.css 의 --slide 와 같습니다
const FLOOR = 220;
const flat = (bow: number) => `path("M0 ${FLOOR}Q200 ${FLOOR + bow} 400 ${FLOOR}")`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 오브제 하나. 연필로 대충 그린 모습과 색을 칠해 완성한 모습을 겹쳐 두고, 차례가 오면 바꿔 보여 줍니다. */
const Thing = memo(function Thing({ draw }: { draw: keyof typeof DRAWINGS }) {
  const { line, fill, marks } = DRAWINGS[draw] as Drawing;
  const inner = marks.map((m, i) => <path key={i} d={m.d} />);
  return (
    <>
      <svg className={s.rough} viewBox="0 20 400 222" aria-hidden="true">
        <g filter="url(#pencil)">
          <path d={line} />
          <path className={s.again} d={line} />
          {inner}
        </g>
      </svg>
      <svg className={s.done} viewBox="0 20 400 222" aria-hidden="true">
        <g filter="url(#pencil)">
          <path className={s.fill} d={fill} />
          <path d={line} />
          {marks.map((m, i) => (
            <path key={i} className={m.accent ? s.accent : undefined} d={m.d} style={m.w ? { strokeWidth: m.w * 3 } : undefined} />
          ))}
        </g>
      </svg>
    </>
  );
});

export default function OneLine() {
  const [at, setAt] = useState(0);
  const [turned, setTurned] = useState(false); // 한 번이라도 넘겼는지
  const [touched, setTouched] = useState(false);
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
      track('home_line', { line: LINES[to].n, how });
      setTurned(true);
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
    const ends = moved.map((el) => ['--x', '--size', '--ink'].map((k) => [k, el.style.getPropertyValue(k)] as const));
    moved.forEach((el) => {
      el.style.transition = 'none';
      Object.entries(slot(forward ? 3 : -3)).forEach(([k, v]) => el.style.setProperty(k, String(v)));
    });
    void row.current!.offsetWidth;
    moved.forEach((el, i) => {
      el.style.transition = '';
      ends[i].forEach(([k, v]) => el.style.setProperty(k, v));
    });
    // 오브제가 내려앉는 순간 줄이 한 번 출렁입니다.
    floor.current?.animate([0, 7, -5, 2, 0].map((bow) => ({ d: flat(bow) })) as Keyframe[], { duration: 520, delay: SLIDE * 0.62 });
    hop(8, forward ? SLIDE * 0.2 : SLIDE * 0.1);
  }, [at, hop]);

  // 처음 한 바퀴는 저절로 넘어갑니다. 화면 밖이거나 손을 올려 두면 기다립니다.
  useEffect(() => {
    if (touched || (turned && at === 0) || calm()) return;
    const id = setInterval(() => {
      const r = root.current?.getBoundingClientRect();
      if (!document.hidden && !held.current && r && r.bottom > innerHeight * 0.4) go(1, 'auto');
    }, STAY);
    return () => clearInterval(id);
  }, [at, turned, touched, go]);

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
    setTouched(true);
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
    setTouched(true);
    go(far < 0 ? 1 : -1, 'swipe');
  };

  return (
    <section ref={root} className={s.hero} aria-labelledby="intro-title" data-first={!turned || undefined} style={vars({ '--tint': `var(--pencil-${DRAWINGS[draw].tint})` })}>
      <div className={s.stage} aria-hidden="true" onPointerEnter={hold(true)} onPointerLeave={hold(false)} onPointerDown={grab} onPointerUp={drop} onPointerCancel={() => (grip.current = null)}>
        <svg className={s.sheet} viewBox="-700 20 1800 222">
          <g filter="url(#pencil)">
            <path d="M-700 222Q-560 217 -420 221T-160 219T0 220M400 220Q520 217 660 221T900 218T1100 221" />
            <path ref={floor} d={`M0 ${FLOOR}Q200 ${FLOOR} 400 ${FLOOR}`} />
          </g>
        </svg>
        <div ref={row}>
          {LINES.map((l, i) => {
            const rel = away(i, at);
            return (
              <div
                key={l.n}
                className={s.item}
                data-on={rel === 0 || undefined}
                data-out={rel === 3 || undefined}
                style={vars({ ...slot(rel), '--tint': `var(--pencil-${DRAWINGS[l.draw].tint})`, '--i': Math.abs(rel) })}
                onClick={press(rel || 1, rel ? 'object' : 'drawing')}
              >
                <Thing draw={l.draw} />
              </div>
            );
          })}
        </div>
        <svg className={`${s.sheet} ${s.front}`} viewBox="-700 20 1800 222">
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
          <rect className={s.hit} x="340" y="164" width="106" height="62" onPointerEnter={() => setSeen(true)} onPointerLeave={() => setSeen(false)} onClick={() => (hop(16), track('home_pair'))} />
        </svg>
      </div>

      <div className={`wrap ${s.words}`}>
        <h1 id="intro-title">{SITE.name}</h1>
        <p className={s.role} data-page-field="자기소개">{lineBreaks(home['자기소개'])}</p>
        <button type="button" className={s.say} onClick={press(1, 'sentence')} onPointerDown={() => (swiped.current = false)} onPointerEnter={hold(true)} onPointerLeave={hold(false)} aria-describedby="line-hint">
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
      </div>
    </section>
  );
}
