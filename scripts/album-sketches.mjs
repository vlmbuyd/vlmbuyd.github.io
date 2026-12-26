// 진짜 사진이 오기 전에 사진첩에서 자리를 맡아 두는 선 그림을 그립니다. 사진 사이에서 튀지 않도록, 해가 막 진 하늘 앞에 어두운 실루엣을 겹치고 윤곽만 가늘게 긋습니다. (content/album.yaml 의 sketch: true)
//   node --import ./skills/blog-visuals/scripts/register.mjs scripts/album-sketches.mjs
// 사진으로 모두 바꾸고 나면 이 파일과 public/photos/album/sketch-*.webp 는 지워도 됩니다.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { LOOKS, PENCILS, THEMES } from '../design-system/tokens.ts';

const INK = LOOKS.night.ink;
const NIGHT = THEMES.dark.bg;
const blend = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
/** 그림마다 다른 저녁 하늘: 위쪽 색, 지평선 색, 해가 넘어간 자리(0~1) */
const DUSK = {
  'sketch-taipei-1': ['blue', 'ochre', [0.5, 0.7]],
  'sketch-taipei-2': ['lavender', 'clay', [0.32, 0.6]],
  'sketch-osaka-1': ['sky', 'rose', [0.5, 0.62]],
  'sketch-osaka-2': ['blue', 'rose', [0.63, 0.7]],
  'sketch-kyoto-1': ['sage', 'clay', [0.5, 0.56]],
  'sketch-kyoto-2': ['lavender', 'ochre', [0.5, 0.66]],
};
import { pencilDefs } from '../design-system/visuals/pencil.ts';
import { rng } from '../design-system/visuals/hash.ts';

/** 손으로 그은 선. 두 번 겹쳐 그어 연필 자국을 냅니다. */
const pen = (seed) => {
  const tone = PENCILS[DUSK[seed][0]];
  const r = rng(seed);
  const j = (a) => (r() - 0.5) * a;
  const line = (pts, w = 4, color = INK, o = 0.6) =>
    [0]
      .map((k) => {
        const p = pts.map(([x, y]) => [x + j(2), y + j(2)]);
        let d = `M${p[0].map((v) => v.toFixed(1)).join(' ')}`;
        for (let i = 1; i < p.length; i++) d += ` Q${((p[i - 1][0] + p[i][0]) / 2 + j(3)).toFixed(1)} ${((p[i - 1][1] + p[i][1]) / 2 + j(3)).toFixed(1)} ${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)}`;
        return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${Math.min(w, 3) * 0.7}" stroke-linecap="round" stroke-linejoin="round" opacity="${k ? o * 0.5 : o}"/>`;
      })
      .join('');
  /** 하늘을 가리는 실루엣. 늦게 그릴수록 앞에 있으므로 조금씩 더 어두워집니다. */
  let near = 0;
  const rub = (pts) => { near = Math.min(1, near + 0.05); return `<path d="M${pts.map((p) => p.join(' ')).join('L')}Z" fill="${blend(NIGHT, tone, 0.2 - near * 0.12)}" opacity="${(0.72 + near * 0.24).toFixed(2)}"/>`; };
  const shape = (pts, color, w = 4, o) => (color ? rub(pts, color, o) : '') + line([...pts, pts[0]], Math.min(w, 5) * 0.52, INK, color ? 0.44 : 0.3);
  const ring = (cx, cy, rad, n = 28) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 6.283) * rad, cy + Math.sin((i / n) * 6.283) * rad]);
  return { r, j, line, rub, shape, ring, near: (v) => { near = v; return ''; } };
};

