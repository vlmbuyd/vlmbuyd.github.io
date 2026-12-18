'use client';
/**
 * 글자 아래에 연필 밑줄을 긋습니다. on 이 켜지면 왼쪽부터 그어지고, 꺼지면 지워집니다.
 * 여러 줄로 넘어가는 글자도 줄마다 같은 선이 그어집니다.
 */
import { useMemo, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import { underlinePath } from '@/lib/handmark';
import useInk from './useInk';
import s from './Sketch.module.css';

export default function InkText({ seed, on, children, className }: { seed: string; on: boolean; children: ReactNode; className?: string }) {
  const ink = useInk();
  const style = useMemo(() => {
    if (!ink) return undefined;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 12" preserveAspectRatio="none"><path fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="${underlinePath(seed)}"/></svg>`;
    return { '--ink-under': `url("data:image/svg+xml,${encodeURIComponent(svg)}")` } as CSSProperties;
  }, [ink, seed]);
  return (
    <span className={clsx(s.ink, on && s.inkOn, className)} style={style}>
      {children}
    </span>
  );
}
