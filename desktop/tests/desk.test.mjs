import test from 'node:test';
import assert from 'node:assert/strict';
import { addTab, closeOthers, closePane, closeTab, fits, focusPane, load, nthTab, paneNow, pickTab, place, reopen, resize, show, stack, start, stepTab, tabNow, travel } from '../../src/app/studio/write/desktop/desk.ts';

const page = (draft, path) => ({ kind: 'page', draft, ...(path ? { path } : {}) });
/** 탭은 띄어쓰기로, 나란히 놓인 칸은 | 로. 지금 탭에는 *, 커서가 있는 칸에는 ' */
const draw = (d) => d.tabs.map((t) => (t.id === d.on ? '*' : '') + t.panes.map((p) => (p.view.draft ?? p.view.path ?? p.view.to ?? '빈') + (p.id === t.on ? "'" : '')).join('|')).join(' ');
const paneOf = (d, name) => d.tabs.flatMap((t) => t.panes).find((p) => p.view.draft === name).id;
const tabOf = (d, name) => d.tabs.find((t) => t.panes.some((p) => p.view.draft === name)).id;
const three = () => addTab(addTab(start(page('a')), page('b')), page('c'));

test('고를 때마다 새 탭으로 옆에 쌓이고, 이미 열린 것은 그 탭으로 간다', () => {
  let d = stack(start(), page('a'));
  assert.equal(draw(d), "*a'", '빈 탭에서는 그 자리에 엽니다.');
  d = stack(stack(d, page('b')), page('c'));
  assert.equal(draw(d), "a' b' *c'");
  d = stack(d, page('a'));
  assert.equal(draw(d), "*a' b' c'");
  // 앞쪽 탭을 보다가 열어도 맨 오른쪽에 쌓입니다.
  assert.equal(draw(stack(d, page('e'))), "a' b' c' *e'");
  // 블로그 화면은 하나뿐이라 그 탭의 주소만 바뀝니다.
  d = stack(stack(d, { kind: 'site', to: '/' }), page('a'));
  assert.equal(draw(stack(d, { kind: 'site', to: '/shelf/' })), "a' b' c' */shelf/'");
  // 글쓰기 화면도 있으면 그리로 갑니다.
  d = pickTab(addTab(d), d.tabs[0].id);
  assert.equal(draw(stack(d, { kind: 'home' })), "a' b' c' /' *빈'");
  assert.equal(draw(stack(d, page('e'))), "a' b' c' /' 빈' *e'");
  // 글을 받는 동안 다른 탭으로 옮겨 가도, 누른 빈 칸에 엽니다.
  assert.equal(draw(stack(d, page('e'), d.tabs.at(-1).panes[0].id)), "a' b' c' /' *e'");
});

test('칸을 짚어 열면 그 칸이 바뀐다', () => {
  let d = show(start(), page('a'));
  assert.equal(draw(d), "*a'");
  d = pickTab(addTab(d, page('b')), d.on);
  assert.equal(draw(d), "*a' b'");
  // 부탁한 칸이 그 사이 닫혔으면 지금 칸에 엽니다.
  assert.equal(draw(show(d, page('z'), 'gone')), "*z' b'");
});

test('끌어다 양옆에 놓으면 나란히, 가운데에 놓으면 그 칸에서 열린다', () => {
  const d = start(page('a'));
  const at = (side) => ({ pane: paneOf(d, 'a'), side });
  assert.equal(draw(place(d, { view: page('b') }, at('right'))), "*a|b'");
  assert.equal(draw(place(d, { view: page('b') }, at('left'))), "*b'|a");
  assert.equal(draw(place(d, { view: page('b') }, at('here'))), "*b'");
});

test('탭을 끌어다 나란히 놓으면 그 탭은 합쳐지고, 지금 탭은 자기 옆에 놓이지 않는다', () => {
  const d = nthTab(three(), 1);
  const right = { pane: paneOf(d, 'a'), side: 'right' };
  assert.equal(draw(place(d, { tab: tabOf(d, 'c') }, right)), "*a|c' b'");
  assert.equal(fits(d, { tab: d.on }, right), false);
  assert.equal(place(d, { tab: d.on }, right), d);
  assert.equal(fits(d, { tab: tabOf(d, 'c') }, { ...right, side: 'here' }), false);
});

test('칸은 넷까지 놓는다', () => {
  let d = start(page('a'));
  for (const x of ['b', 'c', 'd']) d = place(d, { view: page(x) }, { pane: paneNow(d).id, side: 'right' });
  assert.equal(draw(d), "*a|b|c|d'");
  assert.equal(fits(d, { view: page('e') }, { pane: paneOf(d, 'a'), side: 'left' }), false);
  // 넷이 차 있어도 그 안에서 자리는 바꿀 수 있습니다.
  assert.equal(draw(place(d, { pane: paneOf(d, 'd') }, { pane: paneOf(d, 'a'), side: 'left' })), "*d'|a|b|c");
  assert.equal(fits(d, { pane: paneOf(d, 'd') }, { pane: paneOf(d, 'c'), side: 'right' }), false);
});

