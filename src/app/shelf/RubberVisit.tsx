'use client';
/**
 * 감상평에 가끔 들르는 고무 인간. 전체 글의 책꽂이에서 노는 그 손님이고, 몸짓(rubberPlay)도 같습니다.
 * 바깥에서 팔을 늘려 카드 하나를 붙잡고 튕겨 들어와, 카드 아래 연필 줄 위에서 김을 뿜다가 다른 카드를 툭 치고 사라집니다.
 * 늘 있지 않습니다. 감상평을 보고 몇 초 지나 한 번 나오고, 그다음에는 한참 뜸을 들입니다. 카드에 손이나 초점이 닿아 있으면 기다립니다.
 * 화면 밖이거나, 좁은 화면이거나, 움직임 줄이기를 켰으면 오지 않습니다. 주소에 ?guest=rubber 를 붙이면 바로 나옵니다(확인용).
 */
import { useEffect, useRef, type ReactNode } from 'react';
import Rubber from '@/components/Rubber';
import { playRubber } from '@/components/rubberPlay';
import s from './RubberVisit.module.css';

const WIDTH = 92;
/** 첫 손님까지, 그리고 다녀간 뒤 다시 올 때까지 기다리는 시간(ms) */
const FIRST = [6000, 10000];
const AGAIN = [45000, 80000];
const between = ([a, b]: number[]) => a + Math.random() * (b - a);

export default function RubberVisit({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const guest = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const [root, ground, el] = [box.current!, stage.current!, guest.current!];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const now = new URLSearchParams(location.search).get('guest') === 'rubber';
    const running = new Set<Animation>();
    let [timer, visit, seen, first] = [0, 0, false, true];

    const clear = () => {
      running.forEach((a) => a.cancel());
      running.clear();
    };
    const leave = () => {
      window.clearTimeout(timer);
      visit++;
      clear();
    };
    const later = (span: number[]) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(come, now ? 600 : between(span));
    };
    async function come() {
      const cards = [...root.querySelectorAll<HTMLElement>('li')];
      const base = ground.getBoundingClientRect();
      const rects = cards.map((c) => c.getBoundingClientRect());
      // 줄에 가장 가까운 카드들. 바깥쪽 카드를 붙잡고 안쪽 카드를 칩니다.
      const low = rects.map((r, i) => ({ r, i })).filter(({ r }) => base.bottom - r.bottom < 260);
      const floor = base.bottom;
      if (!seen || document.hidden || floor > innerHeight + 40 || root.matches(':has(a:hover, a:focus-visible)') || low.length < 2 || innerWidth <= 720) return later([8000, 14000]);
      const right = low.reduce((a, b) => (b.r.right > a.r.right ? b : a));
      const left = low.reduce((a, b) => (b.r.left < a.r.left ? b : a));
      const mine = ++visit;
      const gone = () => mine !== visit;
      const play = async (to: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions) => {
        if (gone() || !to) return;
        const a = to.animate(frames, { fill: 'forwards', ...options });
        running.add(a);
        await a.finished.catch(() => {});
      };
      // 오른쪽 바깥에서 들어와 왼쪽을 봅니다. 그림이 뒤집히므로 안쪽이 +x 입니다.
      const x = (px: number) => base.right - px;
      const shot = (i: number) => cards[i].querySelector('a > span')!.getBoundingClientRect();
      const [near, far] = [shot(right.i), shot(left.i)];
      first = false;
      await playRubber({
        el,
        width: WIDTH,
        high: base.height,
        spot: (x(near.left) + x(far.right)) / 2 - 40,
        grip: [x(near.right) + near.width * 0.3, near.bottom - floor - 14],
        target: [x(far.right) + 12, Math.min(-52, far.bottom - floor - 26)],
        play,
        wait: (ms) => new Promise<void>((done) => window.setTimeout(done, ms)),
        gone,
        onGrab: (nudge) => nudge(cards[right.i], -3, -1),
        onLand: (nudge) => cards.forEach((c, i) => nudge(c, 0, i % 2 ? 0.6 : -0.6, 380)),
        onHit: (nudge) => nudge(cards[left.i], -9, -1.4, 620),
      });
      if (gone()) return;
      clear();
      later(AGAIN);
    }

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === seen) return;
      seen = e.isIntersecting;
      if (seen) later(first ? FIRST : AGAIN);
      else leave();
    });
    io.observe(ground);
    return () => {
      io.disconnect();
      leave();
    };
  }, []);

  return (
    <div className={s.box} ref={box}>
      {children}
      <div className={s.stage} ref={stage} aria-hidden="true">
        <div className={s.guest} ref={guest} style={{ width: WIDTH }}>
          <Rubber />
        </div>
      </div>
      {/* 발을 딛는 연필 줄. 거미줄 손님이 이 자리에는 매달리지 않게 높이를 둡니다. */}
      <svg className={s.floor} viewBox="0 0 900 80" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 77.4Q210 75.800 450 77.200T900 76.600" />
      </svg>
    </div>
  );
}
