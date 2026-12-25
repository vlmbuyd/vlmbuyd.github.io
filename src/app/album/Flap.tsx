'use client';
/**
 * 공항 출발 안내판처럼 글자가 한 칸씩 접히며 넘어가는 글씨. 바뀐 칸만 넘어갑니다.
 * 화면 읽기 도구에는 칸으로 나누지 않은 글 그대로 읽힙니다.
 */
import { useState } from 'react';
import s from './flap.module.css';

function Cell({ ch, order }: { ch: string; order: number }) {
  const [at, setAt] = useState({ now: ch, old: ' ', turn: 1 });
  if (at.now !== ch) setAt({ now: ch, old: at.now, turn: at.turn + 1 });
  const { now, old, turn } = at;
  if (now === '/') return <span className={s.slash}>/</span>;
  if (!now.trim() && !old.trim()) return <span className={s.gap} />;
  return (
    <span className={s.cell} style={{ '--at': `${order * 45}ms` } as React.CSSProperties}>
      <span className={s.size}>{now}</span>
      <span className={s.top}><i>{now}</i></span>
      <span className={s.low}><i>{old}</i></span>
      <span key={`a${turn}`} className={`${s.top} ${s.fall}`}><i>{old}</i></span>
      <span key={`b${turn}`} className={`${s.low} ${s.rise}`}><i>{now}</i></span>
    </span>
  );
}

export default function Flap({ text, className }: { text: string; className?: string }) {
  return (
    <span className={`${s.flap} ${className ?? ''}`}>
      <span className="sr-only">{text}</span>
      <span className={s.cells} aria-hidden="true">
        {[...text].map((ch, i) => <Cell key={i} ch={ch} order={i} />)}
      </span>
    </span>
  );
}
