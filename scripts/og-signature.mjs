// 사이트 OG 이미지(1200x630). 어두운 바탕에 분필 같은 선으로, 언덕에 나란히 앉은 나와 고양이의 뒷모습을 그리고
// 이름, 하는 일, 손글씨 한 줄을 곁에 둡니다. 목도리는 글씨 쪽으로 길게 날립니다.
//
// 글씨는 컴퓨터에 깔린 글꼴로 그립니다. 먼저 ~/.fonts 에 Pretendard(node_modules/pretendard/dist/public/static)와
// Nanum Pen Script(@fontsource/nanum-pen-script 의 쪼갠 파일들을 하나로 합쳐 이름을 'OG Pen' 으로 바꾼 것)를 넣고 fc-cache 를 돌립니다.
// node scripts/og-signature.mjs [out]
import sharp from 'sharp';

const OUT = process.argv[2] ?? 'public/brand/blog-signature-v7.jpg';
const [W, H] = [1200, 630];
// 어두운 화면의 색 (design-system/tokens.css)
const T = { text: '#ece4d3', text3: '#8a8478', surface: '#1e1d1a', ochre: '#d1ae73', lid: '#0a0a09', clay: '#c98a72', moss: '#4d5c4a' };
const LINE = 5;
const K = 2; // 그림 좌표 1 이 몇 px 인지
const [OX, OY] = [314, 480]; // 언덕 꼭대기

const st = (d, w = 1, fill) => (fill ? `<path d="${d}" fill="${fill}" stroke="none" transform="translate(2 1.4)"/>` : '') + `<path d="${d}" stroke-width="${(LINE * w).toFixed(2)}"/>`;
const light = (d, w) => `<path d="${d}" stroke="${T.surface}" stroke-width="${(LINE * w).toFixed(2)}"/>`;
const n = (v) => +v.toFixed(1);

/** 목덜미에서 글씨 쪽으로 길게 날리는 자락. 끝으로 갈수록 물결이 커집니다. */
function ribbon() {
  const at = (u) => [14 + 110 * u, -76 - 16 * u + 12 * u * u + (1 + 13 * u) * Math.sin(u * 6.2 - 0.4), 7 + 3.5 * u];
  const line = (side, from, to) => Array.from({ length: 13 }, (_, i) => {
    const [x, y, half] = at(from + ((to - from) * i) / 12);
    return `${n(x)} ${n(y + side * half)}`;
  }).join('L');
  const across = (u) => { const [x, y, half] = at(u); return `M${n(x)} ${n(y - half + 2)}L${n(x + 1)} ${n(y + half - 2)}`; };
  const [x, y, half] = at(1);
  return {
    cloth: `M${line(-1, 0, 1)}L${line(1, 1, 0)}Z`,
    fold: `M${line(-0.05, 0.12, 0.62)}`,
    stripes: across(0.8) + across(0.88),
    fringe: [-0.8, -0.25, 0.3, 0.85].map((k) => `M${n(x)} ${n(y + k * half)}l9 ${n(1 + k * 1.5)}`).join(''),
  };
}
const tail = ribbon();

// 언덕과 그 위의 작은 것들
const hill = [
  `<path d="M-128 42C-88 17 -46 7 2 7S96 17 134 43" stroke="${T.moss}" stroke-width="${LINE * 1.5}" opacity="0.8"/>`,
  st('M-134 38C-94 10 -46 0 0 0S98 10 140 39', 0.95),
  st('M-116 20l-5 -8M-110 16l0 -10M-52 24q7 -4 13 0M34 27q8 -5 15 0M-10 17q4 -2 8 0M92 7l5 -9', 0.5),
  '<g transform="translate(113 21) rotate(20)">',
  st('M0 0C-1 -8 1 -14 0 -21M0 -7C5 -11 9 -11 11 -15C6 -16 1 -13 0 -7', 0.52),
  st('M-5 -22C-8 -28 -6 -33 -5 -37L-1 -32L4 -37C6 -32 7 -27 4 -22C2 -19 -2 -19 -5 -22Z', 0.52, T.clay),
  '</g>',
].join('');

// 나와 어깨를 맞댄 까만 고양이. 꼬리는 바깥으로 말고, 나와 같은 목도리를 짧게 둘렀습니다.
const cat = `<g transform="translate(-52 3)">${[
  st('M-20 -5C-34 3 -52 2 -57 -12C-60 -22 -55 -32 -47 -33C-41 -33 -39 -27 -43 -23C-46 -18 -40 -14 -25 -18Z', 0.85, T.lid),
  st('M-13 -52C-24 -40 -29 -17 -24 0C-10 3 12 3 24 0C29 -17 25 -40 14 -52Z', 0.95, T.lid),
  st('M0 -36C-1 -27 0 -20 1 -12', 0.45),
  '<g transform="rotate(4 0 -52)">',
  st('M-21 -76L-23 -103C-14 -99 -8 -92 -6 -85L7 -85C9 -92 15 -99 24 -103L22 -76C26 -65 17 -53 1 -52C-16 -53 -25 -65 -21 -76Z', 0.95, T.lid),
  st('M-21 -64L-29 -62M-19 -59L-26 -55M22 -64L30 -62M20 -59L27 -55', 0.42),
  '</g>',
  st('M-15 -55C-5 -50 7 -50 17 -55C20 -52 20 -47 17 -45C7 -41 -6 -41 -15 -45C-18 -48 -18 -52 -15 -55Z', 0.72, T.ochre),
].join('')}</g>`;

