/**
 * 디자인 토큰. 블로그 화면과 그림(썸네일, 본문 그림, 활동 그림)이 쓰는 값은 모두 여기 한 곳에서 나옵니다.
 *
 * - 블로그 화면: `node design-system/scripts/tokens.mjs` 가 이 파일로 tokens.css 를 만들고, 사이트가 그 CSS 변수만 씁니다.
 * - 그림 코드(design-system/visuals): 이 파일을 바로 불러 씁니다.
 * - 다른 도구(Figma, 다른 앱, 스크립트): 같은 명령이 만드는 tokens.json 을 읽습니다.
 *
 * 값을 바꿀 때는 이 파일만 고치고 위 명령을 다시 돌립니다. tokens.css, tokens.json 은 손으로 고치지 않습니다.
 * 이 파일은 다른 파일을 불러오지 않습니다. 폴더째 떼어 다른 앱에 옮겨도 그대로 돌아갑니다.
 */

// ───────────────────────── 색 ─────────────────────────

/**
 * 화면 테마. 키 이름이 그대로 CSS 변수가 됩니다(surface2 → --surface-2, paperRaised → --paper-raised).
 * 사이트는 늘 밤입니다. 기본은 먹빛 스케치북(dark), 테마 단추로 바꾸면 남색 밤하늘(navy)입니다.
 * light 는 화면에 쓰지 않고, 종이에 인쇄하거나 그림을 밝은 바탕의 파일로 뽑을 때만 씁니다.
 */
export const THEMES = {
  dark: {
    bg: '#121110',
    bgSoft: '#181715',
    surface: '#1e1d1a',
    surface2: '#26241f',
    line: 'rgba(236, 228, 211, 0.1)',
    lineStrong: 'rgba(236, 228, 211, 0.2)',
    text: '#ece4d3',
    text2: '#b4ad9e',
    text3: '#7c776c',
    graphite: '#cfc8b8',
    /** 포인트: 볼펜 잉크 파랑 */
    accent: '#8fa6ec',
    accentStrong: '#a9bcf5',
    accentSoft: 'rgba(143, 166, 236, 0.14)',
    onAccent: '#10131f',
    /**
     * 글 본문 인용. 상자나 테두리 없이, 왼쪽 연필 선에서 색연필로 문질러 번진 듯한 푸른 결이 은은하게 깔립니다.
     * quoteGlow 는 연필 선 가까이 가장 짙은 번짐, quoteBg 는 오른쪽으로 옅어지며 이어지는 결입니다.
     */
    quoteBg: 'rgba(143, 166, 236, 0.085)',
    quoteGlow: 'rgba(143, 166, 236, 0.19)',
    /**
     * 바탕 없이 놓는 손그림의 칠한 면. 바탕보다 한 단계 밝은 따뜻한 먹색이라 면이 바탕에 묻히지 않습니다.
     * 글 머리 그림, 본문 그림, 활동 그림, 따로 뽑은 PNG 가 모두 이 색으로 칠합니다.
     */
    paperRaised: '#3b3833',
  },
  /** 남색 밤하늘. 글자는 따뜻한 달빛 상아색으로 남겨 색연필 색과 이어지고, 볼펜 파랑은 남색에 묻히지 않게 한 톤 밝힙니다. */
  navy: {
    // 먹색에 남색 기운만 섞은 깊은 밤하늘. 채도를 낮춰(바탕 30% 안팎, 면은 그보다 낮게) 오래 봐도 눈이 편하게 둡니다.
    bg: '#11151f',
    bgSoft: '#151a25',
    surface: '#1b202d',
    surface2: '#232836',
    line: 'rgba(214, 220, 234, 0.1)',
    lineStrong: 'rgba(214, 220, 234, 0.2)',
    text: '#ece6d8',
    text2: '#b6bbc8',
    text3: '#8b92a4',
    graphite: '#ced1d9',
    accent: '#a8b9e6',
    accentStrong: '#c2cef0',
    accentSoft: 'rgba(168, 185, 230, 0.14)',
    onAccent: '#111622',
    quoteBg: 'rgba(168, 185, 230, 0.08)',
    quoteGlow: 'rgba(168, 185, 230, 0.17)',
    paperRaised: '#3d4457',
  },
  light: {
    bg: '#f6f2e9',
    bgSoft: '#efe9dc',
    surface: '#fbf8f1',
    surface2: '#ebe4d4',
    line: 'rgba(40, 36, 30, 0.1)',
    lineStrong: 'rgba(40, 36, 30, 0.2)',
    text: '#23211d',
    text2: '#5a554b',
    text3: '#8d877a',
    graphite: '#3a3732',
    accent: '#3550c8',
    accentStrong: '#2a41aa',
    accentSoft: 'rgba(53, 80, 200, 0.1)',
    onAccent: '#fbf8f1',
    quoteBg: 'rgba(53, 80, 200, 0.085)',
    quoteGlow: 'rgba(53, 80, 200, 0.145)',
    paperRaised: '#fbf8f1',
  },
} as const;

