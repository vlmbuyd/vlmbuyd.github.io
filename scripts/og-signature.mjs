// 사이트 OG 이미지(1200x630). 어두운 바탕에 분필 같은 선으로, 언덕에 나란히 앉은 나와 고양이의 뒷모습을 그리고
// 이름, 하는 일, 손글씨 한 줄을 곁에 둡니다. 목도리는 글씨 쪽으로 길게 날립니다.
//
// 글씨는 컴퓨터에 깔린 글꼴로 그립니다. 먼저 ~/.fonts 에 Pretendard(node_modules/pretendard/dist/public/static)와
// Nanum Pen Script(@fontsource/nanum-pen-script 의 쪼갠 파일들을 하나로 합쳐 이름을 'OG Pen' 으로 바꾼 것)를 넣고 fc-cache 를 돌립니다.
// node scripts/og-signature.mjs [out]
import sharp from 'sharp';

const OUT = process.argv[2] ?? 'public/brand/blog-signature-v8.jpg';
const [W, H] = [1200, 630];
// 어두운 화면의 색 (design-system/tokens.css). 까만 머리와 옷, 고양이는 밤 언덕 그림의 남색 기운을 조금 섞습니다.
const T = {
  text: '#ece4d3', text3: '#8a8478', surface: '#1e1d1a',
  ochre: '#d1ae73', ochreDeep: '#93713c', ochreLight: '#f0d6a2',
  hair: '#1d2233', hairLight: '#7f8bb0', knit: '#17181d', knitLight: '#8f8d8a', denim: '#33405c',
  fur: '#0d0d10', furLight: '#737990', gray: '#8d8b88', clay: '#c98a72', sage: '#7f977a', moss: '#42503f',
};
const [OX, OY] = [336, 450]; // 언덕 꼭대기

const n = (v) => +v.toFixed(1);
let dice = 7;
const rnd = (from = 0, to = 1) => from + ((dice = (dice * 16807) % 2147483647) / 2147483647) * (to - from);
const line = (d, w = 3, color = T.text, more = '') => `<path d="${d}" stroke="${color}" stroke-width="${w}" ${more}/>`;
const fill = (d, color, more = '') => `<path d="${d}" fill="${color}" stroke="none" ${more}/>`;
/** 색을 먼저 칠하고 분필로 테두리를 두른 모양 */
const shape = (d, color, w = 4) => fill(d, color) + line(d, w);
/** 가운데가 도톰하고 양 끝이 가는 붓털 하나. 머리카락, 털, 풀잎에 씁니다. */
function hairline([x0, y0], [cx, cy], [x1, y1], w) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [ox, oy] = [(-(y1 - y0) / len) * w, ((x1 - x0) / len) * w];
  return `M${n(x0)} ${n(y0)}Q${n(cx + ox)} ${n(cy + oy)} ${n(x1)} ${n(y1)}Q${n(cx - ox)} ${n(cy - oy)} ${n(x0)} ${n(y0)}Z`;
}
const many = (count, draw) => Array.from({ length: count }, (_, i) => draw(count > 1 ? i / (count - 1) : 0, i)).join('');
const clip = (id, d, inner) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;

