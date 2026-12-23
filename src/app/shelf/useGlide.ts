import { useLayoutEffect, useRef, type RefObject } from 'react';

/** 한 프레임마다 남은 거리의 얼마를 따라가는지. 작을수록 천천히 미끄러집니다. */
const FOLLOW = 0.09;
/** 처음 보일 때 책이 한 권씩 들어오는 간격과 한 권이 자리 잡는 시간 */
const STEP = 46;
const SETTLE = 1000;
/** 책이 펼쳐지는 동안에는 칸 폭이 계속 바뀌므로 그만큼 더 따라갑니다. */
const OPENING = 760;
/** 휠이 이만큼 쉬면 새로 굴린 것으로 봅니다. */
const PAUSE = 220;
/** 펼친 책이 끝에 닿아도 옆 책을 이만큼 보여 줍니다. */
const PEEK = 92;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (rate: number, dt: number) => 1 - Math.pow(1 - rate, dt / 16.67);
const out = (t: number) => 1 - Math.pow(1 - t, 4);

type Glide = { moving: () => boolean };
type Options = { strip: RefObject<HTMLElement | null>; track: RefObject<HTMLElement | null>; active: number; intro: boolean; onRest: (i: number) => void };

/**
 * 책이 많아 한 줄을 넘치는 책장을 부드럽게 옆으로 밀어 줍니다.
 * - 휠을 굴리면 목표 자리까지 미끄러지듯 따라가고, 그동안 책 사이가 살짝 벌어졌다가 다시 모입니다.
 * - 끝에 걸친 책은 작고 어둡게 접혀 있다가 안으로 들어오며 제 크기로 살아납니다.
 * - 책장이 처음 보일 때는 책이 오른쪽에서 한 권씩 들어와 꽂힙니다.
 * 움직임 줄이기를 켜면 브라우저의 기본 스크롤만 씁니다.
 */
