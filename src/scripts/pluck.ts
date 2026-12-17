import { track } from './analytics';
/**
 * 튕기는 공책 줄.
 *
 * 줄을 작은 구슬 여러 개가 이어진 끈으로 보고 파동 방정식으로 움직입니다.
 * - 마우스가 줄을 가로지르면 그 자리를 붙잡아 끌고 가고, 놓으면 물결이 양 끝으로 퍼졌다가 되돌아옵니다.
 * - 줄을 클릭하면 세게 튕기고, play 톤에서는 튕긴 자리에서 연필 가루가 튀어 오릅니다.
 * - 흔들리는 동안 줄은 포인트 색으로 물들고 조금 굵어집니다.
 *
 * 사용법: <svg data-pluck data-tone="play|quiet"> 안에 <path> 하나.
 * 줄이 글자를 가리지 않도록 pointer-events 없이 창 전체의 커서 위치로 계산합니다.
 */

const N = 44;
// 매초 같은 횟수로 파동을 계산해 60Hz와 120Hz에서 같은 박자로 튕깁니다.
const STEP_MS = 1000 / 480;
const SPARK_COLORS = ['#8FA6EC', '#DDB877', '#D9A0A4', '#A2BC9C', '#B7A8DB'];

type StringState = {
  el: SVGSVGElement;
  path: SVGPathElement;
  width: number;
  height: number;
  tone: 'quiet' | 'play';
  reach: number;
  grab: number;
  damping: number;
  u: Float32Array;
  v: Float32Array;
  held: number;
  lastStep: number;
  lastSide: number;
  running: boolean;
  energy: number;
};

const strings = new Set<StringState>();
let raf = 0;
let bound = false;

let motion: MediaQueryList;

let plucks = 0;
let lastSent = 0;
/** 줄을 튕긴 횟수를 모아 몇 초에 한 번만 보냅니다. */
function notePluck() {
  plucks++;
  const now = performance.now();
  if (now - lastSent < 4000) return;
  lastSent = now;
  track('pluck', { count: plucks, page: location.pathname });
  plucks = 0;
}

function draw(s: StringState) {
  const mid = s.height / 2;
  const step = s.width / (N - 1);
  let d = `M0 ${mid}`;
  for (let i = 1; i < N - 1; i++) {
    const x = i * step;
    const y = mid + s.u[i];
    const nx = (i + 0.5) * step;
    const ny = mid + (s.u[i] + s.u[i + 1]) / 2;
    d += ` Q${x.toFixed(1)} ${y.toFixed(2)} ${nx.toFixed(1)} ${ny.toFixed(2)}`;
  }
  d += ` L${s.width} ${mid}`;
  s.path.setAttribute('d', d);
  const e = Math.min(1, s.energy / (s.reach * 0.8));
  s.el.style.setProperty('--e', e.toFixed(3));
}

function measure(s: StringState) {
  const { width, height } = s.el.getBoundingClientRect();
  if (!width || !height) return;
  s.width = width;
  s.height = height;
  s.el.setAttribute('viewBox', `0 0 ${s.width} ${s.height}`);
  draw(s);
}

function step(s: StringState, now: number) {
  const { u, v } = s;
  // 탭이 한동안 백그라운드에 있으면 지난 프레임을 모두 재생하지 않습니다.
  s.lastStep = Math.max(now - 64, s.lastStep);
  while (s.lastStep + STEP_MS <= now) {
    for (let i = 1; i < N - 1; i++) {
      const a = 0.42 * (u[i - 1] + u[i + 1] - 2 * u[i]);
      v[i] = (v[i] + a) * (1 - s.damping);
    }
    for (let i = 1; i < N - 1; i++) u[i] += v[i];
    s.lastStep += STEP_MS;
  }
  let max = 0;
  for (let i = 1; i < N - 1; i++) {
    const m = Math.abs(u[i]) + Math.abs(v[i]) * 2;
    if (m > max) max = m;
  }
  s.energy = max;
}

function flatten(s: StringState) {
  s.u.fill(0);
  s.v.fill(0);
  s.energy = 0;
  s.held = -1;
  s.running = false;
}

function tick(now: number) {
  raf = 0;
  let alive = false;
  for (const s of strings) {
    if (!s.running) continue;
    step(s, now);
    if (s.energy < 0.09) flatten(s);
    draw(s);
    if (s.running) alive = true;
  }
  if (alive) raf = requestAnimationFrame(tick);
}