/* 언덕: 능선 위로 풀이 돋고, 아래로 갈수록 결이 성깁니다. */
const ridge = (x) => (x * x) / 1050 + 1.5 * Math.sin(x / 31);
const HILL = 232;
const ridgeLine = `M${many(40, (u) => { const x = -HILL + 2 * HILL * u; return `${n(x)} ${n(ridge(x))}L`; }).slice(0, -1)}`;
const hill = [
  fill(many(150, () => {
    const x = rnd(-HILL + 14, HILL - 14);
    const down = rnd() ** 1.7 * (44 - Math.abs(x) * 0.12);
    const y = ridge(x) + 5 + down;
    return hairline([x, y], [x + 6, y - 1], [x + rnd(10, 20), y + x * 0.012], 1.1);
  }), T.moss),
  line(ridgeLine, 3.6),
].join('');
const grass = (from, to, count, tall) => fill(many(count, () => {
  const x = rnd(from, to);
  const y = ridge(x) + 2;
  const h = rnd(0.45, 1) * tall;
  const lean = rnd(1, 7);
  return hairline([x, y], [x + 0.5, y - h * 0.6], [x + lean, y - h], 1.3);
}), T.sage);
const flower = (x, h, color, k = 1) => `<g transform="translate(${x} ${n(ridge(x))})">${[
  line(`M0 0C-1 ${-h * 0.4} 2 ${-h * 0.7} 1 ${-h}`, 2.2, T.sage),
  fill(hairline([0, -h * 0.25], [8, -h * 0.55], [12, -h * 0.62], 3), T.sage),
  `<g transform="translate(1 ${-h}) rotate(8) scale(${k})">`,
  shape('M-7 1C-11 -6 -9 -14 -7 -18L-2 -12L1 -19L5 -12L9 -17C11 -11 10 -4 6 1C2 4 -3 4 -7 1Z', color, 2.2),
  line('M-2 -11C-3 -7 -2 -3 0 0M5 -11C5 -7 4 -4 3 -2', 1.3),
  '</g>',
].join('')}</g>`;

/* 고양이: 밤 언덕의 까만 고양이. 어깨는 좁고 엉덩이는 둥글며, 꼬리를 바깥으로 말고 앉습니다. */
const catBody = 'M-13 -70C-21 -62 -24 -50 -27 -38C-33 -28 -37 -16 -34 -5C-32 2 -22 4 -12 3L14 3C25 4 34 1 35 -6C37 -17 33 -29 27 -39C24 -51 21 -62 14 -70Z';
const catHead = 'M-23 -84C-25 -96 -25 -110 -22 -122C-14 -117 -8 -110 -5 -102C-1 -103 4 -103 8 -101C12 -109 18 -116 26 -120C28 -108 27 -95 24 -84C27 -80 28 -76 30 -73L24 -73L25 -68L18 -69C12 -63 -10 -63 -16 -69L-24 -67L-23 -73L-29 -73C-27 -77 -25 -80 -23 -84Z';
const catTail = 'M-28 -12C-40 -2 -58 2 -69 -7C-80 -17 -79 -34 -70 -43C-65 -48 -57 -47 -56 -41C-56 -36 -61 -34 -62 -28C-63 -21 -57 -17 -49 -19C-41 -21 -35 -25 -30 -29Z';
const cat = `<g transform="translate(-124 14) rotate(-3)">${[
  shape(catTail, T.fur, 3.4),
  clip('tail', catTail, fill(many(26, (u) => {
    const a = -0.5 + u * 4.2;
    const [x, y] = [-56 - 15 * Math.sin(a), -22 + 17 * Math.cos(a)];
    return hairline([x, y], [x - 4, y + 1], [x - 7 * Math.cos(a), y - 8 * Math.sin(a) + 2], 0.9);
  }), T.furLight, 'opacity="0.75"')),
  shape(catBody, T.fur, 3.6),
  clip('body', catBody, [
    // 등줄기를 따라 눕는 털과, 둥글게 접힌 뒷다리
    fill(many(64, () => {
      const y = rnd(-60, -2);
      const x = rnd(-0.86, 0.86) * (16 + (y + 66) * 0.3);
      return hairline([x, y], [x + x * 0.05, y + 5], [x + x * 0.16, y + rnd(8, 13)], 0.8);
    }), T.furLight, 'opacity="0.6"'),
    line('M-31 -2C-27 -12 -25 -20 -16 -24C-9 -26 -5 -19 -5 -10M32 -2C29 -12 26 -20 18 -24C11 -26 7 -19 7 -10', 2),
  ].join('')),
  // 짧게 두른 목도리와 옆으로 늘어진 끝
  shape('M12 -64C19 -60 24 -52 25 -44L15 -41C14 -49 10 -56 5 -60Z', T.ochre, 2.6),
  line('M17 -41l-1 5M21 -42l0 5M25 -44l1 5', 1.6),
  shape('M-17 -73C-6 -67 8 -67 18 -73C21 -69 21 -62 18 -59C8 -54 -8 -54 -17 -59C-20 -63 -20 -69 -17 -73Z', T.ochre, 2.8),
  line('M-13 -67l2 7M-7 -65l1 7M0 -64l0 7M7 -65l-1 7M13 -67l-2 7', 1.5, T.ochreDeep),
  '<g transform="rotate(6 0 -66)">',
  shape(catHead, T.fur, 3.6),
  clip('head', catHead, [
    fill(many(46, () => {
      const [x, y] = [rnd(-22, 23), rnd(-99, -70)];
      return hairline([x, y], [x + x * 0.05, y + 4], [x + x * 0.2, y + rnd(6, 10)], 0.75);
    }), T.furLight, 'opacity="0.65"'),
    fill(many(7, (u) => hairline([-20 + u * 6, -115 + u * 9], [-19 + u * 5, -106], [-17 + u * 7, -96], 0.8) + hairline([24 - u * 6, -113 + u * 8], [22 - u * 5, -104], [20 - u * 7, -95], 0.8)), T.furLight, 'opacity="0.8"'),
  ].join('')),
  line('M-25 -80L-37 -83M-26 -76L-38 -75M27 -80L38 -83M28 -76L39 -75', 1.3),
  '</g>',
].join('')}</g>`;

