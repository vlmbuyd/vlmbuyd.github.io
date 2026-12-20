'use client';
import { lineBreaks } from '@/components/Lines';
/**
 * 실제 화면을 사진 더미처럼 겹쳐 둡니다. 맨 위 장을 넘기면 옆으로 빠졌다가 더미 맨 아래로 들어가고,
 * 다음 장이 올라옵니다. 손글씨 목차를 누르면 그 장을 바로 맨 위로 꺼냅니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import Screen from './Screen';
import { vars } from '@/lib/css';
import { track } from '@/scripts/analytics';
import s from './ShotDeck.module.css';

type Shot = { src: string; alt: string; caption?: string };
type Frame = 'browser' | 'phone' | 'app' | 'bare';

const still = (src: string) => src.replace(/\.mp4$/, '.webp');
const TILT = [-1.2, 2.4, -3.2, 3.6, -2.2, 1.6];

export default function ShotDeck({ shots, frame = 'browser', name }: { shots: Shot[]; frame?: Frame; name: string }) {
  const [order, setOrder] = useState(() => shots.map((_, i) => i));
  const [leaving, setLeaving] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const top = order[0];

  const bringToTop = useCallback(
    (target: number, how: string) => {
      if (target === top || leaving !== null) return;
      track('shot_flip', { project: name, to: target + 1, how });
      setLeaving(top);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setOrder((o) => {
          const at = o.indexOf(target);
          return [...o.slice(at), ...o.slice(0, at)];
        });
        setLeaving(null);
      }, 280);
    },
    [top, leaving, name],
  );
  const next = () => bringToTop(order[1] ?? top, 'next');
  const prev = () => bringToTop(order[order.length - 1], 'prev');

  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (shots.length === 0) return null;
  const current = shots[top];

  return (
    <section className={clsx(s.deck, s[frame])} aria-label={`${name} 실제 화면`} aria-roledescription="화면 넘겨 보기">
      <div
        className={s.pile}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') next();
          if (e.key === 'ArrowLeft') prev();
        }}
      >
        {shots.map((sh, i) => {
          const depth = order.indexOf(i);
          const isTop = depth === 0;
          return (
            <div
              key={sh.src}
              className={clsx(s.card, isTop && s.isTop, leaving === i && s.isLeaving)}
              style={vars({ '--depth': depth, '--tilt': `${TILT[i % TILT.length]}deg`, zIndex: leaving === i ? 50 : shots.length - depth })}
              aria-hidden={!isTop}
            >
              {isTop ? (
                <Screen src={sh.src} alt={sh.alt} frame={frame} eager />
              ) : (
                <Screen src={still(sh.src)} alt="" frame={frame} />
              )}
              {!isTop && (
                <button type="button" className={s.peek} tabIndex={-1} onClick={() => bringToTop(i, 'peek')} aria-label={`${sh.caption ?? sh.alt} 보기`} />
              )}
            </div>
          );
        })}
      </div>

      <div className={s.side}>
        <p className={clsx(s.count, 'mono')}>
          {String(order[0] + 1).padStart(2, '0')} / {String(shots.length).padStart(2, '0')}
        </p>
        <p className={clsx(s.caption, 'hand')} aria-live="polite" data-page-field={current.caption != null ? `shots.${top}.caption` : undefined}>
          {lineBreaks(current.caption ?? current.alt)}
        </p>
        <ol className={s.index}>
          {shots.map((sh, i) => (
            <li key={sh.src}>
              <button type="button" className={clsx(s.indexItem, i === top && s.on)} onClick={() => bringToTop(i, 'index')} aria-current={i === top}>
                <span className="mono">{String(i + 1).padStart(2, '0')}</span>
                <span data-page-field={sh.caption != null ? `shots.${i}.caption` : undefined}>{lineBreaks(sh.caption ?? sh.alt)}</span>
              </button>
            </li>
          ))}
        </ol>
        {shots.length > 1 && (
          <div className={s.controls}>
            <button type="button" onClick={prev} aria-label="이전 화면">
              ←
            </button>
            <button type="button" onClick={next} className={s.nextBtn}>
              다음 장 넘기기 →
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
