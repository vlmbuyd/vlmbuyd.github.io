// Node 가 디자인 시스템의 TypeScript 파일을 바로 읽도록 돕는 고리.
// Node 22.18 이상은 .ts 를 그대로 실행하지만, 확장자 없는 상대 경로(import './rules')는 찾지 못합니다.
// 여기서 .ts 를 붙여 주고, '@ds/' 는 이 폴더(design-system/)로 바꿔 줍니다.
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DS = new URL('../', import.meta.url);

export async function resolve(spec, ctx, next) {
  let s = spec;
  if (s.startsWith('@ds/')) s = new URL(s.slice(4), DS).href;
  const local = s.startsWith('.') || s.startsWith('file:');
  if (local && ctx.parentURL && !/\.(?:[cm]?[jt]sx?|json|css)$/.test(s)) {
    const file = fileURLToPath(new URL(s, ctx.parentURL));
    for (const ext of ['.ts', '.tsx', '/index.ts']) {
      if (existsSync(file + ext)) return next(pathToFileURL(file + ext).href, ctx);
    }
  }
  return next(s, ctx);
}
