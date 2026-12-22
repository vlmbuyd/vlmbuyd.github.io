/**
 * 책꽂이에 가끔 날아드는 꼬마 마법사. 이 블로그에서만 사는 손님입니다.
 * 끝이 뒤로 꺾인 보랏빛 고깔모자(겨자색 띠, 연두 천 조각을 덧대 꿰맨 자국, 끝에 방울), 남빛 옷,
 * 안쪽이 분홍인 망토, 코가 말려 올라간 장화를 신고, 초승달이 구슬을 감싼 지팡이에 걸터앉아 날아다닙니다.
 * 다른 작품의 인물, 문장, 주문, 마법 물건은 옮기지 않습니다.
 * 움직임은 ShelfPlay 가 data-p 로 조각을 찾아 붙입니다. 여기서는 그림만 그립니다.
 */
import type { CSSProperties } from 'react';
import s from './Wizard.module.css';

/** 지나간 자리에 흩날리는 별가루와, 마법이 터질 때 퍼지는 빛 알갱이 수 */
export const SPARKS = 18;
export const BITS = 24;
/** 그림의 자리(viewBox). ShelfPlay 가 크기와 지팡이 끝 자리를 잴 때 씁니다. */
export const WIZARD_BOX = { x: -6, y: -6, w: 124, h: 94 } as const;
/** viewBox 안에서 지팡이 끝 구슬과 꼬리의 자리 */
export const WIZARD_TIP = { x: 106, y: 55 } as const;
export const WIZARD_TAIL = { x: 6, y: 72 } as const;

/** 별가루와 빛 알갱이에 돌려 쓰는 색연필 색 */
const COLORS = ['--pencil-sky', '--pencil-rose', '--pencil-ochre', '--pencil-lavender', '--pencil-sage', '--accent'];
const tint = (i: number) => ({ '--c': `var(${COLORS[i % COLORS.length]})` }) as CSSProperties;

/** 네 갈래로 반짝이는 별 */
const TWINKLE = 'M0 -10C1 -3 3 -1 10 0C3 1 1 3 0 10C-1 3 -3 1 -10 0C-3 -1 -1 -3 0 -10Z';