/* 나: 헤드폰을 쓰고 책상다리로 앉은 뒷모습. 머리는 어깨의 절반 너비입니다. */
const TORSO = 'M-24 -139C-43 -135 -54 -125 -58 -108C-63 -90 -73 -64 -74 -42C-75 -30 -68 -23 -63 -18C-63 -9 -61 -3 -54 -1C-28 4 28 4 53 -1C60 -3 62 -9 62 -18C68 -23 74 -30 73 -43C71 -65 62 -91 57 -108C53 -125 42 -135 24 -139Z';
const HAIR = 'M-30 -158C-36 -165 -40 -173 -39 -181C-41 -196 -38 -211 -28 -220C-20 -228 -9 -231 1 -230C5 -235 11 -236 16 -233C14 -231 13 -230 14 -228C27 -224 36 -214 39 -200C41 -190 41 -180 39 -174C40 -168 37 -162 31 -157C20 -150 -20 -150 -30 -158Z';
const COIL_LOW = 'M-41 -146C-46 -134 -42 -121 -30 -115C-12 -108 14 -108 31 -115C43 -121 47 -133 42 -146Z';
const COIL_TOP = 'M-38 -160C-46 -154 -47 -142 -39 -136C-24 -126 24 -126 40 -136C48 -143 46 -155 38 -160C22 -168 -22 -168 -38 -160Z';

/** 목덜미에서 글씨 쪽으로 길게 날리는 자락. 끝으로 갈수록 넓어지고 물결도 커집니다. */
const wave = (u) => [30 + 158 * u, -139 - 22 * u + 14 * u * u + (2 + 13 * u) * Math.sin(u * 6 - 0.2), 11 + 4.5 * u];
const edge = (side, from, to, steps = 18) => many(steps, (u) => { const [x, y, half] = wave(from + (to - from) * u); return `L${n(x)} ${n(y + side * half)}`; }).slice(1);
const across = (u, inset = 0.96, lean = 3) => { const [x, y, half] = wave(u); return `M${n(x - lean)} ${n(y - half * inset)}Q${n(x + 1)} ${n(y)} ${n(x + lean)} ${n(y + half * inset)}`; };
const CLOTH = `M${edge(-1, 0, 1)}L${edge(1, 1, 0)}Z`;
const [ex, ey, eh] = wave(1);
const flying = [
  line(many(9, (u) => { const y = ey - eh + 1.5 + u * (2 * eh - 3); return `M${n(ex)} ${n(y)}q6 ${n(rnd(-2, 2))} ${n(rnd(14, 20))} ${n(rnd(-3, 4))}`; }), 1.9, T.ochreLight),
  fill(CLOTH, T.ochre),
  clip('cloth', CLOTH, [
    line(many(30, (u) => (u > 0.75 && u < 0.93 ? '' : across(u, 0.9, 2))), 1.5, T.ochreDeep),
    line(`M${edge(-0.42, 0.02, 0.7)}`, 1.7, T.ochreLight, 'opacity="0.9"'),
    line(`M${edge(0.5, 0.2, 0.74)}`, 2.2, T.ochreDeep),
    line(across(0.8, 1.1) + across(0.89, 1.1), 5, T.text),
  ].join('')),
  line(CLOTH, 3.4),
].join('');

