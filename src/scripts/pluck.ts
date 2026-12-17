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
const SPARK_COLORS = ['#8FA6EC', '#DDB877', '#D9A0A4', '#A2BC9C', '#B7A8DB'];

type StringState = {
  el: SVGSVGElement;
  path: SVGPathElement;
  width: number;
  height: number;
  rect: DOMRect;
  tone: 'quiet' | 'play';
  reach: number;
  grab: number;
  damping: number;
  u: Float32Array;
  v: Float32Array;
  held: number;
  holdTarget: number;
  lastSide: number;
  running: boolean;
  energy: number;
};

const strings = new Set<StringState>();
let raf = 0;
let bound = false;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  s.rect = s.el.getBoundingClientRect();
  s.width = s.rect.width;
  s.height = s.rect.height;
  s.el.setAttribute('viewBox', `0 0 ${s.width} ${s.height}`);
  draw(s);
}

function step(s: StringState) {
  const { u, v } = s;
  // 두 번 나눠 계산해 물결이 조금 더 빨리 퍼지게 합니다.
  for (let k = 0; k < 2; k++) {
    for (let i = 1; i < N - 1; i++) {
      const a = 0.42 * (u[i - 1] + u[i + 1] - 2 * u[i]);
      v[i] = (v[i] + a) * (1 - (s.held > 0 ? 0.06 : s.damping));
    }
    for (let i = 1; i < N - 1; i++) u[i] += v[i];
    if (s.held > 0) {
      u[s.held] += (s.holdTarget - u[s.held]) * 0.4;
      v[s.held] = 0;
    }
  }
  let max = 0;
  for (let i = 1; i < N - 1; i++) {
    const m = Math.abs(u[i]) + Math.abs(v[i]) * 2;
    if (m > max) max = m;
  }
  s.energy = max;
}

function tick() {
  raf = 0;
  let alive = false;
  for (const s of strings) {
    if (!s.running) continue;
    step(s);
    if (s.held < 0 && s.energy < 0.04) {
      s.u.fill(0);
      s.v.fill(0);
      s.energy = 0;
      s.running = false;
    }
    draw(s);
    if (s.running) alive = true;
  }
  if (alive) raf = requestAnimationFrame(tick);
}

function wake(s: StringState) {
  s.running = true;
  if (!raf) raf = requestAnimationFrame(tick);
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

function indexAt(s: StringState, clientX: number) {
  const t = (clientX - s.rect.left) / s.width;
  return Math.max(1, Math.min(N - 2, Math.round(t * (N - 1))));
}

function release(s: StringState, x: number) {
  const power = Math.abs(s.u[s.held] ?? 0);
  s.held = -1;
  sparks(s, x, power);
  wake(s);
}

function onMove(e: PointerEvent) {
  for (const s of strings) {
    const r = s.rect;
    const lineY = r.top + r.height / 2;
    const inX = e.clientX >= r.left && e.clientX <= r.right;
    const dy = e.clientY - lineY;
    const side = Math.sign(dy) || s.lastSide;

    if (s.held > 0) {
      if (!inX || Math.abs(dy) > s.grab) {
        release(s, e.clientX - r.left);
      } else {
        // 붙잡은 자리가 커서를 따라 옆으로도 미끄러집니다.
        s.held = indexAt(s, e.clientX);
        s.holdTarget = Math.max(-s.reach, Math.min(s.reach, dy));
      }
    } else if (inX && Math.abs(dy) <= s.grab && side !== s.lastSide && s.lastSide !== 0) {
      // 줄을 가로지르는 순간에만 붙잡습니다. 그래서 그냥 지나가도 한 번 '팅' 하고 튕깁니다.
      s.held = indexAt(s, e.clientX);
      s.holdTarget = Math.max(-s.reach, Math.min(s.reach, dy));
      notePluck();
      wake(s);
    }
    s.lastSide = inX ? side : 0;
  }
}

function onDown(e: PointerEvent) {
  for (const s of strings) {
    const r = s.rect;
    const lineY = r.top + r.height / 2;
    if (e.clientX < r.left || e.clientX > r.right || Math.abs(e.clientY - lineY) > 16) continue;
    // 줄 바로 위를 누르면 세게 한 번 튕깁니다.
    const i = indexAt(s, e.clientX);
    const kick = s.reach * 1.4 * (Math.random() > 0.5 ? 1 : -1);
    for (let k = -3; k <= 3; k++) {
      const j = i + k;
      if (j > 0 && j < N - 1) s.v[j] += kick * (1 - Math.abs(k) / 4) * 0.5;
    }
    sparks(s, e.clientX - r.left, s.reach * 1.6);
    notePluck();
    wake(s);
  }
}

let measureQueued = false;
function remeasure() {
  if (measureQueued) return;
  measureQueued = true;
  requestAnimationFrame(() => {
    measureQueued = false;
    for (const s of strings) measure(s);
  });
}

export function initPluck(root: ParentNode = document) {
  if (reducedMotion()) return;
  if (!bound) {
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('scroll', remeasure, { passive: true });
    window.addEventListener('resize', remeasure);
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
      rect: el.getBoundingClientRect(),
      tone,
      reach: Number(el.dataset.reach ?? (tone === 'quiet' ? 8 : 20)),
      grab: Number(el.dataset.grab ?? (tone === 'quiet' ? 24 : 44)),
      damping: tone === 'quiet' ? 0.03 : 0.011,
      u: new Float32Array(N),
      v: new Float32Array(N),
      held: -1,
      holdTarget: 0,
      lastSide: 0,
      running: false,
      energy: 0,
    };
    strings.add(s);
    measure(s);
    new ResizeObserver(() => measure(s)).observe(el);
  });
}