export default function Wizard() {
  const box = `${WIZARD_BOX.x} ${WIZARD_BOX.y} ${WIZARD_BOX.w} ${WIZARD_BOX.h}`;
  return (
    <>
      {Array.from({ length: SPARKS }, (_, i) => (
        <svg key={'s' + i} data-p="spark" className={`${s.svg} ${s.spark}`} style={{ ...tint(i), width: 6 + ((i * 5) % 6) }} viewBox="-11 -11 22 22">
          <path d={TWINKLE} />
        </svg>
      ))}
      {/* 지팡이 끝에서 쏘아 올린 빛 덩이와 그 꼬리 */}
      <span data-p="streak" className={s.streak} style={tint(3)} />
      <span data-p="comet" className={s.comet} style={tint(0)} />
      {/* 마법이 터지는 자리: 번지는 고리 둘, 가운데의 큰 반짝임, 사방으로 튀는 빛 알갱이 */}
      <svg data-p="ring" className={`${s.svg} ${s.ring}`} style={tint(1)} viewBox="-20 -20 40 40">
        <circle r="12" />
      </svg>
      <svg data-p="ring" className={`${s.svg} ${s.ring}`} style={tint(4)} viewBox="-20 -20 40 40">
        <circle r="12" strokeDasharray="3 4" />
      </svg>
      <svg data-p="flare" className={`${s.svg} ${s.flare}`} style={tint(2)} viewBox="-11 -11 22 22">
        <path d={TWINKLE} />
        <path d={TWINKLE} transform="rotate(45) scale(.55)" />
      </svg>
      {Array.from({ length: BITS }, (_, i) => (
        <span key={'b' + i} data-p="bit" className={s.bit} style={{ ...tint(i), width: 4 + (i % 3) * 1.5 }} />
      ))}
      <div data-p="figure" className={s.figure}>
        <svg viewBox={box} className={s.svg}>
          <defs>
            <radialGradient id="wizard-glow">
              <stop offset=".15" className={s.glowStop} stopOpacity=".95" />
              <stop offset="1" className={s.glowStop} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g data-p="glow" className={s.glow}>
            <circle cx={WIZARD_TIP.x} cy={WIZARD_TIP.y} r="13" fill="url(#wizard-glow)" />
          </g>
          <g filter="url(#pencil-fine)">
            {/* 망토, 지팡이 꼬리의 리본, 지팡이, 다리, 몸, 팔, 얼굴, 모자 순서로 겹칩니다. */}
            <g className={s.cape}>
              <path className={s.capeOut} d="M57 40C45 39 31 41 15 38C19 44 17 49 10 53C20 56 27 56 33 60C39 64 47 64 54 62Z" />
              <path className={s.capeIn} d="M54 46C46 47 38 49 30 50C35 53 40 56 46 58C49 59 52 59 54 58Z" />
            </g>
            <g className={s.ribbons}>
              <path className={s.ribbon} d="M8 72C2 71 -2 67 -3 62" />
              <path className={`${s.ribbon} ${s.ribbonB}`} d="M8 72C2 74 -2 78 -2 83" />
            </g>
            <path className={s.staffEdge} d="M7 72C40 68 70 64 101 59" />
            <path className={s.staff} d="M7 72C40 68 70 64 101 59" />
            <path className={s.knot} d="M36 68.4L37 71.4M70 63.6L71 66.6" />
            <path className={s.garb} d="M63 63C66 69 66 75 64 80L71 80C73 75 73 69 72 62Z" />
            <path className={s.boot} d="M61 79L71 79C76 79 79 77 81 73C84 76 83 81 77 84L61 84Z" />
            <path className={s.garb} d="M51 42C46 50 44 58 41 67L77 64C75 55 71 47 65 42Z" />
            <path className={s.trim} d="M43 63C54 62 65 61 76 60" />
            <path className={s.garb} d="M60 44C68 47 75 53 81 59L77 63C71 58 66 54 58 51Z" />
            <circle className={s.skin} cx="81.5" cy="60.5" r="3.2" />
            <circle className={s.skin} cx="60" cy="32" r="9.6" />
            <path className={s.hair} d="M51 31C49.6 26 52 22.6 56 23C54 26 54 29 55.4 33Z" />
            <g className={s.hat}>
              <path className={s.hatCone} d="M49 23C50 14 47 6 36 -1C45 2 57 6 64 13C67 16 68.6 19.6 69 22Z" />
              <path className={s.band} d="M49.4 19.4C55 18.2 63 17.8 68 18.8L69 22.4C62 21.6 55 22 49.2 23Z" />
              <path className={s.patch} d="M55.6 9.4L61 10.6L60 15.6L54.6 14.4Z" />
              <path className={s.stitch} d="M55.2 11L54 10.4M60.4 12L61.6 11.8M54.6 13.6L53.6 14.2M59.8 15L60.6 16.2" />
              <circle className={s.bell} cx="35.4" cy="-.6" r="2.8" />
            </g>
            <path className={s.brim} d="M44 25.6C50 21.6 64 20.4 74 21.8C72 24.6 58 26.6 44 25.6Z" />
          </g>
          <circle className={s.eye} cx="64.6" cy="31.4" r="1.5" />
          <circle className={s.cheek} cx="66.4" cy="35.4" r="2.2" />
          <path className={s.smile} d="M62.6 37.6Q65 39.4 67.6 37.4" />
          {/* 지팡이 끝: 초승달이 빛나는 구슬을 감쌉니다. */}
          <circle className={s.orb} cx={WIZARD_TIP.x} cy={WIZARD_TIP.y} r="4.6" />
          <path className={s.moon} d="M103 47.6C96.6 50.6 96.4 61 103.4 63.6C99.4 59.4 99.6 52 103 47.6Z" />
        </svg>
      </div>
    </>
  );
}
