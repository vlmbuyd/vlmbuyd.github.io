import { readFile } from 'node:fs/promises';

// 블로그 코드의 '@/' 경로를 src/ 로 바꿔 주는 고리.
// 확장자 없는 상대 경로와 '@ds/' 는 design-system/scripts/hook.mjs 가 맡습니다. register.mjs 가 둘을 함께 겁니다.
const SRC = new URL('../../../src/', import.meta.url);

export async function resolve(spec, ctx, next) {
  // 브라우저로 새지 않게 막는 표시일 뿐이라, 스크립트와 테스트에서는 빈 파일로 읽습니다.
  if (spec === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true };
  return next(spec.startsWith('@/') ? new URL(spec.slice(2), SRC).href : spec, ctx);
}

// 블로그 코드가 불러오는 JSON(src/data/page-copy.json 등)을 번들러처럼 그대로 읽게 합니다.
export async function load(url, ctx, next) {
  if (!url.startsWith('file:') || !url.endsWith('.json')) return next(url, ctx);
  return { format: 'json', shortCircuit: true, source: await readFile(new URL(url), 'utf8') };
}
