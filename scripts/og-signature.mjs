// 사이트 OG 이미지(1200x630). 어두운 바탕에 분필 같은 선으로, 언덕에 나란히 앉은 나와 고양이의 뒷모습을 그리고
// 이름, 하는 일, 손글씨 한 줄을 곁에 둡니다. 목도리는 글씨 쪽으로 길게 날립니다.
//
// 글씨는 컴퓨터에 깔린 글꼴로 그립니다. 먼저 ~/.fonts 에 Pretendard(node_modules/pretendard/dist/public/static)와
// Nanum Pen Script(@fontsource/nanum-pen-script 의 쪼갠 파일들을 하나로 합쳐 이름을 'OG Pen' 으로 바꾼 것)를 넣고 fc-cache 를 돌립니다.
// node scripts/og-signature.mjs [out]
import sharp from 'sharp';

const OUT = process.argv[2] ?? 'public/brand/blog-signature-v9.jpg';
const [W, H] = [1200, 630];
// 어두운 화면의 색 (design-system/tokens.css). 분필 선만 쓰고, 색은 목도리의 황토색 하나만 얹습니다.
const T = { text: '#ece4d3', text3: '#8a8478', surface: '#1b1a18', ochre: '#d1ae73', ochreDeep: '#7d6033', black: '#0a0a09' };
const K = 1.14;
const [OX, OY] = [330, 462]; // 언덕 꼭대기
// 선 굵기: 테두리, 안쪽 주름, 잔결
const [BOLD, FOLD, FINE] = [5.4, 3, 2];

const n = (v) => +v.toFixed(1);
let dice = 11;
const rnd = (from = 0, to = 1) => from + ((dice = (dice * 16807) % 2147483647) / 2147483647) * (to - from);
const line = (d, w = FOLD, color = T.text, more = '') => `<path d="${d}" stroke="${color}" stroke-width="${w}" ${more}/>`;
const fill = (d, color, more = '') => `<path d="${d}" fill="${color}" stroke="none" ${more}/>`;
/** 색을 먼저 칠하고 분필로 테두리를 두른 모양 */
const shape = (d, color, w = BOLD) => fill(d, color) + line(d, w);
const many = (count, draw) => Array.from({ length: count }, (_, i) => draw(count > 1 ? i / (count - 1) : 0, i)).join('');
const clip = (id, d, inner) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;

/* 언덕 */
const ridge = (x) => (x * x) / 900 + 1.5 * Math.sin(x / 31);
const HILL = 200;
const hill = [
  line(`M${many(40, (u) => { const x = -HILL + 2 * HILL * u; return `${n(x)} ${n(ridge(x))}L`; }).slice(0, -1)}`, 4.6),
  line('M-120 34q9 -5 17 -1M-62 22q6 -4 12 0M-6 20q8 -5 17 0M58 26q7 -4 13 1M104 36q8 -3 14 2M28 38q6 -3 11 0M-40 42q8 -4 15 0', FINE, T.text3),
].join('');
const tuft = (x, k = 1) => `<g transform="translate(${x} ${n(ridge(x))}) scale(${k})">${line('M-6 0C-7 -5 -9 -8 -12 -11M0 0C0 -7 0 -11 -1 -16M6 0C7 -5 9 -8 13 -10', 2.6)}</g>`;
const flower = `<g transform="translate(134 ${n(ridge(134))})">${[
  line('M0 0C-1 -10 2 -18 1 -27M0 -9C5 -14 10 -15 14 -19C8 -20 2 -17 0 -9', 2.8),
  shape('M-6 -26C-11 -33 -9 -41 -7 -46L-1 -39L3 -47L7 -39L12 -44C14 -37 12 -30 7 -26C3 -23 -2 -23 -6 -26Z', T.surface, 3),
  line('M0 -37C-1 -33 0 -30 2 -28M7 -37C7 -33 6 -31 5 -29', 1.8),
].join('')}</g>`;

