/**
 * 지난 배포들의 /_next/static 파일을 새 배포에 함께 올립니다.
 *
 * 하루에도 여러 번 배포하면, 배포 직전에 열어 둔 페이지(또는 브라우저와 GitHub Pages가 10분 동안 기억해 둔 옛 HTML)가
 * 이미 지워진 옛 CSS와 JS 조각을 부릅니다. 그 파일이 없으면 스타일 없는 화면이나 크게 튄 그림이 잠깐 보입니다.
 * 이름에 내용의 해시가 붙은 파일이라 새 파일과 부딪히지 않으므로, 최근 며칠 동안의 파일을 그대로 남겨 둡니다.
 *
 * GitHub Actions 캐시에 담긴 기록 폴더(.next-static-history)와 out/_next/static 을 맞춥니다.
 *   1. 이번 빌드의 파일을 기록 폴더에 넣고 마지막으로 쓰인 시각을 지금으로 적습니다.
 *   2. KEEP_DAYS 보다 오래 쓰이지 않은 파일, 또는 전체가 MAX_BYTES 를 넘을 때 가장 오래된 파일부터 지웁니다.
 *   3. 기록 폴더에만 있는 파일을 out/_next/static 에 덧붙입니다. 이번 빌드의 파일은 덮어쓰지 않습니다.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const current = join(root, 'out/_next/static');
const history = join(root, '.next-static-history');
const files = join(history, 'files');
const manifestPath = join(history, 'manifest.json');
const KEEP_DAYS = 3;
const MAX_BYTES = 400 * 1024 * 1024;

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => relative(dir, join(d.parentPath, d.name)));
}

function copy(from, to) {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
}

if (!existsSync(current)) throw new Error('out/_next/static 이 없습니다. 먼저 npm run build 를 실행하세요.');

/** @type {Record<string, { seen: number; size: number }>} */
let manifest = {};
try {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
} catch {}

const now = Date.now();
const built = new Set(walk(current));
for (const rel of built) {
  const src = join(current, rel);
  copy(src, join(files, rel));
  manifest[rel] = { seen: now, size: statSync(src).size };
}

// 기록에는 있지만 실제 파일이 사라진 항목은 버립니다.
for (const rel of Object.keys(manifest)) if (!existsSync(join(files, rel))) delete manifest[rel];

const drop = (rel) => {
  rmSync(join(files, rel), { force: true });
  delete manifest[rel];
};
const limit = now - KEEP_DAYS * 24 * 60 * 60 * 1000;
for (const [rel, { seen }] of Object.entries(manifest)) if (seen < limit && !built.has(rel)) drop(rel);

let total = Object.values(manifest).reduce((sum, f) => sum + f.size, 0);
const oldest = Object.entries(manifest)
  .filter(([rel]) => !built.has(rel))
  .sort((a, b) => a[1].seen - b[1].seen);
for (const [rel, { size }] of oldest) {
  if (total <= MAX_BYTES) break;
  drop(rel);
  total -= size;
}

let added = 0;
for (const rel of Object.keys(manifest)) {
  if (built.has(rel)) continue;
  copy(join(files, rel), join(current, rel));
  added++;
}

writeFileSync(manifestPath, JSON.stringify(manifest));
const mb = (total / 1024 / 1024).toFixed(1);
console.log(`이번 빌드 파일 ${built.size}개, 지난 배포에서 남긴 파일 ${added}개, 기록 전체 ${mb}MB`);
