'use client';
/**
 * 화면 아래로 윗부분만 떠오른 렌즈 링. 네 가지 보기가 활 위에 나란히 서고, 빛을 밀어 옮기거나 이름을 눌러 바꿉니다.
 * 펼친 사진을 보거나 벽을 내려가는 동안에는 가는 띠로 접혀 있다가, 손을 올리거나 누르면 다시 펴집니다.
 * 사진을 꺼내면 같은 링에 작은 사진들이 감겨 나와, 필름을 감듯 돌려 다음 사진으로 넘어갑니다.
 * 링 위의 이름과 사진은 손으로 만지는 자리이고, 키보드와 화면 읽기 도구는 숨겨 둔 진짜 단추를 씁니다.
 */
import { useEffect, useRef, useState } from 'react';
import Flap from './Flap';
import { VIEWS, type View } from './types';
import s from './dial.module.css';

const two = (n: number) => String(n).padStart(2, '0');
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** v 를 n 으로 나눈 나머지를 -n/2 ~ n/2 로 */
const wrap = (v: number, n: number) => ((((v + n / 2) % n) + n) % n) - n / 2;
const LAST = VIEWS.length - 1;
const USED = 'album-dial';

/** 보기마다 사진이 놓이는 모습을 네모 넷으로 줄인 표시 */
const Mark = ({ view }: { view: View }) => <span className={s.mark} data-mark={view}><i /><i /><i /><i /></span>;

/** 링의 a 라디안 자리에 세웁니다. 원의 중심이 아니라 제 윗변을 붙잡고 커져서, 커져도 링 밖으로 밀려나지 않습니다. */
const stand = (a: number, r: number, size: number, y = 0) => `rotate(${a.toFixed(5)}rad) translate(${(-50 * size).toFixed(2)}%, ${((size - 1) * r + y).toFixed(2)}px) scale(${size.toFixed(3)})`;

export type Reel = { list: number[]; at: number; thumbs: string[] };