const CARDS = {
  'sketch-taipei-1': [900, 1200, (p) => {
    let s = p.shape([[-20, 860], [150, 700], [300, 790], [480, 640], [660, 780], [800, 690], [930, 800], [930, 960], [-20, 960]], PENCILS.sage, 3, 0.5);
    s += p.shape([[372, 960], [386, 860], [514, 860], [528, 960]], PENCILS.sky);
    for (let i = 0; i < 8; i++) {
      const y = 860 - i * 62;
      s += p.shape([[402, y], [376, y - 58], [524, y - 58], [498, y]], PENCILS.sky, 4) + p.line([[392, y - 30], [508, y - 30]], 2);
    }
    s += p.shape([[408, 364], [418, 312], [482, 312], [492, 364]], PENCILS.sky) + p.shape([[432, 312], [438, 262], [462, 262], [468, 312]]) + p.line([[450, 262], [450, 150]], 5);
    for (const [x, w, h] of [[40, 110, 130], [170, 90, 190], [280, 80, 110], [560, 100, 160], [680, 84, 110], [780, 100, 200]]) {
      s += p.shape([[x, 960], [x, 960 - h], [x + w, 960 - h], [x + w, 960]], PENCILS.oat, 3.5);
      for (let y = 960 - h + 28; y < 940; y += 34) s += p.line([[x + 18, y], [x + w - 18, y]], 2, INK, 0.5);
    }
    return s + p.line([[-10, 962], [910, 958]], 5);
  }],
  'sketch-taipei-2': [1200, 900, (p) => {
    let s = p.shape([[-20, 720], [200, 560], [420, 660], [640, 520], [880, 650], [1080, 560], [1230, 640], [1230, 930], [-20, 930]], PENCILS.sage, 3, 0.5);
    for (const [x, y, k, c] of [[330, 420, 1.25, 'clay'], [640, 250, 0.9, 'ochre'], [900, 380, 0.68, 'rose'], [1010, 180, 0.46, 'ochre'], [150, 190, 0.5, 'clay'], [500, 120, 0.34, 'ochre']]) {
      const q = (a, b) => [x + a * k, y + b * k];
      s += p.shape([q(-70, 90), q(-104, -40), q(-70, -110), q(0, -130), q(70, -110), q(104, -40), q(70, 90)], PENCILS[c], 4.5 * Math.max(0.6, k)) + p.line([q(-70, 90), q(0, 104), q(70, 90)], 4 * k + 1) + p.line([q(-34, -118), q(-46, -20), q(-30, 94)], 2, INK, 0.5) + p.line([q(34, -118), q(46, -20), q(30, 94)], 2, INK, 0.5) + p.rub([q(-22, 92), q(0, 60), q(22, 92)], PENCILS.ochre);
    }
    return s;
  }],
  'sketch-osaka-1': [900, 1200, (p) => {
    let s = p.shape([[120, 1010], [190, 760], [710, 760], [780, 1010]], PENCILS.oat);
    for (let y = 810; y < 1000; y += 52) s += p.line([[186 - (y - 760) * 0.24, y], [714 + (y - 760) * 0.24, y]], 2.4, INK, 0.6);
    for (let i = 0; i < 26; i++) { const y = 762 + Math.floor(p.r() * 4) * 52; const x = 190 + p.r() * 520; s += p.line([[x, y], [x + 4, y + 46]], 2, INK, 0.5); }
    for (const [y, w] of [[760, 440], [610, 340], [470, 240]]) {
      s += p.shape([[450 - w / 2, y], [450 - w / 2, y - 74], [450 + w / 2, y - 74], [450 + w / 2, y]], PENCILS.oat, 4, 0.4);
      for (let x = 450 - w / 2 + 40; x < 450 + w / 2 - 20; x += 62) s += p.shape([[x, y - 16], [x, y - 50], [x + 24, y - 50], [x + 24, y - 16]], null, 2.4);
      s += p.shape([[450 - w / 2 - 64, y - 64], [450 - w / 2 + 34, y - 142], [450 + w / 2 - 34, y - 142], [450 + w / 2 + 64, y - 64], [450, y - 84]], PENCILS.sage, 5, 0.85);
    }
    s += p.shape([[372, 330], [450, 236], [528, 330]], PENCILS.sage, 5, 0.85) + p.line([[424, 250], [404, 214], [420, 200]], 5, PENCILS.ochre) + p.line([[476, 250], [496, 214], [480, 200]], 5, PENCILS.ochre);
    for (const [x, y, k] of [[90, 950, 90], [810, 940, 100], [30, 1000, 70]]) s += p.shape(p.ring(x, y, k, 12), PENCILS.rose, 3, 0.6);
    return s + p.line([[-10, 1012], [910, 1008]], 5);
  }],
  'sketch-osaka-2': [1200, 900, (p) => {
    const [cx, cy, R] = [760, 360, 250];
    let s = p.line([...p.ring(cx, cy, R), [cx + R, cy]], 6) + p.line([...p.ring(cx, cy, R - 34), [cx + R - 34, cy]], 3);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      const [x, y] = [cx + Math.cos(a) * R, cy + Math.sin(a) * R];
      s += p.line([[cx, cy], [x, y]], 2.4, INK, 0.6) + p.shape([[x - 20, y + 4], [x - 22, y + 38], [x + 22, y + 38], [x + 20, y + 4]], PENCILS[['clay', 'ochre', 'sky', 'rose'][i % 4]], 3, 0.9);
    }
    s += p.line([[cx, cy], [cx - 130, 690]], 7) + p.line([[cx, cy], [cx + 130, 690]], 7);
    for (const [x, w, h] of [[-10, 130, 240], [130, 110, 330], [250, 120, 200], [380, 90, 270], [1040, 90, 300], [1130, 90, 220]]) {
      s += p.shape([[x, 690], [x, 690 - h], [x + w, 690 - h], [x + w, 690]], PENCILS.oat, 3.5, 0.5);
      for (let y = 690 - h + 34; y < 670; y += 40) s += p.line([[x + 20, y], [x + w - 20, y]], 2, INK, 0.5);
    }
    s += p.rub([[-20, 700], [1220, 696], [1220, 920], [-20, 920]], PENCILS.sky, 0.55, 18) + p.line([[-10, 692], [1210, 688]], 5);
    for (let i = 0; i < 9; i++) { const x = 60 + p.r() * 1000; const y = 730 + p.r() * 140; s += p.line([[x, y], [x + 50, y - 7], [x + 110, y]], 2.4, INK, 0.5); }
    return s;
  }],
  'sketch-kyoto-1': [900, 1200, (p) => {
    let s = '';
    for (let i = 0; i < 7; i++) {
      const k = 0.26 * 1.32 ** i;
      const q = (a, b) => [450 + a * k, 640 + (b - 40) * k];
      const post = (x) => p.shape([q(x - 26, 420), q(x - 22, -300), q(x + 22, -300), q(x + 26, 420)], PENCILS.clay, 2 + k * 2.4, 0.95);
      s += p.near(i / 7) + post(-240) + post(240) + p.shape([q(-250, -170), q(-250, -206), q(250, -206), q(250, -170)], PENCILS.clay, 2 + k * 2, 0.95) + p.shape([q(-350, -310), q(-360, -372), q(0, -346), q(360, -372), q(350, -310), q(0, -292)], PENCILS.clay, 2 + k * 2.4, 0.95);
    }
    return s + p.line([[380, 720], [210, 1200]], 4) + p.line([[520, 720], [690, 1200]], 4);
  }],
  'sketch-kyoto-2': [900, 1200, (p) => {
    let s = '';
    for (let i = 0; i < 5; i++) {
      const y = 960 - i * 134;
      const w = 300 - i * 30;
      s += p.shape([[450 - w / 2, y], [450 - w / 2, y - 76], [450 + w / 2, y - 76], [450 + w / 2, y]], PENCILS.clay, 4, 0.6);
      for (const x of [-0.25, 0, 0.25]) s += p.line([[450 + w * x, y - 4], [450 + w * x, y - 72]], 2.6);
      s += p.shape([[450 - w / 2 - 88, y - 62], [450 - w / 2 + 14, y - 132], [450 + w / 2 - 14, y - 132], [450 + w / 2 + 88, y - 62], [450, y - 82]], PENCILS.oat, 5, 0.8);
    }
    s += p.line([[450, 292], [450, 130]], 6) + [0, 1, 2, 3].map((i) => p.line([[432, 258 - i * 26], [468, 258 - i * 26]], 3)).join('');
    for (const [x, y, k, c] of [[80, 830, 130, 'clay'], [190, 930, 100, 'ochre'], [820, 850, 140, 'rose'], [720, 950, 90, 'clay'], [30, 960, 90, 'rose']]) s += p.shape(p.ring(x, y, k, 11), PENCILS[c], 3, 0.72);
    return s + p.line([[-10, 1012], [910, 1006]], 5);
  }],
};

