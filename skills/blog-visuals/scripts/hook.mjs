// 블로그 코드의 '@/' 경로를 src/ 로 바꿔 주는 고리.
// 확장자 없는 상대 경로와 '@ds/' 는 design-system/scripts/hook.mjs 가 맡습니다. register.mjs 가 둘을 함께 겁니다.
const SRC = new URL('../../../src/', import.meta.url);

export async function resolve(spec, ctx, next) {
  return next(spec.startsWith('@/') ? new URL(spec.slice(2), SRC).href : spec, ctx);
}
