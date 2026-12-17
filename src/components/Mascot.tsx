import clsx from 'clsx';
import s from './Mascot.module.css';

/**
 * 유월의 표식.
 * 어릴 적 게임판을 그리던 종이 한 장, 그 위에 연필로 한 번에 그은 6.
 * 6의 고리 안은 초여름 해처럼 색을 채웠고, 마우스를 올리면 6을 다시 긋습니다.
 */
export default function Mascot({ size = 44, mood = 'idle', className }: { size?: number; mood?: 'idle' | 'still'; className?: string }) {
  return (
    <svg className={clsx(s.mascot, mood === 'idle' && s.idle, className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g filter="url(#pencil-mark)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g className={s.sheet} stroke="currentColor" strokeWidth="3">
          <path d="M12 13.5C21 12.6 31 12.2 41 12.4L52.5 23.6C52.8 33 52.4 43 51.6 53.2C39 54.2 25 54.3 13.2 53.6C12.2 40 11.8 26 12 13.5Z" />
          <path className={s.fold} fill="var(--accent)" d="M41 12.4L41.6 23.9L52.5 23.6Z" />
        </g>
        <circle className={s.sun} cx="31.6" cy="41.2" r="4" fill="var(--accent)" stroke="none" />
        <path
          className={s.stroke}
          pathLength={100}
          stroke="var(--accent)"
          strokeWidth="3.8"
          d="M37 21.6C29.5 23.6 23 30 22.2 39.2C21.6 46.6 25.8 51 31.4 51C37.2 51 41 47 41 41.6C41 36.2 37 32.4 31.8 32.4C27.6 32.4 24.2 34.6 22.6 38.2"
        />
      </g>
    </svg>
  );
}
