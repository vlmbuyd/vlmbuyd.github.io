/**
 * 기다리는 동안 보여 주는 행성이. 우아한테크코스 행성이가 구름 세 덩이를 차례로 남기며 날아갑니다.
 * 금방 끝나는 이동에서는 보이지 않도록 조금 늦게 나타납니다.
 */
import clsx from 'clsx';
import { vars } from '@/lib/css';
import s from './PlanetLoader.module.css';

const PARTS = ['p1', 'p2', 'p3', 'body'] as const;

export default function PlanetLoader({ label, className }: { label: string; className?: string }) {
  return (
    <div className={clsx(s.loader, className)} role="status" aria-live="polite">
      <span className={s.art} aria-hidden="true">
        {PARTS.map((part) => (
          <span
            key={part}
            className={clsx(s.part, s[part])}
            style={vars({ '--ink-mask': `url(/brand/wtc/fly-${part}.png)`, '--fill-mask': `url(/brand/wtc/fly-${part}-fill.png)` })}
          >
            <span className={s.fill} />
            <span className={s.ink} />
          </span>
        ))}
      </span>
      <span className={clsx(s.label, 'hand')}>
        {label}
        <span className={s.dots} aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>
      </span>
    </div>
  );
}
