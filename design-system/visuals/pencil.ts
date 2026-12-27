/**
 * 연필 결과 종이 결 SVG 필터. 값은 ../tokens.ts 의 GRAIN 에서 옵니다.
 * - 사이트: PencilDefs 컴포넌트가 pencilDefs() 를 화면에 한 번 깔고, 모든 그림이 같은 id 로 씁니다.
 * - 파일로 뽑는 그림: PENCIL_FILTERS 를 SVG 안에 함께 넣어 혼자서도 같은 결로 보이게 합니다.
 */
import { GRAIN } from '../tokens';

type Grain = { warp: number; octaves: number; seed: number; scale: number; grain: number; grainSeed: number; alpha: readonly [number, number]; pad: number; seeds?: readonly number[]; dur?: string };

function filter(id: string, g: Grain) {
  const box = `x="-${g.pad}%" y="-${g.pad}%" width="${100 + 2 * g.pad}%" height="${100 + 2 * g.pad}%"`;
  const anim = g.seeds ? `<animate attributeName="seed" values="${g.seeds.join(';')}" dur="${g.dur}" calcMode="discrete" repeatCount="indefinite"/>` : '';
  const warp = `<feTurbulence type="fractalNoise" baseFrequency="${g.warp}" numOctaves="${g.octaves}" seed="${g.seed}" result="warp"${anim ? `>${anim}</feTurbulence>` : '/>'}`;
  return (
    `<filter id="${id}" ${box} color-interpolation-filters="sRGB">` +
    warp +
    `<feDisplacementMap in="SourceGraphic" in2="warp" scale="${g.scale}" xChannelSelector="R" yChannelSelector="G" result="wobbly"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency="${g.grain}" numOctaves="1" seed="${g.grainSeed}" result="grain"/>` +
    `<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${g.alpha[0]} 0 0 0 ${g.alpha[1]}" result="grainA"/>` +
    `<feComposite in="wobbly" in2="grainA" operator="in"/>` +
    `</filter>`
  );
}

/** 결 없이 윤곽만 흔드는 필터. 이미 연필 결을 입힌 사진 그림에 씁니다. pencil-boil 과 같은 박자로 seed 를 바꿔 선이 꿈틀거립니다. */
function photoBoil(id: string, scale: number) {
  const g = GRAIN.photoBoil;
  const box = `x="-${g.pad}%" y="-${g.pad}%" width="${100 + 2 * g.pad}%" height="${100 + 2 * g.pad}%"`;
  return (
    `<filter id="${id}" ${box} color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${g.warp}" numOctaves="${g.octaves}" seed="${g.seeds[0]}" result="warp">` +
    `<animate attributeName="seed" values="${g.seeds.join(';')}" dur="${g.dur}" calcMode="discrete" repeatCount="indefinite"/>` +
    `</feTurbulence>` +
    `<feDisplacementMap in="SourceGraphic" in2="warp" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>` +
    `</filter>`
  );
}

const h = GRAIN.hatch;
const HATCH = `<pattern id="hatch" width="${h.size}" height="${h.size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${h.angle})"><line x1="0" y1="0" x2="0" y2="${h.size}" stroke="${h.color}" stroke-width="${h.width}" stroke-linecap="round"/></pattern>`;

/** 파일 하나로 뽑는 그림에 넣는 기본 연필 결과 빗금 */
export const PENCIL_FILTERS = filter('pencil', GRAIN.pencil) + HATCH;
/** 덜 흔들리는 연필 결. 작업 흐름 그림을 파일로 뽑을 때 함께 넣습니다. */
export const PENCIL_FINE = filter('pencil-fine', GRAIN.fine);

/** 사이트 전체가 함께 쓰는 필터 모음: pencil, pencil-mark, pencil-fine, pencil-boil, pencil-wild, photo-boil, photo-boil-strong, hatch */
export function pencilDefs() {
  return filter('pencil', GRAIN.pencil) + filter('pencil-mark', GRAIN.mark) + filter('pencil-fine', GRAIN.fine) + filter('pencil-boil', GRAIN.boil) + filter('pencil-wild', GRAIN.wild) + photoBoil('photo-boil', GRAIN.photoBoil.soft) + photoBoil('photo-boil-strong', GRAIN.photoBoil.strong) + HATCH;
}

const p = GRAIN.paperFile;
/** 종이 썸네일의 종이 결. 사이트에서는 /textures/grain.png 를 겹쳐 쓰는데, 파일 하나로 뽑을 때는 노이즈로 대신합니다. */
export const PAPER_GRAIN = `<filter id="paper-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${p.freq}" numOctaves="${p.octaves}" seed="${p.seed}"/><feColorMatrix values="0 0 0 0 0.11  0 0 0 0 0.1  0 0 0 0 0.09  0 0 0 ${p.alpha} 0"/></filter>`;

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 두 색을 섞습니다. t 는 a 의 비율. 파일로 뽑는 그림은 CSS color-mix 를 못 읽는 프로그램(PNG 변환기 등)이 많아 미리 섞어 둡니다. */
export function hexMix(a: string, b: string, t: number) {
  const pa = a.replace('#', '').match(/../g)!.map((h) => parseInt(h, 16));
  const pb = b.replace('#', '').match(/../g)!.map((h) => parseInt(h, 16));
  return `#${pa.map((v, i) => Math.round(v * t + pb[i] * (1 - t)).toString(16).padStart(2, '0')).join('')}`;
}

/** 색을 섞는 CSS. 사이트 안에서 쓰는 그림은 테마를 따라야 하므로 color-mix 로 둡니다. */
export const cssMix = (a: string, b: string, t: number) => `color-mix(in srgb, ${a} ${Math.round(t * 100)}%, ${b})`;
