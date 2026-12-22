/**
 * 책꽂이에 가끔 들르는 밤손님. 이 블로그에서만 사는 작은 닌자 하나입니다.
 * 삐죽한 검은 머리를 이마 가리개로 묶고, 코 아래를 복면으로 가렸습니다. 가리개 쇠판에는 고리 두른 별을 새겼고,
 * 목에 감은 흙빛 목도리와 가리개 끈이 뒤로 나부낍니다. 얼굴에서 보이는 것은 눈뿐이라, 눈이 붉어지는 순간이 가장 또렷합니다.
 * 움직임은 ShelfPlay 가 data-p 로 조각을 찾아 붙입니다. 여기서는 그림만 그립니다.
 */
import { Fragment } from 'react';
import s from './Shinobi.module.css';

export const BIRDS = 20;
export const STARS = 4;
export const EMBERS = 12;
export const FEATHERS = 6;
/** 그림의 가로세로(viewBox). ShelfPlay 가 높이를 잴 때 씁니다. */
export const SHINOBI_BOX = { w: 100, h: 120 } as const;

/** 가늘게 치켜 올라간 눈매. 가운데가 (0, 0)입니다. */
const EYE = 'M-5.4 1.2C-2.6 -1.6 1.8 -2.8 6 -2.6C4.8 1 1.6 2.6 -1.6 2.6C-3.2 2.6 -4.6 2 -5.4 1.2Z';

function Eye({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path className={s.eyeDark} d={EYE} />
    </g>
  );
}

/** 붉어진 눈. 무늬 없이 빛만 번집니다. */
function RedEye({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <circle r="6.5" fill="url(#shinobi-glow)" />
      <path className={s.eyeRed} d={EYE} />
      <circle className={s.eyeHot} cx="1.6" cy="-.4" r="1.1" />
    </g>
  );
}

/** 까마귀. 두꺼운 부리, 부챗살 꼬리, 손가락처럼 갈라진 날개 끝으로 알아보게 합니다. */
function Crow() {
  const wing = 'M7 -2C5 -10 0 -18 -8 -25L-7 -20L-14 -23L-11 -17.6L-18 -18.6L-14 -13.6L-20 -12.6L-14.6 -9.4C-12 -5 -8 -1 -3 1Z';
  return (
    <svg viewBox="-26 -26 54 44" className={s.svg}>
      <g transform="translate(4 -1) scale(.86)">
        <path className={`${s.crow} ${s.flap}`} d={wing} />
      </g>
      <path className={s.crow} d="M-9 2C-4 -3 4 -5.4 11 -5.4C13 -8.6 18.4 -8.8 20.4 -6.2C23.4 -6 26 -4.4 27.6 -1.8C25 -2 22.4 -1.6 20 -1.2C18.2 1.2 14 2.6 9 4C2 6.4 -6 6.4 -11 5L-22.4 11L-20.6 7L-25 6.4L-20.4 3.8L-24 .6Z" />
      <path className={`${s.crow} ${s.flap}`} d={wing} />
      <circle className={s.crowEye} cx="16.6" cy="-5" r="1.3" />
    </svg>
  );
}

/** 네 갈래 쇠 표창. 가운데에 구멍이 있습니다. */
function Star() {
  return (
    <svg viewBox="-12 -12 24 24" className={s.svg}>
      <path className={s.steel} d="M0 -11.5L2.4 -2.4L11.5 0L2.4 2.4L0 11.5L-2.4 2.4L-11.5 0L-2.4 -2.4Z" />
      <circle className={s.hole} r="1.8" />
    </svg>
  );
}

const FLAMES = [
  { cls: 'flameOut', d: 'M0 0C22 -6 40 -20 64 -19C78 -20 84 -32 108 -31C101 -24 104 -20 112 -19C130 -20 146 -28 172 -27C158 -21 154 -15 160 -11C176 -11 190 -8 208 -1C190 3 176 3 162 8C158 13 164 19 178 25C152 26 136 18 114 19C106 21 104 26 110 32C86 32 78 20 62 19C40 19 22 6 0 0Z' },
  { cls: 'flameMid', d: 'M6 0C28 -5 48 -15 70 -14C84 -14 94 -23 114 -23C107 -16 112 -12 122 -12C140 -13 150 -17 168 -16C160 -10 166 -6 186 0C164 3 158 7 150 9C146 13 150 16 156 19C136 18 126 13 112 13C104 15 104 20 108 24C88 22 80 14 66 14C44 13 26 5 6 0Z' },
  { cls: 'flameIn', d: 'M12 0C36 -4 52 -9 74 -8C88 -9 96 -13 110 -13C106 -8 112 -6 120 -5C134 -5 144 -3 158 0C142 3 130 4 118 5C110 7 108 10 112 13C96 13 86 8 72 7C52 7 34 3 12 0Z' },
];