test('나란히 놓인 칸을 탭 줄로 끌면 새 탭이 된다', () => {
  let d = three();
  d = place(d, { view: page('x') }, { pane: paneOf(d, 'c'), side: 'right' });
  assert.equal(draw(d), "a' b' *c|x'");
  assert.equal(draw(place(d, { pane: paneOf(d, 'x') }, { strip: 0 })), "*x' a' b' c'");
  assert.equal(fits(d, { pane: paneOf(d, 'a') }, { strip: 0 }), false);
});

test('탭의 자리를 바꾸고 앞뒤로 옮겨 다닌다', () => {
  const d = three();
  assert.equal(draw(place(d, { tab: tabOf(d, 'a') }, { strip: 3 })), "b' *c' a'");
  assert.equal(draw(place(d, { tab: tabOf(d, 'c') }, { strip: 0 })), "*c' a' b'");
  assert.equal(draw(stepTab(d, 1)), "*a' b' c'");
  assert.equal(draw(stepTab(stepTab(d, 1), -1)), "a' b' *c'");
  assert.equal(draw(nthTab(d, 2)), "a' *b' c'");
  assert.equal(draw(nthTab(nthTab(d, 1), 9)), "a' b' *c'");
  assert.equal(nthTab(d, 7), d);
});

test('칸을 닫으면 옆 칸으로, 탭을 닫으면 옆 탭으로 가고, 닫은 것은 되살린다', () => {
  let d = three();
  d = place(d, { view: page('x') }, { pane: paneOf(d, 'c'), side: 'right' });
  d = closePane(d, paneOf(d, 'x'));
  assert.equal(draw(d), "a' b' *c'");
  assert.equal(draw(reopen(d)), "a' b' c' *x'");
  d = closeTab(nthTab(d, 1), nthTab(d, 1).on);
  assert.equal(draw(d), "*b' c'");
  assert.equal(draw(reopen(d)), "*a' b' c'");
  // 그 사이 다른 곳에서 연 페이지는 두 번 열지 않습니다.
  assert.equal(draw(reopen(show(d, page('a')))), "a' c' *x'");
  // 다른 탭을 한꺼번에 닫아도 왼쪽부터 하나씩 되살립니다.
  const only = closeOthers(nthTab(three(), 2));
  assert.equal(draw(only), "*b'");
  assert.equal(draw(reopen(reopen(only))), "a' b' *c'");
  // 마지막 탭을 닫으면 빈 탭이 남습니다.
  const one = start(page('a'));
  assert.equal(draw(closeTab(one, one.on)), "*빈'");
  assert.equal(draw(reopen(closeTab(one, one.on))), "*a'");
});

test('경계를 끌면 양옆 두 칸의 폭만 바뀌고, 칸을 더하면 다시 고르게 나눈다', () => {
  let d = start(page('a'));
  for (const x of ['b', 'c']) d = place(d, { view: page(x) }, { pane: paneNow(d).id, side: 'right' });
  d = resize(d, paneOf(d, 'a'), 0.25);
  assert.deepEqual(tabNow(d).panes.map((p) => p.size), [0.5, 1.5, 1]);
  assert.equal(tabNow(resize(d, paneOf(d, 'a'), 0)).panes[0].size, 0.3);
  assert.equal(resize(d, paneOf(d, 'c'), 0.5), d);
  assert.deepEqual(tabNow(closePane(d, paneOf(d, 'b'))).panes.map((p) => p.size), [1, 1]);
});

test('칸에서 앞서 본 글로 돌아가고 다시 앞으로 간다', () => {
  let d = start(page('a'));
  assert.equal(travel(d, -1), d);
  for (const x of ['b', 'c']) d = show(d, page(x));
  assert.equal(draw((d = travel(d, -1))), "*b'");
  assert.equal(draw((d = travel(d, -1))), "*a'");
  assert.equal(draw((d = travel(d, 1))), "*b'");
  // 새 글을 열면 앞으로 갈 길은 사라집니다.
  d = show(d, page('e'));
  assert.equal(travel(d, 1), d);
  // 그 사이 다른 칸에 열린 글은 건너뜁니다.
  d = addTab(d, page('b'));
  d = pickTab(d, d.tabs[0].id);
  assert.equal(draw(travel(d, -1)), "*a' b'");
  assert.equal(load(JSON.stringify(d)).tabs[0].panes[0].past, undefined);
});

test('저장해 둔 탭을 다시 열고, 어긋난 것은 버린다', () => {
  let d = three();
  d = place(d, { view: { kind: 'site', to: '/diary/' } }, { pane: paneOf(d, 'c'), side: 'right' });
  d = focusPane(d, paneOf(d, 'c'));
  assert.equal(draw(load(JSON.stringify(d))), "a' b' *c'|/diary/");
  assert.equal(load(null), null);
  assert.equal(load('{'), null);
  assert.equal(load('{"tabs":[]}'), null);
  // 같은 글이 두 번 적혀 있으면 하나만 엽니다.
  const twice = JSON.parse(JSON.stringify(d));
  twice.tabs[1].panes[0].view = page('a');
  twice.tabs[2].panes[1].view = { kind: 'site', to: 'https://example.com' };
  twice.on = 'gone';
  assert.equal(draw(load(JSON.stringify(twice))), "*a' c'");
});
