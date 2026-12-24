/**
 * 전체 글 책꽂이에 가끔 들르는 고무 인간 낙서. 글쓴이가 좋아하는 만화 원피스의 한 장면에 보내는 오마주입니다.
 * 한 주먹으로 바닥을 짚고 웅크려 김을 뿜는 자세(crouch)와, 팔을 늘려 뻗는 자세(punch) 두 장을 연필 낙서로 그립니다.
 * 늘어나는 팔(arm)과 주먹(fist), 밀짚모자(hat), 김(steam)은 따로 떼어 두고, 움직임은 ShelfPlay 가 data-p 로 찾아 붙입니다.
 * 두 자세 모두 200 x 200 좌표이고, 발이 닿는 바닥은 y 188 입니다.
 */
import type { CSSProperties } from 'react';
import clsx from 'clsx';
import { COSMOS, STROKE } from '@ds/tokens';
import s from './Rubber.module.css';

const C = COSMOS.rubber;
type Fill = keyof typeof C;
type Part = { d: string; fill?: Fill; w?: number };

export const STEAMS = 20;
/** 그림에서 발밑 가운데와, 늘어나는 팔이 붙는 어깨의 자리 */
export const RUBBER_FOOT = { x: 100, y: 188 } as const;
export const RUBBER_SHOULDER = { x: 110, y: 95 } as const;

const CROUCH: Part[] = [
  // 등에 걸린 밀짚모자
  { d: 'M83 24 C83 10 91 5 103 5 C116 5 123 11 123 24 C110 28 95 28 83 24 Z', fill: 'straw' },
  { d: 'M83 25 C95 29 111 29 123 25 L124 34 L83 34 Z', fill: 'vest', w: 0.7 },
  { d: 'M61 22 C62 18 67 20 71 23 C90 31 118 32 139 25 C145 23 146 28 141 30 C118 39 88 38 65 28 C62 27 60 25 61 22 Z', fill: 'straw' },
  // 조끼와 드러난 목덜미
  { d: 'M84 34 C74 38 64 46 60 58 L74 70 L80 90 L124 92 L132 78 L131 56 L125 35 C112 39 96 39 84 34 Z', fill: 'vest' },
  { d: 'M86 62 C88 48 114 46 117 62 L112 72 L90 72 Z', fill: 'skin', w: 0.6 },
  // 벌린 다리: 바지, 정강이, 접어 올린 솜털 밑단, 샌들
  { d: 'M32 78 C60 80 140 78 172 80 L186 86 L182 120 C150 112 72 112 42 120 L34 108 Z', fill: 'shorts' },
  { d: 'M9 92 C9 82 25 80 29 90 C34 106 40 134 45 160 L31 162 C25 138 12 114 9 92 Z', fill: 'skin' },
  { d: 'M170 92 C174 81 192 83 193 93 C191 114 178 140 172 162 L158 162 C160 140 164 114 170 92 Z', fill: 'skin' },
  { d: 'M17 83 C21 75 33 75 37 81 C45 93 47 108 45 120 C41 127 34 123 34 117 C33 106 32 98 28 90 C24 84 20 84 17 83 Z', fill: 'steam', w: 0.8 },
  { d: 'M186 84 C192 84 196 90 195 98 C194 108 190 116 184 120 C174 126 160 124 158 116 C157 110 160 106 164 106 C170 104 174 98 174 92 Z', fill: 'steam', w: 0.8 },
  { d: 'M31 161 C20 166 10 172 7 180 C18 187 42 187 53 181 C53 172 50 164 45 159 Z', fill: 'skin', w: 0.8 },
  { d: 'M158 161 C152 168 150 174 150 181 C162 187 186 187 195 180 C190 172 182 164 172 160 Z', fill: 'skin', w: 0.8 },
  { d: 'M6 183 C20 191 42 191 54 184 M18 171 C28 166 38 168 47 176 M149 184 C162 191 186 191 196 183 M158 176 C166 168 176 166 184 171' },
  // 무릎을 짚은 팔
  { d: 'M124 38 C146 38 168 34 186 34 C192 42 192 66 191 84 L181 84 C181 70 179 58 175 49 C160 53 146 58 133 63 Z', fill: 'skin' },
  { d: 'M160 88 C168 80 182 79 191 83 C188 92 182 98 177 104 C169 107 160 102 158 96 Z', fill: 'skin', w: 0.8 },
  { d: 'M166 91 L163 101 M173 90 L169 104' , w: 0.55 },
  // 바닥을 짚은 팔과 주먹
  { d: 'M61 58 C68 50 80 56 83 68 C86 98 84 136 86 168 L72 170 C70 136 65 104 60 78 C58 68 58 62 61 58 Z', fill: 'skin' },
  { d: 'M70 169 C76 164 90 165 95 171 C99 178 97 187 92 189 L76 189 C70 186 69 176 70 169 Z', fill: 'skin', w: 0.85 },
  { d: 'M78 177 L78 187 M84 176 L85 188 M90 176 L91 187', w: 0.55 },
  // 푹 숙인 머리
  { d: 'M80 70 L73 63 L83 65 L82 56 L91 62 L95 53 L101 61 L109 54 L111 63 L121 59 L119 68 L128 69 L121 76 L129 85 L119 85 L123 96 L113 93 L110 103 L104 97 L101 111 L95 98 L85 103 L87 94 L73 97 L80 88 L70 81 L80 79 Z', fill: 'hair', w: 0.8 },
];
/** 달아오른 살갗에 비치는 빛 */
const SHINE = 'M68 66 C73 84 74 108 77 128 M19 94 C24 110 29 126 34 142 M183 94 C180 112 172 128 168 144 M150 42 L176 40 M185 48 L186 70';

