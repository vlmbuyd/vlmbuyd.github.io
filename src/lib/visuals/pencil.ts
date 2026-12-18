/**
 * 연필 필터를 SVG 파일 안에 함께 넣을 때 쓰는 정의.
 * 사이트 안에서는 src/components/PencilDefs.tsx 가 이미 같은 id로 깔아 두므로 넣지 않습니다.
 * PencilDefs 의 값을 바꾸면 여기도 함께 바꿉니다.
 */
export const PENCIL_FILTERS = `<filter id="pencil" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="warp"/><feDisplacementMap in="SourceGraphic" in2="warp" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="wobbly"/><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="8" result="grain"/><feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 1.9" result="grainA"/><feComposite in="wobbly" in2="grainA" operator="in"/></filter><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><line x1="0" y1="0" x2="0" y2="7" stroke="#F3EEE3" stroke-width="4.2" stroke-linecap="round"/></pattern>`;

/** 종이 썸네일의 종이 결. 사이트에서는 /textures/grain.png 를 겹쳐 쓰는데, 파일 하나로 뽑을 때는 노이즈로 대신합니다. */
export const PAPER_GRAIN = `<filter id="paper-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0.11  0 0 0 0 0.1  0 0 0 0 0.09  0 0 0 0.22 0"/></filter>`;

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 두 색을 섞습니다. t 는 a 의 비율. 파일로 뽑는 그림은 CSS color-mix 를 못 읽는 프로그램(PNG 변환기 등)이 많아 미리 섞어 둡니다. */
export function hexMix(a: string, b: string, t: number) {
  const pa = a.replace('#', '').match(/../g)!.map((h) => parseInt(h, 16));
  const pb = b.replace('#', '').match(/../g)!.map((h) => parseInt(h, 16));
  return `#${pa.map((v, i) => Math.round(v * t + pb[i] * (1 - t)).toString(16).padStart(2, '0')).join('')}`;
}
