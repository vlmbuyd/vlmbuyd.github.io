'use client';
/**
 * 소개 페이지 표지의 먹그림. 종이 질감은 멈춰 있고 작은 것만 살아 움직입니다.
 * - 눈: 가끔 깜빡이고, 평소에는 노트북 화면을 읽다가 마우스를 움직이면 그쪽을 봅니다.
 * - 머리 둘레의 가는 머리칼은 세 장을 번갈아 보여 손그림처럼 일렁이고, 손은 자판을 두드리고, 고양이는 꼬리를 흔듭니다.
 * 그림 겹은 scripts/ink/portrait.py 가 만듭니다. 화면 밖이거나 움직임 줄이기 설정이면 멈춥니다.
 */
import { useEffect, useRef } from 'react';
import s from './about.module.css';

const BOX = { x: -380, y: 40, width: 1460, height: 880 };
const Layer = ({ name, className }: { name: string; className?: string }) => <image {...BOX} href={`/about/me-${name}.webp`} className={className} />;
/** 깜빡이는 눈꺼풀의 순서와 한 장을 보여 주는 시간(ms) */
const BLINK = [['half', 60], ['shut', 90], ['half', 70], ['', 0]] as const;

export default function InkPortrait() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };
    const look = (x: number, y: number) => {
      svg.style.setProperty('--gx', `${x.toFixed(1)}px`);
      svg.style.setProperty('--gy', `${y.toFixed(1)}px`);
    };
    let on = false;
    let followed = 0;
    const blink = (step = 0) => {
      const [lid, ms] = BLINK[step];
      svg.dataset.lid = lid;
      if (lid) later(() => blink(step + 1), ms);
    };
    const idle = () => {
      if (!on) return;
      // 화면을 읽을 때는 오른쪽 아래를 보고, 가끔 이쪽을 돌아봅니다.
      if (performance.now() - followed > 2400) {
        if (Math.random() < 0.28) look(-9, 0);
        else look(1 + Math.random() * 5, 2 + Math.random() * 3);
      }
      if (Math.random() < 0.62) blink();
      later(idle, 1300 + Math.random() * 2100);
    };
    const onMove = (e: PointerEvent) => {
      if (!on || e.pointerType === 'touch') return;
      const m = svg.getScreenCTM();
      if (!m) return;
      const dx = e.clientX - (m.a * 372 + m.e);
      const dy = e.clientY - (m.d * 449 + m.f);
      const far = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, far / 160);
      followed = performance.now();
      look((dx / far) * 9 * k - 2, (dy / far) * 5 * k);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === on) return;
      on = e.isIntersecting;
      svg.dataset.live = String(on);
      timers.forEach(clearTimeout);
      timers.clear();
      svg.dataset.lid = '';
      if (on) later(idle, 900);
    });
    io.observe(svg);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <svg ref={ref} viewBox="-380 40 1460 880" className={s.ink} role="img" aria-label="검은 티셔츠를 입고 노트북을 보는 김예안과, 노트북 뒤에 앉은 고양이를 먹으로 그린 그림">
      <clipPath id="ink-eye">
        <path d="M341 443C350 430 374 428 390 446C387 459 378 465 366 464C355 462 346 455 341 443Z" />
      </clipPath>
      <Layer name="base" />
      <g className={s.eye}>
        <g clipPath="url(#ink-eye)">
          <rect x="330" y="420" width="70" height="52" className={s.white} />
          <g className={s.iris}>
            <ellipse cx="372" cy="447" rx="10" ry="15.5" />
            <ellipse cx="376" cy="440" rx="2.6" ry="3.6" className={s.white} />
          </g>
        </g>
        <path d="M335 446C345 429 374 424 393 445L399 449C393 449 389 448 386 445C372 433 351 434 335 446Z" className={s.lash} />
        <path d="M349 459C356 466 367 468 377 464M388 443l9-3M391 446l9 1" className={s.fine} />
      </g>
      <g className={s.half}>
        <path d="M334 447C343 426 377 421 394 444L390 452C374 447 354 447 340 453Z" className={s.white} />
        <path d="M337 451C352 443 376 443 390 451L398 454C391 455 387 455 384 453C370 448 352 449 337 451Z" className={s.lash} />
      </g>
      <g className={s.shut}>
        <path d="M333 448C343 424 378 420 396 444C392 462 380 469 366 469C352 468 340 460 333 448Z" className={s.white} />
        <path d="M338 454C350 464 374 466 389 455M388 456l8 5M380 460l5 6" className={s.fine} />
        <path d="M344 440C356 432 372 432 384 440" className={s.fine} />
      </g>
      <Layer name="bangs" />
      <g className={s.boil}>
        <Layer name="hair-1" />
        <Layer name="hair-2" />
        <Layer name="hair-3" />
      </g>
      <Layer name="tail" className={s.tail} />
      <Layer name="hand" className={s.hand} />
    </svg>
  );
}