/** 감은 목도리의 골. 둥글게 감긴 방향으로 휘어집니다. */
const ribs = (cy, half, count, tall) => many(count, (u) => {
  const x = -half + 2 * half * u;
  const bow = 5 * (1 - (x / half) ** 2);
  return `M${n(x)} ${n(cy - tall + bow)}q${n(x * 0.09 + 2)} ${n(tall)} ${n(-x * 0.05 + 1)} ${n(2 * tall)}`;
});
const me = `<g transform="translate(6 2)">${[
  // 양옆으로 나온 무릎
  shape('M-62 -24C-80 -29 -98 -20 -103 -6C-104 1 -98 4 -88 4L-56 3Z', T.denim, 3.6),
  shape('M62 -24C80 -29 98 -20 103 -6C104 1 98 6 88 6L56 3Z', T.denim, 3.6),
  line('M-90 -10q10 -7 22 -7M-84 -2q8 -4 16 -3M90 -9q-10 -7 -22 -7M84 -1q-8 -4 -16 -3', 1.6),
  flying,
  shape(TORSO, T.knit, 4.2),
  clip('torso', TORSO, [
    // 뜨개 카디건의 세로 결. 어깨에서 밑단으로 흐르고 군데군데 끊깁니다.
    fill(many(120, () => {
      const u = rnd(-0.95, 0.95);
      const y = rnd(-118, -34);
      const at = (v) => u * (50 + (v + 130) * 0.2);
      const y2 = y + rnd(10, 26);
      return hairline([at(y), y], [at((y + y2) / 2) + 0.6, (y + y2) / 2], [at(y2), y2], rnd(0.6, 1.3));
    }), T.knitLight, 'opacity="0.62"'),
    // 팔과 등 사이의 골, 접힌 주름
    line('M-43 -102C-50 -86 -56 -62 -55 -40C-55 -33 -58 -27 -62 -20M43 -102C50 -86 55 -62 54 -41C54 -33 57 -27 61 -20', 2.6),
    line('M-68 -66q6 6 12 5M-73 -46q9 7 17 4M-70 -32q6 3 12 1M63 -82q-5 5 -10 4M71 -52q-8 7 -16 5M70 -36q-7 5 -13 3', 1.7),
    line('M-30 -110C-20 -104 -10 -102 2 -102M-44 -30C-36 -23 -28 -21 -18 -22M46 -36C38 -28 30 -25 22 -26M34 -52q-6 6 -13 7', 1.6, T.text, 'opacity="0.85"'),
    // 고무단
    line('M-66 -18C-36 -11 36 -11 65 -18', 2.2),
    line(many(25, (u) => `M${n(-59 + 118 * u)} ${n(-11 - 6 * (2 * u - 1) ** 2)}l0 11`), 1.4, T.knitLight),
  ].join('')),
  shape(COIL_LOW, T.ochre, 3.4),
  clip('low', COIL_LOW, line(ribs(-126, 40, 17, 11), 1.6, T.ochreDeep) + line('M-36 -122C-18 -114 16 -114 35 -122', 1.6, T.ochreLight)),
  shape(COIL_TOP, T.ochre, 3.4),
  clip('top', COIL_TOP, line(ribs(-149, 42, 19, 13), 1.6, T.ochreDeep) + line('M-36 -142C-16 -132 18 -132 37 -143', 1.7, T.ochreLight) + line('M-6 -131C14 -132 32 -138 42 -148', 2, T.ochreDeep)),
  // 고개는 고양이 쪽으로 살짝 기웁니다
  '<g transform="rotate(-5 0 -146)">',
  shape(HAIR, T.hair, 3.6),
  // 목도리 위로 흩어진 목덜미 머리카락
  fill(many(34, (u) => { const x = -31 + 63 * u + rnd(-2, 2); return hairline([x * 0.96, -172], [x, -160], [x + rnd(-5, 5), rnd(-152, -141) - Math.abs(x) * 0.16], 3.4); }), T.hair),
  fill(many(26, (u) => { const x = -29 + 59 * u + rnd(-2, 2); return hairline([x * 0.96, -176], [x, -163], [x + rnd(-4, 4), rnd(-152, -144) - Math.abs(x) * 0.16], 0.8); }), T.hairLight, 'opacity="0.85"'),
  clip('hair', HAIR, [
    // 정수리 가마에서 목덜미로 떨어지는 머리카락
    fill(many(92, () => {
      const a = rnd(-1, 1);
      const from = [4 + a * rnd(1, 9), rnd(-228, -216) + Math.abs(a) * 4];
      const to = [a * rnd(30, 40), rnd(-196, -158)];
      return hairline(from, [4 + a * 38, (from[1] + to[1]) / 2 - 12], to, rnd(0.5, 1.2));
    }), T.hairLight, 'opacity="0.75"'),
    fill(many(11, (u) => { const a = -0.92 + 1.84 * u; return hairline([5 + a * 12, -217 + rnd(-3, 3)], [3 + a * 35, -205], [a * 36, -186 + rnd(-6, 8)], 1.3); }), T.text, 'opacity="0.8"'),
  ].join('')),
  // 헤드폰
  line('M-41 -190C-43 -216 -22 -234 1 -234C24 -234 43 -216 41 -190', 8.6),
  line('M-41 -190C-43 -216 -22 -234 1 -234C24 -234 43 -216 41 -190', 4, T.gray),
  shape('M-38 -199C-48 -201 -53 -194 -53 -184C-53 -174 -48 -167 -39 -169C-36 -178 -36 -190 -38 -199Z', T.gray, 3),
  shape('M38 -199C48 -201 53 -194 53 -184C53 -174 48 -167 39 -169C36 -178 36 -190 38 -199Z', T.gray, 3),
  line('M-44 -194C-46 -188 -46 -180 -44 -174M44 -194C46 -188 46 -180 44 -174', 1.8, T.surface),
  '</g>',
].join('')}</g>`;

