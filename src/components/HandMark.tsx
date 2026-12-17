/**
 * 손으로 그은 밑줄이나 동그라미를 React 안에서 쓸 때의 컴포넌트.
 * 글(마크다운)에서는 ==밑줄==, ((동그라미)) 로 쓰고, 화면 코드에서는 이 컴포넌트를 씁니다.
 */
import { circlePath, underlinePath, type HandMarkKind } from '@/lib/handmark';

export default function HandMark({ kind = 'under', seed, children }: { kind?: HandMarkKind; seed: string; children: React.ReactNode }) {
  const d = kind === 'under' ? underlinePath(seed) : circlePath(seed);
  return (
    <span className={`hand-mark hand-mark--${kind}`} data-draw="">
      <span className="hand-mark-text">{children}</span>
      <svg className="hand-mark-line" viewBox={kind === 'under' ? '0 0 100 12' : '0 0 120 60'} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="draw" pathLength={1} d={d} />
      </svg>
    </span>
  );
}
