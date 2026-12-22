'use client';
/**
 * 소개 페이지 표지의 먹그림. 바닥글에 앉아 있던 목도리 두른 작은 사람을 붓으로 크게 옮긴 모습입니다.
 * - 평소에는 노트북을 보며 자판을 두드리고, 가끔 고개를 듭니다. 마우스를 움직이면 고개를 들어 그쪽을 봅니다.
 * - 목도리 자락과 고양이 꼬리는 바람에 조금씩 흔들립니다.
 * 그림 겹은 scripts/ink/portrait.py 가 만듭니다. 화면 밖이거나 움직임 줄이기 설정이면 멈춥니다.
 */
import { useEffect, useRef } from 'react';
import s from './about.module.css';

const BOX = { x: 0, y: -30, width: 1080, height: 920 };
const Layer = ({ name, className }: { name: string; className?: string }) => <image {...BOX} href={`/about/me-${name}.webp`} className={className} />;

export default function InkPortrait() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let on = false;
    let timer = 0;
    const read = () => {
      svg.style.removeProperty('--nod');
      delete svg.dataset.look;
      timer = window.setTimeout(() => look(-7 - Math.random() * 7, 1400 + Math.random() * 1200), 4200 + Math.random() * 3600);
    };
    /** 고개를 deg 만큼 들고 ms 뒤에 다시 읽습니다. */
    const look = (deg: number, ms: number) => {
      window.clearTimeout(timer);
      svg.style.setProperty('--nod', `${deg.toFixed(1)}deg`);
      svg.dataset.look = '';
      timer = window.setTimeout(() => {
        svg.dataset.look = 'shut';
        timer = window.setTimeout(read, 130);
      }, ms);
    };
    const onMove = (e: PointerEvent) => {
      const m = on && e.pointerType !== 'touch' && svg.getScreenCTM();
      if (!m) return;
      const dx = Math.abs(e.clientX - (m.a * 390 + m.e)) + 120;
      const dy = e.clientY - (m.d * 250 + m.f);
      look(Math.max(-19, Math.min(9, (Math.atan2(dy, dx) * 180) / Math.PI * 0.42 - 3)), 2200);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === on) return;
      on = e.isIntersecting;
      svg.dataset.live = String(on);
      window.clearTimeout(timer);
      if (on) read();
    });
    io.observe(svg);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <svg ref={ref} viewBox="0 -30 1080 920" className={s.ink} role="img" aria-label="노란 목도리를 두르고 무릎을 세워 앉아 노트북을 보는 사람과, 곁에 앉은 삼색 고양이를 붓으로 그린 그림">
      <Layer name="tail" className={s.catTail} />
      <Layer name="base" />
      <g className={s.head}>
        <Layer name="head" />
        <path d="M372 251Q390 265 408 250" className={s.down} />
        <ellipse cx="392" cy="247" rx="7" ry="9.5" className={s.up} />
        <path d="M382 248L404 246" className={s.shut} />
      </g>
      <Layer name="ribbon" className={s.ribbon} />
      <Layer name="wrap" />
      <Layer name="arm" className={s.arm} />
    </svg>
  );
}
