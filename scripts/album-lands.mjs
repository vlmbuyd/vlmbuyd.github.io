// 사진첩 지도를 멀리서 볼 때 나라마다 놓는 연필 그림(public/album/land-*.webp)을 그립니다.
//   node --import ./design-system/scripts/register.mjs scripts/album-lands.mjs
// 새 나라의 그림을 더하는 법: 아래 CARDS 에 그림을 하나 그리고, src/app/album/lands.ts 의 LANDS 에 나라 이름을 잇습니다. 그리지 않으면 사진 묶음이 대신 섭니다.
// 규칙은 design-system/rules/illustration.md 를 따릅니다. 굵기, 결, 색은 소개 페이지의 연필 그림(Horizon.tsx)과 같고, 칠한 면은 선에서 살짝 어긋나게 찍습니다.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { PENCILS, THEMES } from '../design-system/tokens.ts';
import { hexMix, pencilDefs } from '../design-system/visuals/pencil.ts';
import { CAMEL, curve, pts, put } from '../src/components/sketch/travel.ts';
import { LAND_BOX, LANDS } from '../src/app/album/lands.ts';

/** src/components/sketch/PencilStroke.tsx 의 LINE 과 같은 굵기 */
const LINE = 4.4;
const { bg, surface, text } = THEMES.dark;
const tint = (tone) => (tone === 'paper' ? hexMix(text, surface, 0.12) : hexMix(PENCILS[tone], surface, 0.62));

const CARDS = {
  // 기와지붕을 두 겹 얹은 성문
  korea: (p) => p.shape('M30 183L40 130L160 130L170 183Z', 'paper') + p.shape('M84 183L84 160C84 142 116 142 116 160L116 183Z', 'night', 0.8) + p.line('M37 148L82 149M118 149L163 148M33 166L80 167M120 167L167 166M60 131L59 148M140 131L141 148M50 149L48 166M150 149L152 166', 0.5, 0.5)
    + p.shape('M52 130L52 108L148 108L148 130Z', 'clay', 0.8) + p.line('M76 109L76 129M100 109L100 129M124 109L124 129', 0.6)
    + p.shape('M10 104C32 104 44 94 54 78L146 78C156 94 168 104 190 104C186 112 174 114 160 112C120 108 80 108 40 112C26 114 14 112 10 104Z', 'blue')
    + p.shape('M66 78L66 62L134 62L134 78Z', 'clay', 0.8) + p.line('M88 63L88 77M112 63L112 77', 0.6)
    + p.shape('M28 58C46 58 58 46 66 28L134 28C142 46 154 58 172 58C168 66 156 67 146 65C114 62 86 62 54 65C44 67 32 66 28 58Z', 'blue')
    + p.line('M62 27C64 22 68 21 72 24L128 24C132 21 136 22 138 27', 1.1) + p.line('M82 32L76 58M100 32L100 57M118 32L124 58M72 82L62 104M91 82L88 103M109 82L112 103M128 82L138 104', 0.5, 0.5) + p.ground(8, 192),
  // 게르와, 소개 페이지에도 있는 그 낙타
  mongolia: (p) => p.shape('M12 180L14 128C36 120 92 120 114 128L116 180Z', 'paper') + p.shape('M10 130C24 108 44 92 56 86L72 86C84 92 104 108 118 130C92 120 36 120 10 130Z', 'oat') + p.line('M54 85C56 79 72 79 74 85', 0.9) + p.line('M58 87L40 122M64 87L64 121M70 87L88 122', 0.5, 0.55)
    + p.line('M14 146C40 140 88 140 114 146', 0.8, 1, 'ochre') + p.shape('M48 181L49 146L75 146L76 181Z', 'clay', 0.8) + p.line('M62 147L62 180', 0.5, 0.7)
    + p.shape(curve(put(CAMEL.body, CAMEL.foot, [124, 183], -0.45), true), 'clay', 0.95) + CAMEL.lines.slice(0, 3).map((l) => p.line(curve(put(l, CAMEL.foot, [124, 183], -0.45)), 0.5, 0.55)).join('') + CAMEL.fur.map((l) => p.line(curve(put(l, CAMEL.foot, [124, 183], -0.45)), 0.5)).join('') + p.ground(4, 194),
  // 눈 덮인 산을 뒤에 둔 도리이
  japan: (p) => p.shape('M70 183C104 164 122 130 136 104L160 104C172 130 184 160 198 183Z', 'lavender', 0.7) + p.shape('M136 104L160 104C164 112 168 121 172 130L163 124L155 134L147 123L139 134L131 122L124 128C129 120 133 111 136 104Z', 'snow', 0.6)
    + p.shape('M33 183L41 82L53 82L47 183Z', 'clay', 0.95) + p.shape('M101 183L95 82L107 82L115 183Z', 'clay', 0.95) + p.shape('M20 106L21 95L127 95L128 106Z', 'clay', 0.85) + p.shape('M68 95L69 77L79 77L80 95Z', 'clay', 0.7)
    + p.shape('M2 52C38 64 110 64 146 52C146 61 143 69 137 73C104 79 44 79 11 73C5 69 2 61 2 52Z', 'clay') + p.line('M8 62C42 72 106 72 140 62', 0.55, 0.8) + p.ground(4, 196),
  // 대나무 마디처럼 쌓은 탑과 하늘에 띄운 등 하나
  taiwan: (p) => p.shape('M4 183C24 150 44 142 62 154C84 136 112 140 128 156C152 134 182 150 196 183Z', 'sage', 0.7) + p.shape('M72 183L80 152L120 152L128 183Z', 'sky')
    + [0, 1, 2, 3, 4, 5].map((i) => { const y = 152 - i * 17; const w = 17 - i * 0.7; return p.shape(`M${100 - w + 3} ${y}L${100 - w - 4} ${y - 17}L${100 + w + 4} ${y - 17}L${100 + w - 3} ${y}Z`, 'sky', 0.85); }).join('')
    + p.shape('M90 50L92 36L108 36L110 50Z', 'sky', 0.85) + p.shape('M95 36L96 26L104 26L105 36Z', 'paper', 0.7) + p.line('M100 26L100 8', 0.9)
    + p.line('M100 154L100 181M87 168L113 168', 0.5, 0.6)
    + p.shape('M150 74L146 50C148 40 176 40 178 50L174 74Z', 'ochre', 0.8) + p.line('M150 74C156 79 168 79 174 74', 0.7) + p.line('M158 45L159 73M168 45L166 73', 0.45, 0.6) + p.ground(4, 196),
};

