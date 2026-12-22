import { track } from './analytics';
/**
 * 말랑한 고무줄처럼 휘는 구분선.
 *
 * 커서가 줄을 가로지르면 지나간 빠르기만큼 줄이 밀려 둥근 언덕처럼 부풀고, 크게 한 번 되넘어갔다가 두세 번 만에 가라앉습니다.
 * 기타 줄처럼 잘게 떨리지 않고 한 번 오가는 데 0.5초쯤 걸리는, 느리고 묵직한 출렁임입니다.
 * 줄 가까이에 머물면 커서를 조금 늦게 따라오고, 멀어지면 놓입니다. 빠르게 스쳐 지나가도 놓치지 않고 밀립니다.
 * 줄 전체를 세모로 꺾지 않고, 닿은 자리 둘레만 부드럽게 솟게 그립니다.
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
  /** 줄이 부푸는 가장 큰 높이(px). 커서가 이보다 멀어지면 줄이 손에서 빠져나갑니다. */
  reach: number;
  hold: Spring;
  free: Spring;
  /** 1px 높이까지 밀어 올리는 데 드는 처음 빠르기 */
  kick: number;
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

/** 가로지른 빠르기(px/초)가 이쯤이면 줄이 닿을 수 있는 높이의 3분의 2까지 밀립니다. */
const FULL_SPEED = 420;
/** 솟은 자리의 반쪽 너비. 줄 길이에 대한 비율과 최소, 최대(px) */
const HILL = { ratio: 0.32, min: 90, max: 340 };

/** 진동수(Hz)와 감쇠비로 용수철을 만듭니다. 감쇠비가 작을수록 오래 떨립니다. */
const spring = (hz: number, ratio: number): Spring => {
  const w = 2 * Math.PI * hz;
  return { k: w * w, c: 2 * ratio * w };
};

/** 멈춘 줄을 이 빠르기로 밀면 꼭대기가 1px 이 됩니다. 감쇠가 있는 용수철의 첫 봉우리 높이를 뒤집은 값입니다. */
const kickOf = ({ k, c }: Spring) => {
  const w = Math.sqrt(k);
  const z = c / (2 * w);
  return w * Math.exp((z / Math.sqrt(1 - z * z)) * Math.acos(z));
};
const SLIDE = spring(3.2, 1);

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
  const x = Math.max(1, Math.min(l.width - 1, l.x));
  const top = (mid + l.y).toFixed(2);
  const half = Math.max(HILL.min, Math.min(HILL.max, l.width * HILL.ratio));
  // 양 끝은 고정되어 있으므로 끝에 가까우면 그쪽 비탈만 짧아집니다. 비탈의 위아래가 모두 완만해 언덕이 뾰족하지 않습니다.
  const a = Math.min(half, x);
  const b = Math.min(half, l.width - x);
  const n = (v: number) => v.toFixed(1);
  l.path.setAttribute('d', `M0 ${mid} H${n(x - a)} C${n(x - a * 0.56)} ${mid} ${n(x - a * 0.5)} ${top} ${n(x)} ${top} S${n(x + b * 0.56)} ${mid} ${n(x + b)} ${mid} H${l.width}`);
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
  const { k, c } = l.held ? l.hold : l.free;
  while (dt > 0) {
    const h = Math.min(STEP, dt);
    l.vy += (k * (l.ty - l.y) - c * l.vy) * h;
    l.y += l.vy * h;
    // 언덕 꼭대기는 닿은 자리로 부드럽게 미끄러집니다. 되튀지는 않습니다.
    l.vx += (SLIDE.k * (l.tx - l.x) - SLIDE.c * l.vx) * h;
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
    const still = !l.held && Math.abs(l.y) < 0.08 && Math.abs(l.vy) < 0.8;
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

/** 바로 전 커서 자리와 시각. 줄을 지난 자리와 빠르기를 구할 때 씁니다. */
let was: { x: number; y: number; t: number } | undefined;

/** 가장자리로 갈수록 덜 휘어서 양 끝이 고정된 줄처럼 보입니다. */
const give = (x: number, width: number) => 0.25 + 0.75 * Math.sin((Math.PI * Math.max(0, Math.min(width, x))) / width) ** 0.6;

function onMove(e: PointerEvent) {
  if (motion.matches || e.pointerType === 'touch') return;
  const from = was;
  was = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  // 오래 멈췄다 움직이면 빠르기를 지어내지 않도록 짧은 틈만 셉니다.
  const dt = from ? Math.max(4, Math.min(60, e.timeStamp - from.t)) / 1000 : 0;
  for (const l of lines) {
    const r = l.el.getBoundingClientRect();
    if (!r.width) continue;
    const dy = e.clientY - (r.top + r.height / 2);
    const side = Math.sign(dy) || l.side;
    const crossed = l.side !== 0 && side !== l.side;
    l.side = Math.abs(dy) < 900 ? side : 0;
    if (crossed && from) {
      // 한 번에 멀리 건너뛰어도 줄을 지난 바로 그 자리에서 밀리게 합니다.
      const step = e.clientY - from.y;
      const at = step ? e.clientX - (e.clientX - from.x) * (dy / step) - r.left : e.clientX - r.left;
      if (at > 0 && at < r.width) {
        const speed = Math.abs(step) / dt;
        const lift = l.reach * give(at, r.width) * (1 - Math.exp(-speed / FULL_SPEED));
        // 멈춰 있던 줄만 닿은 자리로 옮깁니다. 출렁이는 중이면 언덕이 미끄러지듯 따라갑니다.
        if (Math.abs(l.y) < 1.5) l.x = at;
        l.tx = at;
        l.vy = side * lift * l.kick;
        notePull();
        l.held = true;
        wake(l);
      }
    }
    const across = e.clientX > r.left && e.clientX < r.right;
    if (!l.held) continue;
    if (!across || Math.abs(dy) > l.reach) {
      letGo(l);
      continue;
    }
    l.tx = e.clientX - r.left;
    l.ty = dy * give(l.tx, r.width);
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
    const free = spring(1.9, quiet ? 0.34 : 0.29);
    const l: Line = {
      el,
      path,
      width: 0,
      height: 0,
      reach: Number(el.dataset.reach ?? (quiet ? 32 : 46)),
      hold: spring(2.3, 0.5),
      free,
      kick: kickOf(free),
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
