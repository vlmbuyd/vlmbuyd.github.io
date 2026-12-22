// 사이트 OG 이미지(1200x630)의 왼쪽 사람을 바닥글 Sitter 와 같은 모습으로 다시 그립니다.
// 오른쪽 손글씨 blog 로고는 이전 판(blog-signature-v4.jpg)에서 그대로 가져옵니다.
// node --experimental-transform-types --import ./skills/blog-visuals/scripts/register.mjs scripts/og-signature.mjs [out]
import sharp from 'sharp';
import { SITTER as P } from '../src/components/sketch/sitterParts.ts';

const BASE = 'public/brand/blog-signature-v4.jpg';
const OUT = process.argv[2] ?? 'public/brand/blog-signature-v5.jpg';
const [W, H] = [1200, 630];
const BG = [26, 28, 29].reverse(); // 이전 판의 바탕색 (#1d1c1a)
const K = 2.05; // 그림 좌표 1 이 화면 몇 px 인지
const [OX, OY] = [172, 426]; // 앉은 바닥 왼쪽 끝

// Sitter.module.css 의 사람 색과 같습니다.
const C = { line: '#23211d', paper: '#f6f0e3', ink: '#23211d', ochre: '#ddb877', ring: '#efe7d6', lid: '#0b0b0a', knit: '#a2834f', blue: '#7f97d9', page: '#ece4d3' };
const LINE = 4.4;
const st = (d, w = 1, fill) => (fill ? `<path d="${d}" fill="${C[fill]}"/>` : '') + `<path d="${d}" fill="none" stroke="${C.line}" stroke-width="${(LINE * w).toFixed(2)}"/>`;
const light = (d, w) => `<path d="${d}" fill="none" stroke="${C.paper}" stroke-width="${(LINE * w).toFixed(2)}"/>`;
const layer = (inner) => `<g class="ring">${inner}</g><g>${inner}</g>`;
const figure = [
  layer([st(P.body, 1, 'ink'), light(P.bodyLight, 0.4), st(P.leg, 1, 'paper'), st(P.shoe, 0.9, 'paper')].join('')),
  layer([st(P.face, 0.9, 'paper'), `<path d="${P.hair}" fill="${C.ink}" stroke="${C.line}" stroke-width="${LINE * 0.8}"/>`, light(P.shine, 0.5), st(P.sprout, 0.6), st(P.eye, 0.7)].join('')),
  layer([
    st(P.scarfEnd, 0.9, 'ochre'), light(P.stripes, 0.55), st(P.scarf, 0.8, 'ochre'), st(P.scarfFold, 0.5),
    `<path d="${P.knit}" fill="none" stroke="${C.knit}" stroke-width="${LINE * 0.3}"/>`, st(P.knot, 0.75, 'ochre'),
    st(P.keys, 0.85, 'paper'), `<path d="${P.lid}" fill="${C.lid}" stroke="${C.line}" stroke-width="${LINE * 0.85}"/>`,
  ].join('')),
  layer([st(P.handLaptop, 0.8, 'paper'), st(P.arm, 1, 'ink'), light(P.armLight, 0.4)].join('')),
].join('');
// 노트북 위로 튀는 파란 생각 줄기 (이전 판과 같은 색)
const idea = ['M118 -112L112 -121', 'M130 -118L132 -128', 'M141 -112L149 -118'].map((d) => `<path d="${d}" fill="none" stroke="${C.blue}" stroke-width="${LINE * 0.85}"/>`).join('');
const ground = `<path d="M-2 1C40 -2 80 3 112 0S140 1 152 -1" fill="none" stroke="${C.page}" stroke-width="${LINE * 0.7}" opacity="0.55"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><style>.ring path{stroke:${C.ring}!important;fill:${C.ring}!important;stroke-width:9px!important}</style>
<g transform="translate(${OX} ${OY}) scale(${K})" stroke-linecap="round" stroke-linejoin="round">${ground}${figure}${idea}</g></svg>`;

// 바탕: 이전 판에서 사람이 있던 왼쪽만 바탕색으로 덮습니다.
const base = await sharp(BASE).removeAlpha().raw().toBuffer();
for (let y = 0; y < H; y++) for (let x = 0; x < 520; x++) {
  const i = (y * W + x) * 3;
  const j = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
  for (let c = 0; c < 3; c++) base[i + c] = BG[c] + Math.round(Math.abs(j) * 2.4 - 1.2);
}
// 그림에 연필 종이 결을 얹습니다: 밝은 곳은 군데군데 살짝 비고, 어두운 곳은 결이 일어납니다.
const art = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
for (let p = 0; p < W * H; p++) {
  const a = art[p * 4 + 3] / 255;
  if (!a) continue;
  const n = rnd();
  const lum = (art[p * 4] + art[p * 4 + 1] + art[p * 4 + 2]) / 3;
  const grain = lum > 128 ? (n < 0.07 ? -38 : n < 0.25 ? -12 : 0) : n < 0.05 ? 34 : n < 0.18 ? 10 : 0;
  for (let c = 0; c < 3; c++) {
    const v = Math.min(255, Math.max(0, art[p * 4 + c] + grain));
    base[p * 3 + c] = Math.round(base[p * 3 + c] * (1 - a) + v * a);
  }
}
await sharp(base, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 90, mozjpeg: true }).toFile(OUT);
console.log('wrote', OUT);
