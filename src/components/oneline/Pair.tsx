/**
 * 언덕에 나란히 앉은 나와 고양이의 뒷모습. 맨 끝 밤 언덕(NightClosing)의 두 뒷모습을 같은 연필 선으로 옮겼습니다.
 * 앉은 바닥의 가운데가 (0, 0)이고 위가 -y 입니다. 첫 화면과 소개 페이지가 함께 씁니다. 움직임은 pair.module.css 에 있습니다.
 */
import { vars } from '@/lib/css';
import { WAVE } from './scarf';
import s from './pair.module.css';

const HAIR =
  'M-27 -84C-31 -88 -33 -93 -34 -99C-38 -99 -41 -101 -43 -104C-39 -106 -37 -109 -37 -113C-38 -118 -37 -123 -34 -128C-38 -129 -40 -131 -41 -134C-35 -134 -31 -136 -27 -139C-16 -148 0 -149 9 -145C14 -149 21 -150 28 -147C25 -145 24 -143 24 -140C31 -139 37 -134 40 -128C37 -128 36 -127 35 -125C39 -118 40 -110 38 -103C41 -102 43 -100 44 -97C40 -97 37 -95 35 -91C32 -86 28 -83 24 -81C22 -84 19 -85 17 -84C14 -80 10 -78 6 -78C4 -81 1 -83 -2 -82C-5 -79 -9 -77 -13 -78C-14 -82 -17 -84 -20 -83C-22 -82 -25 -82 -27 -84Z';

/** 목도리를 두르고 헤드폰을 쓴 나. yarn 이면 목도리 끝에서 올 한 가닥이 풀려 나옵니다. */
export function Me({ yarn }: { yarn?: boolean }) {
  return (
    <g className={s.me}>
      <g filter="url(#pencil)">
        <path className={s.trousers} d="M-38 -16C-58 -18 -74 -10 -72 0C-60 4 60 4 72 0C74 -10 58 -18 38 -16Z" />
        <path className={s.coat} d="M-20 -78C-37 -70 -46 -46 -49 -20C-51 -12 -52 -6 -50 0C-20 5 22 5 50 0C52 -6 51 -12 49 -20C46 -46 37 -70 20 -78Z" />
        <path className={s.thin} d="M-31 -50C-35 -36 -36 -22 -34 -8M31 -50C35 -36 36 -22 34 -8M-47 -9Q0 -3 47 -9" />
      </g>
      <g className={s.scarf} filter="url(#pencil)">
        {WAVE.map(({ ribbon, fold, fringe, yarn: loose }, i) => (
          <g key={i} className={s.wave} style={vars({ '--k': i })}>
            <path className={s.wool} d={ribbon} />
            <path className={s.thin} d={fold} />
            <path d={fringe} />
            {yarn && <path className={s.yarn} d={loose} />}
          </g>
        ))}
        <path className={s.wool} d="M-24 -86C-10 -78 12 -78 25 -86C31 -81 30 -70 24 -66C10 -59 -10 -59 -23 -66C-29 -71 -29 -81 -24 -86Z" />
        <path className={s.thin} d="M-17 -73C-6 -69 6 -69 16 -72" />
      </g>
      <g className={s.head}>
        <g filter="url(#pencil)">
          <path className={s.hair} d={HAIR} />
          <path className={s.thin} d="M4 -138C14 -137 22 -131 26 -122M-3 -137C-14 -135 -23 -128 -26 -118M-20 -101C-20 -95 -18 -91 -15 -88M1 -98C1 -93 3 -90 6 -87M22 -104C23 -98 21 -94 18 -91" />
          <path className={s.band} d="M-38 -108C-40 -158 40 -158 41 -108" />
          <path className={s.cup} d="M-44 -116C-38 -120 -32 -118 -31 -112L-31 -98C-33 -92 -40 -91 -44 -95C-47 -101 -47 -110 -44 -116ZM47 -116C41 -120 35 -118 34 -112L34 -98C36 -92 43 -91 47 -95C50 -101 50 -110 47 -116Z" />
        </g>
      </g>
    </g>
  );
}

/** 목도리와 같은 색 목걸이를 한 고양이. 이따금 이쪽을 돌아봅니다. */
export function Cat() {
  return (
    <g className={s.cat}>
      <g className={s.tail}>
        <path filter="url(#pencil)" d="M-22 -3C-44 2 -58 -10 -50 -24C-46 -31 -38 -28 -39 -21" />
      </g>
      <g filter="url(#pencil)">
        <path className={s.fur} d="M-15 -52C-27 -40 -32 -16 -26 0C-10 3 12 3 27 0C32 -16 27 -40 15 -52Z" />
        <path className={s.wool} d="M-17 -54Q0 -46 17 -54L18 -47Q0 -39 -18 -47Z" />
      </g>
      <g className={s.catHead}>
        <g filter="url(#pencil)">
          <path className={s.fur} d="M-24 -72L-26 -106L-11 -90Q0 -94 11 -90L26 -106L24 -72C22 -58 12 -52 0 -52C-12 -52 -22 -58 -24 -72Z" />
          <path className={`${s.thin} ${s.nape}`} d="M-21 -97L-17 -86M21 -97L17 -86" />
        </g>
        <g className={s.face}>
          <path className={s.eye} d="M-16 -73A6 6.500 0 1 0 -4 -73A6 6.500 0 1 0 -16 -73M4 -73A6 6.500 0 1 0 16 -73A6 6.500 0 1 0 4 -73" />
          <path className={s.pupil} d="M-12 -73A2.300 3 0 1 0 -7.400 -73A2.300 3 0 1 0 -12 -73M8 -73A2.300 3 0 1 0 12.600 -73A2.300 3 0 1 0 8 -73" />
          <path className={s.nose} d="M-3 -63Q0 -60 3 -63" />
        </g>
      </g>
    </g>
  );
}
