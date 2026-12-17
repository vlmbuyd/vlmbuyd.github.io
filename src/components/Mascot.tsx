import clsx from 'clsx';
import s from './Mascot.module.css';

/**
 * 김예안의 표식.
 * 어릴 적 게임판을 그리던 종이 한 장, 그 위에 연필로 한 번에 그은 예안의 y.
 * 모서리 한 귀퉁이는 접혀 있고, 마우스를 올리면 y를 다시 긋습니다.
 */
export default function Mascot({ size = 44, mood = 'idle', className }: { size?: number; mood?: 'idle' | 'still'; className?: string }) {
  return (
    <svg className={clsx(s.mascot, mood === 'idle' && s.idle, className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g filter="url(#pencil-mark)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g className={s.sheet} stroke="currentColor" strokeWidth="3">
          <path d="M12 13.5C21 12.6 31 12.2 41 12.4L52.5 23.6C52.8 33 52.4 43 51.6 53.2C39 54.2 25 54.3 13.2 53.6C12.2 40 11.8 26 12 13.5Z" />
          <path className={s.fold} fill="var(--accent)" d="M41 12.4L41.6 23.9L52.5 23.6Z" />
        </g>
        <path
          className={s.stroke}
          pathLength={100}
          stroke="var(--accent)"
          strokeWidth="3.8"
          d="M21.5 27.5C22.6 33.6 25.4 37 29.4 37C33.2 37 35.3 33.4 36.2 27.2M36.2 27.2C36.6 34.5 36.4 41 34.6 45C32.6 49.4 27.6 49.8 24.6 46.8M24.6 46.8C33 43.4 46 41.6 59 43.2"
        />
      </g>
    </svg>
  );
}
