#!/usr/bin/env node
// tokens.ts 로 tokens.css(사이트가 쓰는 CSS 변수)와 tokens.json(다른 도구가 읽는 토큰 파일)을 만듭니다.
//   node design-system/scripts/tokens.mjs          만들기
//   node design-system/scripts/tokens.mjs --check  만든 파일이 tokens.ts 와 맞는지 보기(다르면 실패)
// Node 22.18 이상이 필요합니다. tokens.ts 는 다른 파일을 불러오지 않아 고리 없이 바로 읽힙니다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const t = await import(pathToFileURL(path.join(DS, 'tokens.ts')).href);

/** paperRaised → paper-raised, surface2 → surface-2 */
const kebab = (k) => k.replace(/([a-z])([A-Z])/g, '$1-$2').replace(/([a-z])(\d)/g, '$1-$2').toLowerCase();
const px = (n) => `${n}px`;

function themeVars(theme) {
  return Object.entries(theme).map(([k, v]) => [`--${kebab(k)}`, v]);
}

function writingVars(theme) {
  return [
    ['/* 인용문, 콜아웃, 접기 */'],
    ...t.WRITING_KEYS.map(k => [`--writing-${k}`, k === 'blue' ? 'var(--accent)' : `var(--pencil-${k})`]),
    ['--writing-blue-line', theme === 'light' ? 'var(--accent-strong)' : 'var(--accent)'],
    ...Object.entries(t.WRITING_MIX[theme]).map(([k, v]) => [`--writing-${kebab(k)}`, `${Number((v * 100).toFixed(2))}%`]),
  ];
}

const M = t.MOTION;
const shared = [
  ['/* 종이와 먹 */'],
  ['--paper', t.PAPER.toLowerCase()],
  ['--ink', t.INK.toLowerCase()],
  ['--paper-dusk', t.DUSK_PAPER.bg.toLowerCase()],
  ['--paper-dusk-lift', t.DUSK_PAPER.lift.toLowerCase()],
  ['/* 색연필 */'],
  ...Object.entries(t.PENCILS).map(([k, v]) => [`--pencil-${k}`, v.toLowerCase()]),
  ['/* 사진 인화지 */'],
  ...Object.entries(t.PHOTO).map(([k, v]) => [`--photo-${kebab(k)}`, v.toLowerCase()]),
  ['/* 소개 페이지의 밤 언덕 */'],
  ...Object.entries(t.HILL).map(([k, v]) => [`--hill-${kebab(k)}`, v.toLowerCase()]),
  ...Object.entries(t.ROOM).map(([k, v]) => [`--room-${kebab(k)}`, v.toLowerCase()]),
  ['/* 밤하늘 썸네일 카드 */'],
  ...Object.entries(t.LOOKS.night).map(([k, v]) => [`--night-${k}`, v.toLowerCase()]),
  ['/* 우주 낙서 포인트 */'],
  ['--cosmos-sky', t.COSMOS.sky.toLowerCase()],
  ['--cosmos-glow', t.COSMOS.glow],
  ['--cosmos-glow-2', t.COSMOS.glow2],
  ['--cosmos-star', t.COSMOS.star.toLowerCase()],
  ['--t-ship', t.COSMOS.shipDur],
  ['--t-meteor', t.COSMOS.meteorDur],
  ['--t-orbit', t.COSMOS.orbitDur],
  ['--t-drift', t.COSMOS.driftDur],
  ['--t-float', t.COSMOS.floatDur],
  ['--float-lift', t.COSMOS.floatLift],
  ['--float-tilt', t.COSMOS.floatTilt],
  ['--libra-step', `${t.COSMOS.libra.linkStep}ms`],
  ['--libra-scale', `${t.COSMOS.libra.scaleAt}ms`],
  ['--t-sky', t.COSMOS.skyCycle],
  ['--t-sky-2', t.COSMOS.skyCycle2],
  ['/* 글꼴 */'],
  ['--font-sans', t.FONTS.sans],
  ['--font-serif', t.FONTS.serif],
  ['--font-hand', t.FONTS.hand],
  ['--font-sign', t.FONTS.sign],
  ['--font-mono', t.FONTS.mono],
  ['/* 선 굵기 */'],
  ['--stroke-doodle', t.STROKE.doodle],
  ['--stroke-sketch', t.STROKE.sketch],
  ['--stroke-activity', t.STROKE.activity],
  ['/* 종이 질감 */'],
  ['--grain-thumb-paper', t.GRAIN.thumbPaper],
  ['--grain-screen', t.GRAIN.screen.dark],
  ['/* 간격 */'],
  ...t.SPACE.map((v, i) => [`--space-${i + 1}`, px(v)]),
  ['/* 움직임 */'],
  ['--ease', M.ease],
  ['--ease-in-out', M.easeInOut],
  ['--t-fast', M.fast],
  ['--t-base', M.base],
  ['--t-slow', M.slow],
  ['--t-draw', M.draw],
  ['--spring', M.spring],
  ['--t-spring', M.springDur],
  ['/* 크기 */'],
  ['--radius', px(t.RADIUS.base)],
  ['--radius-lg', px(t.RADIUS.lg)],
  ['--wrap', px(t.LAYOUT.wrap)],
  ['--wrap-text', px(t.LAYOUT.wrapText)],
  ['--header-h', px(t.LAYOUT.headerH)],
];

const block = (sel, rows, scheme) =>
  `${sel} {\n${rows.map(([k, v]) => (v === undefined ? `  ${k}` : `  ${k}: ${v};`)).join('\n')}\n\n  color-scheme: ${scheme};\n}\n`;