export type ThemeName = keyof typeof THEMES;

/** 종이와 먹. 종이 썸네일의 선과 바탕, 빗금 색입니다. 테마와 상관없이 늘 같습니다. */
export const INK = '#1C1B19';
export const PAPER = '#F3EEE3';
/** 소개 페이지의 종이. 어두운 화면들 사이에서 눈이 부시지 않게, 해가 기운 방의 종이처럼 한 톤 낮춥니다. lift 는 찢긴 단면과 인형의 흰 살입니다. */
export const DUSK_PAPER = { bg: '#DDD4C2', lift: '#EAE3D5' } as const;

/**
 * 색연필. 어두운 화면에서도 탁하지 않도록 채도를 살짝 눌러 분필과 색연필 중간 톤으로 맞췄습니다.
 * 그림의 바탕 번짐, 칠한 면, 강조 선은 이 여덟 색에서만 고릅니다.
 */
export const PENCILS = {
  blue: '#8FA6EC', // 포인트 컬러: 볼펜 잉크 파랑을 밝힌 색
  sky: '#9CC3E4',
  sage: '#A2BC9C',
  ochre: '#DDB877',
  rose: '#D9A0A4',
  lavender: '#B7A8DB',
  clay: '#CF977A',
  oat: '#E2D8C3',
} as const;

export type PencilName = keyof typeof PENCILS;

/** 인용문, 콜아웃, 접기에서 고르는 순서입니다. 키는 이미 저장한 글에도 쓰입니다. */
export const WRITING_COLORS = {
  blue: '파랑',
  lavender: '연보라',
  sage: '세이지 초록',
  ochre: '황토색',
  clay: '벽돌색',
} as const satisfies Partial<Record<PencilName, string>>;
export type WritingColor = keyof typeof WRITING_COLORS;
export const WRITING_KEYS = Object.keys(WRITING_COLORS) as readonly WritingColor[];

export function writingColor(theme: ThemeName, key: WritingColor) {
  return key === 'blue' ? THEMES[theme].accent : PENCILS[key];
}

/** 색연필을 섞는 비율입니다. 기본 파랑 인용문은 위의 테마별 잉크와 번짐을 그대로 씁니다. */
export const WRITING_MIX = {
  dark:  { quoteLine: 1,    quoteGlow: 0.19, quoteBg: 0.085, calloutLabel: 1,   foldTag: 1 },
  navy:  { quoteLine: 1,    quoteGlow: 0.17, quoteBg: 0.08,   calloutLabel: 1,   foldTag: 1 },
  light: { quoteLine: 0.82, quoteGlow: 0.22, quoteBg: 0.12,  calloutLabel: 0.4, foldTag: 0.6 },
} as const;

/** 글 종류마다 고르는 색연필 후보 */
export const CATEGORY_PENCIL: Record<string, PencilName[]> = {
  article: ['blue', 'sky', 'lavender'],
  study: ['sage', 'sky', 'oat'],
  journal: ['ochre', 'clay', 'oat'],
  review: ['rose', 'lavender', 'clay'],
  project: ['oat', 'blue', 'sage', 'ochre'],
};

export function pencil(name?: string): string | undefined {
  if (!name) return undefined;
  return (PENCILS as Record<string, string>)[name] ?? (name.startsWith('#') ? name : undefined);
}

/**
 * 그림의 두 가지 결.
 * - night: 밤하늘 썸네일 카드. 거의 검정 바탕에 상아색 선, 한 톤 어두운 파랑 칠, 바탕보다 살짝 밝은 종이.
 *   글 목록의 카드 그대로입니다. 바꾸지 않습니다.
 * - paper: 색연필 종이. 색연필 바탕에 먹색 선, 빗금 덩어리, 연필 자국 셋.
 */
