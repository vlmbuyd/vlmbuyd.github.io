import test from 'node:test';
import assert from 'node:assert/strict';
import { deal, depth, nearest } from '../src/lib/workBox.ts';

test('프로젝트가 몇 개든 맨 앞 한 장은 온전히, 뒤로는 세 장까지만 보인다', () => {
  for (const n of [1, 2, 3, 7, 30]) {
    const seen = Array.from({ length: n }, (_, i) => deal(i, 0, n)).filter((c) => c.opacity > 0);
    assert.equal(seen[0].opacity, 1);
    assert.ok(seen.length <= 4, `${n}개일 때 ${seen.length}장`);
  }
});

test('마지막 장 다음에는 첫 장이 오고, 젖혀진 장은 보이지 않을 때 맨 뒤로 간다', () => {
  for (const n of [2, 3, 7]) {
    assert.equal(depth(0, n, n), 0);
    assert.ok(deal(0, 0.99, n).opacity < 0.05);
    assert.ok(deal(0, 1, n).opacity < 0.05);
  }
});

test('뒤에 꽂힌 장까지 앞으로만 넘긴다', () => {
  assert.equal(nearest(1, 6, 7), 2);
  assert.equal(nearest(3, -4, 7), 0);
});
