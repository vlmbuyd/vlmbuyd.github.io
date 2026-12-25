import assert from 'node:assert/strict';
import test from 'node:test';
import { sideWheel } from '../src/lib/sideWheel.ts';

/** 세게 밀고 관성으로 잦아드는 트랙패드 신호 */
const flick = (from, peak = 90, dir = 1) => Array.from({ length: 45 }, (_, i) => [dir * peak * 0.9 ** i, 1, from + i * 16]);
const turns = (events) => {
  const wheel = sideWheel();
  return events.map((e) => wheel(...e)).filter(Boolean);
};

test('한 번 민 손짓은 관성이 길어도 한 장만 넘깁니다', () => {
  assert.deepEqual(turns(flick(0)), [1]);
  assert.deepEqual(turns(flick(0, 240, -1)), [-1]);
});
test('쉬었다 밀거나, 잦아드는 중에 다시 밀면 또 한 장 넘깁니다', () => {
  assert.deepEqual(turns([...flick(0), ...flick(1200)]), [1, 1]);
  assert.deepEqual(turns([...flick(0).slice(0, 32), ...flick(32 * 16)]), [1, 1]);
});
test('위아래로 굴리거나 살짝 스친 것은 넘기지 않습니다', () => {
  assert.deepEqual(turns(Array.from({ length: 30 }, (_, i) => [3, 60, i * 16])), []);
  assert.deepEqual(turns([[8, 0, 0], [9, 0, 16], [6, 0, 32]]), []);
});
test('마우스 휠은 한 칸에 한 장입니다', () => {
  assert.deepEqual(turns([[100, 0, 0], [100, 0, 300], [-100, 0, 600]]), [1, 1, -1]);
});
