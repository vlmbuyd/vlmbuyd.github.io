/**
 * 손그림 낙서 모음 (200 x 200 좌표).
 * 선은 일부러 조금씩 비뚤게 그렸고, 화면에서는 연필 필터를 한 번 더 씌워 손맛을 냅니다.
 *
 * fill
 *  - paper: 종이색으로 칠함
 *  - tint : 색연필 포인트 색으로 칠함
 *  - ink  : 잉크로 꽉 채움
 */
export type Stroke = { d: string; fill?: 'paper' | 'tint' | 'ink'; w?: number; dash?: boolean };
export type Doodle = Stroke[];

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy} A${r} ${r} 0 1 0 ${cx + r} ${cy} A${r} ${r} 0 1 0 ${cx - r} ${cy}`;

export const DOODLES: Record<string, Doodle> = {
  pencil: [
    { d: 'M58 132 L132 58 L150 76 L76 150 Z', fill: 'tint' },
    { d: 'M58 132 L40 162 L76 150' , fill: 'paper' },
    { d: 'M44 154 L40 162 L49 159 Z', fill: 'ink' },
    { d: 'M124 66 L142 84' },
    { d: 'M132 58 Q144 46 156 58 Q168 70 150 76' , fill: 'paper' },
    { d: 'M67 141 L141 67' , w: 0.6 },
    { d: 'M28 178 C48 168 58 186 76 176 S104 172 118 178', w: 0.8 },
  ],
  plane: [
    { d: 'M34 104 L168 50 L124 156 L98 118 Z', fill: 'paper' },
    { d: 'M168 50 L98 118' },
    { d: 'M98 118 L92 148 L112 128', fill: 'tint' },
    { d: 'M26 150 Q14 132 30 120 Q44 110 52 124', dash: true, w: 0.7 },
  ],
  bulb: [
    { d: 'M100 36 C70 36 54 58 55 82 C56 102 70 112 78 128 L122 128 C130 112 145 102 145 82 C146 58 130 36 100 36 Z', fill: 'tint' },
    { d: 'M86 110 L93 92 L100 110 L107 92 L114 110', w: 0.8 },
    { d: 'M80 140 L120 140' },
    { d: 'M83 152 L117 152' },
    { d: 'M92 164 L108 164' },
    { d: 'M100 14 L100 24' },
    { d: 'M42 40 L50 47' },
    { d: 'M158 40 L150 47' },
    { d: 'M26 84 L36 84' },
    { d: 'M174 84 L164 84' },
  ],
  magnifier: [
    { d: circle(88, 86, 40), fill: 'paper' },
    { d: 'M117 116 L160 158', w: 2.2 },
    { d: 'M66 74 Q72 60 88 58', w: 0.8 },
    { d: 'M150 40 L150 56 M142 48 L158 48', w: 0.8 },
  ],
  books: [
    { d: 'M42 160 L158 160 L158 138 L42 138 Z', fill: 'tint' },
    { d: 'M52 138 L148 134 L148 114 L54 118 Z', fill: 'paper' },
    { d: 'M46 116 L150 112 L152 92 L48 96 Z', fill: 'tint' },
    { d: 'M56 149 L148 149', w: 0.6 },
    { d: 'M64 104 L138 101', w: 0.6 },
    { d: 'M110 92 L104 54 L122 50 L128 90', fill: 'paper' },
    { d: 'M116 72 L114 60', w: 0.6 },
    { d: 'M140 52 L146 40 M150 58 L162 54', w: 0.7 },
  ],
  braces: [
    { d: 'M80 50 Q60 50 62 72 L64 90 Q64 100 50 100 Q64 100 64 110 L62 128 Q60 150 80 150' },
    { d: 'M120 50 Q140 50 138 72 L136 90 Q136 100 150 100 Q136 100 136 110 L138 128 Q140 150 120 150' },
    { d: 'M86 112 L114 112', w: 1.4 },
    { d: 'M92 84 L108 84', fill: 'tint', w: 1.4 },
  ],
  network: [
    { d: 'M52 58 L100 104 L150 54 M100 104 L46 150 M100 104 L154 148 M52 58 L150 54 M46 150 L154 148', w: 0.8 },
    { d: circle(52, 58, 13), fill: 'tint' },
    { d: circle(150, 54, 13), fill: 'paper' },
    { d: circle(100, 104, 17), fill: 'paper' },
    { d: circle(46, 150, 13), fill: 'paper' },
    { d: circle(154, 148, 13), fill: 'tint' },
  ],
  clapper: [
    { d: 'M44 90 L156 90 L156 158 L44 158 Z', fill: 'paper' },
    { d: 'M44 90 L150 62 L155 80 L48 108', fill: 'tint' },
    { d: 'M66 84 L74 101 M90 78 L98 95 M114 72 L122 89 M136 66 L144 83', w: 0.9 },
    { d: 'M58 120 L110 120 M58 136 L96 136', w: 0.7 },
  ],
  ticket: [
    { d: 'M34 68 L166 68 L166 88 Q154 100 166 112 L166 132 L34 132 L34 112 Q46 100 34 88 Z', fill: 'tint' },
    { d: 'M126 72 L126 128', dash: true, w: 0.8 },
    { d: 'M54 92 L104 92 M54 108 L92 108', w: 0.8 },
    { d: 'M146 92 L146 108 M138 100 L154 100', w: 0.8 },
  ],
  moon: [
    { d: 'M118 40 A58 58 0 1 0 156 142 A46 46 0 1 1 118 40 Z', fill: 'tint' },
    { d: 'M48 52 L48 66 M41 59 L55 59', w: 0.8 },
    { d: 'M150 30 L150 40 M145 35 L155 35', w: 0.7 },
    { d: 'M162 92 L162 102 M157 97 L167 97', w: 0.7 },
    { d: circle(64, 112, 2.5), fill: 'ink' },
  ],
  mug: [
    { d: 'M58 82 L132 82 L126 150 Q124 162 112 162 L78 162 Q66 162 64 150 Z', fill: 'tint' },
    { d: 'M130 96 Q158 94 154 118 Q150 140 124 136' },
    { d: 'M78 66 Q68 54 78 42 Q88 30 78 18', w: 0.8 },
    { d: 'M98 66 Q88 54 98 42 Q108 30 98 18', w: 0.8 },
    { d: 'M118 66 Q108 54 118 42', w: 0.8 },
    { d: 'M64 104 L128 104', w: 0.6 },
  ],
  compass: [
    { d: circle(100, 100, 58), fill: 'paper' },
    { d: 'M100 56 L112 100 L100 144 L88 100 Z' },
    { d: 'M100 56 L112 100 L88 100 Z', fill: 'tint' },
    { d: 'M100 30 L100 40 M100 160 L100 170 M30 100 L40 100 M160 100 L170 100', w: 0.8 },
  ],
  knot: [
    { d: 'M22 128 C52 128 64 70 98 68 C134 66 146 112 118 128 C92 142 70 112 94 96 C118 80 148 116 178 104', w: 1.6 },
    { d: circle(178, 104, 5), fill: 'tint' },
    { d: circle(22, 128, 5), fill: 'tint' },
  ],
  browser: [
    { d: 'M32 52 L168 52 L168 150 L32 150 Z', fill: 'paper' },
    { d: 'M32 72 L168 72' },
    { d: circle(44, 62, 3.5) + circle(56, 62, 3.5), fill: 'ink' },
    { d: 'M48 92 L110 92 M48 108 L96 108 M48 124 L84 124', w: 0.7 },
    { d: 'M118 98 L118 136 L128 127 L135 143 L142 140 L135 124 L148 124 Z', fill: 'tint' },
  ],
  sprout: [
    { d: 'M66 128 L134 128 L124 166 L76 166 Z', fill: 'tint' },
    { d: 'M100 128 Q97 98 102 70' },
    { d: 'M101 98 Q74 94 66 70 Q92 66 101 98 Z', fill: 'paper' },
    { d: 'M102 84 Q126 78 136 54 Q110 52 102 84 Z', fill: 'paper' },
  ],
  cubes: [
    { d: 'M92 46 L134 68 L134 114 L92 136 L50 114 L50 68 Z', fill: 'paper' },
    { d: 'M50 68 L92 90 L134 68 M92 90 L92 136' },
    { d: 'M92 90 L134 68 L134 114 L92 136 Z', fill: 'tint' },
    { d: 'M128 132 L152 120 L170 130 L170 154 L146 166 L128 156 Z', fill: 'paper' },
    { d: 'M128 132 L146 142 L170 130 M146 142 L146 166', w: 0.8 },
  ],
  layers: [
    { d: 'M100 44 L164 76 L100 108 L36 76 Z', fill: 'tint' },
    { d: 'M36 100 L100 132 L164 100', w: 1 },
    { d: 'M36 124 L100 156 L164 124', w: 1 },
  ],
  summit: [
    { d: 'M24 164 L76 92 L102 124 L134 68 L178 164 Z', fill: 'paper' },
    { d: 'M134 68 L134 32 L162 42 L134 52', fill: 'tint' },
    { d: 'M60 116 L70 104 M118 96 L126 84', w: 0.6 },
  ],
  bubble: [
    { d: 'M42 58 Q42 42 58 42 L142 42 Q158 42 158 58 L158 112 Q158 128 142 128 L92 128 L64 154 L70 128 L58 128 Q42 128 42 112 Z', fill: 'paper' },
    { d: circle(76, 86, 5) + circle(100, 86, 5) + circle(124, 86, 5), fill: 'tint' },
  ],
  openbook: [
    { d: 'M100 66 Q70 50 36 58 L36 150 Q70 142 100 156 Q130 142 164 150 L164 58 Q130 50 100 66 Z', fill: 'paper' },
    { d: 'M100 66 L100 156' },
    { d: 'M50 80 Q70 74 88 82 M50 98 Q70 92 88 100 M50 116 Q66 112 80 118', w: 0.6 },
    { d: 'M128 60 L128 98 L138 90 L148 98 L148 56', fill: 'tint' },
  ],
  eye: [
    { d: 'M30 100 Q100 38 170 100 Q100 162 30 100 Z', fill: 'paper' },
    { d: circle(100, 100, 24), fill: 'tint' },
    { d: circle(100, 100, 9), fill: 'ink' },
    { d: 'M60 52 L54 40 M100 42 L100 28 M140 52 L146 40', w: 0.8 },
  ],
  star: [
    { d: 'M100 30 L118 78 L168 80 L128 110 L142 160 L100 130 L58 160 L72 110 L32 80 L82 78 Z', fill: 'tint' },
    { d: 'M100 62 L100 70', w: 0.6 },
  ],
  game: [
    { d: 'M34 78 Q34 60 54 60 L146 60 Q166 60 166 78 L170 124 Q172 146 150 144 Q136 142 124 124 L76 124 Q64 142 50 144 Q28 146 30 124 Z', fill: 'paper' },
    { d: 'M58 82 L58 106 M46 94 L70 94', w: 1.1 },
    { d: circle(132, 86, 6) + circle(146, 100, 6), fill: 'tint' },
  ],
  letter: [
    { d: 'M34 70 L166 64 L170 150 L38 156 Z', fill: 'paper' },
    { d: 'M34 70 L102 118 L166 64', w: 1.1 },
    { d: 'M38 156 L88 112 M170 150 L118 108', w: 0.7 },
    { d: 'M136 76 L156 75 L157 96 L137 97 Z', fill: 'tint' },
    { d: 'M58 34 Q86 20 112 36 Q138 52 168 38', w: 0.7, dash: true },
    { d: 'M168 38 L158 30 M168 38 L160 46', w: 0.7 },
  ],
};

export const MOTIF_NAMES = Object.keys(DOODLES);

export const CATEGORY_MOTIFS: Record<string, string[]> = {
  article: ['bulb', 'braces', 'browser', 'layers', 'plane', 'pencil', 'compass'],
  study: ['books', 'network', 'cubes', 'braces', 'magnifier', 'summit', 'layers'],
  journal: ['mug', 'moon', 'bubble', 'sprout', 'pencil', 'summit'],
  review: ['clapper', 'ticket', 'eye', 'openbook', 'star', 'moon'],
  project: ['browser', 'knot', 'game', 'layers', 'plane'],
};

/** 태그로 그림을 추측합니다. 앞에 있을수록 우선합니다. */
const TAG_MOTIFS: [RegExp, string][] = [
  [/network|네트워크|http|tcp|dns|브라우저/i, 'network'],
  [/typescript|타입|javascript|자바스크립트|js\b/i, 'braces'],
  [/oop|객체|object|설계|design ?pattern/i, 'cubes'],
  [/react|리액트|렌더|render|아키텍처|architecture/i, 'layers'],
  [/성능|performance|최적화|optimi/i, 'summit'],
  [/test|테스트|디버깅|debug/i, 'magnifier'],
  [/접근성|a11y|ux|사용자/i, 'eye'],
  [/css|디자인|애니메이션|animation|interaction|인터랙션/i, 'pencil'],
  [/회고|retro/i, 'mug'],
  [/일기|diary|생각/i, 'moon'],
  [/영화|movie|film/i, 'clapper'],
  [/애니|anime/i, 'star'],
  [/책|book|독서|서평/i, 'openbook'],
  [/우테코|우아한테크코스|woowa|미션/i, 'plane'],
  [/ai|llm|claude|gpt/i, 'bulb'],
];

export function motifFromTags(tags: string[] = []): string | undefined {
  for (const tag of tags) {
    for (const [re, motif] of TAG_MOTIFS) if (re.test(tag)) return motif;
  }
  return undefined;
}
