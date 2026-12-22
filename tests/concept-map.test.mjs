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

test('그림 카드와 예시 코드 카드를 받고, 고칠 때도 그림 카드가 그대로 남는다', () => {
  const draft = {
    title: '예시와 그림',
    layout: 'flow',
    nodes: [
      { id: 'url', text: '**URL**\n리소스를 찾아가는 주소', color: '5' },
      { id: 'ex', text: '**예시 URL**\n```text\nhttps://example.com/products?color=blue\n```' },
      { id: 'fig', file: '/map-media/http/relative.webp', width: 420, height: 120 },
    ],
    edges: [
      { from: 'url', to: 'ex', plain: true },
      { from: 'url', to: 'fig', plain: true },
    ],
  };
  const r = d.parseMapReply(JSON.stringify(draft));
  assert.ok(r.map && !d.hasErrors(r.issues), d.formatIssues(r.issues));
  const fig = r.map.nodes.find((n) => n.id === 'fig');
  assert.equal(fig.type, 'file');
  assert.deepEqual([fig.width, fig.height], [420, 120]);
  const ex = r.map.nodes.find((n) => n.id === 'ex');
  assert.ok(ex.width >= d.cardSize('**예시 URL**').width && ex.height > 100, '코드 블록이 든 카드는 코드가 들어갈 만큼 커진다');

  const back = cm.readConceptMap(d.mapSource(r.map));
  assert.ok(back.ok);
  const again = d.parseMapReply(d.writeDraft(d.mapToDraft(back.map)), back.map);
  assert.ok(again.map && !d.hasErrors(again.issues), d.formatIssues(again.issues));
  assert.equal(again.map.nodes.find((n) => n.id === 'fig').file, '/map-media/http/relative.webp');
});

test('그림 카드는 블로그 안 그림이나 https 그림 주소만 받는다', () => {
  for (const file of ['javascript:alert(1).png', '//evil.example/x.png', '/map-media/x.html', 'http://example.com/x.png']) {
    const r = d.parseMapReply(JSON.stringify({ title: '그림', nodes: [{ id: 'a', text: '가' }, { id: 'b', file }], edges: [{ from: 'a', to: 'b' }] }));
    assert.ok(d.hasErrors(r.issues), file);
  }
});

test('mind 배치의 선은 늘 옆면에서 뻗고, 시리즈 지도는 카드를 더 많이 둘 수 있다', () => {
  const kids = Array.from({ length: 34 }, (_, i) => ({ id: `k${i}`, text: `키워드 ${i}` }));
  const draft = {
    title: '키워드 지도',
    layout: 'mind',
    nodes: [{ id: 'root', text: '**HTTP**', color: '5' }, ...kids],
    edges: kids.map((k) => ({ from: 'root', to: k.id, plain: true })),
  };
  assert.ok(d.hasErrors(d.parseMapReply(JSON.stringify(draft)).issues), '글 속 지도는 30장까지');
  const r = d.parseMapReply(JSON.stringify(draft), undefined, { series: true });
  assert.ok(r.map && !d.hasErrors(r.issues), d.formatIssues(r.issues));
  for (const e of r.map.edges) assert.ok(['left', 'right'].includes(e.fromSide) && ['left', 'right'].includes(e.toSide), e.id);
  // 같은 자리로 다시 배치해도 옛 선의 면을 이어 쓰지 않는다
  const again = d.parseMapReply(JSON.stringify(draft), r.map, { series: true });
  for (const e of again.map.edges) assert.ok(['left', 'right'].includes(e.fromSide), e.id);
});

test('steps 배치는 단계를 한 줄로, 딸린 카드를 같은 세로줄에 쌓아 선이 엇갈리지 않는다', () => {
  const draft = {
    title: '단계 지도',
    layout: 'steps',
    groups: [{ id: 'next', label: '다음 공부' }],
    nodes: [
      { id: 'a', text: '## 1. 주소', color: '5' },
      { id: 'b', text: '## 2. 연결', color: '5' },
      { id: 'a1', text: '**URL**\n리소스의 주소' },
      { id: 'a2', text: '**상대 URL**' },
      { id: 'b1', text: '**TCP**' },
      { id: 'n', text: '**TLS**', group: 'next' },
    ],
    edges: [
      { from: 'a', to: 'b', label: '호스트로' },
      ...[['a', 'a1'], ['a', 'a2'], ['b', 'b1'], ['b', 'n']].map(([from, to]) => ({ from, to, plain: true })),
    ],
  };
  const r = d.parseMapReply(JSON.stringify(draft));
  assert.deepEqual(r.issues.filter((i) => i.code !== 'group-one' && i.code !== 'colors'), []);
  const at = (id) => r.map.nodes.find((n) => n.id === id);
  const mid = (id) => at(id).x + at(id).width / 2;
  assert.equal(at('a').y, at('b').y);
  assert.equal(mid('a'), mid('a2'));
  assert.equal(mid('b'), mid('n'));
  assert.ok(at('a2').y > at('a1').y + at('a1').height);
  assert.ok(at('next').y > at('a2').y + at('a2').height, '띠는 가장 긴 세로줄보다 아래에 온다');
  assert.ok(at('next').x < at('a').x, '띠는 모든 단계를 가로지른다');
  for (const e of r.map.edges) assert.deepEqual([e.fromSide, e.toSide], e.label ? ['right', 'left'] : ['bottom', 'top'], e.id);

  // 저장한 지도에 카드를 더하고 다시 steps 로 배치하면 같은 세로줄 끝에 붙는다
  const more = d.mapToDraft(r.map);
  more.layout = 'steps';
  more.nodes.push({ id: 'b2', text: '**연결 재사용**' });
  more.edges.push({ from: 'b', to: 'b2', plain: true });
  const again = d.parseMapReply(d.writeDraft(more), r.map).map;
  const two = (id) => again.nodes.find((n) => n.id === id);
  assert.ok(two('b2').y > two('b1').y && two('n').y > two('b2').y);
});

test('시리즈 지도 파일은 모두 그릴 수 있다', () => {
  for (const f of fs.readdirSync('content/maps').filter((n) => n.endsWith('.canvas'))) {
    const r = cm.readConceptMap(fs.readFileSync(`content/maps/${f}`, 'utf8'));
    assert.ok(r.ok, f);
  }
});
