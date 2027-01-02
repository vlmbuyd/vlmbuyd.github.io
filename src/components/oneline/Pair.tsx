/**
 * 앉아 있는 고양이의 뒷모습. 맨 끝 밤 언덕(NightClosing)의 고양이를 같은 연필 선으로 옮겼습니다.
 * 앉은 바닥의 가운데가 (0, 0)이고 위가 -y 입니다. 소개 페이지의 연필 그림(Scenes.tsx)이 씁니다. 움직임은 pair.module.css 에 있습니다.
 */
import s from './pair.module.css';

/** 목도리와 같은 색 목걸이를 한 고양이. 얼굴은 보이지 않습니다. 이따금 귀를 쫑긋하고, 손을 올리면 기지개를 켜듯 몸을 세우고 나에게 머리를 기댑니다. */
export function Cat() {
  return (
    <g className={s.cat}>
      <g className={s.tail}>
        <path filter="url(#pencil)" d="M-22 -3C-44 2 -58 -10 -50 -24C-46 -31 -38 -28 -39 -21" />
      </g>
      <g className={s.torso} filter="url(#pencil)">
        <path className={s.fur} d="M-15 -52C-27 -40 -32 -16 -26 0C-10 3 12 3 27 0C32 -16 27 -40 15 -52Z" />
        <path className={s.wool} d="M-17 -54Q0 -46 17 -54L18 -47Q0 -39 -18 -47Z" />
      </g>
      <g className={s.catHead}>
        <g filter="url(#pencil)">
          <path className={s.fur} d="M-24 -72L-26 -106L-11 -90Q0 -94 11 -90L26 -106L24 -72C22 -58 12 -52 0 -52C-12 -52 -22 -58 -24 -72Z" />
          <path className={`${s.thin} ${s.nape}`} d="M-21 -97L-17 -86M21 -97L17 -86" />
        </g>
      </g>
    </g>
  );
}
