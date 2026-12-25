'use client';
/**
 * 누르면 아래로 펼쳐지는 한 줄. 스크립트가 없어도 <details> 그대로 열리고, 있으면 높이를 부드럽게 잇습니다.
 * 닫히는 동안에는 data-closing 을 달아, 속이 먼저 옅어지고 자리가 뒤따라 접힙니다.
 */
import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import s from './Unfold.module.css';

type Props = { id: string; summary: ReactNode; children: ReactNode; className?: string; summaryClassName?: string; name?: string };

export default function Unfold({ id, summary, children, className, summaryClassName, name }: Props) {
  const root = useRef<HTMLDetailsElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const motion = useRef<Animation | null>(null);

  // 다른 페이지에서 #id 로 들어오면 펼친 채로 보여 줍니다.
  useEffect(() => {
    const open = () => {
      if (location.hash === `#${id}` && root.current) root.current.open = true;
    };
    open();
    window.addEventListener('hashchange', open);
    return () => {
      window.removeEventListener('hashchange', open);
      motion.current?.cancel();
    };
  }, [id]);

  const turn = (e: MouseEvent) => {
    const el = root.current;
    const inner = box.current;
    if (!el || !inner || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    // 움직이는 도중에 다시 누르면 지금 높이에서 방향만 바꿉니다.
    const open = !el.open || 'closing' in el.dataset;
    const from = el.open ? inner.offsetHeight : 0;
    motion.current?.cancel();
    el.open = true;
    if (open) delete el.dataset.closing;
    else el.dataset.closing = '';
    el.dataset.moving = '';
    const full = inner.offsetHeight;
    const run = inner.animate([{ height: `${from}px` }, { height: `${open ? full : 0}px` }], {
      duration: Math.min(620, 360 + full * 0.3),
      easing: getComputedStyle(el).getPropertyValue('--ease-in-out').trim() || 'ease-in-out',
      fill: 'forwards',
    });
    motion.current = run;
    run.onfinish = () => {
      if (!open) el.open = false;
      delete el.dataset.closing;
      delete el.dataset.moving;
      run.cancel();
    };
  };

  return (
    <details ref={root} id={id} className={`${s.item} ${className ?? ''}`}>
      <summary className={`${s.summary} ${summaryClassName ?? ''}`} onClick={turn} data-ph="project_talk" data-ph-talk={name ?? id}>
        {summary}
        <svg className={s.plus} viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 3.8 L10.2 16.2 M3.8 10.2 L16.2 9.9" />
        </svg>
      </summary>
      <div ref={box} className={s.box}>
        <div className={s.inner}>{children}</div>
      </div>
    </details>
  );
}
