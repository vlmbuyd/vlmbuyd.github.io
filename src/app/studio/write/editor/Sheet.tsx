'use client';

import clsx from 'clsx';
import s from '../write.module.css';

/** 가운데(휴대폰에서는 아래)에서 올라오는 창 */
export default function Sheet({ title, onClose, children, wide, fit }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean; fit?: boolean }) {
  return (
    <div className={s.sheet} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={clsx(s.sheetCard, wide && s.wide, fit && s.fit)}>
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
