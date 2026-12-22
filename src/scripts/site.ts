/**
 * 모든 페이지에 공통으로 붙는 움직임.
 * SiteEffects 컴포넌트가 페이지가 바뀔 때마다 bootPage()를 부릅니다.
 */
import { initPluck } from './pluck';
import { track } from './analytics';

let io: IntersectionObserver | undefined;

/** 화면에 들어오면 .is-in 을 붙여 등장 애니메이션을 시작합니다. */
function initReveal() {
  const targets = document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in), [data-draw]:not(.is-in)');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((t) => t.classList.add('is-in'));
    return;
  }
  io?.disconnect();
  io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io?.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
  );
  targets.forEach((t) => {
    // 이미 화면 안에 있는 것은 기다리지 않고 바로 보여 줍니다. 클릭하자마자 내용이 보이도록.
    const r = t.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) requestAnimationFrame(() => t.classList.add('is-in'));
    else {
      if (t.hasAttribute('data-reveal')) t.classList.add('is-below');
      io!.observe(t);
    }
  });
}

/** 먹빛 밤(dark)과 남색 밤(navy)을 오갑니다. 새로 접속할 때마다 먹빛으로 시작하도록 현재 문서에서만 바꿉니다. */
export function toggleTheme(origin?: { x: number; y: number }) {
  const next = document.documentElement.dataset.theme === 'navy' ? 'dark' : 'navy';
  const apply = () => {
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
    track('theme_toggle', { theme: next });
  };
  if (origin) {
    document.documentElement.style.setProperty('--wipe-x', `${origin.x}px`);
    document.documentElement.style.setProperty('--wipe-y', `${origin.y}px`);
  }
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('theme-switching');
    document.startViewTransition(apply).finished.finally(() => document.documentElement.classList.remove('theme-switching'));
  } else apply();
}

/** 스포일러 가림막 */
function initSpoiler() {
  document.querySelectorAll<HTMLElement>('.spoiler:not([data-ready])').forEach((el) => {
    el.dataset.ready = '1';
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', '스포일러 보기');
    const open = () => el.classList.add('is-open');
    el.addEventListener('click', open);
    el.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && open());
  });
}

export function bootPage() {
  document.documentElement.classList.remove('no-js');
  initReveal();
  initPluck();
  initSpoiler();
}