export const LOOKS = {
  night: { bg: '#121315', ink: '#F4EDDD', tint: '#465E9A', paper: '#211F20', accent: '#99B6FF' },
  paper: { bg: PAPER, ink: INK, paper: PAPER },
} as const;

/** 남색 테마에서 밤하늘 카드와 사진을 기다리는 창의 바탕. 카드가 남색 화면보다 한 뼘 더 깊은 밤으로 가라앉습니다. */
export const NAVY_SKY = { bg: '#0d1019', paper: '#1f2330' } as const;

/**
 * 사진 인화지. 회고 사진(폴라로이드), 글 속 사진 액자, 그림책 속 사진처럼 테마와 상관없이 늘 밝은 종이 위에 놓는 것들.
 * 인화지 위 글자도 테마를 따라가지 않고 이 두 색만 씁니다.
 */
export const PHOTO = { paper: '#EFE9DC', white: '#FBF8F1', ink2: '#5A554B', ink3: '#7C776C' } as const;

/**
 * 소개 페이지의 밤 언덕. 붓으로 칠한 그림(scripts/paint/hill.py)과 이어지는 하늘 색이라 테마와 상관없이 늘 밤입니다.
 * sky 는 꼭대기, mid 는 가운데, low 는 언덕 너머 하늘이고 star 는 이야기마다 켜지는 별입니다.
 */
export const HILL = { sky: '#0B1322', mid: '#12304A', low: '#3C7A80', star: '#FFE2A0', text: '#F4EDDD', text2: '#C3CCD2' } as const;

/**
 * 소개 페이지 웹툰(src/app/about/toon)의 하늘과 벽. 무대 그림은 먹과 그늘뿐이고, 칸마다 [위, 아래] 두 색이 때와 기분을 정합니다.
 * 색은 한 칸에 한 계열만 쓰고, 이야기를 잇는 실은 늘 목도리 색(PENCILS.ochre)입니다.
 */
export const TOON = {
  noon: ['#C9A878', '#B98F5E'],
  page: ['#EAE3D5', '#DDD4C2'],
  joy: ['#D9A45E', '#C98C4C'],
  late: ['#1F2A4A', '#3A4E7C'],
  wash: ['#2F4A60', '#41657A'],
  dusk: ['#5A4A7A', '#D08A62'],
  deep: ['#1D2647', '#3B4478'],
  day: ['#7FA6C0', '#C6CFC2'],
  fair: ['#3A3566', '#C67C5E'],
  green: ['#86A898', '#A9BE92'],
  fall: ['#B8894F', '#D6AE74'],
  grey: ['#4A4C56', '#5E606B'],
  stage: ['#5B5488', '#8A74A8'],
  town: ['#202A52', '#4C5C96'],
  dawn: ['#6670A8', '#EBAE86'],
} as const;

/**
 * 우주 낙서 포인트. 어두운 스케치북 무드를 그대로 두고, 작은 순간에만 행성, 궤도, 별, 망원경, 우주선 낙서를 얹습니다.
 * - 화면에서: 테마 전환 버튼(고리 행성과 궤도 달), 그림을 불러오는 동안의 밤하늘과 우주선, 글 카드 썸네일의 별똥별, 404 의 망원경, 맨 위로 버튼의 궤적.
 * - 한 화면 안에서 스스로 움직이는 우주 포인트는 하나만 둡니다. 나머지는 손을 올렸을 때만 움직입니다.
 * - 움직임 줄이기 설정이면 모두 멈춘 그림으로 보입니다.
 */
