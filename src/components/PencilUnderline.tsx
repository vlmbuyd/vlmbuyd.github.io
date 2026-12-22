/**
 * 손을 올리면 연필로 슥 긋는 밑줄. 매끈한 1~2px 직선 대신 글자 아래에 삐뚤빼뚤한 연필 선을 그립니다.
 * 링크나 단추 안에 두면, 그 링크나 단추에 마우스를 올리거나 키보드로 닿았을 때 왼쪽에서 오른쪽으로 그어집니다.
 * 같은 seed 는 늘 같은 선을 그립니다. 선 색은 --pencil-underline(없으면 글자 색)을 따릅니다.
 */
import { underlinePath } from '@/lib/handmark';

export default function PencilUnderline({ seed, className, children }: { seed: string; className?: string; children: React.ReactNode }) {
  return (
    <span className={`pencil-underline ${className ?? ''}`}>
      {children}
      <svg className="pencil-underline-line" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path pathLength={1} d={underlinePath(seed)} />
      </svg>
    </span>
  );
}
