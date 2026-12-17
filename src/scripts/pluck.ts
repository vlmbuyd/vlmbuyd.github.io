import { track } from './analytics';
/**
 * 고무줄처럼 휘는 구분선.
 *
 * 줄은 양 끝이 고정된 곡선 하나입니다. 커서가 줄을 가로지르는 순간 줄을 붙잡고, 그 뒤로는 커서를
 * 말랑하게 따라 늘어납니다. 너무 멀리 당기거나 줄 밖으로 벗어나면 그 자리에서 탁 놓이고,
 * 빠르게 몇 번 떨리다 제자리로 돌아옵니다.
 * 붙잡은 동안과 놓은 뒤를 서로 다른 용수철로 계산해, 당길 때는 부드럽고 놓을 때는 탄력 있게 움직입니다.
 *
 * 사용법: <svg data-pluck data-tone="play|quiet"> 안에 <path> 하나.
 * 줄이 글자를 가리지 않도록 pointer-events 없이 창 전체의 커서 위치로 계산합니다.
 */

// 매초 같은 횟수로 계산해 60Hz와 120Hz 화면에서 같은 박자로 움직입니다.
const STEP = 1 / 480;

type Spring = { k: number; c: number };

type Line = {
  el: SVGSVGElement;
  path: SVGPathElement;
  width: number;
  height: number;
  /** 줄 바로 위아래로 이만큼 안에서 가로지르면 붙잡습니다. */
  zone: number;
  /** 이보다 멀리 당기면 줄이 손에서 빠져나갑니다. */
  snap: number;
  hold: Spring;
  free: Spring;
  /** 꼭짓점의 위치(x)와 휜 정도(y), 그 속도 */
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  /** 바로 전 커서가 줄의 위아래 어느 쪽에 있었는지 */
  side: number;
  held: boolean;
  last: number;
  running: boolean;
};

/** 진동수(Hz)와 감쇠비로 용수철을 만듭니다. 감쇠비가 작을수록 오래 떨립니다. */
const spring = (hz: number, ratio: number): Spring => {
  const w = 2 * Math.PI * hz;
  return { k: w * w, c: 2 * ratio * w };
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
  l.el.style.setProperty('--e', Math.min(1, Math.abs(l.y) / (l.snap * 0.6)).toFixed(3));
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
  const { k, c } = l.held ? l.hold : l.free;
  while (dt > 0) {
    const h = Math.min(STEP, dt);
    l.vy += (k * (l.ty - l.y) - c * l.vy) * h;
    l.y += l.vy * h;
    // 꼭짓점은 붙잡은 동안에만 커서를 따라 옆으로 움직이고, 놓인 뒤에는 그 자리에서 떱니다.
    if (l.held) {
      l.vx += (l.hold.k * (l.tx - l.x) - l.hold.c * l.vx) * h;
      l.x += l.vx * h;
    }
    dt -= h;
  }
}

function tick(now: number) {
  raf = 0;
  let alive = false;
  for (const l of lines) {
    if (!l.running) continue;
    integrate(l, now);
    const still = !l.held && Math.abs(l.y) < 0.04 && Math.abs(l.vy) < 0.6;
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
    const side = Math.sign(dy) || l.side;
    const across = e.clientX > r.left && e.clientX < r.right && r.width > 0;
    const crossed = l.side !== 0 && side !== l.side;
    l.side = Math.abs(dy) < 400 ? side : 0;
    if (!across) {
      letGo(l);
      continue;
    }
    if (!l.held) {
      // 줄을 가로질렀거나 줄 위에 거의 닿았을 때만 붙잡습니다. 가까이 지나가기만 하면 그대로 둡니다.
      if (!((crossed && Math.abs(dy) < l.zone) || Math.abs(dy) < 3)) continue;
      l.held = true;
      l.vx = 0;
      notePull();
      // 처음 닿은 자리에서 휘기 시작해야 줄이 엉뚱한 곳에서 튀어나오지 않습니다.
      l.x = e.clientX - r.left;
    }
    if (Math.abs(dy) > l.snap) {
      letGo(l);
      continue;
    }
    l.tx = e.clientX - r.left;
    // 가장자리로 갈수록 덜 휘어서 양 끝이 고정된 줄처럼 보입니다.
    const edge = Math.sin((Math.PI * Math.max(0, Math.min(r.width, l.tx))) / r.width);
    l.ty = dy * (0.3 + 0.7 * edge);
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
    l.side = 0;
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
      zone: Number(el.dataset.grab ?? (quiet ? 26 : 44)),
      snap: Number(el.dataset.reach ?? (quiet ? 26 : 44)),
      // 붙잡은 동안에는 살짝 늦게 따라와 말랑하게, 놓은 뒤에는 빠르게 여러 번 떨립니다.
      hold: spring(quiet ? 7 : 6, 0.82),
      free: quiet ? spring(6.4, 0.13) : spring(5.4, 0.1),
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      tx: 0,
      ty: 0,
      side: 0,
      held: false,
      last: 0,
      running: false,
    };
    lines.add(l);
    measure(l);
    new ResizeObserver(() => measure(l)).observe(el);
  });
}
