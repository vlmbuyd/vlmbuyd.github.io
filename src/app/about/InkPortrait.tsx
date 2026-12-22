'use client';
/**
 * 소개 페이지 표지의 먹그림. 바닥글에 앉아 있던 목도리 두른 작은 사람을 붓으로 크게 옮긴 모습입니다.
 * 노트북을 보며 자판을 두드리다 가끔 고개를 듭니다. 마우스를 움직이면 눈이 먼저 가고 고개가 뒤따라 그쪽을 봅니다.
 * 그림 겹은 scripts/ink/portrait.py 가 만들고, 몸짓은 inkRig.ts 가 WebGL 로 휘어 그립니다. 눈과 노트북의 사과 불빛만 그 위에 SVG 로 얹습니다.
 * 준비되기 전, WebGL 이 없을 때, 움직임 줄이기 설정에서는 멈춘 그림이 보입니다. 화면 밖에서는 쉽니다.
 */
import { useEffect, useRef } from 'react';
import { makeRig, type Pose } from './inkRig';
import s from './about.module.css';

const BOX = { x: 0, y: -30, width: 1080, height: 920 };
const LAYERS = ['tail', 'base', 'head', 'ribbon', 'wrap', 'arm'];

export default function InkPortrait() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const eye = useRef<SVGGElement>(null);
  const glow = useRef<SVGGElement>(null);

  useEffect(() => {
    const [el, cv] = [box.current, canvas.current];
    if (!el || !cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let rig: Awaited<ReturnType<typeof makeRig>> = null;
    let raf = 0;
    let last = 0;
    let seen = false;
    let dead = false;
    const [dot, arc] = [eye.current!.children[0], eye.current!.children[1]];

    const show = ({ nod, dx, dy, open, up, glance, glow: light }: Pose) => {
      eye.current!.setAttribute('transform', `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${nod.toFixed(2)} 306 352)`);
      // 뜬 눈은 감길수록 납작해지고, 내려다보는 눈은 깜박일 때 살짝 펴집니다.
      dot.setAttribute('visibility', up ? 'visible' : 'hidden');
      arc.setAttribute('visibility', up ? 'hidden' : 'visible');
      if (up) {
        dot.setAttribute('cx', (391 + glance[0] * 4).toFixed(2));
        dot.setAttribute('cy', (248 + glance[1] * 3 + (1 - open) * 4).toFixed(2));
        dot.setAttribute('rx', (10 - open * 3).toFixed(2));
        dot.setAttribute('ry', (1.8 + open * 7.6).toFixed(2));
      } else arc.setAttribute('d', `M372 ${(253 - open * 2).toFixed(1)}Q390 ${(257 + open * 8).toFixed(1)} 408 ${(252 - open * 2).toFixed(1)}`);
      glow.current!.style.opacity = (0.72 + light * 0.28).toFixed(3);
    };
    const frame = (now: number) => {
      raf = seen && rig && !dead ? requestAnimationFrame(frame) : 0;
      if (!rig || document.querySelector('[data-settling]')) return;
      show(rig.draw(last ? (now - last) / 1000 : 0));
      last = now;
      el.dataset.on = '';
    };
    const wake = () => {
      last = 0;
      if (seen && rig && !raf && !dead) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      wake();
    });
    io.observe(el);
    makeRig(cv)
      .then((r) => {
        rig = r;
        wake();
      })
      .catch(() => {});

    const onMove = (e: PointerEvent) => {
      if (!seen || !rig || e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect();
      const k = r.width / BOX.width;
      const dx = e.clientX - (r.left + 392 * k);
      const dy = e.clientY - (r.top + 278 * k);
      const far = Math.hypot(dx, dy) || 1;
      rig.gaze(Math.max(-19, Math.min(9, (Math.atan2(dy, Math.abs(dx) + 120) * 180) / Math.PI * 0.42 - 3)), 2.2, dx / far, dy / far);
    };
    const lost = () => {
      rig = null;
      delete el.dataset.on;
    };
    cv.addEventListener('webglcontextlost', lost);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      cv.removeEventListener('webglcontextlost', lost);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div ref={box} className={s.ink}>
      <svg viewBox="0 -30 1080 920" role="img" aria-label="노란 목도리를 두르고 무릎을 세워 앉아 사과 로고가 빛나는 검은 노트북을 보는 사람과, 곁에 앉은 삼색 고양이를 붓으로 그린 그림">
        {LAYERS.map((name) => (
          <image key={name} {...BOX} href={`/about/me-${name}.webp`} />
        ))}
      </svg>
      <canvas ref={canvas} aria-hidden="true" />
      <svg viewBox="0 -30 1080 920" className={s.over} aria-hidden="true">
        <defs>
          <radialGradient id="apple-glow">
            <stop offset="0" className={s.lit} stopOpacity="0.6" />
            <stop offset="0.36" className={s.lit} stopOpacity="0.3" />
            <stop offset="1" className={s.lit} stopOpacity="0" />
          </radialGradient>
        </defs>
        <g ref={glow} className={s.glow}>
          <ellipse cx="718" cy="356" rx="54" ry="68" transform="rotate(14 718 356)" fill="url(#apple-glow)" />
        </g>
        <g ref={eye} className={s.eye}>
          <ellipse cx="391" cy="248" rx="7" ry="9.4" visibility="hidden" />
          <path d="M372 251Q390 265 408 250" />
        </g>
      </svg>
    </div>
  );
}