/* 고양이: 까만 몸에 분필 테두리. 어깨는 좁고 엉덩이는 둥글며, 꼬리를 바깥으로 말고 앉습니다. */
const catBody = 'M-12 -64C-19 -56 -21 -46 -24 -36C-30 -26 -34 -15 -31 -5C-29 1 -20 3 -11 2L13 2C23 3 31 0 32 -6C34 -16 30 -27 24 -37C21 -47 19 -56 13 -64Z';
const catHead = 'M-21 -78C-23 -89 -23 -102 -20 -113C-13 -108 -8 -102 -5 -95C-1 -96 4 -96 7 -94C11 -101 17 -107 24 -111C26 -100 25 -88 22 -78C25 -74 26 -71 28 -68L22 -68L22 -63L16 -64C10 -59 -9 -59 -15 -64L-22 -62L-21 -68L-27 -68C-25 -72 -23 -75 -21 -78Z';
const catTail = 'M-26 -12C-37 -3 -53 1 -63 -7C-73 -16 -72 -31 -64 -39C-59 -44 -51 -43 -51 -37C-51 -32 -56 -31 -57 -25C-58 -19 -52 -16 -45 -18C-38 -20 -32 -23 -27 -27Z';
const cat = `<g transform="translate(-103 13) rotate(-3)">${[
  shape(catTail, T.black, 4.4),
  line('M-61 -12C-66 -18 -66 -26 -61 -32', FINE, T.text3),
  shape(catBody, T.black, 4.8),
  // 둥글게 접힌 뒷다리와 등줄기의 털
  line('M-27 -4C-24 -13 -21 -20 -14 -22C-7 -23 -4 -17 -4 -10M28 -4C26 -13 23 -20 16 -22C9 -23 6 -17 6 -10', 2.6),
  line('M1 -46l0 7M-6 -40l-1 7M8 -40l1 7M1 -33l0 7M-13 -34l-2 6M15 -34l2 6', FINE, T.text3),
  // 짧게 두른 목도리와 옆으로 늘어진 끝
  shape('M11 -58C18 -54 22 -47 23 -39L13 -37C12 -44 9 -50 4 -54Z', T.ochre, 3.2),
  shape('M-16 -67C-6 -62 8 -62 17 -67C20 -63 20 -56 17 -53C7 -49 -7 -49 -16 -53C-19 -57 -19 -63 -16 -67Z', T.ochre, 3.4),
  line('M-9 -61l1 6M0 -59.5l0 6M9 -61l-1 6', 1.7, T.ochreDeep),
  '<g transform="rotate(6 0 -60)">',
  shape(catHead, T.black, 4.6),
  line('M-16 -103C-16 -98 -15 -94 -13 -90M19 -101C19 -96 18 -92 16 -88', FINE, T.text3),
  line('M-5 -84l-1 6M2 -86l0 7M9 -84l1 6M-12 -76l-2 5M15 -76l2 5M-2 -73l0 5M6 -73l0 5', FINE, T.text3),
  line('M-23 -73L-35 -76M-24 -69L-36 -68M25 -73L36 -76M26 -69L37 -68', 1.9),
  '</g>',
].join('')}</g>`;

/* 나: 헤드폰을 쓰고 책상다리로 앉은 뒷모습. 좁은 어깨에서 허리로 가늘게 내려오고, 팔은 무릎 쪽으로 모읍니다. */
const TORSO = 'M-17 -124C-32 -121 -42 -115 -46 -103C-47 -82 -40 -52 -37 -18C-38 -8 -37 -3 -32 -1C-16 3 16 3 32 -1C37 -3 38 -8 38 -18C41 -52 47 -82 46 -103C42 -115 32 -121 17 -124Z';
const ARM = 'M-26 -120C-41 -117 -50 -108 -53 -94C-56 -76 -60 -60 -60 -46C-60 -35 -57 -26 -50 -19L-38 -20C-42 -29 -44 -37 -43 -46C-41 -60 -38 -74 -37 -90Z';
const SLEEVE = 'M-26 -120C-41 -117 -50 -108 -53 -94C-56 -76 -60 -60 -60 -46C-60 -35 -57 -26 -50 -19';
const KNEE = 'M-34 -19C-50 -25 -70 -20 -83 -8C-87 -3 -84 3 -76 3L-30 2Z';
const flip = (inner) => `<g transform="scale(-1 1)">${inner}</g>`;
const HAIR = 'M-27 -152C-31 -158 -34 -166 -34 -174C-36 -187 -33 -200 -25 -208C-17 -216 -8 -219 1 -218C12 -220 24 -214 30 -204C36 -195 37 -182 35 -171C35 -165 37 -160 40 -156C35 -155 31 -156 28 -158C28 -153 26 -149 23 -146C20 -148 18 -151 17 -154C15 -149 12 -145 8 -142C6 -146 5 -149 5 -153C2 -149 -1 -146 -5 -143C-7 -147 -8 -150 -8 -154C-11 -150 -14 -148 -18 -146C-20 -149 -20 -152 -20 -156C-22 -154 -25 -152 -31 -151Z';
const COIL_LOW = 'M-33 -132C-38 -122 -35 -112 -25 -108C-10 -102 11 -102 25 -108C35 -112 38 -122 33 -132Z';
const COIL_TOP = 'M-30 -145C-38 -140 -39 -130 -32 -125C-20 -117 20 -117 32 -125C39 -130 38 -141 30 -145C18 -151 -18 -151 -30 -145Z';

