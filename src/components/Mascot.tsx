import clsx from 'clsx';
import s from './Mascot.module.css';

/**
 * 김예안의 표식.
 * 색연필로 칠한 둥근 면과 그 위를 한 번에 두른 연필선이, 판화를 찍을 때처럼 살짝 어긋나 있습니다.
 * 완벽하게 맞지 않아도 손으로 만든 것이 주는 온기를 남기고 싶다는 뜻입니다.
 * 마우스를 올리면 어긋난 색이 제자리를 찾아 들어가고, 옆의 작은 별이 반짝입니다.
 */
export default function Mascot({ size = 44, mood = 'idle', className }: { size?: number; mood?: 'idle' | 'still'; className?: string }) {
  return (
    <svg className={clsx(s.mascot, mood === 'idle' && s.idle, className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g filter="url(#pencil-mark)" strokeLinecap="round" strokeLinejoin="round">
        <path
          className={s.fill}
          fill="var(--accent)"
          d="M30.6 15.2C41.8 14.4 49.6 22.4 49 33.2C48.4 43.6 40.2 50.4 29.8 49.8C19.4 49.2 12.8 41.4 13.4 31.4C14 21.6 20.6 15.8 30.6 15.2Z"
        />
        <path
          className={s.line}
          pathLength={100}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.2"
          d="M27.6 13.4C38.6 12 46.8 19.4 46.6 30C46.4 40.8 38.6 47.6 28.2 47.4C17.8 47.2 10.6 40 11 29.8C11.4 20.6 17.4 14.6 27.6 13.4C30.2 13.2 32.6 13.6 34.4 14.4"
        />
        <path className={s.spark} fill="currentColor" d="M52 6.5C52.6 10 53.6 11 57 11.6C53.6 12.2 52.6 13.2 52 16.7C51.4 13.2 50.4 12.2 47 11.6C50.4 11 51.4 10 52 6.5Z" />
      </g>
    </svg>
  );
}
