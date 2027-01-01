import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { markLevel, matchSeries } from '../src/lib/seriesMatch.ts';
import { settleSeries } from '../src/app/studio/write/lib/publishSeries.ts';
import { withSeries } from '../src/app/studio/write/lib/place.ts';

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const read = (f) => ({ slug: path.basename(f, '.md').normalize('NFC'), ...matter(fs.readFileSync(f, 'utf8')).data });
const posts = walk('content/posts').filter((f) => f.endsWith('.md') && !path.basename(f).startsWith('_')).map(read);
const series = new Map(walk('content/series').filter((f) => f.endsWith('.md')).map(read).map((s) => [s.slug, s]));

test('시리즈 글로 보이는 글은 모두 시리즈에 들어 있다', () => {
  const missing = posts.map((p) => [p, matchSeries(p, posts)]).filter(([, id]) => id).map(([p, id]) => `${p.slug}: series: ${id} 와 seriesOrder 를 적거나, 일부러 뺀 글이면 standalone: true 를 적어 주세요.`);
  assert.deepEqual(missing, []);
});

test('시리즈의 번호는 빠지거나 겹치지 않는다', () => {
  const orders = new Map();
  for (const p of posts.filter((p) => p.series)) {
    assert.ok(series.has(p.series.normalize('NFC')), `${p.slug}: content/series 에 없는 시리즈입니다. (${p.series})`);
    assert.ok(p.seriesOrder > 0, `${p.slug}: seriesOrder 가 없습니다.`);
    orders.set(p.series, [...(orders.get(p.series) ?? []), p.seriesOrder]);
  }
  for (const [id, list] of orders) {
    assert.equal(new Set(list).size, list.length, `${id}: 같은 번호가 두 번 있습니다. (${list.sort((a, b) => a - b)})`);
    // 공부 시리즈의 번호는 책의 장이나 아이템 번호라 건너뛸 수 있습니다. 이어 쓴 글 묶음만 1번부터 빠짐없는지 봅니다.
    if (series.get(id).kind === 'writing') assert.deepEqual(list.sort((a, b) => a - b), list.map((_, i) => i + 1), `${id}: 빠진 번호가 있습니다.`);
  }
});

const post = (title, extra = {}) => ({ slug: title, path: `content/posts/journal/${title}.md`, title, category: 'journal', ...extra });
const shelf = [post('[우테코 레벨1 회고] 하나', { series: 'woowa', seriesOrder: 1 }), post('[우테코 레벨2 회고] 둘', { series: 'woowa', seriesOrder: 2 })];
const places = [{ id: 'series-woowa', kind: 'series', label: '우테코', hint: '', category: 'journal', series: 'woowa', seriesOrder: 2 }];
const meta = (title, extra = '', category = 'journal') => ({ title, extra, category });

test('머리 표시가 같은 글만 다음 회차로 넣는다', () => {
  const next = settleSeries(meta('[우테코 전체 회고] 셋'), shelf, places, true);
  assert.deepEqual([next.place.series, next.order, next.joins], ['woowa', 3, true]);
  for (const m of [meta('우테코를 마치며'), meta('[네이버 부스트캠프] 회고'), meta('[우테코 전체 회고] 셋', '', 'article'), meta('[우테코 전체 회고] 셋', 'standalone: true')]) assert.equal(settleSeries(m, shelf, places, true), undefined);
  // 같은 머리 표시가 두 시리즈에 있으면 어느 쪽인지 알 수 없어 넣지 않습니다.
  assert.equal(settleSeries(meta('[우테코 전체 회고] 셋'), [...shelf, post('[우테코] 넷', { series: 'other', seriesOrder: 1 })], places, true), undefined);
  assert.equal(markLevel('[우테코 레벨3 회고] 부족함'), '레벨3');
  assert.equal(markLevel('[우테코 전체 회고] 실패'), '전체');
});

test('처음 올리는 글의 회차가 비었거나 겹칠 때만 다시 매긴다', () => {
  assert.equal(settleSeries(meta('셋', 'series: woowa\nseriesOrder: 2'), shelf, places, true).order, 3);
  assert.equal(settleSeries(meta('셋', 'series: woowa'), shelf, places, true).order, 3);
  assert.equal(settleSeries(meta('셋', 'series: woowa\nseriesOrder: 7'), shelf, places, true), undefined);
  assert.equal(settleSeries(meta('셋', 'series: woowa\nseriesOrder: 2'), shelf, places, false), undefined);
});

test('시리즈 줄만 바꾸고 나머지 머리말은 그대로 둔다', () => {
  assert.equal(withSeries('source: "a"\nstandalone: true', 'woowa', 3), 'source: "a"\nseries: woowa\nseriesOrder: 3');
  assert.equal(withSeries('source: "a"\nseries: woowa\nseriesOrder: 3', undefined, undefined, true), 'source: "a"\nstandalone: true');
  assert.equal(withSeries('series: woowa\nseriesOrder: 3'), '');
});
