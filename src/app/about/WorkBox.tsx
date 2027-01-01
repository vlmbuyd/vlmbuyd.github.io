'use client';
/**
 * 그 밖에 만든 것을 상자에 꽂아 두고 한 장씩 앞으로 젖혀 가며 보는 자리. 레코드 가게에서 판을 넘겨 보는 손짓입니다.
 * - 프로젝트가 늘어도 상자 속으로만 깊어지고 구역의 높이는 그대로입니다. 맨 앞 한 장만 온전히 보이고, 뒤로는 로고만 빼꼼 나옵니다.
 * - 누르면 한 장, 끌면 손을 따라 여러 장, 뒤에 꽂힌 로고를 누르면 그 장까지 넘어갑니다. 마지막 장 다음은 첫 장입니다.
 * - 카드의 자리는 모두 pos(맨 앞에 온 차례, 소수) 하나에서 나옵니다. 움직이는 것이 없으면 그리기를 멈춥니다.
 */
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import Link from 'next/link';
import SketchFrame from '@/components/sketch/SketchFrame';
import { sideWheel } from '@/lib/sideWheel';
import { deal, nearest } from '@/lib/workBox';
import { track } from '@/scripts/analytics';
import { vars } from '@/lib/css';
import s from './work-box.module.css';

export type Work = { id: string; title: string; tagline: string; href: string; card: ReactNode };

const PULL = 190; // 한 장을 넘기는 데 끄는 거리(px)
const SLIP = 6; // 이보다 적게 움직이면 누른 것으로 봅니다(px)
const LEAN = 0.07; // 손을 올렸을 때 맨 앞 장이 미리 기우는 만큼
const INTRO = 3; // 처음 보일 때 촤르륵 넘어가는 장수

type Grab = { id: number; x: number; y: number; from: number; axis?: 'x' | 'y'; at: number; time: number; speed: number };

