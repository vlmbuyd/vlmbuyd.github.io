// node --import ./skills/blog-visuals/scripts/register.mjs 로 쓰면 블로그(src)와 디자인 시스템(design-system)의 .ts 파일을 바로 불러올 수 있습니다.
// 나중에 건 고리가 먼저 돕니다: '@/' 를 src/ 로 바꾼 뒤, 디자인 시스템 고리가 확장자를 붙입니다.
import { register } from 'node:module';

register(new URL('../../../design-system/scripts/hook.mjs', import.meta.url));
register(new URL('./hook.mjs', import.meta.url));
