'use client';

import { useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { calm, useLeave } from '../lib/leave';
import s from '../write.module.css';

/** 잠깐 떴다 사라지는 작은 칸 */
export function Pop(props: HTMLAttributes<HTMLDivElement>) {
  const root = useRef<HTMLDivElement>(null);
  useLeave(root);
  return <div ref={root} {...props} />;
}
export function Toast({ children }: { children: ReactNode }) {
  return <Pop className={s.toast} role="status">{children}</Pop>;
}

/** 접었다 펼치는 목록. 펼치는 도중에 다시 접으면 그 높이에서 이어집니다. */
export function Unfold({ open, children }: { open: boolean; children: () => ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const was = useRef(open);
  const run = useRef<Animation>(undefined);
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  useLayoutEffect(() => {
    const el = box.current;
    if (was.current === open || !el) return;
    was.current = open;
    const moving = run.current;
    const from = moving ? { height: `${el.offsetHeight}px`, opacity: getComputedStyle(el).opacity } : { height: open ? '0px' : `${el.offsetHeight}px`, opacity: open ? '0' : '1' };
    moving?.cancel();
    if (calm()) {
      run.current = undefined;
      return open ? undefined : setShown(false);
    }
    const now = el.animate([{ ...from, overflow: 'hidden' }, { height: open ? `${el.scrollHeight}px` : '0px', opacity: open ? '1' : '0', overflow: 'hidden' }], {
      duration: open ? 300 : 220,
      easing: open ? 'cubic-bezier(0.32, 0.72, 0, 1)' : 'cubic-bezier(0.65, 0, 0.35, 1)',
      fill: 'forwards',
    });
    run.current = now;
    now.onfinish = () => {
      if (!open) setShown(false);
      else now.cancel();
      run.current = undefined;
    };
  }, [open, shown]);
  return shown ? <div ref={box} inert={!open}>{children()}</div> : null;
}