export default function WorkBox({ title, works }: { title: ReactNode; works: Work[] }) {
  const n = works.length;
  const box = useRef<HTMLDivElement>(null);
  const move = useRef({ pos: 0, goal: 0, lean: 0, leanTo: 0, pace: 9, raf: 0, last: 0 });
  const grab = useRef<Grab | null>(null);
  const [at, setAt] = useState(0);
  const [touched, setTouched] = useState(false);

  /** 지금 pos 대로 카드를 놓습니다. */
  const place = () => {
    const m = move.current;
    box.current?.querySelectorAll<HTMLElement>('[data-card-at]').forEach((el, i) => {
      const c = deal(i, m.pos + m.lean, n);
      el.style.transform = c.transform;
      el.style.opacity = String(c.opacity);
      el.style.zIndex = String(c.z);
      el.style.visibility = c.opacity ? 'visible' : 'hidden';
      el.style.setProperty('--dim', String(c.dim));
    });
    setAt(((Math.round(m.pos) % n) + n) % n);
  };
  const run = () => {
    const m = move.current;
    if (m.raf) return;
    m.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - m.last) / 1000);
      m.last = now;
      m.pos += (m.goal - m.pos) * (1 - Math.exp(-m.pace * dt));
      m.lean += (m.leanTo - m.lean) * (1 - Math.exp(-10 * dt));
      const still = Math.abs(m.goal - m.pos) < 0.002 && Math.abs(m.leanTo - m.lean) < 0.002;
      if (still) {
        m.pos = m.goal;
        m.lean = m.leanTo;
      }
      place();
      m.raf = still ? 0 : requestAnimationFrame(tick);
    };
    m.raf = requestAnimationFrame(tick);
  };
  const go = (goal: number, how: string) => {
    const m = move.current;
    if (goal !== Math.round(m.goal)) track('work_box', { how });
    m.goal = goal;
    m.pace = 9;
    setTouched(true);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      m.pos = goal;
      m.lean = m.leanTo = 0;
    }
    run();
  };
  const step = (by: number, how: string) => go(Math.round(move.current.goal) + by, how);

  // 처음 화면에 들어오면 뒤쪽에서부터 몇 장이 저절로 넘어와, 넘겨 보는 상자라는 것을 알립니다.
  useEffect(() => {
    const el = box.current;
    const m = move.current;
    if (!el || n < 2) return;
    const wheel = sideWheel();
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); // 옆으로 밀 때 브라우저가 이전 페이지로 가지 않게 합니다
      const by = wheel(e.deltaX, e.deltaY, e.timeStamp);
      if (by) step(by, 'wheel');
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    let io: IntersectionObserver | undefined;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && el.getBoundingClientRect().top > innerHeight) {
      m.pos = m.goal = -Math.min(INTRO, n - 1);
      place();
      io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          io?.disconnect();
          m.goal = 0;
          m.pace = 2.6;
          run();
        },
        { threshold: 0.6 },
      );
      io.observe(el);
    }
    return () => {
      el.removeEventListener('wheel', onWheel);
      io?.disconnect();
      cancelAnimationFrame(m.raf);
      m.raf = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  const down = (e: PointerEvent) => {
    if (n < 2 || e.button) return;
    grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: move.current.pos, at: 0, time: e.timeStamp, speed: 0 };
  };
  const drag = (e: PointerEvent) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.axis) {
      if (Math.hypot(dx, dy) < SLIP) return;
      g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      box.current?.setPointerCapture(e.pointerId);
      box.current?.setAttribute('data-held', '');
    }
    // 왼쪽으로 밀거나 몸 쪽으로 당기면 다음 장입니다.
    const pulled = (g.axis === 'x' ? -dx : dy) / PULL;
    const dt = Math.max(1, e.timeStamp - g.time);
    g.speed = g.speed * 0.6 + ((pulled - g.at) / dt) * 400;
    g.at = pulled;
    g.time = e.timeStamp;
    const m = move.current;
    m.goal = g.from + pulled;
    m.pace = 26;
    run();
  };
  const release = (e: PointerEvent, gone = false) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    grab.current = null;
    box.current?.removeAttribute('data-held');
    if (g.axis) {
      const throwBy = gone || e.timeStamp - g.time > 90 ? 0 : g.speed * 0.25;
      const start = Math.round(g.from);
      let to = Math.round(g.from + g.at + throwBy);
      if (to === start && Math.abs(g.at) > 0.18) to += Math.sign(g.at);
      go(to, 'drag');
      return;
    }
    if (gone) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-card-at]');
    const goal = Math.round(move.current.goal);
    const by = hit ? nearest(Number(hit.dataset.cardAt), goal, n) : 1;
    go(goal + (by || 1), by > 1 ? 'peek' : 'tap');
  };
  const lean = (on: boolean) => (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || n < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    move.current.leanTo = on ? LEAN : 0;
    run();
  };

  return (
    <div
      className={s.works}
      role="group"
      aria-label="그 밖에 만든 것 넘겨 보기"
      onKeyDown={(e) => {
        const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (by && n > 1) step(by, 'key');
      }}
    >
      <h3 data-reveal="">{title}</h3>

      <div
        ref={box}
        className={s.box}
        data-many={n > 1 ? '' : undefined}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={(e) => release(e, true)}
        onPointerEnter={lean(true)}
        onPointerLeave={lean(false)}
        onDragStart={(e) => e.preventDefault()}
      >
        <div className={s.back} aria-hidden="true">
          <SketchFrame seed="work-box:back" radius={10} fill />
        </div>
        {works.map((w, i) => {
          const c = deal(i, 0, n);
          return (
            <div
              key={w.id}
              className={s.card}
              data-card-at={i}
              data-screen-host=""
              aria-hidden={i !== at}
              style={{ ...vars({ '--slot': i % 5, '--dim': c.dim }), transform: c.transform, opacity: c.opacity, zIndex: c.z, visibility: c.opacity ? 'visible' : 'hidden' }}
            >
              {w.card}
            </div>
          );
        })}
        <div className={s.front} aria-hidden="true">
          <SketchFrame seed="work-box:front" radius={10} fill />
          <svg viewBox="0 0 96 22">
            <path d="M11 3.4C34 2.6 62 2.9 85 3.6C95 4 95 18.4 85 18.8C62 19.5 34 19.4 11 18.7C1 18 1 4 11 3.4Z" />
          </svg>
        </div>
      </div>

      <div className={s.label} data-reveal="">
        <div className={s.names}>
          {works.map((w, i) => (
            <div key={w.id} data-on={i === at ? '' : undefined}>
              <strong>{w.title}</strong>
              <p>{w.tagline}</p>
              <Link href={w.href} className="arrow-link" data-ph="about_project" data-ph-project={w.id} aria-label={`${w.title} 자세히 보기`}>
                자세히 보기 <span className="arrow">→</span>
              </Link>
            </div>
          ))}
        </div>
        {n > 1 && (
          <div className={s.pager}>
            <button type="button" onClick={() => step(-1, 'button')} aria-label="이전 프로젝트">
              <svg viewBox="0 0 24 14" aria-hidden="true">
                <path d="M22 7.4C17 6.6 11.5 7.6 3.5 6.9M8.8 2.6C6.6 4.6 4.8 6 2.8 7.1C5 8.4 6.8 9.8 8.4 11.6" />
              </svg>
            </button>
            <span aria-hidden="true">
              <b>{at + 1}</b> / {n}
            </span>
            <button type="button" onClick={() => step(1, 'button')} aria-label="다음 프로젝트">
              <svg viewBox="0 0 24 14" aria-hidden="true">
                <path d="M2 7.4C7 6.6 12.5 7.6 20.5 6.9M15.2 2.6C17.4 4.6 19.2 6 21.2 7.1C19 8.4 17.2 9.8 15.6 11.6" />
              </svg>
            </button>
          </div>
        )}
        <span className="sr-only" aria-live="polite">
          {touched ? `${n}개 가운데 ${at + 1}번째, ${works[at].title}` : ''}
        </span>
      </div>
    </div>
  );
}
