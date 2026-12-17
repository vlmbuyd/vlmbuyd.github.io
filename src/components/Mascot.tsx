import clsx from 'clsx';
import s from './Mascot.module.css';

/**
 * 유월(김예안)의 표식.
 * 유월의 6을 연필로 한 번에 이어 씁니다. 꼬리에서 출발한 선이 돌아와 고리를 묶는 모양은
 * 회의의 결정을 묶어 두는 knot을, 고리 아래 살짝 어긋나 찍힌 색 면은 손으로 그리는 디자인을,
 * 옆에서 깜빡이는 커서는 그것을 코드로 옮기는 개발을 뜻합니다.
 * 마우스를 올리면 선을 다시 쓰고, 어긋난 색이 제자리로 들어갑니다.
 */
export default function Mascot({ size = 44, mood = 'idle', className }: { size?: number; mood?: 'idle' | 'still'; className?: string }) {
  return (
    <svg className={clsx(s.mascot, mood === 'idle' && s.idle, className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g filter="url(#pencil-mark)" strokeLinecap="round" strokeLinejoin="round">
        <path
          className={s.fill}
          fill="var(--accent)"
          d="M31.2 26.6C39.4 26.2 45.4 31.8 45.2 39.6C45 47.4 39 52.8 31 52.6C23 52.4 17.6 46.8 17.8 39.4C18 32 23.4 27 31.2 26.6Z"
        />
        <path
          className={s.line}
          pathLength={100}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.4"
          d="M41.6 9.6C31.4 10.8 21.6 20.4 19.4 34.6C17.8 45.4 23.2 51.8 30.8 51.8C38.6 51.8 43.8 46.4 43.8 39.4C43.8 32.6 38.6 27.8 31.8 27.8C25.4 27.8 20.8 31.4 19.6 36.8"
        />
        <path className={s.caret} fill="none" stroke="currentColor" strokeWidth="3.4" d="M50.4 52.2H58.2" />
      </g>
    </svg>
  );
}
