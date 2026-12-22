/**
 * 책꽂이에 가끔 날아드는 꼬마 마법사. 이 블로그에서만 사는 손님입니다.
 * 바닥글의 노트북 사람(Sitter)과 같은 얼굴, 같은 겨자색 목도리, 같은 연필 결로 그린 한 식구입니다.
 * 끝이 뒤로 휜 연보랏빛 고깔모자를 쓰고, 파랑 색연필로 칠한 옷을 입고, 초승달이 구슬을 감싼 지팡이에 걸터앉아 날아다닙니다.
 * 마법도 매끈한 빛 대신 색연필로 그은 별, 빙글 감은 낙서 고리, 끊어 그은 물결 꼬리로 그립니다.
 * 다른 작품의 인물, 문장, 주문, 마법 물건은 옮기지 않습니다.
 * 움직임은 ShelfPlay 가 data-p 로 조각을 찾아 붙입니다. 여기서는 그림만 그립니다.
 */
import type { CSSProperties } from 'react';
import clsx from 'clsx';
import { LINE, Stroke, sparkle, tones } from './sketch/PencilStroke';
import { COSMOS } from '@ds/tokens';
import s from './Wizard.module.css';

/** 지나간 자리에 흩날리는 별가루와, 마법이 터질 때 퍼지는 낙서 조각 수 */
export const SPARKS = 18;
export const BITS = 28;
/** 그림의 자리(viewBox). ShelfPlay 가 크기와 지팡이 끝 자리를 잴 때 씁니다. Sitter 와 같은 좌표(위가 -y)입니다. */
export const WIZARD_BOX = { x: -48, y: -168, w: 196, h: 168 } as const;
/** viewBox 안에서 지팡이 끝 구슬과 꼬리의 자리 */
export const WIZARD_TIP = { x: 125, y: -61 } as const;
export const WIZARD_TAIL = { x: -26, y: -29 } as const;

/** 별가루와 낙서 조각에 돌려 쓰는 색연필 색 */
const COLORS = ['--pencil-sky', '--pencil-rose', '--pencil-ochre', '--pencil-lavender', '--pencil-sage', '--accent'];
const tint = (i: number) => ({ '--c': `var(${COLORS[i % COLORS.length]})` }) as CSSProperties;

/** 손으로 그은 다섯 갈래 별. 끝이 조금씩 고르지 않습니다. */
const STAR = 'M0 -10L2.6 -3.4L10 -3L4.2 1.6L6.2 9L0 4.8L-6.4 8.6L-4 1.4L-9.6 -3.2L-2.4 -3.6Z';
/** 한 획으로 빙글 감다 끝이 살짝 비껴 나가는 낙서 고리 */
const LOOP = 'M-2 -12C8 -13 13 -6 12 2C11 10 3 13 -4 12C-11 10 -13 3 -11 -4C-9 -10 -2 -13 5 -11C9 -10 12 -7 13 -4';
/** 빛 덩이가 남기는 꼬리. 연필로 끊어 그은 물결입니다. */
const TRAIL = 'M2 6C14 2 22 9 34 5C46 1 54 8 66 4C76 1 86 6 98 4';
/** 터질 때 튀는 작은 낙서 조각: 반짝임, 십자, 동그라미, 짧은 빗금을 돌려 씁니다. */
const BIT_SHAPES = [sparkle(0, 0, 8), 'M0 -7L0 7M-7 0L7 0', 'M-4 -4C1 -7 6 -2 4 3C2 7 -4 6 -5 2C-6 -1 -5 -3 -4 -4Z', 'M-6 4L6 -4'];

/** 연필 칠(tones)이 쓰는 색을 마법사만 한 톤 짙은 색으로 바꿔 끼우고, 바탕색과 섞지 않습니다. 값은 tokens.ts 의 COSMOS.wizard */
const W = COSMOS.wizard;
const PAINT = { '--press': '100%', '--pencil-lavender': W.hat, '--pencil-blue': W.robe, '--pencil-ochre': W.scarf, '--pencil-clay': W.wood } as CSSProperties;