export default function Dial({ view, names, plain, reel, begun, still, folded, hint, onView, onPhoto, onClose }: {
  view: View;
  names: Record<View, string>;
  plain: Record<View, string>;
  /** 사진을 꺼냈을 때 함께 넘겨 볼 사진들과 지금 자리 */
  reel: Reel | null;
  begun: boolean;
  still: boolean;
  /** 사진에 자리를 내어 주느라 접어 둘 때 */
  folded: boolean;
  hint: string;
  onView: (v: View) => void;
  onPhoto: (index: number) => void;
  onClose: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const slots = useRef<(HTMLElement | null)[]>([]);
  const frames = useRef<(HTMLElement | null)[]>([]);
  const at = VIEWS.indexOf(view);
  const [nudge, setNudge] = useState(false);
  // 링이 지금 어느 사진 언저리에 있는지. 가까운 사진만 화면에 답니다.
  const [near, setNear] = useState(0);
  // 접힌 링을 손으로 다시 편 동안
  const [raised, setRaised] = useState(false);
  const low = folded && !raised && !reel;
  const lower = useRef(0);
  const raise = (ms = 0) => { clearTimeout(lower.current); setRaised(true); if (ms) lower.current = window.setTimeout(() => setRaised(false), ms); };
  const point = useRef<HTMLSpanElement>(null);

  const spin = useRef({ pos: 0, to: 0, reel: 0, reelTo: 0, turn: 0, light: 0, lightTo: null as number | null, drag: null as null | { x: number; from: number; moved: boolean; v: number; last: number }, frame: 0, R: 760, gap: 140, film: 50, wait: 0, wheel: 0 });
  const live = useRef({ reel, at, still, onView, onPhoto });
  live.current = { reel, at, still, onView, onPhoto };
  const run = useRef(() => {});

  useEffect(() => {
    const g = spin.current;
    const c = canvas.current!.getContext('2d')!;
    let last = 0;
    let [w, h, dpr] = [1, 1, 1];
    let tone = { line: '', body: '', edge: '' };
    const measure = () => {
      const el = box.current;
      if (!el) return; // 글꼴을 다 받기 전에 다른 페이지로 옮겨 간 때
      const css = getComputedStyle(el);
      tone = { line: css.getPropertyValue('--text'), body: css.getPropertyValue('--surface'), edge: css.getPropertyValue('--bg') };
      [w, h, dpr] = [el.clientWidth, el.clientHeight, Math.min(2, devicePixelRatio || 1)];
      const small = window.innerWidth < 640;
      Object.assign(g, small ? { R: 440, gap: Math.min(96, (w - 62) / 3.5), film: 46 } : { R: 760, gap: 140, film: 50 });
      canvas.current!.width = w * dpr;
      canvas.current!.height = h * dpr;
      run.current();
    };
    const draw = () => {
      c.setTransform(dpr, 0, 0, dpr, (w / 2) * dpr, 0);
      c.clearRect(-w / 2, 0, w, h);
      const { R } = g;
      const body = c.createLinearGradient(0, 0, 0, h);
      body.addColorStop(0, tone.body);
      body.addColorStop(1, tone.edge);
      c.globalAlpha = 0.94;
      c.fillStyle = body;
      c.beginPath();
      c.arc(0, R, R - 0.5, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = tone.line;
      c.lineWidth = 1;
      // 손잡이의 눈금. 링과 함께 돌고, 손이 있는 쪽이 빛을 받아 밝습니다.
      const each = 7 / R;
      const span = Math.asin(Math.min(1, w / 2 / R));
      const shift = ((g.turn % each) + each) % each;
      const first = Math.floor(-g.turn / each);
      for (let k = -Math.ceil(span / each) - 1; k <= span / each + 1; k++) {
        const a = k * each + shift;
        const lit = Math.exp(-(((a - g.light) / 0.13) ** 2));
        const long = (((first + k) % 5) + 5) % 5 === 0;
        c.globalAlpha = 0.1 + lit * 0.62;
        const [sin, cos] = [Math.sin(a), Math.cos(a)];
        const [r0, r1] = [R - 3, R - (long ? 13 : 9)];
        c.beginPath();
        c.moveTo(sin * r0, R - cos * r0);
        c.lineTo(sin * r1, R - cos * r1);
        c.stroke();
      }
      // 테두리에 흐르는 빛
      for (let k = -30; k < 30; k++) {
        const a = (k / 30) * span;
        c.globalAlpha = 0.12 + 0.66 * Math.exp(-(((a - g.light) / 0.2) ** 2));
        c.beginPath();
        c.arc(0, R, R - 0.5, a - Math.PI / 2, a + span / 30 - Math.PI / 2 + 0.002);
        c.stroke();
      }
      c.globalAlpha = 1;
    };
    const tick = (now: number) => {
      g.frame = 0;
      const dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      const { reel: film, still: calm } = live.current;
      const follow = calm ? 1 : 1 - Math.exp(-dt * 8.5);
      const before = g.reel;
      if (!g.drag?.moved) {
        g.pos += (g.to - g.pos) * follow;
        g.reel += (g.reelTo - g.reel) * follow;
      }
      if (Math.abs(g.to - g.pos) < 0.0006) g.pos = g.to;
      if (Math.abs(g.reelTo - g.reel) < 0.0006) g.reel = g.reelTo;
      if (film) g.turn -= (g.reel - before) * (g.film / g.R);
      // 빛은 고른 이름 위에 머물다가, 손이 오면 손을 따라옵니다.
      const spot = film ? 0 : ((g.pos - LAST / 2) * g.gap) / g.R;
      const goal = g.lightTo ?? spot;
      if (point.current) point.current.style.transform = `rotate(${spot.toFixed(5)}rad)`;
      g.light += (goal - g.light) * (calm ? 1 : 1 - Math.exp(-dt * 7));
      slots.current.forEach((el, k) => {
        if (!el) return;
        const far = Math.min(1, Math.abs(k - g.pos));
        el.style.transform = stand(((k - LAST / 2) * g.gap) / g.R, g.R, 1.08 - far * 0.12);
        el.style.opacity = (1 - far * 0.52).toFixed(3);
      });
      const n = film?.list.length ?? 0;
      frames.current.forEach((el, k) => {
        if (!el) return;
        const d = n > 14 ? wrap(k - g.reel, n) : k - g.reel;
        const far = Math.abs(d);
        const big = Math.exp(-((far / 0.7) ** 2));
        // 가운데 사진이 커지는 만큼 양옆이 비켜 섭니다.
        const x = d * g.film + Math.sign(d) * Math.min(1, far) * 9;
        el.style.transform = stand(x / g.R, g.R - 20, 0.84 + big * 0.3, 6 - big * 6);
        el.style.opacity = clamp(1.05 - far * 0.13, 0, 1).toFixed(3);
      });
      if (film) setNear(Math.round(g.reel));
      draw();
      if (g.pos !== g.to || g.reel !== g.reelTo || Math.abs(goal - g.light) > 0.002) run.current();
    };
    run.current = () => {
      if (g.frame) return;
      last = performance.now();
      g.frame = requestAnimationFrame(tick);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(box.current!);
    measure();
    return () => { ro.disconnect(); cancelAnimationFrame(g.frame); g.frame = 0; clearTimeout(g.wait); clearTimeout(lower.current); run.current = () => {}; };
  }, []);

  // 밖에서 보기나 사진이 바뀌면 가까운 쪽으로 돌아가 맞춥니다.
  useEffect(() => {
    const g = spin.current;
    g.to = at;
    run.current();
  }, [at]);
  const place = reel?.at ?? -1;
  const total = reel?.list.length ?? 0;
  const wasOpen = useRef(false);
  useEffect(() => {
    const g = spin.current;
    if (place < 0) { wasOpen.current = false; run.current(); return; }
    const goal = total > 14 ? Math.round(g.reelTo) + wrap(place - Math.round(g.reelTo), total) : place;
    // 처음 꺼낼 때는 필름이 몇 칸 감기며 나타납니다.
    if (!wasOpen.current) { g.reelTo = place; g.reel = live.current.still ? place : place - 4; setNear(place); }
    else g.reelTo = goal;
    wasOpen.current = true;
    run.current();
  }, [place, total]);

  // 처음 온 사람에게만: 빛이 옆 이름으로 건너갔다가 돌아오며, 밀어서 옮길 수 있다는 것을 알려 줍니다.
  useEffect(() => {
    if (!begun || localStorage.getItem(USED)) return;
    const g = spin.current;
    const timers = [
      setTimeout(() => setNudge(true), 1900),
      ...[2400, 5400].flatMap((t) => [
        setTimeout(() => { if (!g.drag && !live.current.still && !live.current.reel) { g.to = live.current.at + (live.current.at < LAST ? 0.8 : -0.8); run.current(); } }, t),
        setTimeout(() => { if (!g.drag) { g.to = live.current.at; run.current(); } }, t + 760),
      ]),
      setTimeout(() => setNudge(false), 11000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [begun]);
  const learned = () => {
    if (!localStorage.getItem(USED)) localStorage.setItem(USED, '1');
    setNudge(false);
  };

  /** 링이 멈춘 자리의 보기나 사진을 고릅니다. */
  const settle = (delay = 0) => {
    const g = spin.current;
    clearTimeout(g.wait);
    g.wait = window.setTimeout(() => {
      const { reel: film, at: now } = live.current;
      if (film) {
        const n = film.list.length;
        const k = ((Math.round(g.reelTo) % n) + n) % n;
        if (k !== film.at) live.current.onPhoto(film.list[k]);
      } else {
        const k = clamp(Math.round(g.to), 0, LAST);
        if (k !== now) live.current.onView(VIEWS[k]);
      }
    }, delay);
  };
  const turnTo = (goal: number) => {
    const g = spin.current;
    const film = live.current.reel;
    if (film) g.reelTo = film.list.length > 14 ? goal : clamp(goal, 0, film.list.length - 1);
    else g.to = clamp(goal, 0, LAST);
    run.current();
  };

  const down = (e: React.PointerEvent) => {
    if (e.button || (e.target as Element).closest('[data-fixed]')) return;
    if (low) { raise(e.pointerType === 'mouse' ? 0 : 4200); spin.current.wheel = performance.now() + 420; return; }
    if (folded && e.pointerType !== 'mouse') raise(4200);
    const g = spin.current;
    g.drag = { x: e.clientX, from: reel ? g.reel : g.pos, moved: false, v: 0, last: e.clientX };
  };
  const move = (e: React.PointerEvent) => {
    const g = spin.current;
    const b = box.current!.getBoundingClientRect();
    g.lightTo = clamp((e.clientX - b.left - b.width / 2) / g.R, -0.6, 0.6);
    run.current();
    const d = g.drag;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 5) {
      d.moved = true;
      box.current!.dataset.turn = '';
      box.current!.setPointerCapture(e.pointerId);
      learned();
    }
    if (!d.moved) return;
    d.v = d.v * 0.6 + (e.clientX - d.last) * 0.4;
    d.last = e.clientX;
    const unit = reel ? g.film : g.gap;
    // 사진은 필름을 감듯 반대로, 이름은 빛이 손끝을 따라오게 합니다.
    let next = reel ? d.from - dx / unit : clamp(d.from + dx / unit, -0.25, LAST + 0.25);
    if (reel && reel.list.length <= 14) next = clamp(next, -0.35, reel.list.length - 0.65);
    const was = Math.round(reel ? g.reel : g.pos);
    if (reel) g.turn += (g.reel - next) * (unit / g.R);
    if (reel) g.reel = g.reelTo = next;
    else g.pos = g.to = next;
    // 한 칸을 지날 때 손끝에 짧게 걸리는 느낌
    if (Math.round(next) !== was) navigator.vibrate?.(6);
  };
  const up = () => {
    const g = spin.current;
    const d = g.drag;
    g.drag = null;
    delete box.current!.dataset.turn;
    if (!d?.moved) return;
    const unit = reel ? g.film : g.gap;
    const goal = reel ? g.reel - (d.v * 9) / unit : g.pos + (d.v * 4) / unit;
    turnTo(Math.round(goal));
    settle();
    // 끌고 난 자리에서 이름이 눌리지 않게 합니다.
    spin.current.wheel = performance.now() + 60;
  };
  const wheel = (e: React.WheelEvent) => {
    const g = spin.current;
    const now = performance.now();
    if (now < g.wheel) return;
    const v = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(v) < 6) return;
    g.wheel = now + (reel ? 90 : 340);
    learned();
    turnTo(Math.round(reel ? g.reelTo : g.to) + Math.sign(v));
    settle(reel ? 160 : 0);
  };
  const free = () => performance.now() > spin.current.wheel;
  const show = (k: number) => {
    if (!reel) return false;
    const d = reel.list.length > 14 ? wrap(k - near, reel.list.length) : k - near;
    return Math.abs(d) <= 9;
  };

  return (
    <div
      className={s.seat}
      data-photo={reel ? '' : undefined}
      data-low={low ? '' : undefined}
      data-scrolls=""
      onPointerEnter={(e) => e.pointerType === 'mouse' && raise()}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') { clearTimeout(lower.current); lower.current = window.setTimeout(() => setRaised(false), 420); } }}
    >
      <div className={s.nudge} data-on={nudge && !reel ? '' : undefined} aria-hidden="true"><i /><span>{hint}</span><i /></div>
      <span ref={point} className={s.point} aria-hidden="true"><i /></span>
      <div ref={box} className={s.dial} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { spin.current.lightTo = null; run.current(); }} onWheel={wheel}>
        <canvas ref={canvas} className={s.disc} aria-hidden="true" />
        <div className={s.views} aria-hidden="true">
          {VIEWS.map((v, k) => (
            <button
              key={k}
              ref={(el) => { slots.current[k] = el; }}
              type="button"
              tabIndex={-1}
              data-on={v === view || undefined}
              onClick={() => {
                if (!free()) return;
                learned();
                turnTo(k);
                settle();
              }}
            >
              <Mark view={v} />
              <span>{names[v]}</span>
            </button>
          ))}
        </div>
        <p className={s.slim} aria-hidden="true"><Mark view={view} /><span>{names[view]}</span></p>
        <p className={s.plain} key={view} aria-hidden="true">{plain[view]}</p>
        <div className={s.film} aria-hidden="true">
          {reel?.list.map((i, k) => show(k) && (
            <button key={i} ref={(el) => { frames.current[k] = el; }} type="button" tabIndex={-1} data-on={k === reel.at || undefined} onClick={() => { if (free()) onPhoto(i); }}>
              <img src={reel.thumbs[k]} alt="" draggable={false} />
            </button>
          ))}
        </div>
        <div className={s.foot} data-fixed="" inert={!reel}>
          <button type="button" className="sr-only" onClick={() => reel && onPhoto(reel.list[(reel.at - 1 + total) % total])}>이전 사진</button>
          <Flap text={reel ? `${two(reel.at + 1)}/${two(total)}` : '00/00'} />
          <button type="button" className="sr-only" onClick={() => reel && onPhoto(reel.list[(reel.at + 1) % total])}>다음 사진</button>
          <button type="button" className={s.close} onClick={onClose}>닫기 <i aria-hidden="true" /></button>
        </div>
      </div>
      <div className={s.keys} role="tablist" aria-label="사진 보는 방식" inert={!!reel}>
        {VIEWS.map((v, k) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={v === view}
            tabIndex={v === view ? 0 : -1}
            onClick={() => onView(v)}
            onKeyDown={(e) => {
              const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
              if (!by) return;
              e.preventDefault();
              const next = (k + by + VIEWS.length) % VIEWS.length;
              (e.currentTarget.parentElement!.children[next] as HTMLElement).focus();
              onView(VIEWS[next]);
            }}
          >
            {names[v]}, {plain[v]}
          </button>
        ))}
      </div>
    </div>
  );
}

export const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={back ? 'M20 12H4.5M10.5 5.5 4 12l6.5 6.5' : 'M4 12h15.5M13.5 5.5 20 12l-6.5 6.5'} />
  </svg>
);
