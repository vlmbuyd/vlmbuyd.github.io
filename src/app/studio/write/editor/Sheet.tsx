'use client';

import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { useLeave } from '../lib/leave';
import s from '../write.module.css';

/** 가운데(휴대폰에서는 아래)에서 올라오는 창 */
export default function Sheet({ title, onClose, children, wide, fit }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean; fit?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  useLeave(root);
  // 커서가 본문에 남아 있으면 창 뒤에서 글이 써지고 Esc 도 듣지 않습니다. 닫으면 쓰던 자리로 돌려놓습니다.
  useEffect(() => {
    const before = document.activeElement;
    if (!card.current?.contains(before)) card.current?.focus({ preventScroll: true });
    return () => {
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div
      ref={root}
      className={s.sheet}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented || e.nativeEvent.isComposing) return;
        e.stopPropagation();
        onClose();
      }}
    >
      <div ref={card} tabIndex={-1} className={clsx(s.sheetCard, wide && s.wide, fit && s.fit)}>
        <header className={s.panelHead}>
          <h2>{title}</h2>
          <button type="button" className={s.close} onClick={onClose} aria-label={`${title} 닫기`}>
            ✕
          </button>
        </header>
        <div className={s.panelBody}>{children}</div>
      </div>
    </div>
  );
}
