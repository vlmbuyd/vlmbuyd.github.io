/**
 * 책꽂이에 가끔 들르는 밤손님. 삿갓을 눌러쓰고 긴 목도리를 두른, 이 블로그에서만 사는 닌자입니다.
 * 얼굴은 그늘에 묻어 두고 초승달 모양 눈빛만 켭니다. 외투에는 별자리를 꿰매 두었습니다.
 * - Shade    : 책 위에 웅크린 그림자. 순식간에 나타났다가 순식간에 사라집니다.
 * - Wanderer : 새 떼가 모여 나타나, 종이 표창을 날리거나, 새 떼로 흩어지거나, 불을 뿜고 떠납니다.
 * 움직임은 ShelfPlay 가 data-p 로 조각을 찾아 붙입니다. 여기서는 그림만 그립니다.
 */
import s from './NightGuest.module.css';

export const BIRDS = 12;
export const STARS = 3;

/** 초승달 눈빛 한 쌍. 가운데가 (0, 0)입니다. */
function Eyes({ gap = 8, size = 1 }: { gap?: number; size?: number }) {
  const eye = 'M-6 -2.6C-3 2.8 3 3.4 6 .6C2 1 -2.4 -.2 -6 -2.6Z';
  return (
    <g data-p="eyes" className={s.eyes}>
      <path d={eye} transform={`translate(${-gap} 0) scale(${size})`} />
      <path d={eye} transform={`translate(${gap} 0) scale(${-size} ${size})`} />
    </g>
  );
}

export function Shade() {
  return (
    <svg viewBox="-6 -4 102 68" className={s.svg}>
      <circle data-p="moon" className={s.moon} cx="50" cy="29" r="29" />
      <g data-p="body" className={s.part}>
        <g filter="url(#pencil-fine)">
          <path data-p="tail" className={`${s.scarf} ${s.tail}`} d="M38 31C27 27 16 34 1 27C8 38 23 40 37 36Z" />
          <path className={s.night} d="M34 25C30 34 21 38 14 46C10 53 16 59 25 59C34 57 40 55 47 55C53 55 60 58 70 59C79 58 83 51 78 46C69 38 63 34 60 25Z" />
          <path className={s.line} d="M29 42C35 45 39 50 41 55M65 42C59 45 55 50 53 55" />
          <path className={s.straw} d="M21 25C31 15 40 8 47 4C55 9 64 16 73 25C58 30 36 30 21 25Z" />
        </g>
        <g transform="translate(47 32)">
          <Eyes gap={6} size={0.95} />
        </g>
      </g>
    </svg>
  );
}

function Bird() {
  return (
    <svg viewBox="-20 -14 40 28" className={s.svg}>
      <g className={s.flap}>
        <path className={s.bird} d="M0 2C-4 -6 -11 -11 -19 -10C-14 -7 -12 -4 -11 0C-8 -2 -4 0 0 5C4 0 8 -2 11 0C12 -4 14 -7 19 -10C11 -11 4 -6 0 2Z" />
      </g>
      <path className={s.bird} d="M-2.4 0C-1 -3 2 -4 5 -2.6L8.4 -1.2L4.6 .4C3 5 0 8 -4 10C-4 6 -4 3 -2.4 0Z" />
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

export function Wanderer() {
  return (
    <>
      <div data-p="fire" className={s.fire}>
        <svg viewBox="0 -34 210 68" className={s.svg}>
          <g filter="url(#pencil-fine)">
            <path className={`${s.flame} ${s.flameOut}`} d="M0 0C22 -6 40 -20 64 -19C78 -20 84 -32 108 -31C101 -24 104 -20 112 -19C130 -20 146 -28 172 -27C158 -21 154 -15 160 -11C176 -11 190 -8 208 -1C190 3 176 3 162 8C158 13 164 19 178 25C152 26 136 18 114 19C106 21 104 26 110 32C86 32 78 20 62 19C40 19 22 6 0 0Z" />
            <path className={`${s.flame} ${s.flameIn}`} d="M12 0C36 -4 52 -10 74 -10C88 -11 96 -17 112 -17C106 -11 110 -8 120 -8C134 -8 146 -5 160 0C144 4 132 5 120 7C110 8 108 12 114 17C96 17 88 10 72 9C52 9 34 4 12 0Z" />
          </g>
        </svg>
      </div>
      <div data-p="figure" className={s.figure}>
        <svg viewBox="0 6 124 146" className={s.svg}>
          <g filter="url(#pencil-fine)">
            <path className={`${s.scarf} ${s.tail}`} d="M46 80C32 76 20 88 3 82C11 93 25 96 45 91Z" />
            <path className={`${s.scarf} ${s.tail} ${s.tail2}`} d="M46 86C34 88 26 100 12 101C22 108 36 104 48 94Z" />
            <path className={s.night} d="M46 86C36 104 28 126 23 147C35 143 44 150 54 146C64 150 74 144 84 148C92 144 100 149 107 146C102 124 95 103 84 86C72 92 58 92 46 86Z" />
            <path className={s.line} d="M65 92C64 110 66 128 64 146M40 126C38 134 37 140 35 145" />
            <path className={s.stitch} d="M74 110L82 119L78 129L89 136" />
            {[[74, 110], [82, 119], [78, 129], [89, 136]].map(([x, y]) => (
              <path key={x} className={s.sew} d={`M${x} ${y - 3.4}L${x + 1} ${y - 1}L${x + 3.4} ${y}L${x + 1} ${y + 1}L${x} ${y + 3.4}L${x - 1} ${y + 1}L${x - 3.4} ${y}L${x - 1} ${y - 1}Z`} />
            ))}
            <path className={s.night} d="M42 52C42 67 50 77 64 78C78 77 86 67 86 52Z" />
            <path className={s.scarf} d="M41 74C52 83 76 84 88 73C91 83 85 92 64 92C44 92 38 84 41 74Z" />
            <path className={s.straw} d="M14 52C32 35 52 21 65 11C79 22 98 36 114 52C94 61 36 62 14 52Z" />
            <path className={s.line} d="M65 11C60 28 51 44 43 57M65 11C71 29 79 44 86 56" />
          </g>
          <g transform="translate(66 67)">
            <Eyes gap={9.6} size={1.35} />
          </g>
          <g data-p="arm" className={s.arm} filter="url(#pencil-fine)">
            <path className={s.night} d="M78 94C89 92 100 97 110 106C109 113 103 117 97 115C91 111 84 111 77 112Z" />
            <path className={s.scarf} d="M106 104C111 103 115 107 113 111C111 114 107 114 105 112Z" />
          </g>
        </svg>
      </div>
      {Array.from({ length: STARS }, (_, i) => (
        <div key={'s' + i} data-p="star" className={s.star}>
          <PaperStar />
        </div>
      ))}
      {Array.from({ length: BIRDS }, (_, i) => (
        <div key={'b' + i} data-p="bird" className={s.birdBox} style={{ width: 22 + ((i * 7) % 17), animationDelay: `${(i * 53) % 260}ms` }}>
          <Bird />
        </div>
      ))}
    </>
  );
}