export function useGlide({ strip, track, active, intro, onRest }: Options) {
  const api = useRef<(Glide & { follow: () => void }) | null>(null);
  const now = useRef({ active, onRest });
  useLayoutEffect(() => {
    now.current = { active, onRest };
  });

  useLayoutEffect(() => {
    const rail = strip.current;
    const row = track.current;
    if (!rail || !row) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const books = () => row.children as HTMLCollectionOf<HTMLElement>;
    let [at, to, wrote] = [rail.scrollLeft, rail.scrollLeft, rail.scrollLeft];
    let [frame, last, until, shown] = [0, 0, 0, 0];
    let [following, rolled] = [false, false];
    let mouse: { x: number; y: number } | null = null;
    let [railWheel, pageWheel] = [-1e4, -1e4];

    const room = () => Math.max(0, row.offsetWidth - rail.clientWidth);

    /** 펼친 책이 화면 안에 다 들어오고, 양옆에 이어지는 책이 보이는 자리 */
    const reach = () => {
      const book = books()[now.current.active];
      if (!book) return;
      const view = rail.clientWidth;
      const peek = clamp((view - book.offsetWidth) / 2, 0, PEEK);
      const [start, end] = [book.offsetLeft - peek, book.offsetLeft + book.offsetWidth + peek];
      if (start < to) to = start;
      else if (end > to + view) to = end - view;
    };

    const paint = (t: number) => {
      const max = room();
      const view = rail.clientWidth;
      const lag = clamp(to - at, -260, 260);
      const spots = Array.from(books(), (el) => ({ el, x: el.offsetLeft - at, w: el.offsetWidth }));
      let busy = false;
      spots.forEach(({ el, x, w }, i) => {
        const right = clamp((view - x) / (Math.min(w, 96) + Math.min(56, max - at)), 0, 1);
        const left = clamp((x + w) / (Math.min(w, 96) + Math.min(56, at)), 0, 1);
        const open = el.dataset.open === 'true';
        const edge = max > 1 && !open ? Math.min(right, left) : 1;
        const seat = shown < 0 ? 0 : shown ? out(clamp((t - shown - Math.min(i, 14) * STEP) / SETTLE, 0, 1)) : 1;
        if (seat < 1) busy = true;
        const far = clamp(x / Math.max(1, view), -0.2, 1.2);
        const move = lag * 0.16 * (lag > 0 ? far : far - 1) + (1 - seat) * 130 + (1 - edge) * (right < left ? 14 : -14);
        const tall = (0.8 + 0.2 * out(edge)) * (0.86 + 0.14 * seat);
        const clear = (0.3 + 0.7 * edge) * seat;
        const still = Math.abs(move) < 0.05 && tall > 0.999 && clear > 0.999;
        el.style.transform = still ? '' : `translate3d(${move.toFixed(2)}px,0,0) scaleY(${tall.toFixed(4)})`;
        el.style.opacity = still ? '' : clear.toFixed(3);
      });
      return busy;
    };

    const clear = () => {
      for (const el of books()) el.style.transform = el.style.opacity = '';
    };

    const tick = (t: number) => {
      frame = 0;
      const dt = last ? Math.min(50, t - last) : 16.67;
      last = t;
      if (following) reach();
      to = clamp(to, 0, room());
      at += (to - at) * damp(FOLLOW, dt);
      if (Math.abs(to - at) < 0.25) at = to;
      if (Math.abs(rail.scrollLeft - at) > 0.01) {
        rail.scrollLeft = at;
        wrote = rail.scrollLeft;
      }
      const busy = paint(t);
      if (at !== to || busy || t < until) return run();
      last = 0;
      following = false;
      if (!rolled) return;
      // 굴리던 책장이 멈추면 마우스 아래에 온 책을 펼칩니다.
      rolled = false;
      if (!mouse) return;
      const hit = document.elementFromPoint(mouse.x, mouse.y);
      const i = Array.from(books()).findIndex((el) => el.contains(hit));
      if (i >= 0) now.current.onRest(i);
    };
    const run = () => {
      if (!frame && shown >= 0) frame = requestAnimationFrame(tick);
    };

    const onWheel = (e: WheelEvent) => {
      if (calm.matches || e.ctrlKey || room() < 2) return;
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? rail.clientWidth : 1;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      const by = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
      if (!by) return;
      // 페이지를 내리던 중에 책장이 마우스 아래로 지나가면 붙잡지 않습니다.
      if (!sideways && e.timeStamp - pageWheel < PAUSE) return;
      const next = clamp(to + by, 0, room());
      if (Math.abs(next - to) < 0.5) {
        // 끝까지 민 직후에는 페이지가 덜컥 내려가지 않게 한 박자 쉬고 넘겨줍니다.
        if (sideways || e.timeStamp - railWheel < PAUSE) e.preventDefault();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      railWheel = e.timeStamp;
      to = next;
      following = false;
      rolled = true;
      mouse = { x: e.clientX, y: e.clientY };
      run();
    };
    const onPage = (e: WheelEvent) => {
      if (!e.defaultPrevented) pageWheel = e.timeStamp;
    };
    // 손가락으로 밀거나 키보드로 옮긴 스크롤은 브라우저에 맡기고 자리만 따라갑니다.
    const onScroll = () => {
      if (calm.matches || Math.abs(rail.scrollLeft - wrote) < 1.5) return;
      at = to = wrote = rail.scrollLeft;
      following = rolled = false;
      run();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      // 책장이 미끄러지는 동안 지나친 책은 멈춘 뒤에 한 번만 고릅니다.
      if (at !== to && mouse && Math.hypot(mouse.x - e.clientX, mouse.y - e.clientY) > 2) rolled = true;
      mouse = { x: e.clientX, y: e.clientY };
    };
    const onLeave = () => {
      mouse = null;
      rolled = false;
    };

    const follow = () => {
      const max = room();
      if (calm.matches) {
        to = rail.scrollLeft;
        reach();
        rail.scrollLeft = at = wrote = clamp(to, 0, max);
        return;
      }
      following = true;
      until = performance.now() + OPENING;
      run();
    };
    api.current = { follow, moving: () => at !== to };

    // 아직 화면 밖에 있을 때만 책을 비워 두었다가 들어오는 순간 한 권씩 꽂습니다.
    let first = true;
    const seen = new IntersectionObserver(([entry]) => {
      const visible = entry.isIntersecting;
      if (first && !visible && intro && !calm.matches) {
        shown = -1;
        paint(0);
      }
      if (visible && shown < 0) {
        shown = performance.now();
        run();
      }
      if (visible) seen.disconnect();
      first = false;
    }, { threshold: 0.15 });
    seen.observe(rail);

    const size = new ResizeObserver(() => follow());
    size.observe(rail);
    const onCalm = () => {
      if (!calm.matches) return run();
      cancelAnimationFrame(frame);
      frame = shown = 0;
      clear();
    };
    calm.addEventListener('change', onCalm);
    rail.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('wheel', onPage, { passive: true });
    rail.addEventListener('scroll', onScroll, { passive: true });
    rail.addEventListener('pointermove', onMove, { passive: true });
    rail.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      size.disconnect();
      calm.removeEventListener('change', onCalm);
      rail.removeEventListener('wheel', onWheel);
      window.removeEventListener('wheel', onPage);
      rail.removeEventListener('scroll', onScroll);
      rail.removeEventListener('pointermove', onMove);
      rail.removeEventListener('pointerleave', onLeave);
      clear();
      api.current = null;
    };
  }, [strip, track, intro]);

  useLayoutEffect(() => api.current?.follow(), [active]);

  return { moving: () => api.current?.moving() ?? false };
}