export const COSMOS = {
  /** 우주 포인트의 밤하늘. 밤하늘 썸네일 카드와 같은 바탕에 색연필 빛 번짐 둘 */
  sky: LOOKS.night.bg,
  glow: 'rgba(143, 166, 236, 0.18)',
  glow2: 'rgba(183, 168, 219, 0.1)',
  /** 별 점. 밤하늘 카드의 먼지 점과 같은 상아색 */
  star: LOOKS.night.ink,
  /** 우주선이 화면을 한 번 가로지르는 시간, 별똥별이 지나가는 시간, 위성이 궤도를 한 바퀴 도는 시간 */
  shipDur: '2.8s',
  meteorDur: '900ms',
  orbitDur: '3.2s',
  /** 우주선 낙서의 너비(그림 칸 짧은 변에 대한 비율, 최소와 최대 px) */
  ship: { ratio: 0.22, min: 44, max: 96 },
  /** 마우스나 누름에 따라 지나가는 우주 포인트(별똥별, 우주선)는 한 번에 하나만 둡니다. 배경에서 스스로 지나가는 별똥별은 skyMeteors 로 따로 셉니다. */
  maxMoving: 1,
  /** 심심한 배경 장면이 아주 천천히 떠 있는 박자 */
  driftDur: '24s',
  /** 빈 여백의 오브제(글 목록 옆 노트북과 헬멧 쓴 고양이, 이스터에그 손님)가 무중력으로 한 번 오르내리는 시간, 높이, 기우는 각도 */
  floatDur: '11s',
  floatLift: '8px',
  floatTilt: '4deg',
  /** 심심한 배경에 별똥별이 지나가는 주기. 별똥별마다 주기를 조금씩 엇갈려 같은 자리에서 반복되지 않게 합니다. */
  skyCycle: '14s',
  skyCycle2: '19s',
  /** 배경 한 곳에 두는 별똥별 수 */
  skyMeteors: 2,
  /**
   * 이스터에그 손님. 페이지를 열 때 chance 확률로만 나오고(그래서 어떤 글에 나올지 모릅니다), 처음 나타나기까지와 다음 손님까지의 간격(초),
   * 두 번째 손님이 올 확률, 머무는 시간(ms, 최소와 최대), 한 페이지 상한, 그림 너비, 빈자리가 없는 화면에서 가장자리에 살짝 걸치는 너비,
   * 손님이 온전히 설 수 있는 빈 띠의 최소 너비(px, 띠가 좁으면 그림을 그만큼 줄입니다), 마우스를 올리면 우주로 밀려 나가는 시간(ms)
   */
  /**
   * 전체 글 책꽂이에 날아드는 꼬마 마법사의 칠. 연필 색연필을 그대로 쓰면 손님 가운데 혼자 흐려 보여서,
   * 거미줄 손님 옷과 비슷한 진하기로 한 톤 짙게 눌렀습니다. 고깔모자, 옷, 목도리, 지팡이 순서입니다.
   */
  wizard: { hat: '#9A7ED8', robe: '#6E8EDF', scarf: '#DFA43E', wood: '#B57552' },
  /**
   * 전체 글 책꽂이에 놀러 오는 고무 인간 오마주의 칠. 살갗, 힘을 끌어올려 달아오른 살갗, 조끼와 모자 띠, 바지, 밀짚모자, 머리카락, 김과 솜털 밑단 순서입니다.
   */
  rubber: { skin: '#EDB596', heat: '#E88B9C', vest: '#C8524C', shorts: '#4C5470', straw: '#E2B24A', hair: '#26262E', steam: '#F3ECE0' },
  visitor: {
    /** 거미줄 타고 내려오는 손님(스파이더맨)의 옷 색. 색연필 빨강과 파랑을 한 톤 눌렀습니다. 거미줄은 그림 선 색을 따릅니다. */
    suit: { red: '#D2736A', blue: '#7E98E4' },
    /**
     * 거미줄 연필 선(px). 굵은 줄 하나에 가는 줄이 한 번 더 덧그어진 것처럼 겹치고, 마디마다(step) 손이 떨린 만큼(wobble) 살짝 휘며,
     * 손이 붙잡은 자리에는 줄을 감은 자국(wrap)을 남깁니다.
     */
    web: { width: 1.5, retrace: 0.85, step: 46, wobble: 1.3, wrap: 3 },
    /** 거미줄 손님이 매달려 머무는 시간(ms). 웹스윙 손님은 잠깐만 멈췄다 갑니다. */
    hang: { stayMin: 4200, stayMax: 6500 },
    swing: { stayMin: 1500, stayMax: 2400 },
    /** 거미줄 손님이 내려오는 깊이(화면 높이 비율). 올 때마다 짧게, 중간쯤, 길게 가운데 하나를 고릅니다. */
    drop: [
      [0.06, 0.2],
      [0.26, 0.46],
      [0.52, 0.76],
    ],
    /**
     * 서재 감상평 탭에 늘 사는 스파이더맨. 그림 너비(px, 빈자리가 좁으면 min 까지 줄입니다), 글과 떨어뜨리는 거리(px),
     * 줄이 적어도 보이는 길이(px), 줄이 가장 길게 내려오는 길이(화면 높이 비율), 몸짓 사이 쉬는 시간(ms, 최소와 최대)
     */
    resident: { width: 92, min: 52, gap: 16, minWeb: 40, maxWeb: 0.65, restMin: 2400, restMax: 5200 },
    /** 매달려 있는 동안 줄이 한 번 더 스르륵 풀릴 확률과 풀리는 길이(px) */
    slack: { chance: 0.4, min: 26, max: 70 },
    /** 다른 손님이 나타나는 높이(화면 높이 비율), 오른쪽 여백을 고를 확률, 최근 자리와 떨어뜨릴 거리(화면 크기 비율) */
    band: [0.12, 0.78],
    rightShare: 0.5,
    apart: 0.2,
    chance: 0.7,
    firstMin: 6,
    firstMax: 45,
    second: 0.4,
    gapMin: 45,
    gapMax: 120,
    stayMin: 5000,
    stayMax: 8000,
    max: 2,
    width: 82,
    peek: 56,
    minRoom: 62,
    /** 빈 띠를 찾을 때 글과 떨어뜨리는 거리(px), 화면 위아래로 더 훑는 범위(화면 높이 배) */
    gap: 10,
    reach: { up: 0.6, down: 1.8 },
    /** 가장자리에 걸칠 때 화면 안에 보이는 비율 */
    peekShow: 0.55,
    /** 이만큼 스크롤하면 손님이 자리를 비켜 떠납니다. 빈 띠에 선 손님은 화면 높이 배, 가장자리에 걸친 손님은 px */
    leaveAfter: { strip: 0.75, peek: 90 },
    push: 1300,
  },
  /** 어느 페이지에서나, 글을 읽는 중에도 가끔 한 번 자리 가리지 않고 지나가는 별똥별. 처음과 다음까지의 간격(초), 지나가는 시간(ms), 길이와 거리(px) */
  wander: { firstMin: 14, firstMax: 40, gapMin: 50, gapMax: 110, dur: 1400, len: 150, travel: 300 },
  /** 밤하늘 썸네일 가운데 마우스를 올리거나 눌렀을 때 별똥별이나 우주선이 지나가는 카드의 비율(100장 중), 그중 우주선 비율 */
  cardShare: 86,
  shipShare: 7,
} as const;

