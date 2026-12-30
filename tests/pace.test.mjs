import test from 'node:test';
import assert from 'node:assert/strict';

let now = 0;
let scrolled = () => {};
globalThis.window = { addEventListener: (_, run) => (scrolled = run) };
Object.defineProperty(performance, 'now', { value: () => now });
const { weak, yields } = await import('../src/lib/pace.ts');
const run = (frames, gap, moving) => {
  let drawn = 0;
  for (let i = 0; i < frames; i++) {
    now += gap;
    if (moving) scrolled();
    if (!yields(now)) drawn++;
    yields(now); // 같은 화면에서 다른 캔버스가 또 물어도 한 번만 셉니다
  }
  return drawn;
};

test('넉넉한 기기는 스크롤해도 그림을 쉬지 않는다', () => {
  assert.equal(run(120, 16, true), 120);
  // 한두 번 늦은 화면으로는 벅차다고 보지 않습니다.
  run(3, 60, true);
  assert.equal(run(60, 16, true), 60);
  assert.equal(weak(), false);
});

test('그리기가 벅차면 스크롤하는 동안만 쉬고, 다시 잘 그리면 풀린다', () => {
  run(10, 80, false);
  assert.equal(weak(), true);
  assert.equal(run(60, 16, true), 0, '쉬는 동안 매끄러워도 스크롤이 끝날 때까지 쉽니다.');
  now += 200;
  assert.equal(run(30, 16, false), 30, '멈추면 바로 이어 그립니다.');
  run(400, 16, false);
  assert.equal(weak(), false);
});