/** 목덜미에서 글씨 쪽으로 길게 날리는 자락. 끝으로 갈수록 넓어지고 물결도 커집니다. */
const wave = (u) => [25 + 146 * u, -126 - 20 * u + 12 * u * u + (2 + 12 * u) * Math.sin(u * 6 - 0.2), 9 + 4 * u];
const edge = (side, from, to, steps = 18) => many(steps, (u) => { const [x, y, half] = wave(from + (to - from) * u); return `L${n(x)} ${n(y + side * half)}`; }).slice(1);
const across = (u, inset, lean = 2) => { const [x, y, half] = wave(u); return `M${n(x - lean)} ${n(y - half * inset)}Q${n(x + 1)} ${n(y)} ${n(x + lean)} ${n(y + half * inset)}`; };
const CLOTH = `M${edge(-1, 0, 1)}L${edge(1, 1, 0)}Z`;
const [ex, ey, eh] = wave(1);
const flying = [
  line(many(6, (u) => { const y = ey - eh + 2 + u * (2 * eh - 4); return `M${n(ex)} ${n(y)}q6 ${n(rnd(-2, 2))} ${n(rnd(13, 18))} ${n(rnd(-3, 4))}`; }), 2.6),
  fill(CLOTH, T.ochre),
  clip('cloth', CLOTH, [
    line(many(19, (u) => (u > 0.74 && u < 0.94 ? '' : across(u, 0.62))), 1.8, T.ochreDeep),
    line(across(0.8, 1.1) + across(0.89, 1.1), 4.4, T.text),
  ].join('')),
  line(CLOTH, 4.4),
].join('');
/** 감은 목도리의 뜨개 골. 둥글게 감긴 방향으로 휘어집니다. */
const ribs = (cy, half, count, tall) => line(many(count, (u) => {
  const x = -half + 2 * half * u;
  const bow = 5 * (1 - (x / half) ** 2);
  return `M${n(x)} ${n(cy - tall / 2 + bow)}q${n(x * 0.06 + 1)} ${n(tall / 2)} ${n(-x * 0.03)} ${n(tall)}`;
}), 1.8, T.ochreDeep);

const me = `<g transform="translate(4 1)">${[
  ...[(d) => d, flip].map((side) => side(shape(KNEE, T.surface, 4.8) + line('M-73 -7q10 -7 21 -7M-62 -1q8 -4 15 -3', 2.4))),
  flying,
  fill(TORSO, T.surface),
  line('M-38 -20C-38 -8 -37 -3 -32 -1C-16 3 16 3 32 -1C37 -3 38 -8 38 -20'),
  clip('torso', TORSO, [
    // 카디건의 뜨개 결. 등을 따라 군데군데 끊겨 내려옵니다.
    line('M-22 -92C-23 -82 -23 -74 -23 -66M-12 -98C-13 -84 -13 -72 -13 -58M-1 -94C-1 -86 -1 -78 -1 -72M10 -98C11 -86 11 -74 11 -62M21 -90C22 -80 22 -72 22 -64M-19 -52C-19 -44 -19 -40 -18 -32M-7 -48C-7 -42 -7 -36 -7 -30M5 -60C5 -48 5 -40 5 -32M17 -50C17 -42 17 -38 16 -30', FINE, T.text3),
    line('M-38 -17C-20 -12 20 -12 38 -17', 3),
    line(many(13, (u) => `M${n(-31 + 62 * u)} ${n(-9 - 3 * (2 * u - 1) ** 2)}l0 6`), FINE, T.text3),
    line('M-30 -27q8 5 16 4M30 -30q-6 5 -13 5', 2.4),
  ].join('')),
  ...[(d) => d, flip].map((side) => side(fill(ARM, T.surface) + line(SLEEVE) + line('M-36 -96C-37 -78 -41 -62 -42 -46C-43 -36 -41 -27 -37 -18', 3.4))),
  line('M-57 -50q5 5 10 4M-56 -34q4 2 8 0M-52 -84q3 3 7 3M57 -56q-4 5 -9 5M58 -40q-5 4 -11 2M-40 -72l3 5', 2.1),
  shape(COIL_LOW, T.ochre, 4.4),
  clip('low', COIL_LOW, ribs(-116, 31, 11, 9)),
  shape(COIL_TOP, T.ochre, 4.4),
  clip('top', COIL_TOP, ribs(-136, 32, 12, 12)),
  // 고개는 고양이 쪽으로 살짝 기울고, 머리는 분필로 채운 뒤 바탕색으로 결을 냅니다
  '<g transform="rotate(-5 0 -132)">',
  line(HAIR, 10, T.surface),
  shape(HAIR, T.text, 2.6),
  // 가마에서 한쪽으로 돌아 내려오는 머리카락. 위에서 짧고 아래로 갈수록 갈라집니다
  line('M6 -209C-4 -209 -16 -202 -22 -190C-25 -184 -26 -177 -25 -170M7 -204C-1 -201 -9 -193 -12 -183C-14 -176 -14 -170 -13 -163M9 -202C6 -193 4 -184 4 -175M12 -204C20 -200 26 -191 27 -180M13 -199C17 -192 19 -184 18 -174', 2.5, T.surface),
  line('M-20 -176C-20 -169 -18 -163 -15 -157M-3 -186C-5 -177 -4 -167 -1 -158M10 -181C12 -174 12 -166 11 -159M25 -172C25 -167 24 -163 22 -158M-29 -172C-29 -167 -28 -163 -26 -159M4 -168l1 9M18 -168l0 7', 1.9, T.surface),
  // 헤드폰
  line('M-35 -178C-38 -203 -18 -221 1 -221C20 -221 40 -203 37 -178', 10.5),
  line('M-35 -178C-38 -203 -18 -221 1 -221C20 -221 40 -203 37 -178', 4, T.surface),
  shape('M-32 -187C-41 -189 -46 -182 -46 -173C-46 -164 -41 -157 -33 -159C-30 -167 -30 -178 -32 -187Z', T.surface, 4.2),
  shape('M34 -187C43 -189 48 -182 48 -173C48 -164 43 -157 35 -159C32 -167 32 -178 34 -187Z', T.surface, 4.2),
  line('M-38 -180C-39.5 -175 -39.5 -170 -38 -166M40 -180C41.5 -175 41.5 -170 40 -166', 2.2, T.text3),
  '</g>',
].join('')}</g>`;

