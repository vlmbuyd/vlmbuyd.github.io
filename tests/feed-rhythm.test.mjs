import assert from 'node:assert/strict';
import test from 'node:test';
import { feedTiles } from '../src/lib/feedRhythm.ts';

const list = (n) => Array.from({ length: n }, (_, i) => i);
const seeds = ['all::', 'article::', 'journal::', 'x', 'yy'];

test('짧은 목록에는 변주를 넣지 않습니다', () => {
  for (const seed of seeds) assert.ok(feedTiles(list(9), seed).every((t) => t.kind === 'card'));
});
test('글 순서는 그대로이고 빠지는 글이 없습니다', () => {
  for (const seed of seeds)
    for (let n = 0; n < 90; n++)
      assert.deepEqual(
        feedTiles(list(n), seed).filter((t) => t.kind !== 'scene').map((t) => t.item),
        list(n),
      );
});
test('3칸, 2칸 격자 모두에서 줄이 비지 않고 그림 왼쪽에는 늘 카드가 있습니다', () => {
  for (const seed of seeds)
    for (let n = 10; n < 90; n++)
      for (const t of feedTiles(list(n), seed))
        for (const columns of [3, 2]) {
          if (t.kind === 'wide') assert.ok((t.cell % columns) + 2 <= columns);
          if (t.kind === 'scene') assert.equal(t.cell % columns, columns - 1);
        }
});
test('변주는 드문드문 나오고 목록이 변주로 끝나지 않습니다', () => {
  for (const seed of seeds)
    for (let n = 10; n < 90; n++) {
      const tiles = feedTiles(list(n), seed);
      const special = tiles.map((t, i) => (t.kind === 'card' ? -1 : i)).filter((i) => i >= 0);
      assert.ok(special.length >= (n < 14 ? 0 : 1) && special.length <= Math.max(2, Math.ceil(n / 10)));
      special.slice(1).forEach((at, i) => assert.ok(at - special[i] >= 9));
      if (special.length) assert.ok(tiles.length - special.at(-1) > 2);
    }
});
