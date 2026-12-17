'use client';
/** 긴 일기는 앞부분만 보여 주고, 누르면 끝까지 펼칩니다. */
import { useState, type ReactNode } from 'react';
import s from './notebook.module.css';

export default function Fold({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={s.fold} data-open={open || undefined}>
      {children}
      {!open && (
        <button type="button" className={s.more} onClick={() => setOpen(true)}>
          이어서 읽기
        </button>
      )}
    </div>
  );
}
