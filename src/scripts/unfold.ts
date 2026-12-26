/**
 * 접고 펼치고 닫는 움직임. 사이트의 모든 <details> 와 창이 이 파일의 움직임을 함께 씁니다.
 * - 펼칠 때는 자리가 먼저 부드럽게 열리고 속이 살짝 내려앉으며 나타납니다. 접을 때는 속이 먼저 옅어집니다(global.css 의 [data-moving]).
 * - 움직이는 도중에 다시 누르면 지금 높이에서 방향만 바꿉니다.
 */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const token = (name: string, spare: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || spare;
const running = new WeakMap<HTMLElement, Animation>();

export function turnDetails(el: HTMLDetailsElement) {
  const open = !el.open || 'closing' in el.dataset;
  const from = el.offsetHeight;
  running.get(el)?.cancel();
  // 다 접힌 높이와 다 펼친 높이를 잰 뒤, 움직이는 동안에는 펼친 채로 둡니다.
  el.open = open;
  const to = el.offsetHeight;
  el.open = true;
  el.toggleAttribute('data-closing', !open);
  el.dataset.moving = '';
  const run = el.animate([{ height: `${from}px` }, { height: `${to}px` }], {
    // 긴 글일수록 조금 더 천천히 펼치되, 기다린다고 느끼지 않게 막아 둡니다.
    duration: Math.min(620, 300 + Math.abs(to - from) * 0.4),
    easing: token('--ease-unfold', 'ease'),
  });
  running.set(el, run);
  run.onfinish = () => {
    el.open = open;
    delete el.dataset.moving;
    delete el.dataset.closing;
    running.delete(el);
  };
}

/** 문서 전체에서 한 번만 붙입니다. 편집기 본문과 단추, 링크를 누른 때는 건드리지 않습니다. */
export function watchDetails() {
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || calm()) return;
    const target = e.target as HTMLElement;
    const summary = target.closest?.('summary');
    const el = summary?.parentElement;
    if (!(el instanceof HTMLDetailsElement) || el.closest('.ProseMirror')) return;
    const inside = target.closest('a, button, input, select, textarea');
    if (inside && summary!.contains(inside)) return;
    e.preventDefault();
    turnDetails(el);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}

/** 창을 닫기 전에 살짝 내려앉으며 옅어지게 하고, 끝나면 done 을 부릅니다. 두 번 불러도 한 번만 닫습니다. */
export function leave(el: HTMLElement | null, done: () => void) {
  if (!el || calm()) return done();
  if ('leaving' in el.dataset) return;
  el.dataset.leaving = '';
  const options = { duration: 200, easing: token('--ease-in-out', 'ease-in-out'), fill: 'forwards' } as const;
  const runs = [el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8px) scale(0.99)' }], options)];
  if (el instanceof HTMLDialogElement) runs.push(el.animate([{ opacity: 1 }, { opacity: 0 }], { ...options, pseudoElement: '::backdrop' }));
  runs[0].onfinish = () => {
    delete el.dataset.leaving;
    done();
    runs.forEach((run) => run.cancel());
  };
}
