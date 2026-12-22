/**
 * 책꽂이에 가끔 들르는 밤손님. 긴 은발을 한쪽으로 묶고 짙은 남색 두루마기를 여민, 이 블로그에서만 사는 닌자입니다.
 * 얼굴에서 가장 밝은 것은 눈입니다. 붉은 눈동자에 초승달과 별을 새겨 두었습니다. 옷에는 큼직한 초승달과 별 하나를 은실로 수놓았습니다.
 * - Shade    : 책 위에 웅크린 그림자. 순식간에 나타났다가 순식간에 사라집니다.
 * - Wanderer : 까마귀 떼가 모여 나타나, 종이 표창을 날리거나, 까마귀 떼로 흩어지거나, 불을 뿜고 떠납니다.
 * 움직임은 ShelfPlay 가 data-p 로 조각을 찾아 붙입니다. 여기서는 그림만 그립니다.
 */
import { Fragment } from 'react';
import s from './NightGuest.module.css';

export const BIRDS = 18;
export const STARS = 5;
export const EMBERS = 16;
export const FEATHERS = 7;

const ALMOND = 'M-7.2 .8C-3 -4 3 -6 8.8 -5.8C8 .4 3 4.4 -2.4 4C-4.8 3.8 -6.4 2.4 -7.2 .8Z';
/** 붉은 눈. 바깥으로 치켜 올라간 가는 눈매 안에서 눈동자가 빛나고, 그 안에 초승달과 별 하나를 새깁니다. 가운데가 (0, 0)입니다. */
function Eye({ x, size = 1, flip }: { x: number; size?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} 0) scale(${flip ? -size : size} ${size})`}>
      <circle r="13" fill="url(#night-ember)" />
      <path className={s.pupil} d={ALMOND} />
      <g clipPath="url(#night-eye)">
        <circle className={s.iris} cx=".6" cy="-.6" r="5.4" />
        <path className={s.pupil} d="M2.2 -4.4C-2.4 -4 -3.8 1 -.8 3.6C-1.6 .8 -.6 -2.6 2.2 -4.4Z" />
        <path className={s.spark} d="M2.8 -2.4L3.4 -.9L4.9 -.3L3.4 .3L2.8 1.8L2.2 .3L.7 -.3L2.2 -.9Z" />
      </g>
      <path className={s.lid} d="M-7.4 .8C-3.4 -3.6 2.6 -5.8 9.6 -6.4" />
    </g>
  );
}

/** 눈빛이 번지는 결. 가장자리로 갈수록 사라집니다. */
const Ember = () => (
  <defs>
    <radialGradient id="night-ember">
      <stop offset=".3" className={s.ember} stopOpacity=".55" />
      <stop offset="1" className={s.ember} stopOpacity="0" />
    </radialGradient>
    <clipPath id="night-eye">
      <path d={ALMOND} />
    </clipPath>
  </defs>
);

export function Shade() {
  return (
    <svg viewBox="-6 -4 102 68" className={s.svg}>
      <Ember />
      <circle data-p="moon" className={s.moon} cx="50" cy="29" r="29" />
      <g data-p="body" className={s.part}>
        <g filter="url(#pencil-fine)">
          <path className={s.night} d="M36 29C31 36 21 39 14 46C10 53 16 59 25 59C34 57 40 55 47 55C53 55 60 58 70 59C79 58 83 51 78 46C69 39 63 36 58 29Z" />
          <path className={s.hem} d="M38 34L48 45L57 34" />
          <path className={s.line} d="M29 45C35 47 39 50 41 55M65 45C59 47 55 50 53 55" />
          <path className={s.night} d="M31 29C24 25 24 19 26 15C28 17 29 17 30 16C28 11 31 6 35 4C35 7 37 7 39 6C41 1 47 -2 53 -1C51 1 52 3 55 4C61 3 66 7 68 13C65 12 64 13 65 16C69 20 67 26 63 29C56 35 38 35 31 29Z" />
        </g>
        <g data-p="eyes" className={s.eyes} transform="translate(47 21)">
          <Eye x={-8.6} size={0.86} flip />
          <Eye x={8.6} size={0.86} />
        </g>
      </g>
    </svg>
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
      <circle className={s.iris} cx="16.6" cy="-5" r="1.15" />
    </svg>
  );
}

/** 색종이로 접은 네 갈래 표창 */
function PaperStar() {
  return (
    <svg viewBox="-12 -12 24 24" className={s.svg}>
      {[0, 90, 180, 270].map((r) => (
        <g key={r} transform={`rotate(${r})`}>
          <path className={s.fold} d="M0 0L-3.4 -3.6L.6 -11.4L3.6 -3.4Z" />
          <path className={s.crease} d="M0 0L.6 -11.4" />
        </g>
      ))}
    </svg>
  );
}

const FLAMES = [
  { cls: 'flameOut', d: 'M0 0C22 -6 40 -20 64 -19C78 -20 84 -32 108 -31C101 -24 104 -20 112 -19C130 -20 146 -28 172 -27C158 -21 154 -15 160 -11C176 -11 190 -8 208 -1C190 3 176 3 162 8C158 13 164 19 178 25C152 26 136 18 114 19C106 21 104 26 110 32C86 32 78 20 62 19C40 19 22 6 0 0Z' },
  { cls: 'flameMid', d: 'M6 0C28 -5 48 -15 70 -14C84 -14 94 -23 114 -23C107 -16 112 -12 122 -12C140 -13 150 -17 168 -16C160 -10 166 -6 186 0C164 3 158 7 150 9C146 13 150 16 156 19C136 18 126 13 112 13C104 15 104 20 108 24C88 22 80 14 66 14C44 13 26 5 6 0Z' },
  { cls: 'flameIn', d: 'M12 0C36 -4 52 -9 74 -8C88 -9 96 -13 110 -13C106 -8 112 -6 120 -5C134 -5 144 -3 158 0C142 3 130 4 118 5C110 7 108 10 112 13C96 13 86 8 72 7C52 7 34 3 12 0Z' },
];

export function Wanderer() {
  return (
    <>
      {/* 불길은 세 겹이 서로 다른 박자로 일렁이고, 둘레의 빛이 책등을 물들입니다. */}
      <div data-p="fire" className={s.fire}>
        <span className={s.glow} />
        {FLAMES.map(({ cls, d }) => (
          <svg key={cls} viewBox="0 -34 210 68" className={`${s.svg} ${s.flame} ${s[cls]}`}>
            <path d={d} filter="url(#pencil-fine)" />
          </svg>
        ))}
      </div>
      {Array.from({ length: EMBERS }, (_, i) => (
        <span key={'e' + i} data-p="ember" className={s.emberDot} style={{ width: 3 + (i % 3) * 1.6 }} />
      ))}
      <div data-p="figure" className={s.figure}>
        <svg viewBox="0 6 124 146" className={s.svg}>
          <g filter="url(#pencil-fine)">
            {/* 뒷머리, 목, 두루마기, 얼굴, 앞머리 순서로 겹칩니다. */}
            <path className={`${s.hair} ${s.tail}`} d="M40 56C27 66 20 82 5 92C14 95 23 93 30 87C28 97 23 104 15 111C30 109 41 98 45 82C47 74 47 66 46 60Z" />
            <path className={s.hair} d="M34 70C27 62 27 50 30 42C27 41 25 38 24 35C28 35 31 34 33 31C33 24 37 19 42 17C41 13 42 10 44 7C48 11 53 12 58 11C62 7 67 6 72 7C71 10 72 12 75 13C84 14 91 19 94 26C97 27 100 27 103 25C102 30 100 33 97 35C101 44 101 60 95 70C92 68 90 66 88 63L42 63C39 66 37 68 34 70Z" />
            <path className={s.skin} d="M57 74L56 90L66 98L75 90L74 74Z" />
            <path className={s.night} d="M56 85C44 89 37 98 34 112C31 126 27 138 22 147C35 143 44 150 54 146C64 150 74 144 84 148C92 144 100 149 108 146C102 134 99 124 97 112C94 98 87 89 75 85L65 99Z" />
            <path className={s.hem} d="M56 85L83 124M75 85L63 103" />
            <path className={s.line} d="M83 124C84 132 84 140 83 147M37 124C36 132 34 139 32 145" />
            <path className={s.crest} d="M59 108C49 108 42 115 42 124C42 133 49 140 59 140C64 140 68 138 71 134C61 135 54 131 54 123C54 116 57 111 62 108.4C61 108 60 108 59 108Z" />
            <path className={s.crest} d="M66 115L68 120L73 122L68 124L66 129L64 124L59 122L64 120Z" />
            <path className={s.skin} d="M40 44C39 62 48 80 65 81C82 80 91 62 89 43C78 33 50 34 40 44Z" />
            <path className={s.mouth} d="M61 72.6C64 72 67 72 70 72.6" />
            <path className={s.bangs} d="M35 56C31 38 43 21 65 20C87 20 99 38 94 56C91 52 88 48 86 43C85 46 83 48 80 49C79 45 77 42 74 38C73 43 71 46 67 49C65 45 63 42 62 38C58 43 54 46 49 48C49 45 49 43 48 41C44 45 39 50 35 56Z" />
            {/* 앞머리는 아래쪽 끝에만 선을 그어, 정수리에 띠를 두른 듯 보이지 않게 합니다. */}
            <path className={s.fringe} d="M35 56C39 50 44 45 48 41C49 43 49 45 49 48C54 46 58 43 62 38C63 42 65 45 67 49C71 46 73 43 74 38C77 42 79 45 80 49C83 48 85 46 86 43C88 48 91 52 94 56" />
            <path className={s.lock} d="M58 13C54 18 52 23 52 28M74 14C78 18 80 22 80 27" />
            <path className={s.pin} d="M91 28C84 29 80 36 84 42C88 47 95 45 98 40C92 42 87 36 91 28Z" />
          </g>
          <g data-p="eyes" className={s.eyes} transform="translate(65 56)">
            <Eye x={-11.6} size={1.12} flip />
            <Eye x={11.6} size={1.12} />
          </g>
          <g data-p="arm" className={s.arm} filter="url(#pencil-fine)">
            <path className={s.night} d="M78 94C89 92 100 97 110 106C109 113 103 117 97 115C91 111 84 111 77 112Z" />
            <path className={s.skin} d="M106 104C111 103 115 107 113 111C111 114 107 114 105 112Z" />
          </g>
        </svg>
      </div>
      <svg data-p="slash" className={`${s.svg} ${s.slash}`} viewBox="0 0 80 110">
        <path d="M14 4C52 14 74 46 70 104C62 60 46 28 14 4Z" />
      </svg>
      {Array.from({ length: STARS }, (_, i) => (
        <Fragment key={'s' + i}>
          <span data-p="trail" className={s.trail} />
          <div data-p="star" className={s.star}>
            <PaperStar />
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
        <div key={'b' + i} data-p="bird" className={s.birdBox} style={{ width: 27 + ((i * 7) % 16), animationDelay: `${-((i * 53) % 260)}ms` }}>
          <Crow />
        </div>
      ))}
    </>
  );
}
