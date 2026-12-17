/**
 * 연필을 귀에 꽂은 작은 얼굴. 사이트의 얼굴이자 홈 버튼입니다.
 * 동그란 머리는 일부러 조금 찌그러지게, 눈은 점 두 개로만 그렸습니다.
 * 안쪽 부품(m-pencil, m-eyes, m-happy)은 부모가 마우스를 올렸을 때 움직일 수 있도록 전역 이름을 씁니다.
 */
import clsx from 'clsx';
import s from './Mascot.module.css';

export default function Mascot({ size = 44, mood = 'idle', className }: { size?: number; mood?: 'idle' | 'still'; className?: string }) {
  return (
    <svg className={clsx(s.mascot, mood === 'idle' && s.idle, 'mascot', className)} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g filter="url(#pencil)">
        <g className="m-pencil">
          <path d="M41 6 L56 21 L52 25 L37 10 Z" fill="#DDB877" />
          <path d="M37 10 L41 6 L38.5 3.5 Q36 2 34.5 3.6 Q33 5.4 34.6 7.6 Z" fill="#D9A0A4" />
          <path d="M56 21 L60 28 L52 25 Z" fill="var(--paper)" />
          <path
            d="M41 6 L56 21 L60 28 L52 25 L37 10 L34.6 7.6 Q33 5.4 34.5 3.6 Q36 2 38.5 3.5 Z M44.5 9.5 L40.5 13.5 M58.6 25.6 L60 28 L57.5 27"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.7"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M31 13 C44 12.4 53 21 52.6 34 C52.2 47 43 55.2 30.6 54.6 C18.4 54 10.6 45.4 11.2 33.4 C11.8 21.6 19.6 13.5 31 13 Z"
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M19 22 C22 16 28 14.5 33 15.5 C30 18 29.5 20.5 31 23" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
        <g className="m-eyes">
          <ellipse cx="24.5" cy="34" rx="2" ry="2.4" fill="var(--ink)" />
          <ellipse cx="38.5" cy="33.4" rx="2" ry="2.4" fill="var(--ink)" />
        </g>
        <path className="m-happy" d="M21.5 34.5 Q24.5 30.5 27.5 34.5 M35.5 33.9 Q38.5 29.9 41.5 33.9" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
        <path d="M28.5 41.5 Q31.6 44.4 34.6 41.2" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="19.5" cy="40" rx="3.4" ry="2" fill="var(--accent)" opacity="0.55" />
        <ellipse cx="43.5" cy="39.4" rx="3.4" ry="2" fill="var(--accent)" opacity="0.55" />
      </g>
    </svg>
  );
}
