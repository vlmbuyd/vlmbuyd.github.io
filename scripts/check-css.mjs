// 블로그 CSS 가 디자인 토큰을 비켜 가지 않았는지 봅니다. (npm run check:design 이 디자인 시스템 검사 다음에 돌립니다)
// - 막음: 토큰과 같은 값의 움직임 곡선(cubic-bezier)이나, 테마와 상관없이 늘 같은 토큰 색(연필, 종이, 밤하늘, 인화지 등)을 그대로 적은 곳
// - 막음: 묶음 속성에 var() 를 쓰고 같은 규칙에서 그 세부 속성을 또 적은 곳. 브라우저가 규칙을 옮겨 적을 때 묶음 속성이 비어, PostHog 세션 리플레이에서 그 그림이나 움직임이 사라집니다.
// - 살펴볼 것: 그 밖의 16진수 색. 일부러 고정한 색이면 그대로 두되, 테마를 따라가야 하는 색이면 토큰 변수로 바꿉니다.
// 개념 지도(src/app/maps)와 작업실(src/app/studio)은 따로 관리하므로 보지 않습니다.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const tokensCss = readFileSync(join(root, 'design-system/tokens.css'), 'utf8');
const block = (sel) => {
  const i = tokensCss.indexOf(sel + ' {');
  return i < 0 ? '' : tokensCss.slice(i, tokensCss.indexOf('\n}', i));
};
const vars = (text) => Object.fromEntries([...text.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const base = vars(block(':root'));
const navy = vars(block(":root[data-theme='navy'], [data-writing-theme='navy']"));

const norm = (v) => v.toLowerCase().replace(/\s+/g, '');
const curves = new Map();
const fixedColors = new Map();
for (const [name, value] of Object.entries(base)) {
  if (/^cubic-bezier\(/.test(value)) curves.set(norm(value), name);
  if (/^#[0-9a-f]{6}$/i.test(value) && !(name in navy)) {
    const v = value.toLowerCase();
    if (!fixedColors.has(v)) fixedColors.set(v, name);
  }
}

const skip = ['src/app/maps', 'src/app/studio'];
function filesIn(skip) {
  const files = [];
  (function walk(dir) {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      const rel = relative(root, p);
      if (skip.some((s) => rel.startsWith(s))) continue;
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.css')) files.push(p);
    }
  })(join(root, 'src'));
  return files;
}
const files = filesIn(skip);

const errors = [];
const warns = [];
for (const file of files) {
  const rel = relative(root, file);
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      if (/^\s*(\/\*|\*)/.test(line)) return;
      const at = `${rel}:${i + 1}`;
      for (const m of line.matchAll(/cubic-bezier\([^)]*\)/g)) {
        const hit = curves.get(norm(m[0]));
        if (hit) errors.push(`${at}  ${m[0]} 대신 var(${hit})`);
      }
      for (const m of line.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
        const hit = fixedColors.get(m[0].toLowerCase());
        if (hit) errors.push(`${at}  ${m[0]} 대신 var(${hit})`);
        else warns.push(`${at}  ${m[0]}`);
      }
    });
}

/** 묶음 속성이 함께 정하는 세부 속성. outline-offset 이나 border-radius 처럼 따로 노는 속성은 빼 둡니다. */
const PARTS = {
  animation: /^animation-(?!composition)/,
  transition: /^transition-/,
  background: /^background-(?!blend-mode)/,
  font: /^(font-|line-height$)/,
  border: /^border-(?!(?:[a-z]+-)*radius$|collapse$|spacing$)/,
  outline: /^outline-(?!offset$)/,
};
const blanks = [];
for (const file of filesIn([])) {
  const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  for (const m of css.matchAll(/\{([^{}]*)\}/g)) {
    const list = m[1].split(';').map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1)]);
    list.forEach(([name, value], i) => {
      const again = PARTS[name] && value.includes('var(') && list.slice(i + 1).find(([n]) => PARTS[name].test(n));
      if (again) blanks.push(`${relative(root, file)}:${css.slice(0, m.index).split('\n').length}  ${name} 와 ${again[0]}`);
    });
  }
}
if (blanks.length) {
  console.error(`var() 를 쓴 묶음 속성 뒤에 세부 속성을 따로 적은 곳 ${blanks.length}곳 (한 줄로 합치거나 모두 세부 속성으로 적습니다):\n  ` + blanks.join('\n  '));
  process.exit(1);
}

if (warns.length) console.log(`살펴볼 고정색 ${warns.length}곳 (일부러 고정한 색이 아니면 토큰 변수로 바꿉니다. --all 로 모두 봅니다)` + (process.argv.includes('--all') ? '\n  ' + warns.join('\n  ') : ''));
if (errors.length) {
  console.error(`토큰과 같은 값을 그대로 적은 곳 ${errors.length}곳:\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log(`블로그 CSS ${files.length}개가 토큰 값을 그대로 베끼지 않았습니다.`);
