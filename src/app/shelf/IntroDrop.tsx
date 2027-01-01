'use client';
/**
 * 서평의 머리말을 꺼내 보는 끈. 창을 띄우지 않고, 머리 위의 연필 줄에서 두루마리 종이가 끈에 끌려 내려옵니다.
 * - 고리를 누르거나 직접 잡아끌면 끈이 고무줄처럼 늘어나고, 종이가 그 힘에 딸려 나와 살짝 지나쳤다가 제자리에 멈춥니다.
 *   한 번 더 당기거나 밀어 올리면 종이가 줄 위로 도로 감기고, 고리가 뒤따라 올라와 통통 튑니다.
 * - 종이(y)와 고리(ring)는 무게가 다른 용수철 두 개입니다. 둘 사이가 벌어진 만큼 끈이 늘어나 보입니다.
 *   움직임 도중에 다시 당겨도 지금 자리와 빠르기에서 그대로 이어집니다.
 * - 글로 안내하지 않습니다. 아직 당겨 보지 않았으면 고리가 이따금 톡톡 내려앉고, 그 아래에 화살표가 그려집니다.
 * - 종이에 가려질 아래 내용은 종이가 닿는 순간부터 함께 밀려 내려갑니다. 자리는 처음에 한 번만 잡고 그 뒤로는 transform 만 움직입니다.
 */
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import SketchFrame from '@/components/sketch/SketchFrame';
import Sitter from '@/components/Sitter';
import Nudge from './Nudge';
import s from './reading.module.css';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const TUG = 190; // 손으로 당기는 시간(ms)
const GAP = 34; // 고리 아래로 비워 두는 자리

const cordPath = (len: number, sway: number) =>
  `M20 0C${20 - sway * 0.5 - 1.2} ${len * 0.34} ${20 + sway + 1} ${len * 0.68} 20 ${len}`;

