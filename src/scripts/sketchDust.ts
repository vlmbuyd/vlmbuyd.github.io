/**
 * 연필 가루 스케치북의 움직임. SketchDust 컴포넌트가 화면에 붙을 때 bootDust 를 부르고, 떠날 때 돌려받은 함수로 정리합니다.
 */
import { track } from '@/scripts/analytics';

type Stroke = { d: string; fill?: 'paper' | 'tint' | 'ink'; w?: number; dash?: boolean };
type Scene = { strokes: Stroke[]; tint: string };
type Target = { x: number; y: number; a: number; tint: boolean; len: number };
type P = {
  x: number; y: number; vx: number; vy: number; a: number;
  tx: number; ty: number; ta: number; tint: boolean; len: number;
  jx: number; jy: number; free: boolean; alpha: number;
};

const NS = 'http://www.w3.org/2000/svg';
let cleanup: (() => void) | undefined;

/** 200 x 200 낙서 좌표에서 획이 놓일 자리를 뽑습니다. */
function sample(strokes: Stroke[], svg: SVGSVGElement): Target[] {
  const out: Target[] = [];
  for (const s of strokes) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', s.d);
    svg.appendChild(path);
    const total = path.getTotalLength();
    const w = s.w ?? 1;
    const step = 2.6 / Math.max(0.6, w);
    for (let t = 0; t < total; t += step) {
      if (s.dash && Math.floor(t / 7) % 2 === 1) continue;
      const p = path.getPointAtLength(t);
      const q = path.getPointAtLength(Math.min(total, t + 1));
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      out.push({ x: p.x + (Math.random() - 0.5) * 1.6, y: p.y + (Math.random() - 0.5) * 1.6, a, tint: false, len: 3 + Math.random() * 2.5 });
    }
    // 색연필 빗금: 칠한 면 안쪽을 45도 줄무늬로 채웁니다.
    if ((s.fill === 'tint' || s.fill === 'ink') && 'isPointInFill' in path) {
      const box = path.getBBox();
      const gap = s.fill === 'ink' ? 3.2 : 6.5;
      const pt = svg.createSVGPoint();
      for (let c = box.x - box.height; c < box.x + box.width; c += gap) {
        for (let k = 0; k < box.height; k += 3.4) {
          pt.x = c + k + (Math.random() - 0.5) * 1.2;
          pt.y = box.y + box.height - k;
          if (path.isPointInFill(pt)) {
            out.push({ x: pt.x, y: pt.y, a: -Math.PI / 4, tint: s.fill === 'tint', len: 3.4 + Math.random() * 2 });
          }
        }
      }
    }
    svg.removeChild(path);
  }
  return out;
}

