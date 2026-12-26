import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { parse } from 'yaml';
import { LANDS } from '../src/app/album/lands.ts';
import { calendarPages, contact, facing, flight, grouped, monthShape, onBall, project, rolled, scatter, spread, wrap } from '../src/app/album/formation.ts';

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

test('지도에 놓는 나라 그림이 모두 있습니다', () => {
  const drawn = new Set(map.been.map((b) => b.name));
  for (const [name, file] of Object.entries(LANDS)) {
    assert.ok(fs.existsSync(`public/album/land-${file}.webp`), `${name} 의 그림이 없습니다. scripts/album-lands.mjs 를 돌려 주세요.`);
    assert.ok(drawn.has(name), `${name} 은 지도에 없는 이름입니다.`);
  }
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

const over = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.5 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.5;
const luck = (i, k) => (Math.sin(i * 91.7 + k * 12.3) + 1) / 2;
const shapes = (n) => Array.from({ length: n }, (_, i) => [1.5, 0.75, 1, 1.78, 0.56][i % 5]);

test('흘러가는 사진은 왼쪽이 옛날이고, 화면 위아래를 벗어나지 않습니다', () => {
  for (const room of [{ w: 390, h: 480 }, { w: 1440, h: 640 }]) {
    const { spots, length } = scatter(shapes(60).map((ratio, i) => ({ ratio, layer: i % 3, gap: i % 9 === 0, luck: [luck(i, 0), luck(i, 1), luck(i, 2)] })), room);
    for (const [i, p] of spots.entries()) {
      if (i) assert.ok(p.x > spots[i - 1].x, `${i} 번째 사진이 앞 사진보다 왼쪽에 있습니다`);
      assert.ok(Math.abs(p.y) + p.h / 2 <= room.h / 2 + 1, `${i} 번째 사진이 위아래로 넘칩니다`);
      // 같은 층은 빠르기가 같아 언제까지나 떨어져 있습니다.
      const before = spots.slice(0, i).findLast((o) => o.layer === p.layer);
      if (before) assert.ok(p.x - p.w / 2 > before.x + before.w / 2, `${i} 번째 사진이 같은 층의 앞 사진과 겹칩니다`);
    }
    assert.equal(length, spots.at(-1).x);
  }
  assert.equal(wrap(90, 100), -10); // 끝과 처음이 이어집니다
});

test('펼친 묶음은 몇 장이든 겹치지 않고 판 안에 놓입니다', () => {
  for (const width of [358, 740, 1344]) for (const n of [1, 2, 3, 4, 5, 7, 10, 18, 40, 300]) {
    const { rects, height } = spread(shapes(n), width, 600, 0, () => 40);
    assert.equal(rects.filter(Boolean).length, n);
    for (const [i, r] of rects.entries()) {
      assert.ok(r.x >= -0.5 && r.x + r.w <= width + 1, `${width} 폭 ${n} 장에서 ${i} 번째가 옆으로 넘칩니다`);
      assert.ok(r.y + r.h <= height + 0.5);
      for (const o of rects.slice(i + 1, i + 12)) assert.ok(!over(r, o), `${width} 폭 ${n} 장에서 ${i} 번째가 겹칩니다`);
    }
  }
});

test('모두 보기는 사진이 늘어도 겹치지 않고, 묶음의 이름 자리를 비워 둡니다', () => {
  for (const shape of [{ w: 1350, goal: 250, index: 208 }, { w: 1350, goal: 92, index: 208 }, { w: 350, goal: 150, head: 58 }, { w: 350, goal: 62, head: 58 }]) for (const n of [4, 12, 37, 300, 900]) {
    const groups = [0, 1, 2, 3].map((g) => Array.from({ length: n }, (_, i) => i).filter((i) => i % 4 === g));
    const { cells, bands, height } = contact(groups, shapes(n), shape);
    assert.equal(cells.size, n);
    assert.equal(bands.length, 4);
    assert.equal(height, bands[3].y + bands[3].h);
    for (const [g, list] of groups.entries()) {
      if (g) assert.ok(bands[g].y >= bands[g - 1].y + bands[g - 1].h + 60, '묶음 사이가 비어 있습니다');
      for (const i of list) {
        const r = cells.get(i);
        assert.ok(r.x >= (shape.index ?? 0) - 0.5 && r.x + r.w <= shape.w + 1);
        assert.ok(r.y >= bands[g].y + (shape.head ?? 0) - 0.5 && r.y + r.h <= bands[g].y + bands[g].h + 0.5);
      }
    }
    const list = [...cells.values()];
    for (const [i, r] of list.entries()) for (const o of list.slice(i + 1, i + 40)) assert.ok(!over(r, o));
  }
});

test('지도는 평평한 자리에서 시작해 지구본의 자리로 말립니다', () => {
  for (const p of album.places) {
    const [lat, lon] = p.at.map((v) => (v * Math.PI) / 180);
    const spin = [2.1, 0.5];
    const [x, y, z] = onBall(p.at, spin);
    const end = rolled(lon - spin[0], lat, spin[1], 40, 300, 1);
    for (const [k, v] of [x * 300, -y * 300, (z - 1) * 300].entries()) assert.ok(Math.abs(end[k] - v) < 1e-6, p.name);
    const flat = rolled(lon - spin[0], lat, spin[1], 40, 300, 0);
    assert.ok(Math.abs(flat[1] - 40) < 0.5 && Math.abs(flat[2]) < 0.5, p.name);
  }
});

const photos = album.photos.map((p) => ({ ...p, date: p.date && String(p.date) }));
test('사진은 시기, 나라, 지역으로 빠짐없이 나뉘고 대표 사진이 맨 앞에 섭니다', () => {
  for (const by of ['time', 'country', 'place']) {
    const groups = grouped(photos, album.places, by);
    assert.deepEqual(groups.flatMap((g) => g.photos).sort((a, b) => a - b), album.photos.map((_, i) => i));
    for (const g of groups) if (g.photos.some((i) => album.photos[i].cover)) assert.ok(album.photos[g.photos[0]].cover, g.name);
  }
});

test('지구본에서 보고 있는 곳은 한가운데 앞쪽에 섭니다', () => {
  for (const p of album.places) {
    const [x, y] = project(p.at, 1);
    const [x1, y1, z1] = onBall(p.at, facing(x, y));
    assert.ok(Math.abs(x1) < 1e-6 && Math.abs(y1) < 1e-6 && z1 > 0.999, p.name);
  }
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
