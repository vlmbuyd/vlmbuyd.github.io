'use client';
/**
 * 안에 든 .jitter-piece 그림이 손그림 애니메이션처럼 지글거리게 감쌉니다. (움직임은 global.css 의 jitter-on-hover)
 * 마우스는 올려 둔 동안 지글거리고, 마우스가 없는 화면에서는 톡 치면 잠깐 지글거렸다가 멈춥니다.
 * 터치 화면의 :hover 는 손을 떼도 남아 계속 떨리므로, 그쪽은 data-jitter 로만 움직입니다.
 */
import clsx from 'clsx';
import { useEffect, useRef, useState, type ReactNode } from 'react';

const TAP_MS = 1600;

export default function Jitter({ className, children }: { className?: string; children: ReactNode }) {
  const [on, setOn] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <span
      className={clsx('jitter-on-hover', className)}
      data-jitter={on ? '' : undefined}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse') return;
        setOn(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setOn(false), TAP_MS);
      }}
    >
      {children}
    </span>
  );
}
