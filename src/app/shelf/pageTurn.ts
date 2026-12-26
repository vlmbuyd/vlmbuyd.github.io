/**
 * 화면 한 장을 종이처럼 말아 넘깁니다. 서평 탭의 첫 쪽과 전체 보기를 오갈 때 씁니다.
 *
 * - 네모난 화면을 통째로 돌리지 않습니다. 오른쪽 아래 귀퉁이가 먼저 들리고, 비스듬한 접힌 줄이 왼쪽으로 지나가며 종이 뒷면이 말려 넘어갑니다.
 *   접힌 줄의 오른쪽에는 다음 장이 드러나고, 왼쪽에는 넘기던 장이 그대로 남아 있습니다. 뒷면은 접힌 줄에 거울처럼 비춘 자리에 놓여 실제 종이와 같은 모양이 됩니다.
 * - 종이는 화면 전체라서 가장자리에 상자의 네모가 보이지 않습니다. 헤더는 종이 위에 그대로 있습니다.
 * - 넘기는 동안 보이는 것은 화면을 본뜬 사본입니다. 진짜 화면은 처음에 한 번만 바꾸고, 그 뒤로는 사본의 transform 만 움직입니다.
 *   transform 은 그래픽 카드가 맡아, 책 표지를 그리느라 바빠도 끊기지 않습니다. 넘어가는 동안 크기, 필터, 자르기(clip-path)를 움직이지 않습니다.
 */
import s from './pageTurn.module.css';

const TIME = 1250;
const STEPS = 48;
const LEAN = 24; // 귀퉁이를 들 때 접힌 줄이 기운 각도
const LAND = 3; // 다 넘어갈 때 남는 각도

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 천천히 들리고, 고르게 지나가고, 부드럽게 눕습니다. */
const glide = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t ** 0.94);

const box = (cls: string, ...inside: Node[]) => {
  const el = document.createElement('div');
  el.className = cls;
  el.append(...inside);
  return el;
};

const key = (a: Animation) => `${(a as CSSAnimation).animationName ?? ''}${(a.effect as KeyframeEffect | null)?.pseudoElement ?? ''}`;