/**
 * 바탕 없이 화면 위에 바로 놓는 그림의 칠 섞는 비율(색연필 비율).
 * 사이트 안에서는 CSS color-mix 로, 파일로 뽑을 때는 미리 섞은 색으로 씁니다.
 */
export const MIX = {
  /** 글 머리 그림(bare): 칠 = 색연필 62% + 바탕, 강조 선 = 색연필 78% + 글자색 */
  bareTint: 0.62,
  bareAccent: 0.78,
  /** 단색 카드(solid): 바탕 = 색연필 84% + 먹. 파스텔 그대로면 어두운 화면에서 튀어서 한 톤 눌러 둡니다. */
  solidBg: 0.84,
  /** 본문 그림: 사이트 칠 40%, 파일로 뽑을 때 어두운 화면 36%, 밝은 화면 45%, 강조 선 78% */
  sketchTint: 0.4,
  sketchTintDark: 0.36,
  sketchTintLight: 0.45,
  sketchAccent: 0.78,
} as const;

/**
 * 칠한 면과 바탕의 밝기 대비(WCAG 대비 공식) 최소값.
 * 글자가 아니라 면을 가르는 기준이라 글자 기준(4.5)보다 낮지만, 1.3 아래로 내려가면 휴대폰에서 면이 바탕에 묻힙니다.
 */
export const MIN_FILL_CONTRAST = 1.3;

/** 칠이나 강조 선으로 쓰는 색은 어두운 바탕 위에서 이만큼은 밝아야 합니다. 이보다 어두우면 그림이 꺼져 보입니다. */
export const MIN_INK_CONTRAST = 3;

// ───────────────────────── 선 ─────────────────────────

