/**
 * PostHog 세션 리플레이가 놓치는 움직임을 녹화에 남깁니다.
 * 녹화기는 el.animate() 로 준 움직임을 적지 않아, 그 움직임으로만 나타나는 그림(글 옆의 우주 손님, 별똥별)은 다시 볼 때 보이지 않습니다.
 * 같은 움직임을 CSS 로 옮겨 @media (scripting: none) 안에 적어 둡니다. 리플레이는 스크립트를 끈 채로 화면을 다시 그리므로 거기서만 켜지고,
 * 스크립트가 도는 실제 화면에는 아무 영향이 없습니다.
 */
const MARK = 'data-replay-motion';
type Entry = { id: number; style?: HTMLStyleElement; base: string; motions: Map<Animation, { frames: string; use: string }> };
const entries = new Map<Element, Entry>();
let count = 0;

const kebab = (name: string) => (name === 'cssOffset' ? 'offset' : name === 'cssFloat' ? 'float' : name.startsWith('--') ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));

function toCss(effect: KeyframeEffect, name: string) {
  const frames = effect.getKeyframes();
  const { duration, delay = 0, iterations = 1, direction = 'normal', fill, easing = 'linear' } = effect.getTiming();
  // 전체에 건 빠르기는 CSS 에 없어, 두 장면짜리 움직임에서만 장면 사이의 빠르기로 옮깁니다.
  const whole = frames.length === 2 && frames[0].easing === 'linear' ? easing : undefined;
  const text = frames
    .map(({ offset: _, computedOffset, easing: pace, composite, ...props }) => {
      const mix = !composite || composite === 'auto' ? effect.composite : composite;
      const list = Object.entries(props).map(([k, v]) => `${kebab(k)}:${v}`);
      list.push(`animation-timing-function:${whole ?? pace}`);
      if (mix !== 'replace') list.push(`animation-composition:${mix}`);
      return `${+(computedOffset * 100).toFixed(3)}%{${list.join(';')}}`;
    })
    .join('');
  const loop = iterations === Infinity ? 'infinite' : iterations;
  return { frames: `@keyframes ${name}{${text}}`, use: `${name} ${+Number(duration).toFixed(1)}ms linear ${delay}ms ${loop} ${direction} ${fill === 'auto' || !fill ? 'none' : fill}` };
}

function write(el: Element, entry: Entry) {
  entry.style?.remove();
  if (!entry.motions.size || !el.isConnected) {
    entries.delete(el);
    el.removeAttribute(MARK);
    return;
  }
  const list = [...entry.motions.values()];
  entry.style = document.createElement('style');
  entry.style.textContent = `@media (scripting: none){${list.map((m) => m.frames).join('')}[${MARK}="${entry.id}"]{animation:${[entry.base, ...list.map((m) => m.use)].filter(Boolean).join(',')} !important}}`;
  document.head.append(entry.style);
  el.setAttribute(MARK, String(entry.id));
}

function copy(el: Element, motion: Animation) {
  const effect = motion.effect;
  if (!(effect instanceof KeyframeEffect) || effect.pseudoElement || motion.playState !== 'running' || !el.isConnected) return;
  for (const [old, entry] of entries) if (!old.isConnected) write(old, entry);
  let entry = entries.get(el);
  if (!entry) {
    const own = el.getAnimations().some((a) => a instanceof CSSAnimation && !(a.effect as KeyframeEffect).pseudoElement);
    entry = { id: ++count, base: own ? getComputedStyle(el).animation : '', motions: new Map() };
    entries.set(el, entry);
  }
  entry.motions.set(motion, toCss(effect, `replay-${++count}`));
  write(el, entry);
  const drop = () => {
    if (entry.motions.delete(motion)) write(el, entry);
  };
  const { fill } = effect.getTiming();
  motion.finished.then(() => fill !== 'forwards' && fill !== 'both' && drop(), drop);
}

export function keepMotions() {
  const animate = Element.prototype.animate;
  if (!animate || typeof CSSAnimation === 'undefined') return;
  Element.prototype.animate = function (...args) {
    const motion = animate.apply(this, args);
    // 만들자마자 멈춰 두고 손끝을 따라 넘기는 움직임도 있어, 부른 쪽이 할 일을 마친 뒤에 옮깁니다.
    queueMicrotask(() => {
      try {
        copy(this, motion);
      } catch {} // 녹화를 돕는 일이 화면을 막지 않게 합니다
    });
    return motion;
  };
}
