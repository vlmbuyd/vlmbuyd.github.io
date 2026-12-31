// 그림 속 글자 읽기. talk.png 는 지어낸 대화입니다. macOS에서만 실제로 읽어 봅니다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { findText } from '../../src/app/studio/write/lib/retouch.ts';

const look = createRequire(import.meta.url)('../look.cjs');
const bytes = new Uint8Array(readFileSync(new URL('./talk.png', import.meta.url)));

test('다른 컴퓨터에서는 읽지 않고 null 을 준다', { skip: process.platform === 'darwin' }, async () => {
  assert.equal(await look.read(bytes), null);
});
test('한글과 영어를 읽고 낱말마다 자리를 준다', { skip: process.platform !== 'darwin' }, async () => {
  const lines = await look.read(bytes);
  console.log(JSON.stringify(lines));
  const at = (text) => findText(lines, text).map((b) => [b[0] * 900, b[1] * 520, b[2] * 900, b[3] * 520].map(Math.round));
  const company = at('푸른바다소프트');
  assert.equal(company.length, 2, JSON.stringify(company));
  const near = (got, want) => got.forEach((v, i) => assert(Math.abs(v - want[i]) < 14, `${got} / ${want}`));
  // 조사까지 한 낱말로 묶여 오른쪽 끝은 조금 더 넓을 수 있습니다.
  near(company[0].slice(0, 2), [229, 57]);
  near(company[1], [88, 99, 213, 118]);
  near(at('gasang@example.com')[0], [478, 99, 662, 118]);
  assert.equal(at('BlueOcean').length, 1);
  assert.equal(at('없는회사').length, 0);
});
test('그림이 아니면 null 을 준다', async () => {
  assert.equal(await look.read(new Uint8Array([1, 2, 3])), null);
  assert.equal(await look.read('../etc/passwd'), null);
});
