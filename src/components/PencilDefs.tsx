/**
 * 사이트 전체가 함께 쓰는 연필 필터.
 * - pencil      : 선을 살짝 흔들고 연필 가루 같은 결을 입힙니다.
 * - pencil-mark : 작게 그린 로고에서 색이 끊기지 않도록 입자의 명암 차이를 줄입니다.
 * - pencil-boil : 같은 효과를 1초에 일곱 번 정도 바꿔 GIF처럼 선이 떨리게 합니다.
 * - pencil-wild : 마우스를 올렸을 때 쓰는 더 크게 떨리는 버전. 손으로 그린 애니메이션처럼 보이게 합니다.
 * - hatch       : 색연필로 빗금 친 면
 */
export default function PencilDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
      <defs>
        <filter id="pencil" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={3} result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="wobbly" />
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves={1} seed={8} result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 1.9" result="grainA" />
          <feComposite in="wobbly" in2="grainA" operator="in" />
        </filter>
        <filter id="pencil-mark" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={3} result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="5.2" xChannelSelector="R" yChannelSelector="G" result="wobbly" />
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves={1} seed={8} result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.7 0 0 0 1.68" result="grainA" />
          <feComposite in="wobbly" in2="grainA" operator="in" />
        </filter>
        <filter id="pencil-boil" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={3} result="warp">
            <animate attributeName="seed" values="3;11;19;27" dur="0.56s" calcMode="discrete" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.6" xChannelSelector="R" yChannelSelector="G" result="wobbly" />
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves={1} seed={8} result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 1.9" result="grainA" />
          <feComposite in="wobbly" in2="grainA" operator="in" />
        </filter>
        <filter id="pencil-wild" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={2} seed={5} result="warp">
            <animate attributeName="seed" values="5;13;21;29;37" dur="0.4s" calcMode="discrete" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="8" xChannelSelector="R" yChannelSelector="G" result="wobbly" />
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves={1} seed={8} result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 1.9" result="grainA" />
          <feComposite in="wobbly" in2="grainA" operator="in" />
        </filter>
        <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#F3EEE3" strokeWidth="4.2" strokeLinecap="round" />
        </pattern>
      </defs>
    </svg>
  );
}