/** 튕긴 자리에서 연필 가루를 흩뿌립니다. 움직임은 브라우저 애니메이션에 맡겨 가볍게 처리합니다. */
function sparks(s: StringState, x: number, power: number) {
  if (s.tone !== 'play') return;
  const count = Math.min(9, 3 + Math.round(power / 3));
  const mid = s.height / 2;
  for (let i = 0; i < count; i++) {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    const r = 1.2 + Math.random() * 2;
    c.setAttribute('cx', x.toFixed(1));
    c.setAttribute('cy', String(mid));
    c.setAttribute('r', r.toFixed(1));
    c.setAttribute('fill', SPARK_COLORS[i % SPARK_COLORS.length]);
    c.classList.add('spark');
    s.el.appendChild(c);
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
    const dist = 18 + Math.random() * (16 + power * 2.2);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist * (Math.random() > 0.3 ? 1 : -0.6);
    c.animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.9)`, opacity: 0.9, offset: 0.55 },
        { transform: `translate(${dx * 1.15}px, ${dy + 14}px) scale(0.2)`, opacity: 0 },
      ],
      { duration: 620 + Math.random() * 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    ).onfinish = () => c.remove();
  }
}

function indexAt(s: StringState, x: number) {
  const t = x / s.width;
  return Math.max(1, Math.min(N - 2, Math.round(t * (N - 1))));
}

/** 잡은 곳에서 양 끝까지 줄 전체를 당겨 놓아야 빠르게 스쳐도 진동이 남습니다. */
function bend(s: StringState, index: number, dy: number) {
  s.held = index;
  s.running = false;
  s.energy = Math.abs(dy);
  s.v.fill(0);
  for (let i = 1; i < N - 1; i++) {
    const t = i < index ? i / index : (N - 1 - i) / (N - 1 - index);
    s.u[i] = dy * t * (2 - t);
  }
  draw(s);
}

function release(s: StringState) {
  if (s.held < 0) return;
  if (s.energy > 3) sparks(s, s.width * s.held / (N - 1), s.energy);
  s.held = -1;
  s.running = true;
  s.lastStep = performance.now();
  if (!raf) raf = requestAnimationFrame(tick);
}

function onMove(e: PointerEvent) {
  if (motion.matches || e.pointerType === 'touch') return;
  for (const s of strings) {
    const r = s.el.getBoundingClientRect();
    const dy = e.clientY - (r.top + r.height / 2);
    if (!r.width || e.clientX < r.left || e.clientX > r.right) {
      release(s);
      s.lastSide = 0;
      continue;
    }
    const side = Math.sign(dy) || s.lastSide;
    const crossed = side !== s.lastSide && s.lastSide !== 0;
    if (s.held > 0 || crossed) {
      if (s.held < 0) notePluck();
      bend(s, indexAt(s, e.clientX - r.left), s.reach * Math.tanh(1.6 * dy / s.grab));
      if (Math.abs(dy) >= s.grab) release(s);
    }
    s.lastSide = side;
  }
}

function onDown(e: PointerEvent) {
  if (motion.matches || e.button !== 0) return;
  for (const s of strings) {
    const r = s.el.getBoundingClientRect();
    const dy = e.clientY - (r.top + r.height / 2);
    if (!r.width || e.clientX < r.left || e.clientX > r.right || Math.abs(dy) > 16) continue;
    bend(s, indexAt(s, e.clientX - r.left), s.reach * (dy < 0 ? -1 : 1));
    release(s);
    notePluck();
  }
}

function releaseAll() {
  for (const s of strings) {
    s.lastSide = 0;
    release(s);
  }
}

function stopMotion() {
  if (!motion.matches) return;
  cancelAnimationFrame(raf);
  raf = 0;
  for (const s of strings) {
    s.lastSide = 0;
    flatten(s);
    draw(s);
    s.el.querySelectorAll('.spark').forEach((dot) => dot.remove());
  }
}

export function initPluck(root: ParentNode = document) {
  if (!bound) {
    motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change', stopMotion);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', releaseAll, { passive: true });
    window.addEventListener('pointercancel', releaseAll);
    document.addEventListener('pointerleave', releaseAll);
    window.addEventListener('scroll', releaseAll, { passive: true });
    window.addEventListener('blur', releaseAll);
    bound = true;
  }
  for (const s of strings) if (!s.el.isConnected) strings.delete(s);

  root.querySelectorAll<SVGSVGElement>('svg[data-pluck]').forEach((el) => {
    if (el.dataset.pluckReady) return;
    el.dataset.pluckReady = '1';
    const path = el.querySelector('path');
    if (!path) return;
    const tone = el.dataset.tone === 'quiet' ? 'quiet' : 'play';
    const s: StringState = {
      el,
      path,
      width: 0,
      height: 0,
      tone,
      reach: Number(el.dataset.reach ?? (tone === 'quiet' ? 11 : 30)),
      grab: Number(el.dataset.grab ?? (tone === 'quiet' ? 24 : 44)),
      damping: tone === 'quiet' ? 0.022 : 0.014,
      u: new Float32Array(N),
      v: new Float32Array(N),
      held: -1,
      lastStep: 0,
      lastSide: 0,
      running: false,
      energy: 0,
    };
    strings.add(s);
    measure(s);
    new ResizeObserver(() => measure(s)).observe(el);
  });
}