const box = `${WIZARD_BOX.x} ${WIZARD_BOX.y} ${WIZARD_BOX.w} ${WIZARD_BOX.h}`;

export default function Wizard() {
  return (
    <>
      {Array.from({ length: SPARKS }, (_, i) => (
        <svg key={'s' + i} data-p="spark" className={clsx(s.svg, s.spark)} style={{ ...tint(i), width: 8 + ((i * 5) % 5) }} viewBox="-13 -13 26 26">
          <g filter="url(#pencil)">
            <path className={s.fillC} d={i % 3 ? sparkle(0, 0, 10) : STAR} />
          </g>
        </svg>
      ))}
      {/* 지팡이 끝에서 쏘아 올린 별과, 그 뒤로 끊어 그은 꼬리 */}
      <svg data-p="streak" className={clsx(s.svg, s.streak)} style={tint(3)} viewBox="0 0 100 10" preserveAspectRatio="none">
        <g filter="url(#pencil)">
          <path d={TRAIL} />
        </g>
      </svg>
      <svg data-p="comet" className={clsx(s.svg, s.comet)} style={tint(2)} viewBox="-13 -13 26 26">
        <g filter="url(#pencil)">
          <path className={s.fillC} d={STAR} />
        </g>
      </svg>
      {/* 마법이 터지는 자리: 빙글 감기며 번지는 낙서 고리 둘, 가운데의 큰 반짝임, 사방으로 튀는 낙서 조각 */}
      <svg data-p="ring" className={clsx(s.svg, s.ring)} style={tint(1)} viewBox="-20 -20 40 40">
        <g filter="url(#pencil)">
          <path d={LOOP} />
        </g>
      </svg>
      <svg data-p="ring" className={clsx(s.svg, s.ring)} style={tint(4)} viewBox="-20 -20 40 40">
        <g filter="url(#pencil)">
          <path d={LOOP} transform="rotate(140) scale(.8)" />
        </g>
      </svg>
      <svg data-p="flare" className={clsx(s.svg, s.flare)} style={tint(2)} viewBox="-13 -13 26 26">
        <g filter="url(#pencil)">
          <path className={s.fillC} d={sparkle(0, 0, 11)} />
          <path className={s.fillC} d={sparkle(0, 0, 6)} transform="rotate(45)" />
        </g>
      </svg>
      {Array.from({ length: BITS }, (_, i) => (
        <svg key={'b' + i} data-p="bit" className={clsx(s.svg, s.bit, i % 4 === 0 && s.bitFill)} style={{ ...tint(i), width: 7 + (i % 3) * 2 }} viewBox="-10 -10 20 20">
          <g filter="url(#pencil)">
            <path d={BIT_SHAPES[i % BIT_SHAPES.length]} />
          </g>
        </svg>
      ))}
      <div data-p="figure" className={clsx(tones.sheet, s.figure)} style={PAINT}>
        <svg viewBox={box} className={s.svg}>
          <g filter="url(#pencil)">
            {/* 목도리 끝이 뒤로 나부낍니다. 날 때만 펄럭입니다. */}
            <g className={s.tail}>
              <Stroke d="M30 -82C18 -86 4 -82 -10 -90C-6 -82 -2 -76 -10 -68C4 -68 16 -72 30 -74Z" w={0.85} fill="ochre" />
              <Stroke d="M-4 -84L-12 -80M-2 -76L-10 -72" w={0.45} />
            </g>
            {/* 지팡이 꼬리에 묶은 리본 두 가닥 */}
            <g className={s.ribbons}>
              <Stroke d="M-26 -29C-32 -36 -38 -38 -44 -35" w={0.7} className={s.rose} />
              <Stroke d="M-26 -29C-32 -24 -38 -21 -44 -24" w={0.7} className={s.sky} />
            </g>
            {/* 지팡이: 나뭇결 색을 칠한 가는 막대 */}
            <Stroke d="M-28 -27L120 -59L121 -64L-28 -32Z" w={0.7} fill="clay" />
            {/* 등과 엉덩이: 지팡이에 걸터앉은 옷자락 */}
            <Stroke d="M28 -80C16 -68 12 -54 14 -38C26 -34 48 -38 60 -42C62 -56 60 -68 52 -78Z" fill="blue" />
            {/* 앞으로 내민 다리와 장화 */}
            <Stroke d="M30 -40C44 -42 58 -44 68 -42C74 -40 76 -32 74 -24L66 -12L56 -14L62 -26C60 -30 56 -32 50 -32L28 -30Z" fill="blue" />
            <Stroke d="M56 -15L66 -12C72 -12 78 -10 79 -5C72 -4 62 -4 54 -6Z" w={0.9} fill="paper" />
          </g>
          <g filter="url(#pencil)">
            {/* Sitter 와 같은 얼굴. 머리 위 삐친 머리카락만 모자 아래로 숨깁니다. */}
            <Stroke d="M30 -100C30 -116 42 -124 54 -121C62 -119 66 -113 65 -106L70 -99L65 -96C65 -88 59 -83 50 -84C41 -85 32 -90 30 -100Z" w={0.9} fill="paper" />
            <path className={s.hair} d="M66 -110C60 -109 56 -112 54 -117C52 -110 47 -105 41 -103C40 -98 38 -94 34 -90C24 -92 19 -101 21 -111C23 -124 36 -133 50 -131C60 -130 67 -122 66 -110Z" strokeWidth={LINE * 0.8} />
            <Stroke d="M22 -104L15 -101M25 -96L19 -91" w={0.7} />
            <Stroke d="M57 -102Q60 -104 62 -102" w={0.75} />
            {/* 끝이 뒤로 휜 고깔모자와 챙. 모자에는 겨자색 반짝임을 하나 꿰매 달았습니다. */}
            <g className={s.hat}>
              <Stroke d="M27 -118C30 -132 22 -150 2 -162C26 -160 48 -148 59 -129C62 -124 64 -121 64 -118Z" w={0.9} fill="lavender" />
              <Stroke d={sparkle(40, -134, 6)} w={0.55} fill="ochre" />
              <Stroke d="M-1 -163a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z" w={0.6} fill="ochre" />
            </g>
            <Stroke d="M16 -116C32 -124 58 -125 76 -118C68 -112 36 -110 16 -116Z" w={0.9} fill="lavender" />
            {/* 목에 두른 목도리 */}
            <Stroke d="M26 -84C32 -92 50 -92 60 -84C64 -78 60 -72 52 -72C42 -71 30 -73 26 -84Z" fill="ochre" />
          </g>
          <g filter="url(#pencil)">
            {/* 지팡이를 쥔 팔과 벙어리장갑 손 */}
            <Stroke d="M42 -74C48 -64 56 -56 68 -52L72 -60C62 -62 56 -68 52 -76Z" fill="blue" />
            <Stroke d="M68 -52C70 -60 78 -62 82 -58C84 -54 80 -49 74 -49Z" w={0.8} fill="paper" />
            {/* 지팡이 끝: 초승달이 구슬을 감쌉니다. */}
            <Stroke d="M120 -61a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z" w={0.7} fill="paper" />
            <Stroke d="M128 -74C116 -72 112 -54 124 -49C119 -55 119 -67 128 -74Z" w={0.75} fill="ochre" />
          </g>
          {/* 구슬 둘레의 빛살. 평소에는 옅다가 마법을 쓸 때 크게 번집니다. */}
          <g data-p="glow" className={s.glow}>
            <path filter="url(#pencil)" d="M125 -73L125 -79M136 -68L141 -71M137 -57L143 -55M114 -70L109 -74M131 -48L134 -43" strokeWidth={LINE * 0.6} />
          </g>
        </svg>
      </div>
    </>
  );
}