/**
 * 선 굵기. 200 x 200 낙서 좌표 기준이고, 본문 그림은 600 폭 기준입니다.
 * 굵기는 AI가 고르지 않습니다. 획마다 배율(w)만 정하고 실제 굵기는 여기서 나옵니다.
 */
export const STROKE = {
  /** 썸네일 낙서 */
  night: 4.1,
  paper: 4.4,
  /** 시리즈 장 카드 그림 */
  chapter: 4.4,
  /** 활동 목록의 작은 그림, 활동 상세 머리 그림 */
  activity: 5,
  activityDetail: 4,
  /** 작은 테마 전환 버튼의 연필선 */
  themeIcon: 7.5,
  /** 그 밖에 낙서를 그냥 놓을 때(편지, 연필 같은 장식) */
  doodle: 4,
  /** 본문 그림의 상자와 화살표 */
  sketch: 2.6,
  /** 종이 썸네일 여백의 연필 자국 */
  mark: 2,
  /** 획 배율 w 의 범위. 1이 기본 굵기, 보조 선 0.6~0.8, 강조 1.1~1.3 */
  range: [0.5, 2.4] as const,
  /** 점선 간격(굵기의 배수). 점선은 "아직 없는 것, 상상한 것, 예전 것"에만 씁니다. */
  dash: { doodle: [1.6, 2.6] as const, sketch: [2, 3] as const },
  /** 칠한 면을 선에서 살짝 어긋나게 찍어 색연필로 칠한 느낌을 냅니다. */
  offset: { night: 2, paper: 4, chapter: 3, doodle: 4, sketch: 3 },
} as const;

// ───────────────────────── 종이 질감 ─────────────────────────

/**
 * 연필 결과 종이 결. SVG 필터 값입니다. 사이트의 PencilDefs 와 파일로 뽑는 그림이 같은 값을 씁니다.
 * - pencil: 선을 살짝 흔들고(warp) 연필 가루 결(grain)을 입힙니다. 모든 그림의 기본.
 * - mark: 작게 그린 로고에서 색이 끊기지 않도록 결을 성기게.
 * - boil: 같은 결을 1초에 일곱 번 정도 바꿔 선이 떨리게.
 * - wild: 마우스를 올렸을 때 더 크게 떨리는 결.
 */
export const GRAIN = {
  pencil: { warp: 0.035, octaves: 2, seed: 3, scale: 3.2, grain: 1.4, grainSeed: 8, alpha: [-2.4, 1.9] as const, pad: 15 },
  mark: { warp: 0.035, octaves: 2, seed: 3, scale: 5.2, grain: 0.65, grainSeed: 8, alpha: [-1.7, 1.68] as const, pad: 15 },
  /** 작은 아이콘 안쪽 기호. 모양이 먼저 읽히도록 덜 흔들고 결을 옅게 입힙니다. */
  fine: { warp: 0.035, octaves: 2, seed: 3, scale: 1.6, grain: 0.9, grainSeed: 8, alpha: [-1.1, 1.5] as const, pad: 15 },
  boil: { warp: 0.035, octaves: 2, seed: 3, scale: 3.6, grain: 1.4, grainSeed: 8, alpha: [-2.4, 1.9] as const, pad: 15, seeds: [3, 11, 19, 27], dur: '0.56s' },
  wild: { warp: 0.03, octaves: 2, seed: 5, scale: 8, grain: 1.4, grainSeed: 8, alpha: [-2.4, 1.9] as const, pad: 20, seeds: [5, 13, 21, 29, 37], dur: '0.4s' },
  /** 사진처럼 이미 결이 있는 그림(래스터)을 떨게 할 때: 결은 더하지 않고 윤곽만 boil 과 같은 박자로 흔듭니다. 평소에는 soft, 마우스를 올리면 strong(boil 과 같은 세기). */
  photoBoil: { warp: 0.035, octaves: 2, seeds: [3, 11, 19, 27], dur: '0.56s', soft: 1.8, strong: 3.6, pad: 8 },
  /** 색연필 빗금 */
  hatch: { size: 7, angle: 38, width: 4.2, color: PAPER },
  /** 파일 하나로 뽑는 종이 썸네일의 종이 결(사이트에서는 /textures/grain.png) */
  paperFile: { freq: 0.9, octaves: 2, seed: 4, alpha: 0.22 },
  /** 화면 전체에 깔리는 아주 옅은 연필 가루. 종이(light)는 인쇄용입니다 */
  screen: { dark: 0.07, navy: 0.07, light: 0.18 },
  /** 종이 썸네일 위 종이 결 사진(/textures/grain.png)의 진하기 */
  thumbPaper: 0.7,
} as const;

