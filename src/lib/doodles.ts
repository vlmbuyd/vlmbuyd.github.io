/**
 * 손그림 낙서 모음 (200 x 200 좌표).
 * 선은 일부러 조금씩 비뚤게 그렸고, 화면에서는 연필 필터를 한 번 더 씌워 손맛을 냅니다.
 *
 * fill
 *  - paper: 종이색으로 칠함
 *  - tint : 색연필 포인트 색으로 칠함
 *  - ink  : 잉크로 꽉 채움
 */
import extraDoodles from '../data/doodles.json' with { type: 'json' };

export type Stroke = { d: string; fill?: 'paper' | 'tint' | 'ink'; w?: number; dash?: boolean; accent?: boolean };
export type Doodle = Stroke[];

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy} A${r} ${r} 0 1 0 ${cx + r} ${cy} A${r} ${r} 0 1 0 ${cx - r} ${cy}`;


/** 기울어진 타원을 점으로 이어 그립니다. 연필 필터가 각진 곳을 부드럽게 감춰 줍니다. */
const ellipse = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 40) => {
  const t = (rot * Math.PI) / 180;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    return `${(cx + x * Math.cos(t) - y * Math.sin(t)).toFixed(1)} ${(cy + x * Math.sin(t) + y * Math.cos(t)).toFixed(1)}`;
  });
  return `M${pts.join(' L')} Z`;
};

/** 톱니바퀴 */
const gear = (cx: number, cy: number, r: number, teeth: number) => {
  const pts: string[] = [];
  const steps = teeth * 4;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = i % 4 < 2 ? r + 11 : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
};

/** 네 갈래 반짝이 */
const sparkle = (cx: number, cy: number, r: number) => {
  const k = r * 0.22;
  return `M${cx} ${cy - r} C${cx + k} ${cy - k} ${cx + k} ${cy - k} ${cx + r} ${cy} C${cx + k} ${cy + k} ${cx + k} ${cy + k} ${cx} ${cy + r} C${cx - k} ${cy + k} ${cx - k} ${cy + k} ${cx - r} ${cy} C${cx - k} ${cy - k} ${cx - k} ${cy - k} ${cx} ${cy - r} Z`;
};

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

  /* ── 글 주제별로 새로 그린 것들 ── */
  react: [
    { d: circle(100, 100, 17), fill: 'tint' },
    { d: ellipse(100, 100, 78, 29, 0), w: 0.9 },
    { d: ellipse(100, 100, 78, 29, 60), w: 1.05, accent: true },
    { d: ellipse(100, 100, 78, 29, 120), w: 0.9 },
    { d: circle(100, 100, 6), fill: 'ink' },
    { d: circle(172, 89, 6), fill: 'tint' },
    { d: sparkle(40, 44, 9), fill: 'tint', accent: true, w: 0.8 },
    { d: sparkle(168, 157, 6), fill: 'paper', w: 0.65 },
  ],
  ts: [
    { d: 'M60 52 L146 50 Q158 50 158 62 L160 148 Q160 160 148 160 L60 162 Q48 162 48 150 L48 64 Q48 52 60 52 Z', fill: 'tint' },
    { d: 'M66 96 L110 95 M88 95 L89 142' },
    { d: 'M148 100 C140 90 120 90 118 102 C116 114 146 114 144 128 C142 142 120 143 113 132' },
    { d: 'M150 46 L166 30 L160 48 L182 40 L168 58', w: 0.8 },
    { d: 'M176 22 L182 14 M186 30 L195 27 M168 16 L168 6', w: 0.7 },
  ],
  // 입구에 모인 구슬 중 하나만 통과하고, 다른 하나는 옆으로 튀어 나갑니다.
  funnel: [
    { d: 'M34 60 Q63 92 89 119 L89 148 L108 155 L109 119 L167 61' },
    { d: 'M34 60 C34 38 166 37 167 61 C167 81 33 79 34 60 Z', fill: 'paper' },
    { d: 'M63 91 Q102 99 139 92 L109 119 L108 155 L89 148 L89 119 Z', fill: 'tint', w: 0.8 },
    { d: circle(74, 26, 5), fill: 'ink' },
    { d: circle(99, 51, 6), fill: 'ink' },
    { d: circle(126, 30, 5), fill: 'ink' },
    { d: circle(98, 175, 6), fill: 'ink' },
  ],
  // 서로 다른 높이에 걸린 두 훅이 함께 들어 올린 상자
  hooks: [
    { d: 'M48 44 C65 10 119 8 144 30', dash: true, accent: true, w: 0.65 },
    { d: circle(41, 56, 9), fill: 'tint' },
    { d: circle(153, 40, 9), fill: 'tint' },
    { d: 'M41 65 Q39 82 41 95 C43 126 82 117 79 88 L70 96 M153 49 Q155 66 155 80 C156 107 118 110 116 78 L125 86', w: 1.2 },
    { d: 'M60 115 Q65 125 86 139 M136 100 L115 136', w: 0.8 },
    { d: 'M74 144 L101 129 L130 143 L103 160 Z', fill: 'tint' },
    { d: 'M74 144 L103 160 L103 189 L75 173 Z', fill: 'paper' },
    { d: 'M103 160 L130 143 L129 172 L103 189 Z', fill: 'tint' },
    { d: 'M87 136 L116 151 L116 161 M84 166 L94 172', w: 0.62 },
  ],
  hookbox: [
    { d: 'M38 112 L60 90 L176 90 L156 112 Z', fill: 'paper' },
    { d: 'M38 112 L156 112 L148 172 L48 172 Z', fill: 'tint' },
    { d: 'M156 112 L176 90 L170 150 L148 172', fill: 'paper' },
    { d: 'M84 136 L114 136', w: 1.2 },
    { d: circle(106, 16, 7), fill: 'paper' },
    { d: 'M106 23 L106 62 C106 88 138 88 138 66 L130 73' },
    { d: 'M121 90 L121 99 M71 71 L57 61 M101 82 L92 69 M156 69 L169 62', accent: true, w: 0.82 },
    { d: 'M53 128 L54 143 M61 128 L61 134', w: 0.62 },
  ],
  lambda: [
    { d: circle(100, 102, 46), fill: 'tint' },
    { d: 'M62 34 C42 34 48 70 48 88 C48 98 38 101 30 102 C38 103 48 106 48 116 C48 134 42 170 62 170' },
    { d: 'M138 34 C158 34 152 70 152 88 C152 98 162 101 170 102 C162 103 152 106 152 116 C152 134 158 170 138 170' },
    { d: 'M78 56 C92 50 99 62 104 78 L130 150 M104 78 L74 150', w: 1.15 },
  ],
  blocks: [
    { d: 'M36 132 L164 130 L166 170 L38 172 Z', fill: 'paper' },
    { d: 'M46 92 L104 92 L104 130 L46 130 Z', fill: 'tint' },
    { d: 'M58 52 L96 52 L96 92 L58 92 Z', fill: 'paper' },
    { d: 'M122 66 L172 76 L164 116 L114 106 Z', fill: 'tint' },
    { d: 'M112 44 C126 22 160 22 170 46', w: 0.9 },
    { d: 'M160 40 L170 46 L162 54', w: 0.9 },
  ],
  watch: [
    { d: 'M76 46 L84 14 L116 14 L124 46', fill: 'paper' },
    { d: 'M76 162 L84 194 L116 194 L124 162', fill: 'paper' },
    { d: circle(100, 104, 64), fill: 'tint' },
    { d: circle(100, 104, 50), fill: 'paper' },
    { d: 'M164 96 L174 96 L174 112 L164 112' },
    { d: 'M100 104 L100 72 M100 104 L124 118', w: 1.1 },
    { d: 'M70 132 L74 124 L80 126 L82 118 L90 118 L90 126 L86 132 L84 138 M78 132 L78 138', w: 0.7 },
    { d: 'M64 140 L136 140', w: 0.6 },
  ],
  spark: [
    { d: sparkle(96, 104, 66), fill: 'tint' },
    { d: sparkle(160, 44, 22), fill: 'paper' },
    { d: sparkle(44, 160, 14), fill: 'paper' },
    { d: 'M150 150 L176 176 M160 144 L186 150 M144 160 L150 186', w: 0.7 },
  ],
  gears: [
    { d: gear(82, 112, 40, 8), fill: 'paper' },
    { d: circle(82, 112, 13), fill: 'tint' },
    { d: gear(148, 58, 24, 6), fill: 'tint' },
    { d: circle(148, 58, 7), fill: 'paper' },
  ],
  address: [
    { d: 'M22 42 L178 40 L178 162 L24 164 Z', fill: 'paper' },
    { d: 'M24 66 L178 64' },
    { d: circle(36, 53, 3.4), fill: 'ink' },
    { d: circle(48, 53, 3.4), fill: 'ink' },
    { d: 'M64 46 L166 46 Q172 53 166 59 L64 59 Q58 53 64 46 Z', fill: 'tint', w: 0.7 },
    { d: circle(100, 116, 32), fill: 'tint' },
    { d: ellipse(100, 116, 13, 32), w: 0.7 },
    { d: 'M68 116 L132 116 M74 100 L126 100 M74 132 L126 132', w: 0.7 },
    { d: 'M130 128 L130 158 L138 150 L145 164 L152 161 L145 147 L156 146 Z', fill: 'paper' },
  ],
  stopwatch: [
    { d: 'M90 34 L110 34 L110 48 L90 48 Z', fill: 'paper' },
    { d: 'M146 56 L156 46 L164 54 L154 64', fill: 'paper' },
    { d: circle(100, 112, 60), fill: 'paper' },
    { d: 'M100 112 L100 52 A60 60 0 0 1 152 142 Z', fill: 'tint' },
    { d: 'M100 112 L132 80', w: 1.1 },
    { d: 'M100 60 L100 68 M152 112 L144 112 M100 164 L100 156 M48 112 L56 112', w: 0.8 },
    { d: circle(100, 112, 5), fill: 'ink' },
    { d: 'M54 55 L40 44 M67 43 L59 26 M45 70 L27 65', accent: true, w: 0.82 },
    { d: sparkle(162, 158, 9), fill: 'tint', accent: true, w: 0.8 },
  ],
  // 흩어진 말풍선에서 나온 실이 한 매듭으로 묶이고, 그 아래 결정 하나가 남습니다.
  meeting: [
    { d: 'M24 34 Q24 24 34 24 L66 24 Q76 24 76 34 L76 50 Q76 60 66 60 L46 60 L38 70 L40 60 L34 60 Q24 60 24 50 Z', fill: 'paper' },
    { d: 'M84 18 Q84 9 93 9 L121 9 Q130 9 130 18 L130 34 Q130 43 121 43 L112 43 L108 52 L102 43 L93 43 Q84 43 84 34 Z', fill: 'paper' },
    { d: 'M136 38 Q136 28 146 28 L172 28 Q182 28 182 38 L182 54 Q182 64 172 64 L164 64 L162 74 L154 64 L146 64 Q136 64 136 54 Z', fill: 'paper' },
    { d: 'M34 42 Q42 34 50 42 T66 42', w: 0.6 },
    { d: 'M100 20 C100 13 114 13 114 20 C114 26 107 26 107 31 M107 37 L107 37.5', w: 0.75 },
    { d: 'M146 46 Q152 40 158 46 T170 46', w: 0.6 },
    { d: 'M39 70 C44 96 70 92 76 108 C80 118 90 112 96 118', w: 0.75, dash: true },
    { d: 'M106 52 C102 74 118 80 110 96 C106 104 104 110 102 116', w: 0.75, dash: true },
    { d: 'M158 74 C160 96 134 94 128 106 C124 114 114 112 106 118', w: 0.75, dash: true },
    { d: ellipse(93, 120, 15, 10, 28), fill: 'tint' },
    { d: ellipse(109, 120, 15, 10, -28), w: 0.95 },
    { d: 'M101 131 L101 142', w: 0.8 },
    { d: 'M70 142 L132 142 L136 186 L66 186 Z', fill: 'paper' },
    { d: 'M84 164 L96 176 L120 150', accent: true, w: 1.15 },
  ],
  // 검사를 통과했다는 도장이 찍힌 코드 위로 금이 가고, 옆에서 불꽃이 튑니다.
  typecheck: [
    { d: 'M36 44 L136 42 Q146 42 146 52 L148 160 Q148 170 138 170 L40 172 Q30 172 30 162 L30 54 Q30 44 36 44 Z', fill: 'paper' },
    { d: 'M48 70 L96 70 M48 90 L118 90 M48 110 L84 110 M48 130 L110 130', w: 0.7 },
    { d: circle(118, 62, 22), fill: 'tint', accent: true, w: 0.9 },
    { d: 'M107 62 L115 70 L130 54', w: 0.9 },
    { d: 'M148 104 L128 118 L138 128 L116 142 L126 152 L108 170', w: 1.05 },
    { d: sparkle(170, 116, 15), fill: 'tint', accent: true, w: 0.85 },
    { d: 'M160 88 L166 76 M184 94 L194 86 M186 134 L198 140 M164 144 L168 158', accent: true, w: 0.75 },
  ],
  // 점선으로 그려 본 화면(Render)을 실제 화면에 한 번에 찍어 냅니다(Commit).
  rendercommit: [
    { d: circle(50, 66, 9), w: 0.8, dash: true },
    { d: circle(35, 110, 8), w: 0.8, dash: true },
    { d: circle(65, 110, 8), w: 0.8, dash: true },
    { d: 'M45 75 L38 101 M55 75 L62 101', w: 0.7, dash: true },
    { d: 'M18 34 L82 34 L82 140 L18 140 Z', w: 0.6, dash: true },
    { d: 'M88 86 C100 76 112 76 122 86 M114 78 L122 86 L112 90', accent: true, w: 0.95 },
    { d: 'M126 34 L184 32 L186 140 L124 142 Z', fill: 'paper' },
    { d: 'M126 50 L185 49', w: 0.7 },
    { d: circle(155, 72, 10), fill: 'tint' },
    { d: circle(137, 114, 9), fill: 'tint' },
    { d: circle(173, 114, 9), fill: 'tint' },
    { d: 'M150 81 L140 106 M160 81 L170 106', w: 0.8 },
  ],
  // 가운데에서 도는 AI 톱니바퀴, 그 둘레로 나눠 가진 세 개의 결정 깃발
  delegate: [
    { d: gear(100, 102, 30, 8), fill: 'paper' },
    { d: sparkle(100, 102, 16), fill: 'tint', accent: true, w: 0.8 },
    { d: 'M100 60 L100 40 M66 124 L48 136 M134 124 L152 136', w: 0.7, dash: true },
    { d: 'M100 40 L100 14 M100 14 L126 20 L100 28', fill: 'tint' },
    { d: 'M44 140 L44 166 M44 140 L68 146 L44 154', fill: 'paper' },
    { d: 'M156 140 L156 166 M156 140 L180 146 L156 154', fill: 'tint' },
    { d: 'M36 168 L52 168 M148 168 L164 168 M92 42 L108 42', w: 0.7 },
  ],
  ownership: [
    { d: ellipse(100, 46, 34, 24, -6), fill: 'tint' },
    { d: 'M76 40 C90 30 108 58 124 42 M80 56 C96 44 104 62 122 52 M88 30 C94 46 110 30 116 60', w: 0.6 },
    { d: 'M84 66 C70 90 50 96 46 116 M100 70 C102 90 98 100 100 116 M116 66 C130 90 150 96 154 116', w: 0.7, dash: true },
    { d: 'M26 116 L66 116 L66 162 L26 162 Z', fill: 'paper' },
    { d: 'M80 116 L120 116 L120 162 L80 162 Z', fill: 'tint', accent: true },
    { d: 'M134 116 L174 116 L174 162 L134 162 Z', fill: 'paper' },
    { d: circle(46, 116, 4), fill: 'ink' },
    { d: circle(100, 116, 4), fill: 'ink' },
    { d: circle(154, 116, 4), fill: 'ink' },
    { d: 'M34 132 L58 132 M34 142 L52 142 M142 132 L166 132 M142 142 L160 142', w: 0.6 },
    { d: 'M89 140 L97 148 L112 130', w: 1.2 },
  ],
  // 서로 걸린 고리 두 개. 프로토타입 체인처럼 하나가 다음 하나를 붙잡고 있습니다.
  chain: [
    { d: `${ellipse(72, 122, 60, 32, -36)} ${ellipse(72, 122, 40, -13, -36)}`, fill: 'paper' },
    { d: `${ellipse(128, 80, 60, 32, -36)} ${ellipse(128, 80, 40, -13, -36)}`, fill: 'tint' },
    { d: 'M170 30 L180 18 M178 44 L192 40', accent: true, w: 0.7 },
  ],
  // 한 바퀴를 도는 화살표와 그 위에 줄 선 작은 일 세 개
  loop: [
    { d: 'M150 78 A56 56 0 1 0 156 120', w: 1.15 },
    { d: 'M138 66 L152 80 L166 64', w: 1.15 },
    { d: circle(100, 104, 24), fill: 'tint' },
    { d: 'M100 92 L100 105 L110 112', w: 0.8 },
    { d: 'M150 132 L172 132 L172 150 L150 150 Z', fill: 'paper', w: 0.8 },
    { d: 'M156 158 L178 158 L178 176 L156 176 Z', fill: 'tint', w: 0.8 },
    { d: 'M30 34 L36 44 M44 26 L46 38', accent: true, w: 0.7 },
  ],
  // 겹쳐 놓은 두 집합. 타입을 값의 묶음으로 보는 그림입니다.
  venn: [
    { d: circle(78, 108, 50), fill: 'tint' },
    { d: circle(124, 92, 50) },
    { d: 'M98 64 Q116 88 102 150', w: 0.6, dash: true },
    { d: circle(60, 112, 4), fill: 'ink' },
    { d: circle(150, 88, 4), fill: 'ink' },
    { d: circle(106, 104, 4), fill: 'ink' },
    { d: sparkle(168, 158, 10), fill: 'paper' },
  ],
  // 플러그를 콘센트에 꽂기 직전
  plug: [
    { d: 'M14 128 C40 128 44 104 62 104', w: 1.1 },
    { d: 'M62 82 L100 80 L102 126 L64 128 Z', fill: 'tint' },
    { d: 'M102 92 L124 92 M102 114 L124 114', w: 1.2 },
    { d: 'M140 58 L186 56 L188 148 L142 150 Z', fill: 'paper' },
    { d: 'M158 90 L170 90 M158 116 L170 116', w: 1.3, accent: true },
    { d: 'M126 72 L134 62 M128 136 L136 146', w: 0.7 },
  ],
  // 이름표를 붙인 서랍 세 칸. 액션과 계산과 데이터를 나눠 담습니다.
  trays: [
    { d: 'M36 46 L164 44 L166 84 L38 86 Z', fill: 'paper' },
    { d: 'M36 86 L166 84 L166 124 L38 126 Z', fill: 'tint' },
    { d: 'M38 126 L166 124 L164 164 L36 166 Z', fill: 'paper' },
    { d: 'M86 64 L114 64 M86 104 L114 104 M86 144 L114 144', w: 1.3 },
    { d: 'M56 58 Q62 52 68 58 Q74 64 80 58', w: 0.6, accent: true },
    { d: 'M24 172 L176 168', w: 0.8 },
  ],
  boostcamp: [
    { d: 'M32 70L99 31 168 69 100 109Z', fill: 'tint' },
    { d: 'M32 70L100 109 100 176 32 138Z', fill: 'tint' },
    { d: 'M100 109L168 69 168 138 100 176Z', fill: 'paper' },
    { d: 'M49 80L50 127 99 154 99 109Z', fill: 'paper', w: 0.6 },
    { d: 'M66 90L66 120 100 139 100 109Z', fill: 'tint', w: 0.6 },
    { d: 'M33 138L66 120', w: 0.6 },
  ],
  tent: [
    { d: 'M28 160 L100 44 L172 160 Z', fill: 'tint' },
    { d: 'M84 160 L100 110 L116 160', fill: 'paper' },
    { d: 'M100 44 L100 22 L124 30 L100 38' },
    { d: 'M12 162 L188 160' },
    { d: sparkle(160, 50, 10), fill: 'paper' },
    { d: sparkle(42, 70, 7), fill: 'paper' },
  ],
  // .ts 종이가 컴파일러를 지나 .js 종이로 바뀌는 모습 (타입스크립트 알아보기)
  compile: [
    { d: 'M18 58 L70 55 L72 140 L20 143 Z', fill: 'paper' },
    { d: 'M56 55 L72 71 L56 72 Z', fill: 'tint', w: 0.7 },
    { d: 'M28 84 L58 82 M28 100 L62 98 M28 116 L48 115', w: 0.6 },
    { d: 'M28 128 L60 126', w: 0.6, accent: true },
    { d: 'M84 74 L118 72 L120 122 L86 124 Z', fill: 'tint' },
    { d: gear(102, 98, 9, 6), w: 0.7 },
    { d: 'M72 98 L84 98 M120 98 L132 98', w: 0.9 },
    { d: 'M126 91 L134 98 L126 105', w: 0.9 },
    { d: 'M136 60 L184 58 L186 140 L138 142 Z', fill: 'paper' },
    { d: 'M146 86 L176 84 M146 102 L178 100 M146 118 L166 117', w: 0.6 },
    { d: 'M92 44 L100 56 L116 30', accent: true, w: 0.9 },
  ],
  // 조건 하나에서 갈라진 두 갈래, 갈래마다 모양이 좁혀진 값 (타입 추론과 제어 흐름)
  narrow: [
    { d: 'M100 12 L100 38', w: 0.9 },
    { d: 'M92 30 L100 40 L108 30', w: 0.9 },
    { d: 'M100 42 L138 76 L100 110 L62 76 Z', fill: 'paper' },
    { d: 'M92 68 Q96 58 104 62 Q112 68 100 76 L100 82', w: 0.8 },
    { d: circle(100, 92, 2.5), fill: 'ink' },
    { d: 'M62 76 Q38 78 40 116', w: 0.9 },
    { d: 'M138 76 Q162 78 160 116', w: 0.9 },
    { d: 'M18 120 L62 118 L64 166 L20 168 Z', fill: 'tint' },
    { d: circle(41, 143, 11), fill: 'paper', w: 0.8 },
    { d: 'M138 118 L182 120 L180 168 L136 166 Z', fill: 'paper' },
    { d: 'M146 156 L159 130 L172 156 Z', fill: 'tint', w: 0.8 },
    { d: 'M22 104 L30 110 M178 104 L170 110', accent: true, w: 0.7 },
  ],
  // 모눈 설계도 위에 놓인 삼각자 (타입 설계)
  blueprint: [
    { d: 'M20 34 L164 28 L170 154 L26 162 Z', fill: 'paper' },
    { d: 'M56 32 L61 158 M94 31 L98 157 M130 29 L134 155 M22 70 L166 64 M24 108 L168 102', w: 0.45, dash: true },
    { d: 'M42 50 L112 47 L114 90 L44 93 Z', fill: 'tint', w: 0.9 },
    { d: 'M78 48 L79 92 M43 70 L113 68', w: 0.6 },
    { d: 'M40 128 L84 126', w: 0.7, accent: true },
    { d: 'M108 186 L188 186 L108 104 Z', fill: 'tint' },
    { d: 'M124 172 L154 172 L124 141 Z', fill: 'paper', w: 0.7 },
    { d: 'M114 186 L114 180 M126 186 L126 182 M138 186 L138 180 M150 186 L150 182', w: 0.5 },
  ],
  // 겹겹이 놓인 스코프 상자와 바깥을 가리키는 참조 화살표 (코드가 실행되는 환경)
  scopes: [
    { d: 'M14 28 L184 24 L188 176 L18 180 Z', fill: 'paper' },
    { d: 'M42 62 L162 58 L164 158 L44 162 Z', fill: 'tint', w: 0.9 },
    { d: 'M70 96 L136 94 L138 138 L72 140 Z', fill: 'paper', w: 0.9 },
    { d: 'M24 40 L52 39 M52 74 L76 73 M80 106 L98 105', w: 0.6 },
    { d: circle(104, 122, 5), fill: 'ink' },
    { d: circle(168, 42, 5), fill: 'ink' },
    { d: 'M110 116 C122 90 140 60 160 46', dash: true, accent: true, w: 0.8 },
    { d: 'M148 44 L161 45 L157 58', accent: true, w: 0.8 },
  ],
  // 작은 함수를 받아 새 함수를 내놓는 큰 함수 (일급 추상)
  hof: [
    { d: 'M86 22 L114 20 L116 50 L88 52 Z', fill: 'tint' },
    { d: 'M94 30 Q100 44 108 32', w: 0.6 },
    { d: 'M72 26 L64 24 M74 40 L64 40', accent: true, w: 0.7 },
    { d: 'M100 56 L100 74', w: 0.8, dash: true },
    { d: 'M44 82 L154 78 L158 156 L48 160 Z', fill: 'paper' },
    { d: 'M82 80 L82 70 L118 69 L118 79', w: 0.9 },
    { d: gear(100, 120, 15, 7), fill: 'tint', w: 0.8 },
    { d: circle(100, 120, 5), fill: 'paper', w: 0.6 },
    { d: 'M158 118 L172 118', w: 0.9 },
    { d: 'M166 111 L174 118 L166 125', w: 0.9 },
    { d: 'M176 100 L196 99 L197 136 L177 137 Z', fill: 'tint', w: 0.9 },
    { d: 'M8 120 L40 120', w: 0.9 },
    { d: 'M33 113 L41 120 L33 127', w: 0.9 },
  ],
  // 컴퓨터가 서버에 요청을 보내고 응답이 돌아오는 길 (HTTP 개관)
  http: [
    { d: 'M12 66 L72 64 L74 112 L14 114 Z', fill: 'paper' },
    { d: 'M22 76 L62 75 L63 102 L23 103 Z', fill: 'tint', w: 0.6 },
    { d: 'M36 114 L34 128 M52 114 L54 128 M24 130 L64 129', w: 0.9 },
    { d: 'M134 46 L186 44 L188 154 L136 156 Z', fill: 'tint' },
    { d: 'M140 74 L182 73 M140 100 L183 99 M140 126 L184 125', w: 0.7 },
    { d: `${circle(172, 60, 3)} ${circle(172, 87, 3)} ${circle(172, 113, 3)}`, fill: 'ink' },
    { d: 'M80 78 C98 66 114 66 126 74', w: 0.9 },
    { d: 'M116 66 L128 75 L117 84', w: 0.9 },
    { d: 'M94 58 L112 57 L113 70 L95 71 Z', fill: 'paper', w: 0.6 },
    { d: 'M94 58 L104 65 L112 57', w: 0.5 },
    { d: 'M128 116 C112 128 96 128 82 118', w: 0.9, dash: true, accent: true },
    { d: 'M92 110 L80 118 L91 127', w: 0.9, accent: true },
    { d: 'M18 160 C60 170 140 170 182 160', w: 0.5 },
  ],
  // 호출 스택에 새 칸이 쌓이는 모습 (JavaScript 딥다이브)
  callstack: [
    { d: 'M30 182 L170 180', w: 1.1 },
    { d: 'M44 150 L156 148 L158 176 L46 178 Z', fill: 'paper' },
    { d: 'M48 118 L152 116 L154 144 L50 146 Z', fill: 'tint' },
    { d: 'M52 86 L148 84 L150 112 L54 114 Z', fill: 'paper' },
    { d: 'M60 164 L100 163 M62 132 L112 131 M64 100 L96 99', w: 0.6 },
    { d: 'M62 30 L136 40 L132 64 L58 54 Z', fill: 'tint' },
    { d: 'M72 46 L108 51', w: 0.6 },
    { d: 'M162 28 L162 70', w: 0.9, dash: true, accent: true },
    { d: 'M154 62 L162 72 L170 62', w: 0.9, accent: true },
  ],
  // 모양 맞추기 상자와 제 구멍을 찾아 내려가는 세모 조각 (이펙티브 타입스크립트)
  shapesort: [
    { d: 'M22 108 L178 102 L180 178 L24 184 Z', fill: 'paper' },
    { d: 'M22 108 L40 92 L190 86 L178 102', fill: 'tint', w: 0.8 },
    { d: circle(58, 142, 15), fill: 'paper', w: 0.9 },
    { d: 'M86 128 L116 127 L117 157 L87 158 Z', fill: 'paper', w: 0.9 },
    { d: 'M134 158 L150 126 L166 157 Z', fill: 'paper', w: 0.9 },
    { d: 'M132 72 L150 36 L168 71 Z', fill: 'tint' },
    { d: 'M150 78 L150 96', w: 0.8, dash: true, accent: true },
    { d: circle(52, 56, 16), fill: 'paper' },
    { d: 'M84 64 L110 63 L111 88 L85 89 Z', fill: 'paper', w: 0.9 },
  ],
  // 관을 지나며 동그라미에서 네모, 세모로 바뀌는 값 (함수형 프로그래밍 딥다이브)
  pipeline: [
    { d: 'M10 84 L190 80 L191 124 L11 128 Z', fill: 'paper' },
    { d: 'M68 76 L70 132 M128 74 L130 130', w: 1.2 },
    { d: circle(38, 105, 11), fill: 'tint', w: 0.8 },
    { d: 'M88 94 L110 93 L111 115 L89 116 Z', fill: 'tint', w: 0.8 },
    { d: 'M148 114 L160 90 L172 114 Z', fill: 'ink', w: 0.6 },
    { d: 'M26 156 C70 172 130 172 174 154', w: 0.8 },
    { d: 'M164 148 L176 154 L166 164', w: 0.8 },
    { d: 'M40 54 L48 64 M98 46 L100 60 M156 50 L150 62', accent: true, w: 0.7 },
  ],
  // 두 객체 카드가 편지를 주고받는 모습 (객체지향 설계)
  messages: [
    { d: 'M12 74 L70 70 L74 150 L16 154 Z', fill: 'tint' },
    { d: 'M26 96 L58 94 M26 112 L52 111 M26 128 L46 127', w: 0.6 },
    { d: 'M130 66 L188 70 L184 150 L126 146 Z', fill: 'paper' },
    { d: 'M140 92 L172 94 M140 108 L166 110 M140 124 L160 125', w: 0.6 },
    { d: 'M80 82 L120 80 L121 108 L81 110 Z', fill: 'paper' },
    { d: 'M80 82 L100 98 L120 80', w: 0.7 },
    { d: 'M78 62 C94 46 108 46 124 58', w: 0.9 },
    { d: 'M114 52 L126 59 L116 68', w: 0.9 },
    { d: 'M122 164 C106 178 94 178 78 166', w: 0.8, dash: true, accent: true },
    { d: 'M88 160 L76 166 L86 176', w: 0.8, accent: true },
  ],
  // try 상자가 감싸 둔 사이에 타이머가 늦게 던진 에러는 상자 밖으로 새어 나갑니다 (try/catch가 놓치는 에러)
  trycatch: [
    { d: 'M20 64 L108 60 L110 148 L22 152 Z', fill: 'paper' },
    { d: 'M34 84 L80 82 M34 100 L92 98 M34 116 L70 115', w: 0.6 },
    { d: 'M26 168 C46 182 86 182 106 168', w: 0.8 },
    { d: 'M26 168 L22 160 M106 168 L110 160', w: 0.8 },
    { d: circle(152, 52, 22), fill: 'paper' },
    { d: 'M152 38 L152 52 L162 58', w: 0.8 },
    { d: 'M114 84 C124 70 128 64 128 62', w: 0.8, dash: true, accent: true },
    { d: 'M150 92 L136 124 L152 122 L140 156 L172 112 L154 114 L166 92 Z', fill: 'tint' },
    { d: 'M172 140 L184 150 M178 128 L192 130 M160 164 L164 178', w: 0.7, accent: true },
  ],
  // 컴포넌트 나무 둘레를 점선 울타리가 감싸고, 금이 간 가지만 울타리 안에서 대신 받습니다 (ErrorBoundary)
  errorboundary: [
    { d: 'M18 34 L182 30 L186 176 L14 180 Z', w: 0.9, dash: true, accent: true },
    { d: 'M78 48 L122 47 L123 74 L79 75 Z', fill: 'paper' },
    { d: 'M92 75 L58 112 M108 75 L142 112', w: 0.7 },
    { d: 'M36 112 L80 111 L81 140 L37 141 Z', fill: 'paper' },
    { d: 'M120 112 L164 111 L165 140 L121 141 Z', fill: 'tint' },
    { d: 'M132 116 L142 126 L134 128 L148 138', w: 0.9, accent: true },
    { d: 'M48 126 L70 125', w: 0.6 },
    { d: 'M128 152 L158 151 L159 166 L129 167 Z', fill: 'paper', w: 0.8 },
    { d: 'M142 141 L143 150', w: 0.7, dash: true },
  ],
  // 앞에 세워 둔 로딩 카드가 걷히면 뒤에 준비된 화면이 드러납니다 (Suspense)
  suspense: [
    { d: 'M54 40 L170 36 L174 150 L58 154 Z', fill: 'paper' },
    { d: 'M70 54 L154 52 L155 90 L71 92 Z', fill: 'tint' },
    { d: 'M70 108 L152 106 M70 124 L134 123', w: 0.6 },
    { d: 'M18 98 L104 122 L86 190 L2 166 Z', fill: 'paper' },
    { d: 'M38 140 A18 18 0 1 1 56 158', w: 1, accent: true },
    { d: 'M50 152 L56 158 L48 164', w: 0.9, accent: true },
    { d: 'M112 168 C134 182 156 178 172 162', w: 0.8, dash: true, accent: true },
    { d: 'M162 160 L173 161 L170 172', w: 0.8, accent: true },
  ],
  // 워크북 미션을 각자의 가지에서 풀고 PR로 모아 합칩니다 (UMC Web 파트)
  workbook: [
    { d: 'M20 46 L88 42 L92 150 L24 154 Z', fill: 'tint' },
    { d: 'M34 66 L74 64 M34 82 L68 81 M34 98 L76 96', w: 0.6 },
    { d: 'M150 30 L150 172', w: 1 },
    { d: 'M150 66 C120 74 118 104 150 118 M150 96 C178 104 180 132 150 146', w: 0.9 },
    { d: circle(150, 30, 8), fill: 'paper' },
    { d: circle(124, 94, 7), fill: 'tint' },
    { d: circle(174, 122, 7), fill: 'tint' },
    { d: circle(150, 172, 10), fill: 'ink' },
    { d: 'M98 120 L118 104', w: 0.8, dash: true, accent: true },
  ],
  // 노트북 위로 축제 깃발 줄이 걸린 밤 (멋쟁이사자처럼, 해커톤과 축제 웹앱)
  festival: [
    { d: 'M10 40 C60 66 140 66 190 40', w: 0.8 },
    { d: 'M30 50 L40 78 L52 56 Z', fill: 'tint' },
    { d: 'M72 60 L80 88 L92 62 Z', fill: 'paper' },
    { d: 'M112 62 L120 90 L130 60 Z', fill: 'tint' },
    { d: 'M150 56 L160 82 L168 50 Z', fill: 'paper' },
    { d: 'M52 112 L148 110 L150 166 L54 168 Z', fill: 'paper' },
    { d: 'M34 168 L168 166 L180 182 L24 184 Z', fill: 'tint', w: 0.9 },
    { d: 'M70 130 L104 129 M70 146 L126 145', w: 0.6 },
    { d: sparkle(176, 108, 10), fill: 'tint', accent: true, w: 0.7 },
  ],
  // 이젤 위 발표판에 오르는 그래프와 꽂아 둔 작은 깃발 (SW중심대학 창업 부문)
  pitch: [
    { d: 'M60 172 L84 118 M140 172 L116 118 M100 118 L100 180', w: 0.9 },
    { d: 'M30 30 L170 26 L172 122 L32 126 Z', fill: 'paper' },
    { d: 'M48 104 L80 84 L104 94 L148 48', w: 1, accent: true },
    { d: 'M136 46 L150 46 L150 60', w: 1, accent: true },
    { d: 'M52 104 L52 112 M80 92 L80 112 M104 100 L104 112 M140 70 L140 112', w: 0.6 },
    { d: 'M156 126 L156 88', w: 0.8 },
    { d: 'M156 88 L182 96 L156 106 Z', fill: 'tint' },
  ],
  // 서버 선반에서 나온 API 줄이 작은 화면에 꽂힙니다 (가비아와 함께한 캡스톤디자인)
  serverapi: [
    { d: 'M22 34 L88 32 L90 64 L24 66 Z', fill: 'paper' },
    { d: 'M24 74 L90 72 L92 104 L26 106 Z', fill: 'tint' },
    { d: 'M26 114 L92 112 L94 144 L28 146 Z', fill: 'paper' },
    { d: `${circle(76, 48, 4)} ${circle(78, 88, 4)} ${circle(80, 128, 4)}`, fill: 'ink', w: 0.5 },
    { d: 'M36 48 L58 47 M38 88 L60 87 M40 128 L62 127', w: 0.6 },
    { d: 'M94 88 C120 88 116 120 136 120', w: 0.9, dash: true, accent: true },
    { d: 'M128 112 L136 120 L128 128', w: 0.9, accent: true },
    { d: 'M138 84 L188 82 L190 152 L140 154 Z', fill: 'paper' },
    { d: 'M138 98 L189 97', w: 0.7 },
    { d: 'M150 114 L144 122 L150 130 M176 112 L182 120 L176 128', w: 0.8 },
  ],
};

// 글마다 새로 그린 낙서는 src/data/doodles.json 에 쌓입니다(편집기와 blog-visuals 스킬이 씁니다).
for (const [name, entry] of Object.entries(extraDoodles as Record<string, { strokes: Doodle }>)) DOODLES[name] ??= entry.strokes;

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