const css =
  `/*\n * 디자인 토큰 CSS 변수. design-system/tokens.ts 에서 만들어집니다. 이 파일은 손으로 고치지 않습니다.\n * 고칠 때: tokens.ts 를 고치고 node design-system/scripts/tokens.mjs\n */\n` +
  block(":root, [data-writing-theme='dark']", [['/* 화면: 어두운 스케치북 */'], ...themeVars(t.THEMES.dark), ...shared, ...writingVars('dark')], 'dark') +
  '\n' +
  block(
    ":root[data-theme='navy'], [data-writing-theme='navy']",
    [
      ['/* 화면: 남색 밤하늘 */'],
      ...themeVars(t.THEMES.navy),
      ['--night-bg', t.NAVY_SKY.bg],
      ['--night-paper', t.NAVY_SKY.paper],
      ['--cosmos-sky', t.NAVY_SKY.bg],
      ['--grain-screen', t.GRAIN.screen.navy],
      ...writingVars('navy'),
    ],
    'dark',
  ) +
  '\n/* 종이에 인쇄할 때만 밝은 종이 색을 씁니다. */\n@media print {\n' +
  block(':root, :root[data-theme]', [...themeVars(t.THEMES.light), ['--grain-screen', t.GRAIN.screen.light], ...writingVars('light')], 'light').replace(/^(?=.)/gm, '  ') +
  '}\n';

// ── tokens.json: W3C 디자인 토큰 형식($value, $type)을 따릅니다. Figma 토큰 도구나 다른 앱이 읽을 수 있습니다.
const typed = (v, type) => ({ $value: v, $type: type });
const colorGroup = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typed(v, 'color')]));
const writingGroup = (theme) => Object.fromEntries(t.WRITING_KEYS.map(k => [
  k, { ...typed(t.writingColor(theme, k), 'color'), $description: t.WRITING_COLORS[k] },
]));
const json = {
  $description: '디자인 토큰. design-system/tokens.ts 에서 만들어집니다. 손으로 고치지 않습니다.',
  color: {
    dark: colorGroup(t.THEMES.dark),
    navy: colorGroup(t.THEMES.navy),
    light: colorGroup(t.THEMES.light),
    paper: typed(t.PAPER, 'color'),
    ink: typed(t.INK, 'color'),
    pencil: colorGroup(t.PENCILS),
    writing: { dark: writingGroup('dark'), navy: writingGroup('navy'), light: writingGroup('light') },
    night: colorGroup(t.LOOKS.night),
    photo: colorGroup(t.PHOTO),
    cosmos: colorGroup({ sky: t.COSMOS.sky, glow: t.COSMOS.glow, glow2: t.COSMOS.glow2, star: t.COSMOS.star }),
  },
  font: Object.fromEntries(Object.entries(t.FONTS).map(([k, v]) => [k, typed(v, 'fontFamily')])),
  stroke: Object.fromEntries(Object.entries(t.STROKE).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, typed(v, 'number')])),
  space: Object.fromEntries(t.SPACE.map((v, i) => [String(i + 1), typed(px(v), 'dimension')])),
  radius: { base: typed(px(t.RADIUS.base), 'dimension'), lg: typed(px(t.RADIUS.lg), 'dimension') },
  motion: {
    ease: typed(M.ease, 'cubicBezier'),
    easeInOut: typed(M.easeInOut, 'cubicBezier'),
    spring: typed(M.spring, 'cubicBezier'),
    fast: typed(M.fast, 'duration'),
    base: typed(M.base, 'duration'),
    slow: typed(M.slow, 'duration'),
    draw: typed(M.draw, 'duration'),
    springDur: typed(M.springDur, 'duration'),
    ship: typed(t.COSMOS.shipDur, 'duration'),
    meteor: typed(t.COSMOS.meteorDur, 'duration'),
    orbit: typed(t.COSMOS.orbitDur, 'duration'),
    drift: typed(t.COSMOS.driftDur, 'duration'),
    float: typed(t.COSMOS.floatDur, 'duration'),
    sky: typed(t.COSMOS.skyCycle, 'duration'),
    sky2: typed(t.COSMOS.skyCycle2, 'duration'),
  },
  $extensions: {
    'vlmbuyd.writing': { defaultColor: 'blue', mix: t.WRITING_MIX },
    'vlmbuyd.illustration': {
      categoryPencil: t.CATEGORY_PENCIL,
      lookByCategory: t.LOOK_BY_CATEGORY,
      mix: t.MIX,
      minFillContrast: t.MIN_FILL_CONTRAST,
      minInkContrast: t.MIN_INK_CONTRAST,
      stroke: t.STROKE,
      grain: t.GRAIN,
      thumbSizes: t.THUMB_SIZES,
      composition: t.COMPOSITION,
      doodle: t.DOODLE,
      sketch: t.SKETCH,
      type: t.TYPE,
      viewports: t.VIEWPORTS,
      cosmos: t.COSMOS,
      bannedChars: t.BANNED_CHARS,
    },
  },
};

const files = { 'tokens.css': css, 'tokens.json': JSON.stringify(json, null, 2) + '\n' };

if (process.argv.includes('--check')) {
  const stale = Object.entries(files).filter(([f, body]) => !fs.existsSync(path.join(DS, f)) || fs.readFileSync(path.join(DS, f), 'utf8') !== body);
  if (stale.length) {
    console.error(`${stale.map(([f]) => f).join(', ')} 가 tokens.ts 와 다릅니다. node design-system/scripts/tokens.mjs 로 다시 만들어 주세요.`);
    process.exit(1);
  }
  console.log('토큰 파일이 tokens.ts 와 같습니다.');
} else {
  for (const [f, body] of Object.entries(files)) fs.writeFileSync(path.join(DS, f), body);
  console.log(`${Object.keys(files).join(', ')} 를 만들었습니다.`);
}

export { css, json };
