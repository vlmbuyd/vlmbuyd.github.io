import assert from 'node:assert/strict';
import test from 'node:test';
import { THINGS, autoDoodle, topicsOf } from '../src/lib/autoDoodle.ts';
import { DOODLES } from '../src/lib/doodles.ts';
import { checkDoodle } from '../design-system/visuals/index.ts';
import { chapterDrawn } from '../src/app/studio/write/lib/place.ts';
import { needsDoodle } from '../src/app/studio/write/lib/publishDoodle.ts';

const post = (patch) => ({ title: '제목', category: 'article', tags: [], body: '', slug: 'post', ...patch });
const CATEGORIES = ['article', 'study', 'journal', 'review'];

test('어떤 이야기든 AI 없이 그린 낙서가 그림 검사를 모두 넘는다', () => {
  for (const [id, thing] of Object.entries(THINGS)) {
    const word = thing.words.source.split('|')[0].replace(/\\b|\\|\?/g, '');
    for (const category of CATEGORIES) {
      const d = autoDoodle(post({ title: word, category, slug: `${id}-${category}` }), DOODLES);
      const { issues } = checkDoodle(d, { existing: Object.keys(DOODLES), library: DOODLES });
      assert.deepEqual(issues, [], `${id} ${category}`);
    }
  }
});

test('빈 글이나 아는 말이 없는 글도 그린다', () => {
  for (const category of CATEGORIES) assert.ok(autoDoodle(post({ title: 'ㅇ', category }), DOODLES).strokes.length >= 3);
});

test('글의 이야기에 맞는 사물을 고르고, 같은 글은 늘 같은 그림이다', () => {
  assert.equal(topicsOf(post({ title: 'HTTP 요청과 응답' }))[0], 'cups');
  assert.equal(topicsOf(post({ title: '올해 회고', category: 'journal' }))[0], 'days');
  assert.equal(topicsOf(post({ title: '두 사람', category: 'review', body: '소설 책의 문장들' }))[0], 'film');
  assert.equal(topicsOf(post({ title: '두 사람', category: 'review', book: true }))[0], 'book');
  assert.deepEqual(autoDoodle(post({}), DOODLES), autoDoodle(post({}), DOODLES));
});

test('같은 이야기의 글을 이어 써도 같은 그림이 나오지 않는다', () => {
  const library = { ...DOODLES };
  const names = new Set();
  for (let i = 0; i < 12; i++) {
    const d = autoDoodle(post({ title: `타입스크립트 ${i}장`, category: 'study', slug: `ts-${i}` }), library);
    assert.deepEqual(checkDoodle(d, { existing: Object.keys(library), library }).issues, []);
    library[d.name] = d.strokes;
    names.add(d.name);
  }
  assert.equal(names.size, 12);
});

test('그림이 없는 글에만 새로 그린다', () => {
  const place = { id: 'series-x', kind: 'series', label: '', hint: '', category: 'study', series: 'x', motif: 'ts', drawn: [{ from: 1, to: 10 }, { orders: [20] }] };
  const at = (n) => ({ extra: `series: x\nseriesOrder: ${n}`, motif: 'ts' });
  assert.equal(needsDoodle({ extra: '' }, { first: true }), true);
  assert.equal(needsDoodle({ extra: '' }, { first: false }), true);
  // 앱이 모르는 이름이어도 이미 적힌 낙서는 건드리지 않습니다.
  assert.equal(needsDoodle({ extra: '', motif: 'unknown' }, { first: true }), false);
  // 시리즈에서 따라온 낙서는 새 글에서만 이 글의 그림으로 바꿉니다.
  assert.equal(needsDoodle(at(12), { first: true, place }), true);
  assert.equal(needsDoodle(at(12), { first: false, place }), false);
  assert.equal(needsDoodle({ ...at(12), motif: 'mine' }, { first: true, place, own: 'mine' }), false);
  // 장마다 그린 그림이 있으면 그 그림이 보입니다.
  assert.equal(needsDoodle(at(3), { first: true, place }), false);
  assert.equal(chapterDrawn(place, 20), true);
  assert.equal(chapterDrawn({ ...place, category: 'article' }, 3), false);
});

test('자로 그은 듯한 긴 직선을 남기지 않는다', () => {
  for (const id of Object.keys(THINGS)) {
    const d = autoDoodle(post({ title: THINGS[id].words.source.split('|')[0].replace(/\\b|\\|\?/g, ''), slug: id }), DOODLES);
    for (const s of d.strokes) {
      let at;
      for (const [, cmd, rest] of s.d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
        const n = rest.trim().split(/\s+/).map(Number);
        const to = [n.at(-2), n.at(-1)];
        if (cmd === 'L') assert.ok(Math.hypot(to[0] - at[0], to[1] - at[1]) < 14, `${id}: ${s.d}`);
        if (cmd !== 'Z') at = to;
      }
    }
  }
});
