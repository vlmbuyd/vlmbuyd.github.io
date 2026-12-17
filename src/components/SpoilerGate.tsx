'use client';
import { useState } from 'react';
import clsx from 'clsx';
import s from './SpoilerGate.module.css';

/** 감상문 스포일러 가림막 */
export default function SpoilerGate({ html }: { html: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={clsx(s.gate, open && s.open)}>
      {!open && (
        <div className={s.cover}>
          <p className={clsx(s.note, 'hand')}>잠깐, 이 글에는 줄거리와 결말이 나옵니다.</p>
          <p className="muted">아직 보지 않았다면 여기까지만 읽어도 괜찮습니다.</p>
          <button type="button" className={s.btn} data-ph="spoiler_reveal" onClick={() => setOpen(true)}>
            그래도 읽을게요
          </button>
        </div>
      )}
      <div className={clsx('prose', s.content)} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
