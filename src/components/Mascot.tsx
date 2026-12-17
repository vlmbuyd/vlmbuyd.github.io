/**
 * 사이트의 마크. 연필로 한 번에 두른 고리 안에 파란 점 하나를 놓았습니다.
 * 홈 버튼이자 파비콘의 바탕입니다. 마우스를 올리면 점이 고리 안에서 살짝 움직입니다.
 * 안쪽 부품(m-ring, m-dot)은 부모가 마우스를 올렸을 때 움직일 수 있도록 전역 이름을 씁니다.
 */
import clsx from 'clsx';
import s from './Mascot.module.css';

export default function Mascot({ size = 44, mood = 'idle', className }: { size?: number; mood?: 'idle' | 'still'; className?: string }) {
  return (
    <svg className={clsx(s.mascot, mood === 'idle' && s.idle, 'mascot', className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g filter="url(#pencil)">
        <path
          className="m-ring"
          d="M33 8.4 C46.4 8.2 56.2 18.6 55.8 32.4 C55.4 45.8 45.2 55.8 31.8 55.6 C18.4 55.4 8.2 45 8.6 31.6 C9 18.4 19.4 8.8 33 8.4 C41 8 47.6 11 51.6 15.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle className="m-dot" cx="32" cy="32.4" r="9.2" fill="var(--accent)" />
      </g>
    </svg>
  );
}
