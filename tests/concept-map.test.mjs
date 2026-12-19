// 컨셉 맵 초안의 검사와 배치. 실행: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const d = await import('../src/lib/conceptMapDraft.ts');
const cm = await import('../src/lib/conceptMap.ts');

const flow = {
  title: '렌더와 커밋',
  layout: 'flow',
  groups: [{ id: 'react', label: 'React 가 하는 일' }],
  nodes: [
    { id: 'state', text: '**상태 바뀜**', color: '5' },
    { id: 'render', text: '**렌더**\n새 화면을 계산만 한다', group: 'react' },
    { id: 'diff', text: '**비교**\n이전 결과와 견준다', group: 'react' },
    { id: 'commit', text: '**커밋**\n바뀐 곳만 DOM 에 반영', group: 'react', color: '4' },
    { id: 'paint', text: '브라우저가 그린다' },
    { id: 'effect', text: '이펙트 실행' },
  ],
  edges: [
    { from: 'state', to: 'render', label: '다시 부른다' },
    { from: 'render', to: 'diff' },
    { from: 'diff', to: 'commit' },
    { from: 'commit', to: 'paint' },
    { from: 'commit', to: 'effect' },
    { from: 'effect', to: 'state', label: '또 바꾸면' },
  ],
};

test('흐름 배치는 겹침 없이 그룹 상자가 그룹 카드만 감싼다', () => {
  for (const direction of ['right', 'down']) {
    const r = d.parseMapReply(JSON.stringify({ ...flow, direction }));
    assert.deepEqual(r.issues, [], direction);
    assert.ok(cm.readConceptMap(d.mapSource(r.map)).ok);
  }
});

test('마인드맵 배치는 첫 카드를 가운데에 두고 겹치지 않는다', () => {
  const nodes = ['가운데', '하나', '둘', '셋', '넷', '다섯', '여섯'].map((t, i) => ({ id: `n${i}`, text: t }));
  const edges = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [3, 6]].map(([a, b]) => ({ from: `n${a}`, to: `n${b}` }));
  const r = d.parseMapReply(JSON.stringify({ title: '마인드맵', layout: 'mind', nodes, edges }));
  assert.deepEqual(r.issues, []);
  const root = r.map.nodes.find((n) => n.id === 'n0');
  assert.equal(Math.round(root.x + root.width / 2), 0);
  assert.ok(r.map.nodes.some((n) => n.x > 0) && r.map.nodes.some((n) => n.x < 0), '가지가 좌우로 나뉜다');
});

test('고치기는 그대로 둔 카드의 자리와 크기를 지키고 새 카드만 빈자리에 놓는다', () => {
  const first = d.parseMapReply(JSON.stringify(flow)).map;
  const draft = d.mapToDraft(first);
  draft.nodes.push({ id: 'log', text: '로그 남기기' });
  draft.edges.push({ from: 'paint', to: 'log' });
  const again = d.parseMapReply(d.writeDraft(draft), first);
  assert.deepEqual(again.issues, []);
  for (const n of first.nodes) {
    const m = again.map.nodes.find((x) => x.id === n.id);
    assert.deepEqual([m.x, m.y, m.width, m.height], [n.x, n.y, n.width, n.height], n.id);
  }
  assert.ok(again.map.nodes.some((n) => n.id === 'log'));
});

test('좌표 없는 초안을 ```canvas 블록에 그대로 넣어도 블로그가 그린다', () => {
  const html = cm.conceptMapHtml(JSON.stringify(flow));
  assert.match(html, /<figure class="concept-map"/);
  assert.match(html, /figcaption>렌더와 커밋</);
});

test('금지 문자, 대문자 Knot, 없는 카드로 가는 연결을 잡는다', () => {
  const r = d.parseMapReply(JSON.stringify({ title: '렌더—커밋', nodes: [{ id: 'a', text: 'Knot 팀' }, { id: 'b', text: '나' }], edges: [{ from: 'a', to: 'c' }] }));
  const codes = r.issues.filter((i) => i.level === 'error').map((i) => i.code);
  assert.ok(codes.includes('banned-char') && codes.includes('knot-case') && codes.includes('edge-ref'), codes.join());
  assert.equal(r.map, undefined);
});

test('스킬의 guide.md 는 코드의 지침과 같다', () => {
  const copy = fs.readFileSync('skills/concept-map/guide.md', 'utf8');
  assert.ok(copy.endsWith(d.MAP_GUIDE), 'node skills/concept-map/scripts/map.mjs guide --write 로 다시 만들어 주세요');
});
