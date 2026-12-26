/**
 * 손으로 그은 밑줄이나 동그라미를 React 안에서 쓸 때의 컴포넌트.
 * 글(마크다운)에서는 ==밑줄==, ((동그라미)), <<낫표>>, {{색연필}} 로 쓰고, 화면 코드에서는 이 컴포넌트를 씁니다.
 */
import { cornerPath, circlePath, underlinePath, type HandMarkKind } from '@/lib/handmark';

export default function HandMark({ kind = 'under', seed, children }: { kind?: HandMarkKind; seed: string; children: React.ReactNode }) {
  if (kind === 'bracket') {
    const corner = (side: 'open' | 'close', i: number) => (
      <svg className={`hand-mark-corner hand-mark-corner--${side}`} viewBox="0 0 12 30" aria-hidden="true" focusable="false">
        <path className="draw" pathLength={1} style={{ '--i': i } as React.CSSProperties} d={cornerPath(seed, side)} />
      </svg>
    );
    return (
      <span className="hand-mark hand-mark--bracket" data-draw="">
        <span className="hand-mark-char">「</span>
        {corner('open', 0)}
        <span className="hand-mark-text">{children}</span>
        {corner('close', 3)}
        <span className="hand-mark-char">」</span>
      </span>
    );
  }
  if (kind === 'shade') {
    return (
      <span className="hand-mark hand-mark--shade" data-draw="">
        <span className="hand-mark-text">{children}</span>
      </span>
    );
  }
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
