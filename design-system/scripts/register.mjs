// node --import ./design-system/scripts/register.mjs 로 쓰면 design-system 의 .ts 파일을 바로 불러올 수 있습니다.
import { register } from 'node:module';

register(new URL('./hook.mjs', import.meta.url));