// 등을 보이고 앉은 나. 카디건은 바탕처럼 비우고 머리는 분필로 채웁니다.
const me = `<g transform="translate(26 0)">${[
  st('M-21 -73C-35 -70 -40 -58 -42 -42C-44 -28 -45 -14 -44 -3C-28 2 28 2 44 -3C45 -14 44 -28 42 -42C40 -58 35 -70 21 -73Z', 1, T.surface),
  st('M-28 -46C-31 -34 -31 -20 -30 -7M28 -46C31 -34 31 -20 30 -7', 0.6),
  st('M-10 -48C-11 -40 -11 -32 -10 -26M1 -50C2 -38 2 -28 1 -20M12 -44C13 -38 13 -32 12 -27', 0.4),
  st(tail.cloth, 0.9, T.ochre), st(tail.fold, 0.45), light(tail.stripes, 0.7), st(tail.fringe, 0.55),
  st('M-23 -83C-10 -76 12 -76 24 -83C29 -79 29 -70 24 -67C10 -61 -10 -61 -23 -67C-28 -71 -28 -79 -23 -83Z', 0.9, T.ochre),
  st('M-15 -73C-6 -70 5 -70 14 -73', 0.45),
  `<path d="M-24 -83C-28 -85 -33 -84 -37 -81C-36 -85 -37 -88 -38 -92C-41 -92 -43 -91 -45 -89C-43 -97 -41 -104 -39 -111C-38 -129 -22 -141 -1 -141C2 -145 7 -147 12 -146C10 -144 9 -142 10 -140C27 -137 38 -125 39 -110C40 -103 43 -97 47 -92C43 -93 40 -93 38 -91C38 -87 37 -84 38 -80C34 -83 29 -84 25 -82L20 -87L14 -79L7 -85L0 -78L-7 -85L-14 -79L-19 -87Z" fill="${T.text}" stroke-width="${LINE * 0.8}"/>`,
  light('M-5 -130C-16 -127 -25 -118 -28 -105M9 -130C19 -126 27 -118 30 -106M-6 -118C-13 -112 -17 -105 -18 -97M3 -120C5 -111 5 -102 3 -94M13 -117C18 -110 20 -103 20 -96M-7 -103C-8 -99 -8 -96 -8 -93', 0.6),
].join('')}</g>`;

const star = (x, y, r) => `<path d="M${x} ${y - r}V${y + r}M${x - r} ${y}H${x + r}" stroke-width="${LINE * 0.45}" opacity="0.7"/>`;
const figure = [star(-96, -120, 5), star(-62, -164, 3.5), star(82, -150, 4.5), star(112, -40, 3), hill, cat, me].join('');

// 바닥글 그림과 같은 연필 필터: 선이 살짝 일렁이고 분필처럼 결이 빕니다. 크게 키운 만큼 결은 촘촘하게 둡니다.
const pencil = `<filter id="pencil" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="warp"/>
  <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="wobbly"/>
  <feTurbulence type="fractalNoise" baseFrequency="2.6" numOctaves="1" seed="8" result="grain"/>
  <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 1.9" result="grainA"/>
  <feComposite in="wobbly" in2="grainA" operator="in"/>
</filter>`;
const TX = 690;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${pencil}</defs>
<g transform="translate(${OX} ${OY}) scale(${K})"><g filter="url(#pencil)" fill="none" stroke="${T.text}" stroke-linecap="round" stroke-linejoin="round">${figure}</g></g>
<text x="${TX}" y="262" font-family="Pretendard" font-weight="700" font-size="92" letter-spacing="-2" fill="${T.text}">김예안</text>
<text x="${TX + 2}" y="356" font-family="Pretendard" font-weight="400" font-size="58" letter-spacing="-1" fill="${T.text3}">프로덕트 엔지니어</text>
<text x="${TX + 2}" y="444" font-family="OG Pen" font-size="66" fill="${T.text3}">프론트엔드에 집중</text>
</svg>`;

// 바탕에 종이 결을 살짝 깝니다.
const bg = Buffer.alloc(W * H * 3);
const base = [0x1b, 0x1a, 0x18];
let seed = 11;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
for (let p = 0; p < W * H; p++) {
  const j = Math.round((rnd() - 0.5) * 5);
  for (let c = 0; c < 3; c++) bg[p * 3 + c] = base[c] + j;
}
const art = await sharp(Buffer.from(svg)).png().toBuffer();
await sharp(bg, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: art }]).jpeg({ quality: 90, mozjpeg: true }).toFile(OUT);
console.log('wrote', OUT);
