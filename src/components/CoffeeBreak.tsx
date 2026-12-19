/**
 * 우아한테크코스 활동 페이지의 구분선. 연필 줄 끝에 행성이 둘이 커피를 들고 나란히 앉아 있습니다.
 * 평소에는 가만히 있고, 마우스를 올렸을 때만 두 잔에서 김이 모락모락 피어오릅니다.
 */
import clsx from 'clsx';
import Planet from './Planet';
import PluckLine from './PluckLine';
import s from './CoffeeBreak.module.css';

/** 김 줄기. 그림(436 x 240) 좌표로, 왼쪽 잔과 오른쪽 잔 위에 두 줄씩. */
const STEAM = [
  'M90 118q-7-11 0-22t0-24',
  'M106 116q7-11 0-22t0-20',
  'M352 150q-7-11 0-22t0-24',
  'M368 148q7-11 0-22t0-20',
];

export default function CoffeeBreak({ className }: { className?: string }) {
  return (
    <div className={clsx(s.wrap, className)} data-reveal="" aria-hidden="true">
      <PluckLine tone="quiet" className={s.line} />
      <span className={s.pair}>
        <Planet id="coffeepair" width="100%" ink="var(--graphite)" fill="#819be1" sketch />
        <svg className={s.steam} viewBox="0 0 436 240">
          {STEAM.map((d, i) => (
            <path key={d} d={d} pathLength={1} style={{ animationDelay: `${i * 0.35}s` }} />
          ))}
        </svg>
      </span>
    </div>
  );
}
