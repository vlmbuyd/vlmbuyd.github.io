/**
 * 사이트 전체가 함께 쓰는 연필 필터. 값은 design-system/tokens.ts 의 GRAIN 에서 옵니다.
 * - pencil      : 선을 살짝 흔들고 연필 가루 같은 결을 입힙니다.
 * - pencil-mark : 작게 그린 로고에서 색이 끊기지 않도록 입자의 명암 차이를 줄입니다.
 * - pencil-fine : 작은 아이콘 안쪽의 기호처럼 모양이 먼저 읽혀야 하는 선. 덜 흔들고 결을 옅게 입힙니다.
 * - pencil-boil : 같은 효과를 1초에 일곱 번 정도 바꿔 GIF처럼 선이 떨리게 합니다.
 * - pencil-wild : 마우스를 올렸을 때 쓰는 더 크게 떨리는 버전. 손으로 그린 애니메이션처럼 보이게 합니다.
 * - photo-boil, photo-boil-strong : 결 없이 윤곽만 꿈틀거리게 하는 버전. 이미 결이 있는 사진 그림에 씁니다(평소, 마우스를 올렸을 때).
 * - hatch       : 색연필로 빗금 친 면
 * - reader-grain: 책 읽는 사람 삽화(Reader)에 얹는 고운 종이 결. 윤곽은 흔들지 않습니다.
 */
import { pencilDefs } from '@ds/visuals/pencil';

const DEFS = {
  __html:
    pencilDefs() +
    '<filter id="reader-grain" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="5" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 1.5" result="k"/><feComposite in="k" in2="SourceAlpha" operator="in" result="d"/><feComponentTransfer in="d" result="g"><feFuncA type="linear" slope="0.34"/></feComponentTransfer><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>',
};

export default function PencilDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
      <defs dangerouslySetInnerHTML={DEFS} />
    </svg>
  );
}
