import assert from 'node:assert/strict';
import test from 'node:test';
import { arrange, clusters, snap, snapMove, translate } from '../src/app/maps/alignment.ts';

const card = (id, x, y, width = 100, height = 80) => ({ id, x, y, width, height, type: 'text', inset: 0 });
const origin = { x: -103, y: 47 };
const coordinates = (nodes) => nodes.map(({ x, y }) => [x, y]);

test('파일을 다시 열어도 원점 이동과 음수 좌표에 관계없이 같은 격자에 맞는다', () => {
  for (const offset of [origin.x, origin.y, 0, 400]) {
    assert.equal(snap(-68 - offset, offset) + offset, -60);
    assert.equal(snap(119 - offset, offset) + offset, 120);
  }
});

test('선택 순서에 관계없이 같은 줄에 놓고 카드가 겹치지 않게 간격을 둔다', () => {
  const nodes = [card('right', 204, 104), card('left', 2, 60, 111), card('other', 390, 11)];
  const ids = ['right', 'left'];
  const row = arrange({ nodes, origin }, ids, 'x', true);
  assert.deepEqual(coordinates(row), [[163, 53], [3, 53], [390, 11]]);
  assert.equal(arrange({ nodes: row, origin }, ids, 'x', true), row);
  assert.deepEqual(coordinates(arrange({ nodes, origin }, ids, 'y', false)), [[2, 180], [2, 60], [390, 11]]);
  assert.equal(row[2], nodes[2]);
});

test('그룹과 그 안의 카드를 함께 선택해도 내부 카드는 한 번만 움직인다', () => {
  const nodes = [{ ...card('group', 0, 0, 400, 300), type: 'group' }, card('nested', 35, 18), card('next', 750, 9)];
  const ids = ['nested', 'next', 'group'];
  const { roots, members } = clusters(nodes, ids);
  assert.equal(roots.length, 2);
  assert.deepEqual(coordinates(translate(nodes, members, { x: 25, y: -50 })), [[25, -50], [60, -32], [775, -41]]);
  assert.deepEqual(coordinates(arrange({ nodes, origin }, ids, 'x', true)), [[3, -7], [38, 11], [443, -7]]);
  assert.deepEqual(coordinates(nodes), [[0, 0], [35, 18], [750, 9]]);
});

test('주변 카드 중심이 가까우면 안내선에 맞추고 멀면 격자에 맞춘다', () => {
  const nodes = [card('a', 0, 0), card('b', 193, 0, 140)];
  const { members } = clusters(nodes, ['a']);
  const near = snapMove({ nodes, origin }, nodes[0], members, { x: 211, y: 133 }, 1);
  assert.deepEqual(near, { delta: { x: 213, y: 133 }, guides: { x: 263 } });
  const far = snapMove({ nodes, origin }, nodes[0], members, { x: 211, y: 133 }, 4);
  assert.deepEqual(far, { delta: { x: 203, y: 133 }, guides: {} });
});