export function bootDust(): () => void {
  cleanup?.();
  const canvas = document.querySelector<HTMLCanvasElement>('[data-dust]');
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const scenes: Scene[] = JSON.parse(canvas.dataset.scenes ?? '[]');
  const root = canvas.closest('.dustbook') as HTMLElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  document.body.appendChild(svg);
  const targets = scenes.map((s) => sample(s.strokes, svg));
  svg.remove();

  const N = Math.min(1500, Math.max(...targets.map((t) => t.length)));
  let W = 0, H = 0, S = 1, OX = 0, OY = 0;
  let scene = 0;
  let ink = '#cfc8b8';
  let tint = scenes[0].tint;
  const ps: P[] = [];

  const readInk = () => {
    ink = getComputedStyle(document.documentElement).getPropertyValue('--graphite').trim() || ink;
  };
  readInk();

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min(W, H) / 200 * 0.86;
    OX = (W - 200 * S) / 2;
    OY = (H - 200 * S) / 2 - H * 0.03;
    assign(scene, false);
  };

  /** 연필 가루가 쌓이는 바닥 자리 */
  const pile = (i: number) => {
    const u = (i * 0.6180339) % 1;
    const x = W * (0.12 + u * 0.76);
    const hump = Math.sin(u * Math.PI) * 10;
    return { x, y: H - 10 - Math.random() * hump };
  };

  function assign(n: number, scatter: boolean) {
    const t = targets[n];
    tint = scenes[n].tint;
    for (let i = 0; i < N; i++) {
      let p = ps[i];
      if (!p) {
        const start = pile(i);
        p = ps[i] = { x: start.x, y: start.y, vx: 0, vy: 0, a: Math.random() * Math.PI, tx: 0, ty: 0, ta: 0, tint: false, len: 3, jx: 0, jy: 0, free: false, alpha: 1 };
      }
      const g = t[i];
      if (g) {
        p.tx = OX + g.x * S; p.ty = OY + g.y * S; p.ta = g.a; p.tint = g.tint; p.len = g.len * Math.max(0.8, S * 0.9); p.free = false;
      } else {
        const r = pile(i);
        p.tx = r.x; p.ty = r.y; p.ta = Math.random() * Math.PI; p.tint = false; p.len = 2.5; p.free = true;
      }
      if (scatter) {
        const ang = Math.random() * Math.PI * 2;
        const f = 4 + Math.random() * 9;
        p.vx += Math.cos(ang) * f; p.vy += Math.sin(ang) * f - 3;
      }
      if (reduce) { p.x = p.tx; p.y = p.ty; p.a = p.ta; }
    }
  }

  // 커서 = 지우개
  const pointer = { x: -999, y: -999, vx: 0, vy: 0, down: false, active: false };
  let erased = 0;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (pointer.active) { pointer.vx = x - pointer.x; pointer.vy = y - pointer.y; }
    pointer.x = x; pointer.y = y; pointer.active = true;
    lastInput = performance.now();
  };
  const onLeave = () => { pointer.active = false; pointer.x = pointer.y = -999; };

  let lastInput = performance.now();
  let tracked = false;
  const go = (n: number, how: string) => {
    scene = (n + scenes.length) % scenes.length;
    assign(scene, !reduce);
    updateLabel();
    lastInput = performance.now();
    if (reduce) draw();
    track('sketch_interact', { action: how, scene });
  };
  const onClick = () => go(scene + 1, 'next');

  const countEl = root.querySelector<HTMLElement>('[data-dust-count]');
  const titleEl = root.querySelector<HTMLElement>('[data-dust-title]');
  const labelEl = root.querySelector<HTMLElement>('[data-dust-label]');
  const linkEl = root.querySelector<HTMLAnchorElement>('[data-dust-link]');
  const dots = [...root.querySelectorAll<HTMLButtonElement>('[data-dust-dot]')];
  const info: { title: string; label: string; href: string }[] = JSON.parse(root.dataset.meta ?? '[]');
  function updateLabel() {
    const m = info[scene];
    if (countEl) countEl.textContent = `${String(scene + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
    if (m) {
      if (titleEl) titleEl.textContent = m.title;
      if (labelEl) labelEl.textContent = m.label;
      if (linkEl) { linkEl.href = m.href; linkEl.dataset.phScene = String(scene); }
    }
    dots.forEach((d, i) => d.classList.toggle('is-on', i === scene));
  }
  dots.forEach((d, i) => d.addEventListener('click', () => go(i, 'dot')));

  // 7fps로 끓는 선: 목표 자리를 아주 조금씩 흔듭니다.
  let lastBoil = 0;
  function boil(now: number) {
    if (now - lastBoil < 140) return;
    lastBoil = now;
    for (const p of ps) { p.jx = (Math.random() - 0.5) * 0.9; p.jy = (Math.random() - 0.5) * 0.9; }
  }

  function step(now: number) {
    boil(now);
    const R = 54;
    const speed = Math.min(30, Math.hypot(pointer.vx, pointer.vy));
    for (const p of ps) {
      const dx = p.x - pointer.x, dy = p.y - pointer.y;
      const d2 = dx * dx + dy * dy;
      if (pointer.active && d2 < R * R) {
        const d = Math.sqrt(d2) || 1;
        const f = (1 - d / R) * (1.4 + speed * 0.12);
        p.vx += (dx / d) * f + pointer.vx * 0.04;
        p.vy += (dy / d) * f + pointer.vy * 0.04;
        if (!p.free) erased++;
      }
      const k = p.free ? 0.03 : 0.055;
      p.vx = (p.vx + (p.tx + p.jx - p.x) * k) * 0.84;
      p.vy = (p.vy + (p.ty + p.jy - p.y) * k + (p.free ? 0.05 : 0)) * 0.84;
      p.x += p.vx; p.y += p.vy;
      const v = Math.hypot(p.vx, p.vy);
      const ta = v > 1.2 ? Math.atan2(p.vy, p.vx) : p.ta;
      let da = ta - p.a;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      p.a += da * 0.18;
    }
    pointer.vx *= 0.6; pointer.vy *= 0.6;
    if (!tracked && erased > 600) { tracked = true; track('sketch_interact', { action: 'erase', scene }); }
    // 가만히 두면 다음 낙서로 넘어갑니다.
    if (now - lastInput > 9000) go(scene + 1, 'auto');
  }

  function draw() {
    ctx!.clearRect(0, 0, W, H);
    ctx!.lineCap = 'round';
    for (const group of [false, true]) {
      ctx!.beginPath();
      for (const p of ps) {
        if (p.tint !== group) continue;
        const v = Math.hypot(p.vx, p.vy);
        const l = p.len + Math.min(10, v * 1.4);
        const cx = Math.cos(p.a) * l * 0.5, cy = Math.sin(p.a) * l * 0.5;
        ctx!.moveTo(p.x - cx, p.y - cy);
        ctx!.lineTo(p.x + cx, p.y + cy);
      }
      ctx!.strokeStyle = group ? tint : ink;
      ctx!.globalAlpha = group ? 0.9 : 0.82;
      ctx!.lineWidth = group ? 1.5 : 1.25;
      ctx!.stroke();
    }
    ctx!.globalAlpha = 1;
  }

  let raf = 0;
  let visible = false;
  const loop = (now: number) => {
    step(now);
    draw();
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  };
  const start = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { lastInput = performance.now(); start(); }
  }, { threshold: 0.15 });
  io.observe(canvas);

  const ro = new ResizeObserver(() => { resize(); if (reduce) draw(); });
  ro.observe(canvas);
  const mo = new MutationObserver(() => { readInk(); if (reduce) draw(); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const onVis = () => { if (!document.hidden && visible) start(); };
  document.addEventListener('visibilitychange', onVis);

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);

  resize();
  if (reduce) draw();

  cleanup = () => {
    cancelAnimationFrame(raf);
    io.disconnect(); ro.disconnect(); mo.disconnect();
    document.removeEventListener('visibilitychange', onVis);
  };
  return () => cleanup?.();
}