const PUNCH: Part[] = [
  // 뒤로 뻗은 다리와 앞으로 디딘 다리
  { d: 'M70 142 C58 152 44 166 34 177 L45 184 C58 174 70 163 79 154 Z', fill: 'skin' },
  { d: 'M35 176 L24 186 C32 191 46 191 51 187 L46 182 Z', fill: 'skin', w: 0.8 },
  { d: 'M92 124 L64 139 C66 148 72 156 80 160 L108 148 Z', fill: 'shorts' },
  { d: 'M134 144 L149 138 C153 152 153 166 151 180 L138 180 C139 166 138 154 134 144 Z', fill: 'skin' },
  { d: 'M138 179 L136 189 L166 189 C164 182 157 179 151 178 Z', fill: 'skin', w: 0.8 },
  { d: 'M98 124 C116 122 138 126 152 134 L147 153 C130 149 112 150 98 150 Z', fill: 'shorts' },
  { d: 'M63 138 C58 142 60 150 68 158 C74 163 80 163 82 159 C76 156 70 148 68 138 Z M151 132 C157 136 156 150 151 155 C146 157 142 155 143 151 C147 146 148 138 147 132 Z', fill: 'steam', w: 0.75 },
  // 뒤로 당긴 팔
  { d: 'M94 92 C82 96 70 104 66 113 C72 121 84 123 93 121 L93 111 C87 112 83 111 80 110 C86 105 94 103 99 101 Z', fill: 'skin' },
  { d: 'M90 108 C96 105 103 109 102 116 C100 123 91 124 88 118 Z', fill: 'skin', w: 0.8 },
  // 조끼와 열린 가슴
  { d: 'M92 86 C104 80 120 84 127 92 C128 108 122 124 114 134 C104 138 92 136 86 130 C84 114 86 98 92 86 Z', fill: 'vest' },
  { d: 'M114 85 L127 93 C127 108 122 120 115 129 C112 114 112 100 114 85 Z', fill: 'skin', w: 0.6 },
  // 얼굴과 삐죽한 머리
  { d: 'M100 58 C100 44 110 40 120 40 C133 40 141 50 140 62 C139 74 131 82 119 82 C108 82 100 72 100 58 Z', fill: 'skin' },
  { d: 'M106 80 L97 78 L99 71 L90 67 L98 61 L90 53 L101 50 L104 40 L136 40 L141 53 L133 50 L128 58 L121 49 L115 59 L109 53 L110 66 L105 68 Z', fill: 'hair', w: 0.8 },
  { d: 'M122 62 L122 65 M133 61 L133 64', w: 1.5 },
  { d: 'M118 70 L124 71', w: 0.6 },
  { d: 'M121 74 C127 78 133 76 136 70 Z', fill: 'steam', w: 0.7 },
];
/** 늘어나는 팔과 주먹. 팔 끝은 주먹 속으로 조금 들어갑니다. */
const ARM = 'M0 1.6C30 2.4 66 1.2 104 2L104 8C70 8.8 34 7.6 0 8.4Z';
const FIST = 'M4 14C9 6 26 5 32 10C37 15 37 27 31 32C24 36 9 35 4 27Z';
const HAT: Part[] = [
  { d: 'M100 42 C100 24 110 16 121 17 C133 18 141 27 141 40 C128 38 112 38 100 42 Z', fill: 'straw' },
  { d: 'M100 43 C112 38 129 37 141 40 L141 33 C128 30 112 31 100 35 Z', fill: 'vest', w: 0.7 },
  { d: 'M82 46 C100 37 142 34 162 42 C165 46 159 49 153 47 C132 43 108 45 91 51 C84 53 79 50 82 46 Z', fill: 'straw' },
];
/** 끝이 말려 올라가는 김 두 가닥과 바닥에 깔리는 뭉게김 */
const STEAM = [
  'M-4 24C-13 13 3 7 -4 -4C-10 -14 1 -25 9 -18C14 -13 9 -6 4 -10C8 -2 12 4 6 13C2 19 3 22 -4 24Z',
  'M3 24C-7 19 -3 11 1 5C6 -3 -8 -5 -7 -15C-6 -24 6 -25 7 -17C7 -12 1 -12 0 -15C-1 -7 14 -4 10 7C8 14 1 16 3 24Z',
  'M-12 7C-16 0 -9 -7 -3 -5C0 -13 11 -11 11 -4C17 -2 16 8 9 8C4 14 -7 13 -12 7Z',
];
const MIST = ['--pencil-rose', '--pencil-lavender', '--pencil-sky'];
const mist = (i: number) => (i % 2 ? C.steam : `color-mix(in srgb, var(${MIST[(i / 2) % MIST.length]}) 55%, ${C.steam})`);