// ───────────────────────── 글꼴 ─────────────────────────

const SANS = "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

/**
 * 글꼴. 본문과 상자 이름은 Pretendard, 손글씨 메모와 제목 장식은 나눔펜, 영문 장식 제목은 Instrument Serif.
 * 사진첩의 이름과 코멘트는 한글, 숫자, 영문이 한 벌로 그려진 함렛(Hahmlet, OFL 1.1)이고, 날짜와 좌표처럼 세는 숫자는 0 과 8 이 헷갈리지 않는 Chivo Mono(OFL 1.1)입니다. 둘 다 사진첩과 소개 페이지에서만 받습니다.
 * 해시태그와 키워드처럼 사인하듯 적는 낙서 글씨는 개구(Gaegu, SIL Open Font License 1.1, @fontsource/gaegu 로 직접 올림).
 */
export const FONTS = {
  sans: SANS,
  serif: "'Instrument Serif', 'Gowun Batang', 'Times New Roman', serif",
  title: "'Hahmlet Variable', 'Gowun Batang', serif",
  figure: "'Chivo Mono Variable', 'JetBrains Mono Variable', ui-monospace, Menlo, monospace",
  hand: `'Nanum Pen Script', ${SANS}`,
  sign: `'Gaegu', 'Nanum Pen Script', ${SANS}`,
  mono: "'JetBrains Mono Variable', ui-monospace, SFMono-Regular, Menlo, monospace",
} as const;

/** 글자 크기(px). 본문 그림은 600 폭 기준이라 휴대폰(340 폭)에서 약 0.57배로 줄어듭니다. */
export const TYPE = {
  body: 17,
  sketch: { label: 22, body: 21, hand: 32, lineHeight: 1.34, handLineHeight: 1.1 },
  /** 휴대폰에서 그림 속 글자가 이보다 작아지면 안 됩니다. */
  minOnPhone: 11,
} as const;

// ───────────────────────── 간격과 크기 ─────────────────────────

/** 간격 단계. 4의 배수로만 띄웁니다. --space-1(4px) ~ --space-9(96px) */
export const SPACE = [4, 8, 12, 16, 24, 32, 48, 64, 96] as const;

export const RADIUS = { base: 14, lg: 22 } as const;

export const LAYOUT = { wrap: 1120, wrapText: 720, headerH: 68 } as const;

/** 확인할 화면 폭. 휴대폰, 태블릿, PC */
export const VIEWPORTS = { phone: 390, tablet: 820, desktop: 1280 } as const;

/** 움직임은 모두 이 값들로만 만듭니다. */
export const MOTION = {
  ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
  easeInOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  /** 접힌 칸이 펼쳐질 때. 바로 반응하되 끝에서 길게 가라앉습니다 */
  easeUnfold: 'cubic-bezier(0.32, 0.72, 0, 1)',
  /** 카드에 손을 올리면 살짝 지나쳤다가 제자리로 돌아오는 탄성 */
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  fast: '180ms',
  base: '420ms',
  slow: '800ms',
  draw: '1100ms',
  springDur: '560ms',
} as const;

// ───────────────────────── 그림 틀 ─────────────────────────

/** 썸네일 모양별 크기(px). 카드는 글 목록, wide 는 글 머리, cover 는 책과 시리즈, square 는 작은 칸 */
export const THUMB_SIZES = { wide: [480, 240], card: [320, 220], cover: [300, 400], square: [300, 300] } as const;

/**
 * 썸네일 구도. 낙서(200 x 200)를 틀 안에 얼마나 크게, 얼마나 기울여 놓는지.
 * 같은 글은 항상 같은 자리와 기울기가 나오도록 글 id 로 흔듭니다.
 */
