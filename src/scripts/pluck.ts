import { track } from './analytics';
/**
 * 튕기는 공책 줄.
 *
 * 마우스가 줄을 가로지르면 줄이 커서를 따라 살짝 휘었다가,
 * 커서가 벗어나는 순간 기타 줄처럼 튕기며 잦아듭니다.
 *
 * 사용법: <svg data-pluck> 안에 <path> 하나. 줄은 pointer-events 를 막지 않도록
 * 창 전체에서 커서 위치를 계산합니다. 그래서 줄 위에 글자가 올라가 있어도 동작합니다.
 */

type StringState = {
  el: SVGSVGElement;
  path: SVGPathElement;
  width: number;
  height: number;
  /** 커서를 따라 휘는 최대 폭(px) */
  reach: number;
  /** 줄을 붙잡는 범위(위아래 px) */
  grab: number;
  rect: DOMRect;
  x: number;
  disp: number;
  vel: number;
  held: boolean;
  lastSide: number;
  running: boolean;
};

const strings = new Set<StringState>();
let raf = 0;
let pointer = { x: -9999, y: -9999, prevY: -9999 };
let bound = false;

const STIFFNESS = 0.16;
const DAMPING = 0.86;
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
  // 2차 베지어의 꼭짓점은 제어점 이동량의 절반만큼 휘므로 두 배로 넘깁니다.
  const cy = mid + s.disp * 2;
  s.path.setAttribute('d', `M0 ${mid} Q${s.x.toFixed(1)} ${cy.toFixed(2)} ${s.width} ${mid}`);
}

function measure(s: StringState) {
  s.rect = s.el.getBoundingClientRect();
  s.width = s.rect.width;
  s.height = s.rect.height;
  s.el.setAttribute('viewBox', `0 0 ${s.width} ${s.height}`);
  if (!s.held) s.x = s.width / 2;
  draw(s);
}

function tick() {
  raf = 0;
  let alive = false;
  for (const s of strings) {
    if (!s.running) continue;
    if (s.held) {
      const target = Math.max(-s.reach, Math.min(s.reach, pointer.y - (s.rect.top + s.height / 2)));
      s.disp += (target - s.disp) * 0.35;
      s.x += (Math.max(0, Math.min(s.width, pointer.x - s.rect.left)) - s.x) * 0.35;
    } else {
      // 감쇠 진동: 놓는 순간부터 제자리로 튕기며 잦아듭니다.
      s.vel = (s.vel - s.disp * STIFFNESS) * DAMPING;
      s.disp += s.vel;
      if (Math.abs(s.disp) < 0.05 && Math.abs(s.vel) < 0.05) {
        s.disp = 0;
        s.vel = 0;
        s.running = false;
      }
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

function onMove(e: PointerEvent) {
  pointer.prevY = pointer.y;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  for (const s of strings) {
    const r = s.rect;
    const lineY = r.top + r.height / 2;
    const inX = e.clientX >= r.left && e.clientX <= r.right;
    const dy = e.clientY - lineY;
    const side = Math.sign(dy) || s.lastSide;

    if (s.held) {
      // 줄을 붙잡은 채로 너무 멀어지거나 옆으로 빠져나가면 놓습니다.
      if (!inX || Math.abs(dy) > s.grab) {
        s.held = false;
        s.vel = -s.vel * 0.2;
        wake(s);
      }
    } else if (inX && Math.abs(dy) <= s.grab && side !== s.lastSide && s.lastSide !== 0) {
      // 줄을 가로지르는 순간에만 붙잡습니다. 그래서 그냥 지나가도 한 번 '팅' 하고 튕깁니다.
      s.held = true;
      s.x = e.clientX - r.left;
      notePluck();
      wake(s);
    }
    if (inX) s.lastSide = side;
    else s.lastSide = 0;
  }
}

function remeasure() {
  for (const s of strings) measure(s);
}

export function initPluck(root: ParentNode = document) {
  if (reducedMotion()) return;
  if (!bound) {
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', remeasure, { passive: true });
    window.addEventListener('resize', remeasure);
    bound = true;
  }
  // 이전 페이지의 줄은 정리합니다.
  for (const s of strings) if (!s.el.isConnected) strings.delete(s);

  root.querySelectorAll<SVGSVGElement>('svg[data-pluck]').forEach((el) => {
    if (el.dataset.pluckReady) return;
    el.dataset.pluckReady = '1';
    const path = el.querySelector('path');
    if (!path) return;
    const s: StringState = {
      el,
      path,
      width: 0,
      height: 0,
      reach: Number(el.dataset.reach ?? 14),
      grab: Number(el.dataset.grab ?? 36),
      rect: el.getBoundingClientRect(),
      x: 0,
      disp: 0,
      vel: 0,
      held: false,
      lastSide: 0,
      running: false,
    };
    strings.add(s);
    measure(s);
    new ResizeObserver(() => measure(s)).observe(el);
  });
}
