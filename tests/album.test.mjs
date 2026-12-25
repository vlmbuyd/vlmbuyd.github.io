import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { parse } from 'yaml';
import { calendarPages, columns, flight, monthShape, orbit, project } from '../src/app/album/formation.ts';

const album = parse(fs.readFileSync('content/album.yaml', 'utf8'));
const map = JSON.parse(fs.readFileSync('public/album/map.json', 'utf8'));

test('사진첩에 적은 사진과 장소, 이어진 글이 모두 있습니다', () => {
  const ids = new Set(album.places.map((p) => p.id));
  const posts = new Set(fs.readdirSync('content/posts', { recursive: true }).map((f) => String(f).split('/').pop().replace(/\.mdx?$/, '').normalize('NFC')));
  for (const p of album.photos) {
    assert.ok(fs.existsSync(`public${p.src}`), `사진이 없습니다: ${p.src}`);
    assert.ok(p.alt, `사진 설명이 없습니다: ${p.src}`);
    if (p.place) assert.ok(ids.has(p.place), `장소가 없습니다: ${p.place}`);
    const post = p.link?.match(/^\/posts\/([^/]+)\/$/)?.[1];
    if (post) assert.ok(posts.has(post.normalize('NFC')), `이어진 글이 없습니다: ${p.link}`);
    const day = p.link?.match(/#(\d{4}-\d{2}-\d{2})$/)?.[1];
    if (day) assert.ok(fs.existsSync(`content/notebook/${day}.md`), `이어진 일기가 없습니다: ${p.link}`);
  }
});

test('다녀온 나라가 모두 지도에 있습니다', () => {
  const drawn = new Set(map.been.map((b) => b.name));
  for (const p of album.places) assert.ok(drawn.has(p.country), `${p.country} 가 지도에 없습니다. node scripts/album-map.mjs 를 돌려 주세요.`);
});

test('장소는 그 나라의 땅 위에 놓입니다', () => {
  for (const p of album.places) {
    const [x, y] = project(p.at, map.size);
    const country = map.been.find((b) => b.name === p.country);
    const near = country.rings.some((r) => {
      let [px, py] = r;
      const box = [px, py, px, py];
      for (let i = 2; i < r.length; i += 2) { px += r[i]; py += r[i + 1]; box[0] = Math.min(box[0], px); box[1] = Math.min(box[1], py); box[2] = Math.max(box[2], px); box[3] = Math.max(box[3], py); }
      return x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];
    });
    assert.ok(near, `${p.name} 의 위도와 경도가 ${p.country} 밖입니다`);
  }
});

test('궤도의 사진은 앞에서 가까운 차례로 고르게 섭니다', () => {
  assert.deepEqual(orbit(2, 2, 10), { away: 0, angle: 0 });
  assert.equal(orbit(9, 0, 10).away, -1); // 끝과 처음이 이어집니다
  assert.equal(orbit(1, 0, 2).away, 1); // 몇 장 없으면 이어지지 않습니다
  const spots = Array.from({ length: 10 }, (_, k) => orbit(k, 3.3, 10).angle).sort((a, b) => a - b);
  for (let i = 1; i < 10; i++) assert.ok(Math.abs(spots[i] - spots[i - 1] - (Math.PI * 2) / 10) < 1e-9);
});

test('벽은 기둥 높이를 고르게 쌓습니다', () => {
  const { rects, height } = columns([1, 0.5, 2, 1, 1], 400, 2, 10);
  assert.equal(rects[1].x, 205);
  assert.ok(height >= Math.max(...rects.map((r) => r.y + r.h)) - 0.01);
});

test('달력은 한 달에 한 장이고, 달을 모르는 사진은 그해 첫 장에 모읍니다', () => {
  const pages = calendarPages([{ date: '2023-04-17' }, { date: '2023' }, { date: '2023-04-01', cover: true }, {}, { date: '2022-05' }]);
  assert.deepEqual(pages.map((p) => p.key), ['2022-05', '2023', '2023-04']);
  assert.equal(pages[2].cover, 2);
  assert.deepEqual(monthShape(2023, 4), { first: 6, days: 30 });
});

test('지도를 날아가면 떠난 곳에서 시작해 갈 곳에 닿습니다', () => {
  const [a, b] = [{ x: 0, y: 0, k: 0.03 }, { x: 9000, y: 4000, k: 0.4 }];
  const f = flight(a, b, 1000);
  for (const [t, c] of [[0, a], [1, b]]) for (const k of ['x', 'y', 'k']) assert.ok(Math.abs(f.at(t)[k] - c[k]) < 1e-3 * Math.max(1, Math.abs(c[k])), `${t} ${k}`);
});
