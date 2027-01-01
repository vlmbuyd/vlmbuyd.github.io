/**
 * 첫 화면의 선반에 올라가는 오브제(OneLine.tsx). 문장마다 하나씩 있습니다.
 * 가운데가 x = 0, 바닥이 y = 0 이고 위가 -y 입니다. 좌우 100, 높이 190 안에 선 몇 개로만 그립니다.
 * - 기다릴 때는 모든 획이 옅은 연필 선으로만 보입니다.
 * - 가운데에 오면 적힌 차례대로 획이 다시 그어지고(draw), paint 면이 색연필로 칠해진 뒤, act 묶음이 그 문장다운 몸짓을 한 번 합니다.
 *   몸짓은 oneline.module.css 에 같은 이름의 @keyframes 로 있습니다.
 */
import type { PencilName } from '@ds/tokens';

/** accent 는 가운데에 왔을 때 색연필로 긋는 획, full 은 그 색으로 속까지 채우는 획입니다. */
export type Stroke = { d: string; accent?: boolean; full?: boolean; w?: number };
/** 함께 움직이는 획의 묶음. paint 는 색연필로 칠할 면입니다. */
export type Part = { act?: string; paint?: string; strokes: Stroke[]; parts?: Part[] };
export type Drawing = { tint: PencilName; parts: Part[] };

