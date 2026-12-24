/**
 * 이야기의 짜임. 화면 한 장(page)에 칸이 하나씩 나타나고, 다 나오면 다음 화면으로 넘어갑니다.
 * - 자리는 [왼쪽, 위, 너비, 높이] 이고 화면 안쪽을 100으로 본 값입니다. l 은 가로로 넓은 화면, p 는 세로로 긴 화면입니다.
 * - say 는 그 칸에서 들려줄 줄의 처음과 끝입니다. 글은 src/data/page-copy.json 의 '/about' 'N장 이야기' 한 곳에 있습니다. 장의 마지막 칸이 남은 줄을 모두 맡습니다.
 * - secs 는 그 칸의 이야기가 흐르는 시간, touch 는 만질 수 있는 칸의 안내입니다. 한두 번이면 끝나게 두고, 만지지 않아도 조금 기다렸다가 다음으로 넘어갑니다.
 * - mood 의 air 는 그 자리에서 작게 들리는 소리입니다(toon/music.ts).
 * - 새 칸을 넣거나 순서를 바꾸면 node scripts/ink/stills.mjs 로 멈춘 그림을 다시 뽑습니다.
 */
import type { Mood } from './music';

type Rect = [x: number, y: number, w: number, h?: number];
type Spot = { l: Rect; p: Rect };
export type Cut = {
  name: string;
  alt: string;
  at: Spot;
  /** 가로로 넓은 화면을 가득 채우는 칸. 값은 글을 피해 그림을 옆으로 비키는 정도입니다. */
  full?: number;
  text?: Spot;
  say?: [number, number];
  secs: number;
  /** 이 칸이 다 흐르기 전에 다음 칸을 함께 띄울 때, 기다리는 시간 */
  stay?: number;
  touch?: string;
  /** 손을 댄 뒤 조용해지면 넘어가기까지의 시간 */
  rest?: number;
  mood: Mood;
};
export type Page = {
  ch: number;
  /** 이 화면이 들어오는 쪽 */
  from?: 'right' | 'below';
  head?: Spot;
  /** 어두운 그림이 화면을 채울 때(가로로 넓은 화면) 글자를 밝게 */
  dark?: boolean;
  cuts: Cut[];
};

/** 지하철 칸이 흐르는 시간(초), 그 안에서 갈아타는 때, 노선도가 먼저 나와 있는 시간. 노선도(toon/ride.ts 의 Route)도 이 박자로 달립니다. */
export const RIDE = { secs: 14.4, change: [4.9, 9.6], lead: 2.1 };
export const REST = 99;
export const P_CUT: Rect = [0, 18.5, 100, 52];
export const P_TEXT: Rect = [0, 74, 100];
export const P_HEAD: Rect = [0, 0, 100];
export const SIDE = { head: { l: [65, 7, 36], p: P_HEAD } as Spot, cut: { l: [0, 0, 61, 100], p: P_CUT } as Spot, text: { l: [65, 40, 36], p: P_TEXT } as Spot };
export const LEFT = { head: { l: [0, 7, 36], p: P_HEAD } as Spot, cut: { l: [39, 0, 61, 100], p: P_CUT } as Spot, text: { l: [0, 40, 37], p: P_TEXT } as Spot };
/** 머리말이 없는 화면. 세로로 긴 화면에서는 그림이 조금 더 커집니다. */
export const TALL: Rect = [0, 4, 100, 62];

