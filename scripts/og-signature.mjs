// 사이트 OG 이미지(1200x630). 바닥글처럼 어두운 바탕에 분필 같은 선으로 그린 작은 사람(Sitter)과
// 이름, 하는 일, 손글씨 한 줄을 나란히 둡니다. 사람 획은 sketch/sitterParts.ts 를 그대로 씁니다.
//
// 글씨는 컴퓨터에 깔린 글꼴로 그립니다. 먼저 ~/.fonts 에 Pretendard(node_modules/pretendard/dist/public/static)와
// Nanum Pen Script(@fontsource/nanum-pen-script 의 쪼갠 파일들을 하나로 합쳐 이름을 'OG Pen' 으로 바꾼 것)를 넣고 fc-cache 를 돌립니다.
// node --experimental-transform-types --import ./skills/blog-visuals/scripts/register.mjs scripts/og-signature.mjs [out]
import sharp from 'sharp';
import { SITTER as P } from '../src/components/sketch/sitterParts.ts';

const OUT = process.argv[2] ?? 'public/brand/blog-signature-v6.jpg';
const [W, H] = [1200, 630];
// 어두운 화면의 색 (design-system/tokens.css)
const T = { text: '#ece4d3', text3: '#8a8478', surface: '#1e1d1a', ochre: '#d1ae73', lid: '#0a0a09' };
const LINE = 4.4;
const K = 2.55; // 그림 좌표 1 이 몇 px 인지
const [OX, OY] = [150, 512]; // 앉은 바닥 왼쪽 끝

const st = (d, w = 1, fill) => (fill ? `<path d="${d}" fill="${fill}" stroke="none" transform="translate(3 2)"/>` : '') + `<path d="${d}" stroke-width="${(LINE * w).toFixed(2)}"/>`;
const light = (d, w) => `<path d="${d}" stroke="${T.surface}" stroke-width="${(LINE * w).toFixed(2)}"/>`;
const figure = [
  `<path d="M2 1C40 -2 80 3 112 0S140 1 150 -1" stroke-width="${LINE * 0.7}" opacity="0.6"/>`,
  st(P.body, 1, T.surface), st(P.leg, 1, T.surface), st(P.shoe, 0.9, T.surface),
  // 얼굴과 머리 (안경을 쓴 바닥글 모습)
  st(P.face, 0.9, T.surface),
  `<path d="${P.hair}" fill="${T.text}" stroke-width="${LINE * 0.8}"/>`,
  light(P.shine, 0.6),
  st(P.ear, 0.6, T.surface), st(P.eye, 0.7), st(P.glasses, 0.42),
  // 목도리와 노트북
  st(P.scarf, 1, T.ochre), st(P.scarfEnd, 0.9, T.ochre), st(P.scarfFold, 0.5), light(P.stripes, 0.55),
  st(P.keys, 0.85, T.surface), `<path d="${P.lid}" fill="${T.lid}" stroke-width="${LINE * 0.85}"/>`,
  st(P.handLaptop, 0.8, T.surface), st(P.arm, 1, T.surface),
].join('');

// 바닥글 그림과 같은 연필 필터: 선이 살짝 일렁이고 분필처럼 결이 빕니다. 크게 키운 만큼 결은 촘촘하게 둡니다.
const pencil = `<filter id="pencil" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="warp"/>
  <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="wobbly"/>
  <feTurbulence type="fractalNoise" baseFrequency="2.6" numOctaves="1" seed="8" result="grain"/>
  <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 1.9" result="grainA"/>
  <feComposite in="wobbly" in2="grainA" operator="in"/>
</filter>`;
const TX = 640;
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