const ring = (x: number, y: number, r: number) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}`;

const SHEET = 'M-54 -160L52 -163L55 -60L-52 -57Z';
const SCREEN = 'M-72 -24L-69 -124L70 -126L74 -25Z';
const HEART = 'M-4 -42C-46 -64 -35 -104 -4 -86C27 -104 38 -64 -4 -42Z';
const PAN = (x: number) => `M${x - 27} -78L${x + 27} -79Q${x + 21} -54 ${x} -54Q${x - 21} -54 ${x - 27} -78Z`;
const STAR = 'M70 -117L75 -104L89 -103L78 -94L82 -80L70 -88L58 -80L62 -94L51 -103L65 -104Z';
const HORSE =
  'M28 -10L23 -49Q-4 -43 -29 -49L-35 -9L-51 -9L-55 -70C-56 -89 -39 -94 -24 -87Q-6 -79 10 -88C24 -98 30 -118 43 -131L46 -149L57 -133C68 -125 76 -112 82 -100C84 -91 77 -85 69 -87L53 -93C48 -84 43 -72 43 -58L45 -10Z';
const SADDLE = 'M-24 -87Q-6 -79 10 -88L8 -64Q-8 -58 -22 -64Z';
const MAP = 'M-88 -6L-88 -106L-30 -122L30 -106L88 -122L88 -22L30 -6L-30 -22Z';
const PIN = 'M62 -58C38 -92 34 -112 42 -126C52 -142 74 -141 82 -126C89 -111 84 -92 62 -58Z';

export const DRAWINGS = {
  /** 이젤에 올린 코드. 가운데 빗금은 붓입니다 */
  easel: {
    tint: 'blue',
    parts: [
      {
        paint: SHEET,
        strokes: [
          { d: SHEET },
          { d: 'M-68 -52L68 -56' },
          { d: 'M-9 -162L0 -188L8 -163M-38 -52L-56 0M40 -55L58 0M1 -54L3 -12' },
          { d: 'M-22 -130L-38 -110L-20 -92M24 -131L40 -112L23 -93' },
        ],
      },
      { act: 'brush', strokes: [{ d: 'M17 -152Q9 -134 -1 -112L5 -109Q14 -131 17 -152Z' }, { d: 'M-1 -112L5 -109Q4 -94 -12 -80Q-11 -98 -1 -112Z', accent: true, full: true }] },
    ],
  },
  /** 노트북 안에서 몰래 그리는 하트 */
  laptop: {
    tint: 'rose',
    parts: [
      { strokes: [{ d: SCREEN }, { d: 'M-72 -24L-98 -2L99 -3L74 -25M-22 -8L23 -9' }] },
      { act: 'beat', paint: HEART, strokes: [{ d: HEART, accent: true }] },
      { act: 'select', strokes: [{ d: 'M-42 -94L-42 -106L-30 -106M22 -107L34 -107L34 -95M-30 -34L-42 -34L-42 -46', w: 0.8 }] },
      { act: 'point', strokes: [{ d: 'M26 -62L29 -30L37 -38L49 -38Z', full: true }] },
    ],
  },
  /** 들인 시간만큼 별이 놓여야 수평이 되는 저울 */
  scale: {
    tint: 'ochre',
    parts: [
      { strokes: [{ d: 'M0 -12L0 -148' }, { d: 'M-34 0Q-28 -12 0 -12Q28 -12 34 0' }, { d: ring(0, -155, 6) }] },
      { act: 'beam', strokes: [{ d: 'M-72 -138Q0 -156 72 -139' }] },
      { act: 'left', paint: PAN(-71), strokes: [{ d: 'M-71 -138L-98 -78M-71 -138L-44 -79' }, { d: PAN(-71) }, { d: ring(-71, -94, 14) + 'M-71 -103L-71 -94L-65 -91', w: 0.8 }] },
      {
        act: 'right',
        paint: PAN(71),
        strokes: [{ d: 'M71 -138L44 -78M71 -138L98 -79' }, { d: PAN(71) }],
        parts: [{ act: 'star', strokes: [{ d: STAR, accent: true, full: true }] }],
      },
    ],
  },
  /** 앞으로 기울었다 뒤로 기우는 흔들목마 */
  horse: {
    tint: 'clay',
    parts: [
      {
        act: 'rock',
        paint: SADDLE,
        strokes: [
          { d: HORSE },
          { d: 'M-84 -22Q-44 0 0 0Q44 0 84 -22' },
          { d: SADDLE, w: 0.9 },
          { d: 'M44 -143C27 -138 10 -118 6 -87M36 -124L24 -121M25 -108L14 -104', accent: true },
          { d: 'M-54 -77C-74 -86 -84 -64 -76 -42M-54 -70C-66 -72 -70 -58 -66 -46', accent: true },
          { d: 'M59 -113L60 -110' },
        ],
      },
    ],
  },
  /** 길이 한 번 꼬인 여행 지도 */
  map: {
    tint: 'sage',
    parts: [
      {
        paint: 'M-88 -106L-30 -122L-30 -22L-88 -6ZM30 -106L88 -122L88 -22L30 -6Z',
        strokes: [{ d: MAP }, { d: 'M-30 -122L-30 -22M30 -106L30 -6', w: 0.8 }],
      },
      { act: 'route', strokes: [{ d: 'M-74 -28C-58 -30 -52 -46 -36 -52C-8 -62 22 -80 8 -94C-6 -106 -24 -82 -8 -66C8 -50 34 -42 38 -58C40 -72 20 -72 20 -56C20 -38 50 -36 62 -56', accent: true, w: 1.1 }] },
      { act: 'pin', strokes: [{ d: PIN, accent: true, full: true }, { d: ring(62, -114, 7), w: 0.8 }] },
    ],
  },
  /** 한가운데를 맞힌 과녁 */
  target: {
    tint: 'sky',
    parts: [
      {
        act: 'thud',
        paint: ring(0, -94, 43) + ring(0, -94, 24),
        strokes: [{ d: ring(0, -94, 64) }, { d: ring(0, -94, 43) }, { d: ring(0, -94, 24) }, { d: 'M-36 -40L-50 0M36 -40L50 0' }, { d: ring(0, -94, 6), accent: true, full: true }],
      },
      { act: 'arrow', strokes: [{ d: 'M2 -96L82 -158' }, { d: 'M64 -144L67 -164L86 -180L84 -160L104 -156L84 -142Z', accent: true, full: true }] },
    ],
  },
} satisfies Record<string, Drawing>;
