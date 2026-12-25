import assert from 'node:assert/strict';
import test from 'node:test';
import { memoGroups } from '../src/lib/memoGroups.ts';

const q = (text, page = '') => ({ kind: 'quote', html: `<div>${text}</div>`, text, page });
const m = (text, date) => ({ kind: 'mine', html: `<p>${text}</p>`, text, date });
const h = (text) => ({ kind: 'head', html: '', text });
const shape = (pieces) => memoGroups(pieces).map((g) => [g.text, g.page, g.notes.length]);

test('인용 블록 하나와 거기에 단 메모가 한 장이다', () => {
  assert.deepEqual(shape([q('가', '1'), q('나', '2'), m('메모'), q('다', '3')]), [
    ['가', '1', 0],
    ['나', '2', 1],
    ['다', '3', 0],
  ]);
});

test('쪽수 없이 바로 이어 적은 구절은 앞 구절과 한 장이고, 메모 뒤에서는 새 장이다', () => {
  assert.deepEqual(shape([q('가', '1'), q('나'), q('다'), m('메모'), q('라')]), [
    ['가\n나\n다', '1', 1],
    ['라', '', 0],
  ]);
});

test('날짜를 달리해 이어 쓴 메모는 같은 장에 모은다', () => {
  const [g] = memoGroups([q('가', '1'), m('첫째', '2024.03.18'), m('둘째', '2024.03.22')]);
  assert.deepEqual(g.notes.map((n) => n.date), ['2024.03.18', '2024.03.22']);
});

test('소제목에서 묶음이 끊기고, 구절 없이 쓴 글은 따로 한 장이다', () => {
  const groups = memoGroups([q('가', '1'), h('읽고 나서'), m('총평'), m('덧붙임'), q('나')]);
  assert.deepEqual(groups.map((g) => [g.kind, g.text, g.section]), [
    ['quote', '가', ''],
    ['mine', '총평', '읽고 나서'],
    ['mine', '덧붙임', '읽고 나서'],
    ['quote', '나', '읽고 나서'],
  ]);
});