const under = (f: Fill) => `color-mix(in srgb, ${C[f]} 82%, var(--surface))`;
/** 칠은 선에서 살짝 어긋나게 먼저 찍고, 그 위에 연필 선을 긋습니다. 차례대로 겹쳐 앞의 몸이 뒤를 가립니다. */
const Parts = ({ parts }: { parts: Part[] }) =>
  parts.map((p, i) => (
    <g key={i}>
      {p.fill && <path d={p.d} fill={C[p.fill]} stroke="none" transform={`translate(${STROKE.offset.doodle} ${STROKE.offset.doodle * 0.7})`} />}
      {p.fill === 'skin' && <path data-p="heat" className={s.heat} d={p.d} fill={C.heat} stroke="none" />}
      <path d={p.d} fill="none" strokeWidth={STROKE.doodle * (p.w ?? 1)} />
    </g>
  ));
/** 연필 결 사이로 뒤의 책등이 비치지 않게, 같은 색을 한 톤 눌러 밑에 깔아 둡니다. */
const Sheet = ({ name, small, parts, children }: { name: string; small?: boolean; parts: Part[]; children?: React.ReactNode }) => (
  <svg data-p={name} className={clsx(s.sheet, small && s.small)} viewBox="0 0 200 200">
    <g stroke="none">{parts.map((p, i) => p.fill && <path key={i} d={p.d} fill={under(p.fill)} />)}</g>
    <g filter="url(#pencil)">
      <Parts parts={parts} />
      {children}
    </g>
  </svg>
);

export default function Rubber() {
  return (
    <>
      {Array.from({ length: STEAMS }, (_, i) => (
        <svg key={i} data-p="steam" className={s.steam} style={{ '--c': mist(i), width: 21 + ((i * 7) % 13) } as CSSProperties} viewBox="-18 -26 36 52">
          <path filter="url(#pencil)" d={STEAM[i % STEAM.length]} />
        </svg>
      ))}
      <div data-p="figure" className={s.figure}>
        <Sheet name="crouch" small parts={CROUCH}>
          <path data-p="shine" className={s.shine} d={SHINE} stroke={C.steam} strokeWidth={STROKE.doodle * 1.1} />
        </Sheet>
        <Sheet name="punch" parts={PUNCH} />
      </div>
      <div data-p="hat" className={s.figure}>
        <Sheet name="straw" parts={HAT} />
      </div>
      <svg data-p="arm" className={s.arm} viewBox="0 0 100 10" preserveAspectRatio="none">
        <path d={ARM} fill={under('skin')} stroke="none" />
        <g filter="url(#pencil)">
          <path d={ARM} fill={C.skin} stroke="none" />
          <path data-p="heat" className={s.heat} d={ARM} fill={C.heat} stroke="none" />
          <path d="M0 1.6C30 2.4 66 1.2 104 2M0 8.4C34 7.6 70 8.8 104 8" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      <svg data-p="fist" className={s.fist} viewBox="0 0 40 40">
        <path d={FIST} fill={under('skin')} stroke="none" />
        <g filter="url(#pencil)">
          <path d={FIST} fill={C.skin} stroke="none" />
          <path data-p="heat" className={s.heat} d={FIST} fill={C.heat} stroke="none" />
          <path d={FIST} />
          <path d="M24 13L33 14M23 19.500L35 20.500M23 26L33 27M12 13C18 14 21 18 19 24" />
        </g>
      </svg>
      <svg data-p="pow" className={s.pow} viewBox="-20 -20 40 40">
        <path filter="url(#pencil)" d="M-3 -9L-6 -18M4 -8L10 -16M9 -2L18 -4M8 5L16 11M1 9L2 18M-7 6L-14 12" />
      </svg>
    </>
  );
}