const sky = (name, w, h) => {
  const [high, low, [x, y]] = DUSK[name];
  return `<linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="${blend(NIGHT, PENCILS[high], 0.16)}"/><stop offset="${y}" stop-color="${blend(NIGHT, PENCILS[high], 0.4)}"/><stop offset="1" stop-color="${blend(NIGHT, PENCILS[low], 0.2)}"/></linearGradient><radialGradient id="glow" cx="${x}" cy="${y}" r="0.62"><stop offset="0" stop-color="${PENCILS[low]}" stop-opacity="0.72"/><stop offset="0.5" stop-color="${PENCILS[low]}" stop-opacity="0.2"/><stop offset="1" stop-color="${PENCILS[low]}" stop-opacity="0"/></radialGradient><rect width="${w}" height="${h}" fill="url(#sky)"/><rect width="${w}" height="${h}" fill="url(#glow)"/>`;
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium' });
for (const [name, [w, h, draw]] of Object.entries(CARDS)) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(`<style>body{margin:0}</style><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${pencilDefs()}</defs>${sky(name, w, h)}<g filter="url(#pencil-fine)">${draw(pen(name))}</g></svg>`);
  await sharp(await page.screenshot()).modulate({ saturation: 1.6, brightness: 1.14 }).webp({ quality: 84 }).toFile(new URL(`../public/photos/album/${name}.webp`, import.meta.url).pathname);
  await page.close();
}
await browser.close();