/* 별 */
const spark = (x, y, r) => fill(`M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r * 0.8} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r * 0.8} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z`, T.ochreLight);
const sky = [
  spark(-176, -196, 10), spark(-88, -262, 7), spark(118, -248, 11), spark(196, -78, 7),
  ...[[-214, -138], [-134, -232], [-40, -286], [66, -284], [172, -214], [-196, -92], [148, -46], [-112, -168]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${n(rnd(1.4, 2.4))}" fill="${T.text}" stroke="none" opacity="0.75"/>`),
].join('');
const figure = [
  sky, hill, grass(-222, -150, 13, 13), grass(112, 224, 20, 14), cat, me,
  grass(-168, -84, 26, 11), grass(-100, 116, 46, 10),
  flower(150, 32, T.clay), flower(174, 20, T.ochre, 0.7),
].join('');

// 바닥글 그림과 같은 연필 필터: 선이 살짝 일렁이고 분필처럼 결이 빕니다. 잔선이 묻히지 않게 결은 옅게 둡니다.
const pencil = `<filter id="pencil" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="3" result="warp"/>
  <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="wobbly"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="1" seed="8" result="grain"/>
  <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.6 0 0 0 2.2" result="grainA"/>
  <feComposite in="wobbly" in2="grainA" operator="in"/>
</filter>`;
const TX = 672;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${pencil}</defs>
<g filter="url(#pencil)"><g transform="translate(${OX} ${OY})" fill="none" stroke-linecap="round" stroke-linejoin="round">${figure}</g></g>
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
