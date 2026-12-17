import { initPluck } from './pluck';
import { initAnalytics, track } from './analytics';

initAnalytics();

/** 화면에 들어오면 .is-in 을 붙여 등장 애니메이션을 시작합니다. */
function initReveal() {
  const targets = document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in), [data-draw]:not(.is-in)');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((t) => t.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  targets.forEach((t) => io.observe(t));
}

/** 어두운 화면이 기본입니다. 밝은 화면을 고르면 기억해 둡니다. */
function initTheme() {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    if (btn.dataset.ready) return;
    btn.dataset.ready = '1';
    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      const apply = () => {
        document.documentElement.dataset.theme = next;
        localStorage.setItem('theme', next);
        track('theme_toggle', { theme: next });
      };
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.documentElement.classList.add('theme-switching');
        document.startViewTransition(apply).finished.finally(() =>
          document.documentElement.classList.remove('theme-switching'),
        );
      } else apply();
    });
  });
}

/** 읽는 위치 표시 */
function initProgress() {
  const bar = document.querySelector<HTMLElement>('[data-progress]');
  if (!bar) return;
  const article = document.querySelector<HTMLElement>('[data-article]');
  const update = () => {
    const el = article ?? document.body;
    const rect = el.getBoundingClientRect();
    const total = rect.height - window.innerHeight;
    const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
    bar.style.transform = `scaleX(${p})`;
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  document.addEventListener('astro:before-swap', () => window.removeEventListener('scroll', update), { once: true });
}

/** 목차: 지금 읽는 제목을 표시합니다. */
function initToc() {
  const links = document.querySelectorAll<HTMLAnchorElement>('[data-toc] a');
  if (!links.length) return;
  const map = new Map<string, HTMLAnchorElement>();
  links.forEach((a) => map.set(decodeURIComponent(a.hash.slice(1)), a));
  const headings = [...map.keys()]
    .map((id) => document.getElementById(id))
    .filter((h): h is HTMLElement => !!h);
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.classList.remove('is-active'));
        map.get(e.target.id)?.classList.add('is-active');
      }
    },
    { rootMargin: '-20% 0px -70% 0px' },
  );
  headings.forEach((h) => io.observe(h));
}

/** 스포일러 가림막 */
function initSpoiler() {
  document.querySelectorAll<HTMLElement>('[data-spoiler]').forEach((gate) => {
    const btn = gate.querySelector('button');
    btn?.addEventListener('click', () => gate.classList.add('is-open'), { once: true });
  });
  document.querySelectorAll<HTMLElement>('.spoiler').forEach((el) => {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', '스포일러 보기');
    const open = () => el.classList.add('is-open');
    el.addEventListener('click', open);
    el.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && open());
  });
}

/** 분류 필터: 알약 배경을 옮기고 filter-change 이벤트를 보냅니다. */
function initFilters() {
  document.querySelectorAll<HTMLElement>('[data-filter]').forEach((filter) => {
    if (filter.dataset.ready) return;
    filter.dataset.ready = '1';
    const pill = filter.querySelector<HTMLElement>('.pill')!;
    const buttons = [...filter.querySelectorAll<HTMLButtonElement>('button[data-value]')];
    const move = (btn: HTMLButtonElement, instant = false) => {
      if (instant) pill.style.transition = 'none';
      pill.style.width = `${btn.offsetWidth}px`;
      pill.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop - 5}px)`;
      if (instant) requestAnimationFrame(() => (pill.style.transition = ''));
    };
    const select = (btn: HTMLButtonElement, instant = false) => {
      buttons.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      move(btn, instant);
      filter.dispatchEvent(new CustomEvent('filter-change', { detail: btn.dataset.value, bubbles: true }));
    };
    buttons.forEach((b) =>
      b.addEventListener('click', () => {
        select(b);
        const url = new URL(location.href);
        if (b.dataset.value === 'all') url.searchParams.delete('c');
        else url.searchParams.set('c', b.dataset.value!);
        history.replaceState(history.state, '', url);
      }),
    );
    const initial = new URL(location.href).searchParams.get('c');
    const start = buttons.find((b) => b.dataset.value === initial) ?? buttons[0];
    select(start, true);
    new ResizeObserver(() => move(buttons.find((b) => b.getAttribute('aria-selected') === 'true')!, true)).observe(filter);
  });
}

function boot() {
  document.documentElement.classList.remove('no-js');
  initTheme();
  initFilters();
  initReveal();
  initPluck();
  initProgress();
  initToc();
  initSpoiler();
}

document.addEventListener('astro:page-load', boot);
