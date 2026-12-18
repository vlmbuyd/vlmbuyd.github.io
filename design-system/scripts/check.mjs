#!/usr/bin/env node
// 디자인 시스템 폴더 검사. 이 폴더만 떼어 다른 앱에 옮겨도 그대로 돌아갑니다.
//   node --import ./design-system/scripts/register.mjs design-system/scripts/check.mjs
// 1. tokens.css, tokens.json 이 tokens.ts 와 같은지
// 2. 이 폴더가 바깥(앱 코드, react, next)을 불러오지 않는지
// 3. 틀(templates)과 좋은 예는 검사를 통과하고, 나쁜 예는 적어 둔 검사 코드($expect)로 걸리는지
// 4. 규칙 문서가 하지 않는 것(DONTS) 목록을 빠짐없이 다루는지
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const v = await import(pathToFileURL(path.join(DS, 'visuals/index.ts')).href);
const problems = [];
const say = (ok, msg) => (ok ? console.log(`  통과  ${msg}`) : problems.push(msg) && console.log(`  실패  ${msg}`));

// 1
try {
  execFileSync(process.execPath, [path.join(DS, 'scripts/tokens.mjs'), '--check'], { stdio: 'pipe' });
  say(true, '토큰 파일이 tokens.ts 와 같습니다');
} catch (e) {
  say(false, String(e.stderr || e.message).trim());
}

// 2
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(ts|tsx|mjs)$/.test(e.name) ? [path.join(d, e.name)] : []));
const outside = walk(DS).filter((f) => {
  const src = fs.readFileSync(f, 'utf8');
  return /from\s+['"](?:@\/|react|next|\.\.\/\.\.\/src)/.test(src);
});
say(!outside.length, `바깥 코드를 불러오지 않습니다${outside.length ? `: ${outside.map((f) => path.relative(DS, f)).join(', ')}` : ''}`);

// 3
const read = (dir) =>
  fs
    .readdirSync(path.join(DS, dir))
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({ file: `${dir}/${f}`, json: JSON.parse(fs.readFileSync(path.join(DS, dir, f), 'utf8')) }));
const templates = read('templates');
const good = read('examples/good');
const bad = read('examples/bad');
// 돌려쓰기 검사에 쓸 낙서 모음: 틀과 좋은 예. 앱은 자기 낙서 모음을 더해 검사합니다(블로그는 tests/visuals.test.mjs).
const library = Object.fromEntries([...templates, ...good].filter((x) => x.json.strokes).map((x) => [x.json.name, x.json.strokes.map(v.toStroke)]));

const check = (json, self) => (json.strokes ? v.checkDoodle(json, { library, existing: Object.keys(library), update: self }) : v.checkSketch(json));
for (const { file, json } of [...templates, ...good]) {
  const errors = check(json, true).issues;
  say(!errors.length, `${file}${errors.length ? `: ${v.formatIssues(errors)}` : ''}`);
}
for (const { file, json } of bad) {
  const codes = new Set(check(json, false).issues.map((i) => i.code));
  const missing = (json.$expect ?? []).filter((c) => !codes.has(c));
  say(json.$expect?.length && !missing.length, `${file} 는 ${json.$expect?.join(', ')} 로 걸립니다${missing.length ? ` (안 걸린 것: ${missing.join(', ')})` : ''}`);
}

// 4
const doc = fs.readFileSync(path.join(DS, 'rules/illustration.md'), 'utf8');
const undocumented = v.DONTS.filter((d) => !doc.includes(`\`${d.id}\``));
say(!undocumented.length, `규칙 문서가 하지 않는 것 ${v.DONTS.length}가지를 모두 다룹니다${undocumented.length ? ` (빠진 것: ${undocumented.map((d) => d.id).join(', ')})` : ''}`);
const missingBad = v.DONTS.filter((d) => d.codes.length && !bad.some((b) => b.json.$expect?.some((c) => d.codes.includes(c))));
say(true, `나쁜 예가 없는 규칙: ${missingBad.map((d) => d.id).join(', ') || '없음'}`);

if (problems.length) {
  console.log(`\n${problems.length}곳을 고쳐야 합니다.`);
  process.exit(1);
}
console.log('\n디자인 시스템 검사를 모두 통과했습니다.');
