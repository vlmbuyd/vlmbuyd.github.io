'use client';
/**
 * 누르면 아래로 펼쳐지는 한 줄. 높이를 잇는 움직임은 사이트의 모든 <details> 와 같은 것(src/scripts/unfold.ts)을 씁니다.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import s from './Unfold.module.css';

type Props = { id: string; summary: ReactNode; children: ReactNode; className?: string; summaryClassName?: string; name?: string };

export default function Unfold({ id, summary, children, className, summaryClassName, name }: Props) {
  const root = useRef<HTMLDetailsElement>(null);

  // 다른 페이지에서 #id 로 들어오면 펼친 채로 보여 줍니다.
  useEffect(() => {
    const open = () => {
      if (location.hash === `#${id}` && root.current) root.current.open = true;
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, [id]);

  return (
    <details ref={root} id={id} className={`${s.item} ${className ?? ''}`}>
      <summary className={`${s.summary} ${summaryClassName ?? ''}`} data-ph="project_talk" data-ph-talk={name ?? id}>
        {summary}
        <svg className={s.plus} viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 3.8 L10.2 16.2 M3.8 10.2 L16.2 9.9" />
        </svg>
      </summary>
      <div>{children}</div>
    </details>
  );
}
