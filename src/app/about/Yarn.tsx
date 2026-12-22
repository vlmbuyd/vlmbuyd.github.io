'use client';
/**
 * 웹툰에서 이어진 실. '저는 이런 사람입니다'의 글과 그림 사이를 누비며 내려가 고양이의 실뭉치에서 끝납니다.
 * 글과 그림이 놓인 자리를 재서 그 사이 골로만 지나가므로, 글이나 그림이 바뀌어도 가리지 않습니다. 좁은 화면에는 골이 없어 뭉치만 둡니다.
 * 실은 읽는 자리를 따라 풀립니다. 움직임 줄이기 설정이면 처음부터 다 풀려 있습니다.
 */
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import s from './toon.module.css';

type P = [number, number];
const ease = (v: number) => ((t) => t * t * (3 - 2 * t))(Math.min(1, Math.max(0, v)));
type Piece = { d: string; top: number; bottom: number };

/** 점들을 부드럽게 잇습니다. */
const curve = (p: P[]) =>
  p.slice(1).reduce((d, b, i) => {
    const [a, z, y] = [p[i], p[i - 1] ?? p[i], p[i + 2] ?? b];
    const n = (v: number) => v.toFixed(1);
    return `${d}C${n(a[0] + (b[0] - z[0]) / 6)} ${n(a[1] + (b[1] - z[1]) / 6)} ${n(b[0] - (y[0] - a[0]) / 6)} ${n(b[1] - (y[1] - a[1]) / 6)} ${n(b[0])} ${n(b[1])}`;
  }, `M${p[0].map((v) => v.toFixed(1)).join(' ')}`);

/** 구역 안에서 실이 지나갈 길. 글과 그림 사이의 골을 따라 내려가고, 다음 이야기로 넘어가는 자리에서 한 번 고리를 집니다. */
function route(root: HTMLElement): Piece[] {
  const o = root.getBoundingClientRect();
  // 떠오르는 연출(data-reveal)로 밀려 있는 동안에도 제자리를 재도록 offset 으로 셉니다.
  const end = root.querySelector<HTMLElement>('[data-panel="yarn"]')!;
  let [ex, ey] = [end.offsetWidth / 2, 2];
  for (let el: HTMLElement | null = end; el && el !== root; el = el.offsetParent as HTMLElement | null) [ex, ey] = [ex + el.offsetLeft, ey + el.offsetTop];
  const rows = [...root.querySelectorAll<HTMLElement>('[data-yarn]')].map((el) => {
    const [a, b] = [...el.children].map((c) => c.getBoundingClientRect()).sort((p, q) => p.left - q.left);
    const y = el.getBoundingClientRect();
    return { x: (a.right + b.left) / 2 - o.left, top: y.top - o.top, bottom: y.bottom - o.top };
  });
  const last: P = [ex, ey];
  const pieces: P[][] = [[[o.width / 2, -52], [o.width / 2 + 2, 30]]];
  rows.forEach((r, i) => {
    const [prev] = pieces.slice(-1);
    if (i) {
      // 넘어가는 자리에서는 옆 골로 휘어 가며 고리를 한 바퀴 집니다.
      const [fx, fy] = prev[prev.length - 1];
      const side = r.x > fx ? -1 : 1;
      const R = 25;
      for (let k = 1; k < 36; k++) {
        const q = k / 36;
        const on = Math.min(1, Math.max(0, (q - 0.28) / 0.44)); // 고리를 도는 동안에는 거의 제자리입니다
        const go = q < 0.28 ? q * 1.5 : q < 0.72 ? 0.42 + on * 0.16 : 1 - (1 - q) * 1.5;
        prev.push([fx + (r.x - fx) * ease(go) + side * R * (1 - Math.cos(on * Math.PI * 2)), fy + (r.top + 30 - fy) * go + R * Math.sin(on * Math.PI * 2)]);
      }
    }
    const tall = r.bottom - r.top;
    const cut: P = [r.x, r.top + 30];
    prev.push(cut);
    pieces.push([cut, [r.x + 9, r.top + tall * 0.34], [r.x - 9, r.top + tall * 0.68], [r.x, r.bottom - 34]]);
  });
  const [tail] = pieces.slice(-1);
  const [tx, ty] = tail[tail.length - 1];
  for (let k = 1; k < 8; k++) tail.push([tx + (last[0] - tx) * ease(k / 8), ty + ((last[1] - ty) * k) / 8]);
  tail.push(last);
  return pieces.filter((p) => p.length > 1).map((p) => ({ d: curve(p), top: Math.min(...p.map((q) => q[1])), bottom: Math.max(...p.map((q) => q[1])) }));
}

export function Yarn() {
  const svg = useRef<SVGSVGElement>(null);
  const [{ w, h, pieces }, set] = useState<{ w: number; h: number; pieces: Piece[] }>({ w: 1, h: 1, pieces: [] });

  useEffect(() => {
    const root = svg.current!.parentElement!;
    const measure = () => set({ w: root.clientWidth, h: root.clientHeight, pieces: root.clientWidth > 780 ? route(root) : [] });
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = svg.current!;
    if (!pieces.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const groups = [...el.querySelectorAll<SVGElement>('mask path')];
    const now = pieces.map(() => 0);
    groups.forEach((g) => g.style.setProperty('--p', '0'));
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((t - last) / 1000 || 0, 0.08);
      last = t;
      const at = innerHeight * 0.7 - el.getBoundingClientRect().top;
      pieces.forEach((p, i) => {
        const goal = Math.min(1, Math.max(0, (at - p.top) / (p.bottom - p.top)));
        const next = Math.abs(goal - now[i]) < 0.001 ? goal : now[i] + (goal - now[i]) * (1 - Math.exp(-dt * 7));
        if (next !== now[i]) groups[i].style.setProperty('--p', (now[i] = next).toFixed(4));
      });
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [pieces]);

  return (
    <svg ref={svg} className={clsx(s.thread, s.along)} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {pieces.map(({ d, top, bottom }, i) => (
        <g key={i}>
          <mask id={`yarn-${i}`} maskUnits="userSpaceOnUse" x="0" y={top - 60} width={w} height={bottom - top + 120}>
            <path d={d} pathLength={1} className={s.pull} />
          </mask>
          <g mask={`url(#yarn-${i})`}>
            <path d={d} className={s.yarnInk} />
            <path d={d} className={s.yarn} />
            <path d={d} className={s.twist} />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** 실의 끝에서 고양이가 가지고 노는 뭉치 */
export function YarnBall() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let stop = () => {};
    let gone = false;
    Promise.all([import('./toon/engine'), import('./toon/panels')])
      .then(([{ mount }, { PANELS }]) => {
        if (!gone && root.current) stop = mount(root.current, PANELS);
      })
      .catch(() => {});
    return () => {
      gone = true;
      stop();
    };
  }, []);
  return (
    <div ref={root} className={clsx(s.toy, s.reel)}>
      <div className={s.box} data-panel="yarn">
        <img src="/about/toon/still-yarn.webp" data-img="done" alt="실뭉치를 앞발로 툭툭 치며 노는 검은 고양이" loading="lazy" decoding="async" />
        <canvas role="img" aria-label="실뭉치를 앞발로 툭툭 치며 노는 검은 고양이" />
        <button type="button" aria-label="실뭉치를 톡 건드리기" />
      </div>
    </div>
  );
}