/** 지금 보이는 화면의 사본. 움직이던 그림은 그 순간의 자세로 멈춰 둡니다. */
function copyScreen() {
  const twins = new Map<Node, Node>();
  const poses = new Map<Node, Map<string, CSSNumberish | null>>();
  const page = box(s.page);
  for (const el of document.querySelectorAll<HTMLElement>('#main, body footer')) {
    const at = el.getBoundingClientRect();
    if (at.top > innerHeight || at.bottom < 0) continue;
    for (const a of el.getAnimations({ subtree: true })) {
      const target = (a.effect as KeyframeEffect | null)?.target;
      if (!target) continue;
      if (!poses.has(target)) poses.set(target, new Map());
      poses.get(target)!.set(key(a), a.currentTime);
    }
    const copy = el.cloneNode(true) as HTMLElement;
    const from = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT);
    const to = document.createTreeWalker(copy, NodeFilter.SHOW_ELEMENT);
    const slid: [Element, Element][] = [];
    do {
      const a = from.currentNode as Element;
      const b = to.currentNode as Element;
      twins.set(b, a);
      if (a.scrollLeft || a.scrollTop) slid.push([a, b]);
    } while (from.nextNode() && to.nextNode());
    // 보이지 않는 탭과 창까지 그리지 않습니다.
    copy.querySelectorAll('[hidden], dialog, script').forEach((x) => x.remove());
    Object.assign(copy.style, { position: 'absolute', margin: '0', left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px`, height: `${at.height}px` });
    page.append(copy);
    page.addEventListener('settle', () => slid.forEach(([a, b]) => b.scrollTo({ left: a.scrollLeft, top: a.scrollTop, behavior: 'instant' })), { once: true });
  }
  const settle = () => {
    page.dispatchEvent(new Event('settle'));
    // 자세를 맞춘 뒤 그 모습을 인라인 스타일로 굳히고 애니메이션을 떼어 냅니다.
    // 멈춰 두기만 하면 그림마다 층이 따로 남아, 종이가 움직이는 장면마다 연필 결 필터를 다시 계산합니다.
    const frozen = new Set<HTMLElement | SVGElement>();
    for (const a of page.getAnimations({ subtree: true })) {
      const effect = a.effect as KeyframeEffect | null;
      const target = effect?.target as HTMLElement | SVGElement | null;
      if (!effect || !target || target === page) continue; // page 는 종이를 넘기는 움직임입니다.
      const pose = poses.get(twins.get(target)!)?.get(key(a));
      if (pose != null) a.currentTime = pose;
      else if (effect.getComputedTiming().endTime !== Infinity) a.finish();
      a.pause();
      if (effect.pseudoElement) continue;
      try {
        a.commitStyles();
        frozen.add(target);
      } catch {} // 화면에 없는 그림
    }
    frozen.forEach((el) => (el.style.animation = 'none'));
  };
  return { page, settle };
}

/** 이미 끝난 셈 쳐서, 넘긴 뒤에 그림이 처음부터 다시 그려지지 않게 합니다. */
function calmDown(root: Element) {
  for (const a of root.getAnimations({ subtree: true })) if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
}

let finish: (() => void) | undefined;

/** swap 은 진짜 화면을 바꾸고 스크롤까지 맞춥니다. dir 이 1 이면 넘기고, -1 이면 넘긴 장을 도로 덮습니다. */
export function turnPage(dir: 1 | -1, root: HTMLElement, swap: () => void) {
  finish?.();
  const before = copyScreen();
  swap();
  calmDown(root);
  const y = window.scrollY;
  const after = dir < 0 ? copyScreen() : undefined;
  const sheet = after ?? before;

  const W = document.documentElement.clientWidth;
  const H = window.innerHeight;
  const far = Math.ceil(Math.hypot(W, H)) * 2;

  const shine = box(s.shine);
  const flap = box(s.flap, box(s.paper, shine));
  const clip = box(s.clip, sheet.page, flap);
  const cast = box(s.cast);
  const fold = box(s.fold, cast, clip);
  const dim = box(s.dim);
  const stage = box(s.stage, ...(after ? [before.page] : []), dim, fold);
  stage.setAttribute('aria-hidden', 'true');
  stage.inert = true;
  stage.style.setProperty('--w', `${W}px`);
  stage.style.setProperty('--h', `${H}px`);
  stage.style.setProperty('--far', `${far}px`);

  // 접힌 줄은 (x, 화면 가운데)를 지나는 기울어진 선입니다. 사본과 뒷면은 그 선에 맞춰 거꾸로 움직여 제자리에 남습니다.
  const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);
  const start = W + (H / 2) * tan(LEAN) + 4;
  const end = -(H / 2) * tan(LAND) - 60;
  const frames = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = glide(i / STEPS);
    const lean = lerp(LEAN, LAND, 1 - (1 - t) ** 1.6);
    const x = lerp(start, end, t);
    return { t, on: `translate(${x}px, ${H / 2}px) rotate(${lean}deg)`, off: `rotate(${-lean}deg) translate(${-x}px, ${-H / 2}px)` };
  });
  const options: KeyframeAnimationOptions = { duration: Math.min(TIME, 900 + W * 0.25), fill: 'both', direction: dir > 0 ? 'normal' : 'reverse' };
  const play = (el: Element, of: (f: (typeof frames)[number]) => Keyframe) => el.animate(frames.map(of), options);
  const motions = [
    play(fold, (f) => ({ transform: f.on })),
    play(sheet.page, (f) => ({ transform: f.off })),
    play(flap, (f) => ({ transform: `scaleX(-1) ${f.off}` })),
    play(shine, (f) => ({ transform: `${f.on} scaleX(-1)` })),
    play(cast, (f) => ({ opacity: Math.min(1, f.t * 8, (1 - f.t) * 4) })),
    play(dim, (f) => ({ opacity: (1 - f.t) * 0.5 })),
  ];
  motions.forEach((m) => m.pause());

  // 넘기는 동안에는 아래 화면의 자잘한 움직임을 쉬게 해, 종이를 그리는 데만 힘을 씁니다.
  const main = document.getElementById('main')!;
  main.dataset.turning = '';
  document.body.append(stage);
  before.settle();
  after?.settle();
  const hold = (e: Event) => e.preventDefault();
  addEventListener('wheel', hold, { passive: false });
  addEventListener('touchmove', hold, { passive: false });

  let live = true;
  finish = () => {
    if (!live) return;
    live = false;
    finish = undefined;
    removeEventListener('wheel', hold);
    removeEventListener('touchmove', hold);
    if (window.scrollY !== y) window.scrollTo({ top: y, behavior: 'instant' });
    stage.remove();
    delete main.dataset.turning;
  };
  const done = finish;
  // 사본과 새 화면이 다 그려진 다음 장면부터 움직입니다. 처음 몇 장면이 빠지면 뚝 하고 시작하는 것처럼 보입니다.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (!live) return;
      motions.forEach((m) => m.play());
      motions[0].finished.then(done, done);
    }),
  );
}