export const COMPOSITION = {
  /** scale: 낙서가 틀의 짧은 변에서 차지하는 비율, tilt: 최대 기울기(도), logo: 프로젝트 로고를 대신 놓을 때의 비율 */
  night: { scale: 0.675, logo: 0.66, jitterX: 0.06, jitterY: 0.05, tilt: 10, dust: 16, glow: { x: [18, 82], y: [12, 72], stops: [0.48, 0.14, 0] } },
  paper: {
    scale: 0.64,
    logo: 0.7,
    coverScale: 0.54,
    coverY: 0.446,
    jitterX: 0.08,
    jitterY: 0.06,
    tilt: 12,
    /** 낙서 뒤에 깔리는 색연필 빗금 덩어리 */
    blob: { jitterX: 0.12, jitterY: 0.1, rx: 0.42, ry: 0.36, points: 7, opacity: 0.62 },
    /** 여백에 흩어지는 연필 자국 수 */
    marks: 3,
  },
  bare: { scale: 0.86, logo: 0.84, tilt: 8 },
  /** 단색 카드: 색연필 한 색만 칠한 바탕 가운데에 낙서를 작게. 글씨와 나란히 놓는 작은 자리에 씁니다. */
  solid: { scale: 0.6, logo: 0.58, tilt: 6 },
} as const;

/** 썸네일 낙서 규칙 (200 x 200 좌표) */
export const DOODLE = {
  box: 200,
  /** 이 안쪽에 그려야 연필 필터로 흔들려도 잘리지 않습니다. */
  safe: [12, 188] as const,
  minStrokes: 4,
  maxStrokes: 18,
  maxTint: 3,
  maxAccent: 3,
  /** 그림이 차지하는 폭과 높이 중 큰 쪽이 이 비율보다 작으면 썸네일에서 점처럼 보입니다. */
  minSpan: 0.45,
  /** 그림 무게중심이 가운데에서 이만큼 넘게 벗어나면 한쪽으로 쏠려 보입니다. */
  maxOffCenter: 34,
  /** 칠한 면이 그림 칸(안전 영역)을 덮는 비율 상한. 넘으면 무거워 보입니다. strong 은 색연필(tint)과 먹(ink) 칠만 셉니다. */
  maxFillCover: 0.7,
  maxStrongCover: 0.45,
  /** ink 로 꽉 채우는 면은 한 변이 이 크기 이하인 점(화살촉, 작은 점)에만 씁니다. */
  maxInkDot: 26,
  /** 반짝이는 장식 개수 상한 */
  maxSparkle: 1,
  /** 굵은 획(w > 1.6) 개수 상한 */
  maxHeavyStrokes: 2,
} as const;

/** 본문 그림 규칙 */
export const SKETCH = {
  /** 그림의 기본 폭. 본문 폭(720px)보다 조금 좁게 둡니다. */
  width: 600,
  pad: SPACE[4],
  label: TYPE.sketch.label,
  body: TYPE.sketch.body,
  /** 연필 손글씨 메모. 나눔펜은 같은 크기에서 글자가 작고 좁아 보여 크게 씁니다. */
  hand: TYPE.sketch.hand,
  lineHeight: TYPE.sketch.lineHeight,
  handLineHeight: TYPE.sketch.handLineHeight,
  /** 휴대폰에서 그림이 줄어들었을 때도 읽히는지 볼 기준 */
  mobileWidth: 340,
  minEffectiveFont: TYPE.minOnPhone,
  /** 글자와 상자 테두리 사이 최소 여백 */
  inset: SPACE[1],
  /** 나란히 놓인 손글씨 메모 사이 최소 간격. 이보다 좁으면 두 메모가 한 문장처럼 이어져 읽힙니다. */
  noteGap: 28,
  maxLines: 3,
  /** 강조는 그림 하나에 한 곳 */
  maxHighlight: 1,
  /** 지금 이야기하지 않는 부분을 흐리게 물릴 때의 진하기 */
  faded: 0.32,
} as const;

/** 글 종류별 그림 결. 공개 글은 밤하늘, 개인 노트(공부, 감상)는 색연필 종이 */
export const LOOK_BY_CATEGORY = {
  article: 'night',
  journal: 'night',
  study: 'paper',
  review: 'paper',
} as const;

/** 활동 그림: 바탕 없이 화면 글자색 선, 칠은 한 단계 밝은 먹색, 강조 칠은 포인트 파랑 */
export const ACTIVITY = { ink: 'graphite', paper: 'paperRaised', tint: 'accent' } as const;

// ───────────────────────── 글자 규칙 ─────────────────────────

/** 글에도 그림 속 글자에도 쓰지 않는 문자 */
export const BANNED_CHARS = ['·', '—'] as const;
