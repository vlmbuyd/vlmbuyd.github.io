import assert from 'node:assert/strict';
import test from 'node:test';
import { arrange, clusters, marquee, snap, snapMove, translate } from '../src/app/maps/alignment.ts';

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

test('화면을 이동한 뒤 배율과 드래그 방향을 바꿔도 같은 카드를 고른다', () => {
  const nodes = [card('a', -120, -10), card('b', 30, 40), card('c', 200, 40)];
  for (const k of [0.1, 0.75, 1, 4]) {
    const cam = { x: 300, y: 31, k };
    const first = { x: 300 - 130 * k, y: 31 - 25 * k };
    const last = { x: 300 + 160 * k, y: 31 + 80 * k };
    const forward = marquee(nodes, first, last, cam, []);
    assert.deepEqual(forward.ids, ['a', 'b']);
    assert.deepEqual(marquee(nodes, last, first, cam, []), forward);
    assert.deepEqual(marquee(nodes, last, first, cam, ['c', 'b']).ids, ['c', 'b', 'a']);
  }
});

test('일부만 겹치는 그룹과 도해는 두고 안에 있는 카드만 고른다', () => {
  const nodes = [{ ...card('group', 0, 0, 800, 400), type: 'group' }, { ...card('figure', 50, 50, 400, 300), inset: 40 }, card('child', 70, 90)];
  const cam = { x: 0, y: 0, k: 1 };
  assert.deepEqual(marquee(nodes, { x: 60, y: 80 }, { x: 150, y: 170 }, cam, []).ids, ['child']);
  assert.deepEqual(marquee(nodes, { x: 0, y: 0 }, { x: 800, y: 400 }, cam, []).ids, ['group', 'figure', 'child']);
});
