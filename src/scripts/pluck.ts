import { track } from './analytics';
/**
 * 고무줄처럼 휘는 구분선.
 *
 * 줄은 양 끝이 고정된 곡선 하나입니다. 마우스가 줄 가까이 다가오면 커서가 있는 자리를 꼭짓점으로
 * 줄이 부드럽게 따라 휘고, 커서가 멀어지면 놓친 고무줄처럼 몇 번 출렁이다 제자리로 돌아옵니다.
 * 휘는 양과 돌아오는 움직임은 용수철 하나로 계산해, 빠르게 스쳐도 끊기지 않고 이어집니다.
 *
 * 사용법: <svg data-pluck data-tone="play|quiet"> 안에 <path> 하나.
 * 줄이 글자를 가리지 않도록 pointer-events 없이 창 전체의 커서 위치로 계산합니다.
 */

// 매초 같은 횟수로 계산해 60Hz와 120Hz 화면에서 같은 박자로 움직입니다.
const STEP = 1 / 240;

type Line = {
  el: SVGSVGElement;
  path: SVGPathElement;
  width: number;
  height: number;
  /** 커서가 줄에서 이만큼 안에 들어오면 줄을 붙잡습니다. */
  zone: number;
  /** 가장 많이 휘는 정도 */
  reach: number;
  stiffness: number;
  damping: number;
  /** 꼭짓점의 위치(x)와 휜 정도(y), 그 속도 */
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  held: boolean;
  last: number;
  running: boolean;
};

const lines = new Set<Line>();
let raf = 0;
let bound = false;
let motion: MediaQueryList;

let pulls = 0;
let lastSent = 0;
/** 줄을 당긴 횟수를 모아 몇 초에 한 번만 보냅니다. */
function notePull() {
  pulls++;
  const now = performance.now();
  if (now - lastSent < 4000) return;
  lastSent = now;
  track('pluck', { count: pulls, page: location.pathname });
  pulls = 0;
}

function draw(l: Line) {
  const mid = l.height / 2;
  // 2차 곡선의 조절점은 실제 꼭짓점보다 두 배 멀리 있어야 커서 높이에 꼭짓점이 닿습니다.
  const cx = Math.max(0, Math.min(l.width, l.x));
  l.path.setAttribute('d', `M0 ${mid} Q${cx.toFixed(1)} ${(mid + l.y * 2).toFixed(2)} ${l.width} ${mid}`);
  l.el.style.setProperty('--e', Math.min(1, Math.abs(l.y) / (l.reach * 0.7)).toFixed(3));
}

function measure(l: Line) {
  const { width, height } = l.el.getBoundingClientRect();
  if (!width || !height) return;
  l.width = width;
  l.height = height;
  if (!l.held && !l.running) l.x = l.tx = width / 2;
  l.el.setAttribute('viewBox', `0 0 ${width} ${height}`);
  draw(l);
}

function integrate(l: Line, now: number) {
  // 탭이 한동안 백그라운드에 있으면 지난 시간을 모두 재생하지 않습니다.
  let dt = Math.min(0.064, (now - l.last) / 1000);
  l.last = now;
  // 붙잡고 있을 때는 커서를 단단히 따라가고, 놓으면 덜 감쇠해 여러 번 출렁입니다.
  const k = l.held ? l.stiffness * 2.4 : l.stiffness;
  const c = l.held ? l.damping * 2.2 : l.damping;
  while (dt > 0) {
    const h = Math.min(STEP, dt);
    l.vy += (k * (l.ty - l.y) - c * l.vy) * h;
    l.y += l.vy * h;
    l.vx += (k * 0.6 * (l.tx - l.x) - c * 1.4 * l.vx) * h;
    l.x += l.vx * h;
    dt -= h;
  }
}

function tick(now: number) {
  raf = 0;
  let alive = false;
  for (const l of lines) {
    if (!l.running) continue;
    integrate(l, now);
    const still = !l.held && Math.abs(l.y) < 0.05 && Math.abs(l.vy) < 0.5;
    if (still) {
      l.y = l.vy = l.vx = 0;
      l.running = false;
    } else alive = true;
    draw(l);
  }
  if (alive) raf = requestAnimationFrame(tick);
}

function wake(l: Line) {
  if (!l.running) {
    l.running = true;
    l.last = performance.now();
  }
  if (!raf) raf = requestAnimationFrame(tick);
}

function letGo(l: Line) {
  if (!l.held) return;
  l.held = false;
  l.ty = 0;
  wake(l);
}

function onMove(e: PointerEvent) {
  if (motion.matches || e.pointerType === 'touch') return;
  for (const l of lines) {
    const r = l.el.getBoundingClientRect();
    const dy = e.clientY - (r.top + r.height / 2);
    const inside = r.width > 0 && e.clientX > r.left && e.clientX < r.right && Math.abs(dy) < l.zone;
    if (!inside) {
      letGo(l);
      continue;
    }
    if (!l.held) {
      l.held = true;
      notePull();
      // 처음 닿은 자리에서 휘기 시작해야 줄이 엉뚱한 곳에서 튀어나오지 않습니다.
      if (!l.running) l.x = e.clientX - r.left;
    }
    l.tx = e.clientX - r.left;
    // 가장자리로 갈수록 덜 휘어서 양 끝이 고정된 줄처럼 보입니다.
    const edge = Math.sin((Math.PI * Math.max(0, Math.min(r.width, l.tx))) / r.width);
    l.ty = l.reach * Math.tanh(dy / l.reach) * (0.35 + 0.65 * edge);
    wake(l);
  }
}

function releaseAll() {
  for (const l of lines) letGo(l);
}

function stopMotion() {
  if (!motion.matches) return;
  cancelAnimationFrame(raf);
  raf = 0;
  for (const l of lines) {
    l.held = l.running = false;
    l.y = l.vy = l.vx = l.ty = 0;
    draw(l);
  }
}

export function initPluck(root: ParentNode = document) {
  if (!bound) {
    motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change', stopMotion);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointercancel', releaseAll);
    document.addEventListener('pointerleave', releaseAll);
    window.addEventListener('scroll', releaseAll, { passive: true });
    window.addEventListener('blur', releaseAll);
    bound = true;
  }
  for (const l of lines) if (!l.el.isConnected) lines.delete(l);

  root.querySelectorAll<SVGSVGElement>('svg[data-pluck]').forEach((el) => {
    if (el.dataset.pluckReady) return;
    el.dataset.pluckReady = '1';
    const path = el.querySelector('path');
    if (!path) return;
    const quiet = el.dataset.tone === 'quiet';
    const l: Line = {
      el,
      path,
      width: 0,
      height: 0,
      zone: Number(el.dataset.grab ?? (quiet ? 22 : 34)),
      reach: Number(el.dataset.reach ?? (quiet ? 12 : 22)),
      stiffness: quiet ? 260 : 210,
      damping: quiet ? 9 : 5.2,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      tx: 0,
      ty: 0,
      held: false,
      last: 0,
      running: false,
    };
    lines.add(l);
    measure(l);
    new ResizeObserver(() => measure(l)).observe(el);
  });
}
