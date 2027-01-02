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
export type Part = { act?: string; paint?: string; strokes: Stroke[] };
export type Drawing = { tint: PencilName; parts: Part[] };

const ring = (x: number, y: number, r: number) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}`;

const SHEET = 'M-51 -166L50 -168L52 -58L-50 -56Z';
const HEART = 'M0 -44C-48 -72 -35 -114 0 -92C35 -114 48 -72 0 -44Z';
const PAN = (x: number) => `M${x - 29} -84L${x + 29} -85Q${x + 23} -59 ${x} -59Q${x - 23} -59 ${x - 29} -84Z`;
const HORSE = 'M33 -7L30 -50Q0 -42 -30 -50L-35 -7L-52 -7L-56 -70Q-57 -91 -38 -91Q-12 -84 6 -91Q24 -100 33 -132Q37 -146 45 -157L53 -143Q70 -133 81 -113Q81 -101 68 -102L54 -107Q49 -86 50 -66L51 -7Z';
const PIN = 'M50 -5C24 -58 9 -82 9 -108C9 -133 27 -150 51 -150C75 -150 93 -133 93 -108C93 -82 76 -58 50 -5Z';

/** 그림 하나에는 물건 하나와 색을 칠할 자리 하나만 둡니다. 멀리서 윤곽만 보아도 무엇인지 알 수 있어야 합니다. */
export const DRAWINGS = {
  /** 이젤에 그린 코드. 가운데 빗금은 붓입니다 */
  easel: {
    tint: 'blue',
    parts: [
      { paint: SHEET, strokes: [{ d: SHEET }, { d: 'M-66 -55L66 -57' }, { d: 'M-9 -167L0 -189L9 -168M-36 -54L-52 0M37 -55L53 0M1 -55L1 -14' }] },
      { act: 'code', strokes: [{ d: 'M-20 -132L-36 -113L-19 -94M20 -133L36 -114L20 -95' }, { d: 'M12 -145L1 -113' }, { d: 'M-4 -115L5 -112Q4 -94 -12 -81Q-13 -100 -4 -115Z', accent: true, full: true }] },
    ],
  },
  /** 노트북에 품은 하트 */
  laptop: {
    tint: 'rose',
    parts: [
      { strokes: [{ d: 'M-67 -20L-65 -122Q-65 -129 -58 -129L58 -130Q65 -130 65 -123L68 -21' }, { d: 'M-95 -19L95 -21L87 -3L-87 -2Z' }] },
      { act: 'beat', paint: HEART, strokes: [{ d: HEART, accent: true }] },
    ],
  },
  /** 기울었다가 똑같이 맞아 떨어지는 저울 */
  scale: {
    tint: 'ochre',
    parts: [
      { strokes: [{ d: 'M0 -3L0 -150M-32 -2L32 -3' }] },
      { act: 'beam', strokes: [{ d: 'M-68 -147L68 -148' }] },
      { act: 'left', paint: PAN(-68), strokes: [{ d: 'M-68 -147L-92 -85M-68 -147L-44 -85' }, { d: PAN(-68), accent: true }] },
      { act: 'right', paint: PAN(68), strokes: [{ d: 'M68 -147L44 -85M68 -147L92 -85' }, { d: PAN(68), accent: true }] },
    ],
  },
  /** 앞으로 기울었다 뒤로 기우는 흔들목마 */
  horse: {
    tint: 'clay',
    parts: [
      {
        act: 'rock',
        paint: 'M-32 -94Q-12 -84 5 -94L1 -64Q-13 -60 -27 -64Z',
        strokes: [{ d: HORSE }, { d: 'M-82 -21Q0 23 84 -23' }, { d: 'M39 -148Q20 -126 10 -96', accent: true }, { d: 'M-56 -80Q-80 -78 -75 -46', accent: true }],
      },
    ],
  },
  /** 한 번 꼬인 길 끝의 도착 표시 */
  route: {
    tint: 'sage',
    parts: [
      { act: 'route', strokes: [{ d: 'M-96 -5C-48 -4 -14 -12 -8 -38C-4 -66 -48 -66 -44 -38C-40 -10 4 -4 48 -5' }] },
      { act: 'pin', paint: PIN + ring(51, -108, 15), strokes: [{ d: PIN, accent: true }, { d: ring(51, -108, 15), accent: true }] },
    ],
  },
  /** 한가운데를 맞힌 과녁 */
  target: {
    tint: 'sky',
    parts: [
      { act: 'thud', paint: ring(0, -92, 33), strokes: [{ d: ring(0, -92, 62) }, { d: ring(0, -92, 33) }, { d: 'M-35 -40L-49 0M35 -40L49 0' }] },
      { act: 'arrow', strokes: [{ d: 'M1 -93L84 -153M66 -140L69 -161M66 -140L87 -137', accent: true, w: 1.1 }] },
    ],
  },
} satisfies Record<string, Drawing>;