/* 별 */
const plus = (x, y, r, w = 2.4) => line(`M${x} ${y - r}V${y + r}M${x - r} ${y}H${x + r}`, w, T.text, 'opacity="0.75"');
const sky = [
  plus(-146, -168, 6), plus(-78, -222, 4.5), plus(104, -212, 6), plus(158, -66, 4.5),
  ...[[-112, -196], [58, -244], [146, -170], [-170, -92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="${T.text}" stroke="none" opacity="0.7"/>`),
].join('');
const figure = [sky, hill, cat, me, tuft(-172, 0.9), tuft(100, 0.7), tuft(160, 0.85), flower].join('');

// 바닥글 그림과 같은 연필 필터: 선이 살짝 일렁이고 분필처럼 결이 빕니다.
const pencil = `<filter id="pencil" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="3" result="warp"/>
  <feDisplacementMap in="SourceGraphic" in2="warp" scale="7" xChannelSelector="R" yChannelSelector="G" result="wobbly"/>
  <feTurbulence type="fractalNoise" baseFrequency="1.02" numOctaves="1" seed="8" result="grain"/>
  <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 2" result="grainA"/>
  <feComposite in="wobbly" in2="grainA" operator="in"/>
</filter>`;
const TX = 672;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${pencil}</defs>
<g filter="url(#pencil)"><g transform="translate(${OX} ${OY}) scale(${K})" fill="none" stroke-linecap="round" stroke-linejoin="round">${figure}</g></g>
<text x="${TX}" y="262" font-family="Pretendard" font-weight="700" font-size="92" letter-spacing="-2" fill="${T.text}">김예안</text>
<text x="${TX + 2}" y="356" font-family="Pretendard" font-weight="400" font-size="58" letter-spacing="-1" fill="${T.text3}">프로덕트 엔지니어</text>
<text x="${TX + 2}" y="444" font-family="OG Pen" font-size="66" fill="${T.text3}">프론트엔드에 집중</text>
</svg>`;

// 바탕에 종이 결을 살짝 깝니다.
const bg = Buffer.alloc(W * H * 3);
const base = [0x1b, 0x1a, 0x18];
let seed = 11;
const noise = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
for (let p = 0; p < W * H; p++) {
  const j = Math.round((noise() - 0.5) * 5);
  for (let c = 0; c < 3; c++) bg[p * 3 + c] = base[c] + j;
}
const art = await sharp(Buffer.from(svg)).png().toBuffer();
await sharp(bg, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: art }]).jpeg({ quality: 90, mozjpeg: true }).toFile(OUT);
console.log('wrote', OUT);