export default function IntroDrop({ children, push }: { children: ReactNode; push: () => (HTMLElement | null)[] }) {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const cord = useRef<HTMLButtonElement>(null);
  const line = useRef<SVGPathElement>(null);
  const hang = useRef<HTMLSpanElement>(null);
  const m = useRef({
    y: 0, vy: 0, ring: 0, vr: 0, open: false, frame: 0, last: 0, tug: 0, dragged: false,
    grab: null as null | { from: number; at: number; moved: boolean },
    pushed: [] as HTMLElement[], start: 0, room: 0, height: 0, length: 0, cord: 84,
  }).current;

  /** 종이가 다 내려왔을 때 아래 내용이 비켜 줄 자리를 한 번에 잡습니다. */
  const makeRoom = () => {
    if (m.pushed.length) return;
    m.height = sheet.current!.offsetHeight;
    m.length = cord.current!.offsetHeight;
    const els = push().filter((el): el is HTMLElement => !!el);
    if (!els.length) return;
    m.start = els[0].getBoundingClientRect().top - box.current!.getBoundingClientRect().top;
    m.room = Math.max(0, m.height + m.length + GAP - m.start);
    m.pushed = els;
    if (m.room) els[0].style.paddingTop = `${m.room}px`;
  };
  const clearRoom = () => {
    for (const el of m.pushed) el.style.paddingTop = el.style.transform = el.style.willChange = '';
    m.pushed = [];
  };

  const draw = (still = false) => {
    const stretch = m.ring - m.y;
    roll.current!.style.transform = `translate3d(0, ${m.y}px, 0)`;
    hang.current!.style.transform = `translate3d(0, ${stretch}px, 0)`;
    // 끈은 팽팽하면 곧고, 느슨하면 휩니다.
    line.current!.setAttribute('d', cordPath(Math.max(8, m.cord + stretch), still ? 0 : Math.max(0, -stretch) * 0.5));
    line.current!.style.strokeWidth = String(1.8 - Math.min(0.7, Math.max(0, stretch) / 110));
    // 고리가 아래 내용에 닿을 때부터 밀어 냅니다. 처음부터 겹쳐 있으면(좁은 화면) 내려온 만큼 고르게 밉니다.
    const touch = Math.max(0, m.start - m.length - GAP);
    const shift = m.room * Math.max(0, (m.y - touch) / (m.height - touch || 1));
    for (const el of m.pushed) {
      el.style.transform = still && Math.abs(shift - m.room) < 1 ? '' : `translate3d(0, ${shift - m.room}px, 0)`;
      el.style.willChange = still ? '' : 'transform';
    }
  };

  const tick = (now: number) => {
    const time = Math.min(0.034, (now - m.last) / 1000 || 0.016);
    m.last = now;
    const tugging = now < m.tug;
    const goal = m.open ? m.height : 0;
    for (let left = time; left > 0; left -= 0.004) {
      const dt = Math.min(0.004, left);
      if (m.grab?.moved) {
        // 잡고 있는 동안 종이는 고리를 조금 늦게 따라옵니다.
        const to = Math.max(0, Math.min(m.height + 26, m.ring));
        m.vy += ((to - m.y) * 210 - m.vy * 26) * dt;
      } else {
        // 당기는 동안에는 끈이 먼저 늘어나고, 종이는 힘을 받아 막 움직이려 합니다.
        const to = tugging ? (m.open ? 0 : m.height) + 9 : goal;
        const [k, c] = tugging ? [120, 20] : m.open ? [44, 10.4] : [40, 12.7];
        const pull = (to - m.y) * k - m.vy * c;
        m.vy += pull * dt;
        // 고리는 끈 끝에 매달린 채, 종이가 갑자기 움직이거나 멈추는 만큼 뒤처졌다가 통통 튑니다.
        const slack = m.ring - m.y;
        m.vr += (((tugging ? 58 : 0) - slack) * 250 - m.vr * 11 - pull * 0.13) * dt;
        const next = slack + m.vr * dt;
        m.y = Math.max(0, m.y + m.vy * dt);
        m.ring = m.y + Math.max(24 - m.cord, next);
        if (m.y === 0 && m.vy < 0) {
          m.vr += m.vy * 0.5;
          m.vy = 0;
        }
        continue;
      }
      m.y = Math.max(0, m.y + m.vy * dt);
    }
    const resting = !m.grab?.moved && !tugging && Math.abs(goal - m.y) < 0.3 && Math.abs(m.ring - m.y) < 0.3 && Math.abs(m.vy) + Math.abs(m.vr) < 4;
    if (!resting) {
      draw();
      m.frame = requestAnimationFrame(tick);
      return;
    }
    m.frame = 0;
    m.y = m.ring = goal;
    m.vy = m.vr = 0;
    draw(true);
    if (!m.open) clearRoom();
  };
  const run = () => {
    if (m.frame) return;
    m.last = performance.now();
    m.frame = requestAnimationFrame(tick);
  };

  const toggle = (to: boolean, tugged = false) => {
    makeRoom();
    m.open = to;
    setOpen(to);
    setUsed(true);
    if (calm()) {
      m.y = m.ring = to ? m.height : 0;
      draw(true);
      if (!to) clearRoom();
      return;
    }
    if (!tugged) m.tug = performance.now() + TUG;
    run();
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button || calm()) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    m.dragged = false;
    m.grab = { from: e.clientY, at: m.ring, moved: false };
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const g = m.grab;
    if (!g) return;
    const by = e.clientY - g.from;
    if (!g.moved && Math.abs(by) < 6) return;
    if (!g.moved) makeRoom();
    g.moved = true;
    // 끝까지 내려온 뒤에는 고무줄처럼 조금만 더 늘어납니다.
    const to = g.at + by;
    m.ring = to > m.height ? m.height + 70 * (1 - Math.exp((m.height - to) / 110)) : Math.max(-14, to);
    run();
  };
  const release = () => {
    const g = m.grab;
    m.grab = null;
    if (!g?.moved) return;
    m.dragged = true;
    m.vr = 0; // 고리의 빠르기(vr)는 종이에 견준 값입니다.
    const by = m.ring - g.at;
    // 닫힌 끈은 당기면 열리고, 열린 끈은 한 번 더 당기거나 밀어 올리면 감깁니다.
    toggle(m.open ? !(by > 12 || by < -40) : by > 40, true);
  };

  useLayoutEffect(() => {
    m.cord = parseFloat(getComputedStyle(cord.current!).getPropertyValue('--cord'));
    draw(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 톡, 톡. 끈 끝을 누가 살짝 당겼다 놓은 것처럼 두 번 흔듭니다.
  useEffect(() => {
    if (used || calm()) return;
    const tap = () => {
      if (m.grab || m.open || document.hidden || !cord.current?.offsetParent) return;
      m.vr += 250;
      run();
    };
    const waits: number[] = [];
    const twice = () => {
      tap();
      waits.push(window.setTimeout(tap, 420));
    };
    waits.push(window.setTimeout(twice, 1400));
    const every = setInterval(twice, 6000);
    return () => {
      clearInterval(every);
      waits.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [used]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && toggle(false);
    // 화면 폭이 바뀌면 종이 높이와 비켜 줄 자리를 다시 잽니다.
    const fit = new ResizeObserver(() => {
      if (m.frame || !m.open || sheet.current!.offsetHeight === m.height) return;
      clearRoom();
      makeRoom();
      m.y = m.ring = m.height;
      draw(true);
    });
    fit.observe(sheet.current!);
    window.addEventListener('keydown', esc);
    return () => {
      fit.disconnect();
      window.removeEventListener('keydown', esc);
    };
  });
  useEffect(
    () => () => {
      cancelAnimationFrame(m.frame);
      m.frame = 0;
      clearRoom();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <div className={s.blind} ref={box}>
      <div className={s.roll} ref={roll}>
        <div className={s.sheet} ref={sheet} id="shelf-intro" role="region" aria-label="서평 소개" inert={!open}>
          <SketchFrame seed="intro:roll" radius={5} fill className={s.sheetFrame} />
          <div className={s.sheetBody}>{children}</div>
          <span className={s.reader}>
            <Sitter doing="read" />
          </span>
          <svg className={s.slat} viewBox="0 0 600 14" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 3Q150 1.6 300 3T597 2.6Q600 7 597 11Q450 12.4 300 11T3 11.4Q0 7 3 3Z" />
          </svg>
        </div>
        <button
          type="button"
          ref={cord}
          className={s.cord}
          aria-label={open ? '머리말 접기' : '머리말 당겨 보기'}
          aria-expanded={open}
          aria-controls="shelf-intro"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={release}
          onClick={() => {
            // 잡아끈 뒤에 따라오는 click 은 이미 처리했습니다.
            if (!m.dragged) toggle(!m.open);
            m.dragged = false;
          }}
          data-ph="shelf_intro"
        >
          <span className={s.swing}>
            <svg className={s.string} aria-hidden="true">
              <path ref={line} />
            </svg>
            <span className={s.hang} ref={hang}>
              <svg viewBox="0 0 40 28" aria-hidden="true">
                <path className={s.ring} d="M20 3Q31 4 31 15Q30.6 26 20 26Q9 25.6 9 14.6Q9.6 3.6 20.6 3.2Z" />
                <path d="M16.4 1Q20 -1.6 23.8 1.2" />
              </svg>
              {!used && <Nudge to="down" className={s.down} />}
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