const FILL = { night: hexMix(text, bg, 0.05), snow: hexMix(text, surface, 0.62) };
const make = () => {
  const halo = [];
  const pen = {
    line: (d, w = 1, o = 1, tone) => `<path d="${d}" fill="none" stroke="${tone ? PENCILS[tone] : text}" stroke-width="${(LINE * w).toFixed(2)}" opacity="${o}"/>`,
    shape: (d, tone, w = 1) => { halo.push(d); return `<path d="${d}" fill="${bg}"/><path d="${d}" fill="${FILL[tone] ?? tint(tone)}" transform="translate(2 1.5)"/>${pen.line(d, w)}`; },
    ground: (x0, x1) => pen.line(`M${x0} 184Q${(x0 + x1) / 2} 182 ${x1} 185`, 0.9),
  };
  return { pen, halo };
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width: LAND_BOX, height: LAND_BOX }, deviceScaleFactor: 1.6 });
for (const name of Object.values(LANDS)) {
  const { pen, halo } = make();
  const art = CARDS[name](pen);
  // 그림 둘레에 바탕색을 한 겹 둘러, 뒤의 해안선과 섞이지 않게 합니다.
  const back = halo.map((d) => `<path d="${d}" fill="${bg}" stroke="${bg}" stroke-width="13"/>`).join('');
  await page.setContent(`<style>body{margin:0}</style><svg width="${LAND_BOX}" height="${LAND_BOX}" viewBox="0 0 ${LAND_BOX} ${LAND_BOX}" stroke-linecap="round" stroke-linejoin="round" style="display:block"><defs>${pencilDefs()}</defs><g opacity="0.72">${back}</g><g filter="url(#pencil)">${art}</g></svg>`);
  await sharp(await page.screenshot({ omitBackground: true })).webp({ quality: 74, alphaQuality: 80 }).toFile(new URL(`../public/album/land-${name}.webp`, import.meta.url).pathname);
}
await browser.close();
