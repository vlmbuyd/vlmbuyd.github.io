// 지도 카드에 딸린 개념 설명. 실행: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import GithubSlugger from 'github-slugger';

const { parseConcepts } = await import('../src/lib/concepts.ts');
const DIR = 'content/maps/concepts';
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.md'));

/** 글 주소마다 소제목의 id 모음 */
const headings = new Map(
  fs
    .readdirSync('content/posts', { recursive: true })
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const slugger = new GithubSlugger();
      const text = fs.readFileSync(path.join('content/posts', f), 'utf8').replace(/^(`{3,})[\s\S]*?^\1/gm, '');
      const ids = [...text.matchAll(/^#{1,6} (.+)$/gm)].map((m) => slugger.slug(m[1].replace(/[`*]/g, '').trim()));
      return [path.basename(f, '.md').normalize('NFC'), new Set(ids)];
    }),
);

test('설명과 노트 링크를 나눠 읽고, 형식이 틀리면 알려 준다', () => {
  const [tcp] = parseConcepts('<!-- 안내 -->\n\n## TCP {tcp}\n\n차례대로 전달한다.\n\n[연결](/posts/a/#연결)\n');
  assert.deepEqual(tcp, { id: 'tcp', title: 'TCP', body: '차례대로 전달한다.', note: { label: '연결', href: '/posts/a/#연결' } });
  assert.throws(() => parseConcepts('## TCP\n\n설명'), /카드-id/);
  assert.throws(() => parseConcepts('## A {a}\n\n1\n\n## B {a}\n\n2'), /두 번/);
});

for (const file of files) {
  test(`${file} 의 노트 링크는 실제로 있는 글과 소제목을 가리킨다`, () => {
    for (const { id, body, note } of parseConcepts(fs.readFileSync(path.join(DIR, file), 'utf8'))) {
      assert.ok(body, `${id}: 설명이 비었습니다`);
      assert.ok(note, `${id}: 노트 링크가 없습니다`);
      const [, slug, hash] = /^\/posts\/([^/#]+)\/#(.+)$/.exec(note.href) ?? [];
      assert.ok(headings.get(slug)?.has(hash), `${id}: ${note.href}`);
    }
  });

  test(`${file} 을 쓰는 지도는 모든 카드에 설명이 있다`, () => {
    const ids = new Set(parseConcepts(fs.readFileSync(path.join(DIR, file), 'utf8')).map((c) => c.id));
    const used = new Set();
    for (const map of matter(fs.readFileSync(`content/series/${file}`, 'utf8')).data.maps) {
      for (const n of JSON.parse(fs.readFileSync(`content/maps/${map.id}.canvas`, 'utf8')).nodes) {
        if (n.type === 'group') continue;
        assert.ok(ids.has(n.id), `${map.id}: ${n.id} 카드의 설명이 없습니다`);
        used.add(n.id);
      }
    }
    assert.deepEqual([...ids].filter((id) => !used.has(id)), [], '어느 지도에도 없는 설명');
  });
}

test('노트 번호가 붙은 지도 주소는 그 노트에서 공부한 구역을 연다', async () => {
  const { studiedCards, studiedPlace } = await import('../src/app/maps/studied.ts');
  const { readRoad } = await import('../src/app/maps/road.ts');
  const concepts = Object.fromEntries(parseConcepts(fs.readFileSync(path.join(DIR, 'network.md'), 'utf8')).map((c) => [c.id, c]));
  const read = (id) => JSON.parse(fs.readFileSync(`content/maps/${id}.canvas`, 'utf8'));
  const [walk, words] = [read('http'), read('http-keywords')];
  const at = (search) => studiedPlace(walk, readRoad(walk), studiedCards(concepts, search))?.region;
  assert.equal(at('?note=http-05'), 'message');
  assert.equal(at('?note=http-03,http-04'), 'url');
  for (const none of ['', '?note=', '?note=http-0', '?note=http-99']) assert.equal(at(none), undefined, none);

  const cards = studiedCards(concepts, '?note=http-05');
  assert.ok(cards.has('method') && cards.has('status') && !cards.has('url'));
  assert.equal(readRoad(words), undefined);
  const { box } = studiedPlace(words, undefined, cards);
  const inBox = (id) => { const n = words.nodes.find((n) => n.id === id); return n.x >= box.x && n.x + n.width <= box.x + box.width && n.y >= box.y && n.y + n.height <= box.y + box.height; };
  assert.ok([...cards].every(inBox) && !inBox('dns'));
});