export const PAGES: Page[] = [
  {
    ch: 1,
    head: LEFT.head,
    cuts: [{ name: 'classroom', at: LEFT.cut, text: LEFT.text, say: [0, 2], secs: 10, mood: { strings: 0, air: ['paper', 0.8] }, alt: '햇살이 드는 빈 교실 바닥에 엎드려 연습장에 그림을 그리는 아이와, 구경하러 온 친구' },
      { name: 'pad', at: { l: [22, 60, 31, 40], p: [3, 20, 48, 21] }, secs: 7, touch: '연습장을 문질러 그려 보세요.', rest: 3.5, mood: { strings: 0, air: ['paper', 0.8] }, alt: '연습장 위로 연필이 지나가며 괴물과 말판이 그려지는 모습' }],
  },
  {
    ch: 1,
    cuts: [
      { name: 'game', at: { l: [0, 0, 53, 96], p: [0, 0, 100, 50] }, secs: 5.5, touch: '주사위를 굴려 보세요.', rest: 6.1, mood: { strings: 0.06, air: ['paper', 0.7] }, alt: '연습장에서 이어진 말판 위를 보라색 괴물이 한 칸씩 뛰어가고 친구가 응원하는 모습' },
      { name: 'faces', at: { l: [57, 4, 43, 46], p: [0, 51, 100, 21] }, text: { l: [57, 57, 43], p: [0, 74.5, 100] }, say: [2, REST], secs: 8, mood: { strings: 0.28, air: ['crowd', 0.36] }, alt: '들어 보인 연습장 너머로 하나둘 모여들어 환하게 웃는 친구들의 얼굴' },
    ],
  },
  {
    ch: 2,
    from: 'below',
    dark: true,
    head: { l: [0, 30, 34], p: P_HEAD },
    cuts: [{ name: 'dorm', full: 0.16, at: { l: [0, 0, 100, 100], p: P_CUT }, text: { l: [0, 58, 34], p: P_TEXT }, say: [0, 2], secs: 11.5, mood: { strings: 0.19, piano: 0.7, air: ['night', 0.9] }, alt: '불이 모두 꺼진 기숙사에서 혼자 켜진 세탁실 창을 보고 걸어가는 학생' }],
  },
  {
    ch: 2,
    cuts: [{ name: 'laundry', at: { l: [0, 0, 61, 100], p: TALL }, text: { l: [65, 38, 36], p: [0, 70, 100] }, say: [2, REST], secs: 11, touch: '세탁기를 톡 두드려 보세요.', rest: 3.9, mood: { strings: 0.25, air: ['washer', 1] }, alt: '새벽의 세탁실에서 돌아가는 세탁기 곁에 앉아 공부하다 꾸벅꾸벅 조는 모습' },
      { name: 'clock', at: { l: [54, 68, 22, 28], p: [60, 7, 37, 13] }, secs: 4.5, mood: { strings: 0.19, air: ['washer', 0.8] }, alt: '한 시에서 네 시 반으로 넘어가는 전자시계' }],
  },
  {
    ch: 3,
    from: 'below',
    head: { l: [50, 9, 50], p: P_HEAD },
    cuts: [{ name: 'watch', at: { l: [4, 0, 42, 100], p: [6, 18, 88, 53] }, text: { l: [50, 42, 46], p: P_TEXT }, say: [0, 2], secs: 9, touch: '화면을 누르면 공룡이 뜁니다.', rest: 3.9, mood: { strings: 0.12, air: ['desk', 0.7] }, alt: '선인장을 뛰어넘으며 달리는 도트 공룡이 그려진 커다란 손목시계' }],
  },
  {
    ch: 3,
    cuts: [{ name: 'nights', at: { l: [41, 0, 59, 100], p: TALL }, text: { l: [0, 28, 39], p: [0, 69, 100] }, say: [2, REST], secs: 15.5, touch: '창밖을 옆으로 밀면 밤이 지나갑니다.', rest: 3.9, mood: { strings: 0.37, air: ['desk', 0.85] }, alt: '창밖으로 해와 달이 번갈아 지나는 동안 방바닥에 앉아 노트북을 두드리는 모습' }],
  },
  {
    ch: 4,
    from: 'below',
    head: { l: [0, 72, 40], p: P_HEAD },
    cuts: [{ name: 'festival', at: { l: [0, 0, 100, 66], p: P_CUT }, text: { l: [44, 73.5, 34], p: P_TEXT }, say: [0, 3], secs: 11, mood: { strings: 0.46, air: ['crowd', 1] }, alt: '줄전구가 켜진 축제에서 QR 피켓을 들고 인파 사이를 걷고, 지나치던 사람들이 휴대폰을 들어 찍는 모습' },
      { name: 'phone', at: { l: [81, 34, 19, 64], p: [68, 45, 29, 24] }, secs: 5.5, mood: { strings: 0.34, air: ['crowd', 0.75] }, alt: '축제 지도와 공연 시각이 뜬 휴대폰 화면' }],
  },
  {
    ch: 4,
    from: 'below',
    dark: true,
    cuts: [{ name: 'lights', full: 0.16, at: { l: [0, 0, 100, 100], p: TALL }, text: { l: [0, 8, 34], p: [0, 70, 100] }, say: [3, REST], secs: 11.5, touch: '손끝으로 쓸면 불이 켜집니다.', rest: 4.3, mood: { strings: 0.62, air: ['crowd', 0.6] }, alt: '들판을 가득 메운 사람들의 휴대폰 불빛이 하나씩 켜지는 것을 곁에서 지켜보는 모습' }],
  },
  {
    ch: 5,
    head: { l: [0, 1, 46], p: P_HEAD },
    cuts: [
      { name: 'learning', at: { l: [0, 28, 48.5, 72], p: [0, 18.5, 100, 27.5] }, text: { l: [51.5, 3, 48], p: [0, 77.5, 100] }, say: [0, 3], secs: 8, touch: '말풍선을 맞춰 물어보세요.', rest: 5.2, mood: { strings: 0.31, air: ['tree', 0.85] }, alt: '나무 아래 무릎을 맞대고 앉아 옆 사람이 짚어 주는 워크북을 들여다보며 배우는 모습' },
      { name: 'leading', at: { l: [51.5, 28, 48.5, 72], p: [0, 48, 100, 27.5] }, text: { l: [51.5, 3, 48], p: [0, 77.5, 100] }, say: [3, REST], secs: 8, touch: '이번에는 톡 눌러 답해 보세요.', rest: 3.1, mood: { strings: 0.43, air: ['tree', 0.85] }, alt: '같은 나무 아래 이번에는 오른쪽에 앉아 다른 사람의 워크북을 짚어 가며 알려 주는 모습' },
    ],
  },
  {
    ch: 6,
    from: 'below',
    dark: true,
    head: { l: [72, 6, 32], p: P_HEAD },
    cuts: [{ name: 'script', full: -0.14, at: { l: [0, 0, 100, 100], p: P_CUT }, text: { l: [72, 38, 30], p: P_TEXT }, say: [0, 2], secs: 13.5, touch: '떨리는 손을 천천히 쓸어 주세요.', rest: 5.2, mood: { strings: 0, piano: 0.55, far: true, air: ['heart', 1] }, alt: '어둠 속에 눈만 보이는 객석 앞에서 떨리는 손으로 대본을 쥐고 있다가, 내려놓자 불이 켜지고 웃는 얼굴들이 보이는 모습' }],
  },
  {
    ch: 6,
    cuts: [{ name: 'share', at: { l: [0, 0, 61, 100], p: TALL }, text: { l: [65, 34, 36], p: [0, 70, 100] }, say: [2, REST], secs: 11, mood: { strings: 0.59, air: ['crowd', 0.34] }, alt: '객석 뒤에서 바라본 무대. 화면을 짚으며 이야기하는 동안 듣던 사람들이 하나씩 손을 들어 묻는 모습' }],
  },
  {
    ch: 7,
    from: 'below',
    // 등굣길은 글 없이 그림으로만 보여 줍니다. 노선도가 먼저 달리기 시작하고, 같은 박자로 열차 안이 흘러갑니다.
    cuts: [
      { name: 'route', at: { l: [0, 73, 100, 27], p: [0, 68, 100, 22] }, secs: RIDE.secs + RIDE.lead + 4, stay: RIDE.lead, mood: { strings: 0.12, air: ['subway', 0.8] }, alt: '지하철 노선을 갈아타며 시계가 두 바퀴를 도는 동안, 별이 지고 해가 떠오르는 노선도' },
      { name: 'subway', at: { l: [0, 0, 100, 69], p: [0, 0, 100, 65] }, secs: RIDE.secs, mood: { strings: 0.19, air: ['subway', 1] }, alt: '만원 지하철에서 가방끈을 붙들고 사람들 사이에 끼어 가다가, 두 번 갈아탄 뒤에는 서서 꾸벅꾸벅 조는 모습' },
    ],
  },
  {
    ch: 7,
    dark: true,
    cuts: [
      { name: 'bus', full: 0, at: { l: [0, 0, 100, 100], p: [0, 0, 100, 60] }, secs: 13.5, touch: '김 서린 창문을 문질러 보세요.', rest: 3.9, mood: { strings: 0.25, air: ['bus', 1] }, alt: '김 서린 버스 창가에 앉아 무릎 위 노트북을 두드리다가 꾸벅꾸벅 졸고 번쩍 깨기를 되풀이하는 모습' },
      { name: 'screen', at: { l: [66, 56, 34, 40], p: [36, 56, 64, 30] }, secs: 10, mood: { strings: 0.25, air: ['bus', 1] }, alt: '졸다가 같은 글자가 길게 눌린 코드 화면을 황급히 지우는 모습' },
    ],
  },
  {
    ch: 7,
    head: LEFT.head,
    cuts: [{ name: 'puzzle', at: LEFT.cut, text: LEFT.text, say: [0, 4], secs: 12.5, touch: '빈자리를 눌러 조각을 맞춰 보세요.', rest: 7.8, mood: { strings: 0.22, piano: 0.85 }, alt: '세 사람이 조각을 하나씩 들고 와 웃는 얼굴 그림을 맞추는 모습' }],
  },
  {
    ch: 7,
    dark: true,
    cuts: [{ name: 'talk', full: 0.14, at: { l: [0, 0, 100, 100], p: TALL }, text: { l: [0, -2, 40], p: [0, 70, 100] }, say: [4, REST], secs: 12.5, mood: { strings: 0.59, air: ['night', 0.8] }, alt: '달이 하늘을 건너는 동안 옥상에 둘러앉아 이야기를 주고받는 세 사람과 고양이' }],
  },
  {
    ch: 8,
    from: 'below',
    head: SIDE.head,
    cuts: [
      { name: 'beside', at: { l: SIDE.cut.l, p: [0, 18.5, 100, 36] }, text: SIDE.text, say: [0, 2], secs: 11, stay: 5.6, mood: { strings: 0.5, air: ['tree', 0.6] }, alt: '노을이 드는 창가 탁자에서 휴대폰을 들고 헤매는 사람과, 마주 앉아 적던 것을 멈추고 그 모습을 지켜보는 나' },
      { name: 'reach', at: { l: [47.5, 44, 16, 56], p: [55, 45.5, 43, 27.5] }, text: SIDE.text, say: [2, 3], secs: 11, touch: '단추를 엄지 곁으로 끌어 주세요.', rest: 5.2, mood: { strings: 0.5, air: ['tree', 0.6] }, alt: '꽃 그림이 예쁜 화면의 맨 위에 작은 단추가 있어 엄지가 닿지 않다가, 단추를 엄지 곁에 크게 옮겨 놓자 바로 눌리는 모습' },
    ],
  },
  {
    ch: 8,
    cuts: [{ name: 'twice', at: { l: [0, 0, 100, 74], p: TALL }, text: { l: [0, 80, 100], p: [0, 70, 100] }, say: [3, REST], secs: 11, touch: '색연필 선을 지금의 저까지 이어 주세요.', rest: 5, mood: { strings: 0.62, air: ['paper', 0.8] }, alt: '엎드려 그림을 그리는 어린 나와 노트북을 두드리는 지금의 내가 색연필 선 한 줄로 이어진 모습' }],
  },
];