export default function Shinobi() {
  return (
    <>
      {/* 나타날 때 한 번 일었다 걷히는 연기 */}
      <svg data-p="puff" className={`${s.svg} ${s.puff}`} viewBox="-50 -50 100 100">
        {[0, 72, 144, 216, 288].map((r) => (
          <path key={r} transform={`rotate(${r})`} d="M-10 -26C-4 -36 10 -36 14 -26C22 -28 28 -20 24 -13" />
        ))}
      </svg>
      <div data-p="fire" className={s.fire}>
        <span className={s.glow} />
        {FLAMES.map(({ cls, d }) => (
          <svg key={cls} viewBox="0 -34 210 68" className={`${s.svg} ${s.flame} ${s[cls]}`}>
            <path d={d} filter="url(#pencil-fine)" />
          </svg>
        ))}
      </div>
      {Array.from({ length: EMBERS }, (_, i) => (
        <span key={'e' + i} data-p="ember" className={s.emberDot} style={{ width: 2.5 + (i % 3) * 1.3 }} />
      ))}
      <div data-p="figure" className={s.figure}>
        <svg viewBox={`0 0 ${SHINOBI_BOX.w} ${SHINOBI_BOX.h}`} className={s.svg}>
          <defs>
            <radialGradient id="shinobi-glow">
              <stop offset=".2" className={s.glowStop} stopOpacity=".7" />
              <stop offset="1" className={s.glowStop} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g data-p="body" className={s.body}>
            <g filter="url(#pencil-fine)">
              {/* 가리개 끈과 목도리 꼬리, 뒷머리, 몸, 다리, 얼굴, 가리개, 복면 순서로 겹칩니다. */}
              <path className={`${s.cloth} ${s.ties}`} d="M36 21C28 18 20 21 9 15C12 21 18 25 26 26C19 29 13 33 6 34C16 36 26 33 35 27Z" />
              <path className={`${s.scarf} ${s.tail}`} d="M38 56C28 57 20 54 6 60C12 66 22 67 31 64C26 69 20 72 12 76C24 78 34 70 40 62Z" />
              <path className={s.hair} d="M35 30C32 22 33 14 38 9L34 1L43 6L46 -3L53 5L60 -2L62 7L71 3L68 12C73 16 74 24 71 31Z" />
              <path className={s.garb} d="M60 66C54 72 50 80 49 90L36 90C36 80 40 70 46 62Z" />
              <path className={s.garb} d="M38 60C33 70 32 81 34 92L72 92C74 81 73 70 68 60Z" />
              <path className={s.line} d="M45 60L53 73L61 60" />
              <path className={s.sash} d="M34 80C46 83 60 83 72 80L72 87C60 90 46 90 34 87Z" />
              <path className={s.garb} d="M36 89C34 99 32 107 30 113L42 113C43 106 45 99 50 91ZM57 91C61 98 63 106 64 113L76 113C74 106 72 97 70 89Z" />
              <path className={s.wrap} d="M32 101L44 103M31 107L43 109M62 101L73 99M63 107L75 105" />
              <path className={s.garb} d="M27 113L44 113L45 118L26 118ZM62 113L79 113L80 118L61 118Z" />
              <path className={s.skin} d="M37 26C36 40 42 50 53 50C64 50 70 40 69 26Z" />
              <path className={s.band} d="M34 19C46 14 60 14 72 19L71 28C60 24 46 24 35 28Z" />
              <path className={s.plate} d="M45 17.4C50 16.6 57 16.6 62 17.4L61.6 25.4C57 24.8 50 24.8 45.4 25.4Z" />
              {/* 쇠판에 새긴 블로그의 표시: 고리를 두른 작은 별 */}
              <path className={s.markRing} d="M48.6 23.2C47.4 21.6 52 19.4 56.4 18.6C59.4 18.1 60.6 18.6 59.6 19.6" />
              <circle className={s.mark} cx="53.6" cy="21.2" r="2.5" />
              <path className={s.markRing} d="M58.4 19.4C59.6 20.6 56 22.6 51.6 23.6C49.8 24 48.8 23.8 48.6 23.2" />
              <path className={s.garb} d="M37 37C45 35 61 35 69 37C70 46 63 52 53 52C43 52 36 46 37 37Z" />
              <path className={s.line} d="M44 42C50 44 58 44 64 41" />
              <path className={s.scarf} d="M37 50C46 56 60 56 69 50L70 58C60 63 46 63 36 58Z" />
            </g>
            <g className={s.eyes} transform="translate(53 32)">
              <Eye x={-6.6} />
              <Eye x={7.4} />
            </g>
            <g data-p="arm" className={s.arm} filter="url(#pencil-fine)">
              <path className={s.garb} d="M62 61C71 63 78 70 81 80C78 85 72 85 70 81C68 75 65 71 60 69Z" />
              <path className={s.wrap} d="M72 75L79 72M74 80L81 77" />
              <path className={s.skin} d="M75 80C80 79 84 83 82 87C79 90 74 88 74 84Z" />
            </g>
          </g>
          {/* 움직임이 transform 을 덮어쓰므로 자리는 바깥 묶음이 잡습니다. */}
          <g transform="translate(53 32)">
            <g data-p="eyes" className={s.red}>
              <RedEye x={-6.6} />
              <RedEye x={7.4} />
            </g>
          </g>
        </svg>
      </div>
      {Array.from({ length: STARS }, (_, i) => (
        <Fragment key={'s' + i}>
          <span data-p="trail" className={s.trail} />
          <div data-p="star" className={s.star}>
            <Star />
          </div>
          <svg data-p="hit" className={`${s.svg} ${s.hit}`} viewBox="-12 -12 24 24">
            <path d="M0 -11L1.6 -1.6L11 0L1.6 1.6L0 11L-1.6 1.6L-11 0L-1.6 -1.6Z" />
          </svg>
        </Fragment>
      ))}
      {Array.from({ length: FEATHERS }, (_, i) => (
        <svg key={'f' + i} data-p="feather" className={`${s.svg} ${s.feather}`} viewBox="-4 -12 8 24">
          <path d="M0 11C-.4 6 -.4 2 0 -10C4 -6 4 2 1 7L0 6.4L-.6 7.4C-3.6 3 -3 -4 0 -10" />
        </svg>
      ))}
      {Array.from({ length: BIRDS }, (_, i) => (
        <div key={'b' + i} data-p="bird" className={s.birdBox} style={{ width: 18 + ((i * 7) % 13), animationDelay: `${-((i * 53) % 260)}ms` }}>
          <Crow />
        </div>
      ))}
    </>
  );
}
