// 노션과 같은 키 동작: 토글 제목, Tab 들여쓰기, Enter, Backspace, 종류 바꾸기.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSchema } from '@tiptap/core';
import { EditorState, NodeSelection, TextSelection } from '@tiptap/pm/state';
import { blogExtensions } from '../src/app/studio/write/editor/extensions.ts';
import { currentUnit, removeUnit } from '../src/app/studio/write/editor/blocks.ts';
import { backspaceKey, chooseBlock, deleteKey, enterKey, enterUnit, leaveTitle, shiftCode, shiftSelection, stepUnit, turnHere, turnSelection, turnTo } from '../src/app/studio/write/editor/nest.ts';
import { isOpen, openToggle, openToggles, switchAll, switchCurrent, Toggles } from '../src/app/studio/write/editor/toggles.ts';
import { docToMarkdown, markdownToDoc, restoreEditorDoc } from '../src/app/studio/write/lib/markdown.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';

globalThis.Element ??= class {};
const schema = getSchema(blogExtensions());
const [togglePlugin] = Toggles.config.addProseMirrorPlugins.call({});

/* 짧은 표기로 문서를 만들고 읽습니다. 들여 쓴 줄은 하위 블록이고 | 는 커서, 둘이면 선택입니다.
   p 문단, h2 제목, t 토글, q 인용, c 콜아웃, - 글머리, 1. 번호, [ ] 할 일, ``` 코드 */
const text = (s) => (s ? [schema.text(s)] : []);
function parse(lines, level = 0) {
  const n = schema.nodes;
  const out = [];
  const kids = (list, first) => { const p = n.paragraph.create(null, text(first)); return [p, ...list]; };
  while (lines.length) {
    const depth = lines[0].search(/\S/) / 2;
    if (depth < level) break;
    const line = lines.shift().trim();
    const inner = lines.length && lines[0].search(/\S/) / 2 > level ? parse(lines, level + 1) : [];
    const [, tag, own = ''] = /^(p|h2|t|q|c|-|1\.|\[ \]|```)(?: (.*))?$/.exec(line);
    const item = (type, checked = null) => {
      const node = n.listItem.create({ checked }, kids(inner, own));
      if (out.at(-1)?.type === type) out[out.length - 1] = out.at(-1).copy(out.at(-1).content.addToEnd(node));
      else out.push(type.create(null, node));
    };
    if (tag === 'p') out.push(n.paragraph.create(null, text(own)), ...(inner.length ? [n.indent.create(null, inner)] : []));
    if (tag === 'h2') out.push(n.heading.create({ level: 2 }, text(own)), ...inner);
    if (tag === 't') out.push(n.accordion.create(null, [n.accordionTitle.create(null, text(own)), ...(inner.length ? inner : [n.paragraph.create()])]));
    if (tag === 'q') out.push(n.blockquote.create(null, kids(inner, own)));
    if (tag === 'c') out.push(n.questionCallout.create(null, kids(inner, own)));
    if (tag === '```') out.push(n.codeBlock.create(null, text(own.replaceAll('/', '\n'))));
    if (tag === '-') item(n.bulletList);
    if (tag === '[ ]') item(n.bulletList, false);
    if (tag === '1.') item(n.orderedList);
  }
  return out;
}
function show(doc, sel) {
  const at = (node, pos) => {
    if (!node.isTextblock) return '';
    let s = node.textBetween(0, node.content.size, '', () => '⏎').replaceAll('\n', '/');
    if (sel instanceof TextSelection) for (const p of new Set([sel.to, sel.from])) if (p > pos && p <= pos + 1 + node.content.size) s = s.slice(0, p - pos - 1) + '|' + s.slice(p - pos - 1);
    return s;
  };
  const out = [];
  const put = (level, tag, s) => out.push('  '.repeat(level) + (s ? `${tag} ${s}` : tag));
  const walk = (node, pos, level, from = 0) => node.forEach((child, offset, index) => {
    if (index < from) return;
    const p = pos + offset;
    const name = child.type.name;
    const first = () => at(child.firstChild, p + 1);
    if (name === 'paragraph') put(level, 'p', at(child, p));
    else if (name === 'heading') put(level, 'h' + child.attrs.level, at(child, p));
    else if (name === 'codeBlock') put(level, '```', at(child, p));
    else if (name === 'indent') walk(child, p + 1, level + 1);
    else if (name === 'accordion') {
      put(level, 't', first());
      if (!(child.childCount === 2 && !child.child(1).childCount && !at(child.child(1), p + 1 + child.firstChild.nodeSize))) walk(child, p + 1, level + 1, 1);
    } else if (name === 'blockquote' || name === 'questionCallout') {
      const line = child.firstChild.type.name === 'paragraph';
      put(level, name === 'blockquote' ? 'q' : 'c', line ? first() : '');
      walk(child, p + 1, level + 1, line ? 1 : 0);
    } else if (/List$/.test(name)) child.forEach((item, o) => {
      put(level, item.attrs.checked != null ? '[ ]' : name === 'orderedList' ? '1.' : '-', at(item.firstChild, p + 2 + o));
      walk(item, p + 2 + o, level + 1, 1);
    });
    else put(level, name, '');
  });
  walk(doc, 0, 0);
  return out.join('\n');
}
/** 바깥 들여쓰기를 걷어 냅니다. */
const trim = (s) => {
  const lines = s.split('\n').filter((l) => l.trim());
  // 첫 줄이 따옴표에 붙어 있으면 나머지는 'key(`' 만큼 들여 쓴 줄입니다.
  const pad = /^\S/.test(s) ? 7 : Math.min(...lines.map((l) => l.search(/\S/)));
  return lines.map((l) => (/^ {4}/.test(l) ? l.slice(pad) : l).trimEnd());
};
function stateOf(source, closed = false) {
  const doc = schema.nodes.doc.create(null, parse(trim(source)));
  const marks = [];
  doc.descendants((node, pos) => { if (node.isText) for (let i = -1; (i = node.text.indexOf('|', i + 1)) >= 0;) marks.push(pos + i); });
  let state = EditorState.create({ doc, plugins: [togglePlugin] });
  const tr = state.tr;
  for (const pos of marks.toReversed()) tr.delete(pos, pos + 1);
  if (marks.length) tr.setSelection(TextSelection.create(tr.doc, marks[0], (marks[1] ?? marks[0] + 1) - 1));
  if (!closed) tr.doc.descendants((n, pos) => { if (n.type.name === 'accordion') openToggle(tr, pos); });
  state = state.apply(tr);
  return state;
}
const apply = (state, tr) => {
  const next = state.apply(tr);
  next.doc.check();
  return next;
};
/** before 에서 keys 를 누르면 after 가 되는지 */
function key(before, make, after, { closed } = {}) {
  let state = stateOf(before, closed);
  for (const m of [make].flat()) {
    const tr = m(state);
    if (!tr) {
      assert.equal(after, null, '아무 일도 없었습니다: ' + show(state.doc, state.selection));
      return state;
    }
    state = apply(state, tr);
  }
  assert.notEqual(after, null, show(state.doc, state.selection));
  assert.equal(show(state.doc, state.selection), trim(after).join('\n'));
  return state;
}
const tab = (s) => shiftSelection(s, 1);
const untab = (s) => shiftSelection(s, -1);
const type = (id) => (s) => turnHere(s.tr, id);

test('Tab 은 앞 블록의 하위로 넣는다', () => {
  key(`p 가
       p |나`, tab, `
       p 가
         p |나`);
  key(`p 가
         p 나
       p 다|`, tab, `
       p 가
         p 나
         p 다|`);
  key(`t 제목
       p 나|`, tab, `
       t 제목
         p 나|`);
  key(`t 제목
         p 가
       h2 나|`, tab, `
       t 제목
         p 가
         h2 나|`);
  key(`c 콜아웃
       p 나|`, tab, `
       c 콜아웃
         p 나|`);
  key(`q 인용
       - 나|`, tab, `
       q 인용
         - 나|`);
  key(`- 가
       - 나|
       - 다`, tab, `
       - 가
         - 나|
       - 다`);
  key(`- 가
         1. 나
       - 다|`, tab, `
       - 가
         1. 나
         - 다|`);
  key(`- 가
       p 나|`, tab, `
       - 가
         p 나|`);
  key(`- 가
         - 나
       p 다|`, tab, `
       - 가
         - 나
         p 다|`);
  // 문단 바로 아래 목록의 첫 항목도 들어가고, 뒤 항목은 제자리에 남습니다.
  key(`p 가
       - 나|
       - 다`, tab, `
       p 가
         - 나|
       - 다`);
  // 목록에 다른 종류의 목록을 넣으면 그 항목의 하위가 됩니다.
  key(`- 가
       1. 나|`, tab, `
       - 가
         1. 나|`);
  // 하위를 데리고 들어갑니다.
  key(`p 가
       p 나|
         p 다`, tab, `
       p 가
         p 나|
           p 다`);
  // 앞이 들여 쓴 문단이면 한 번 더 누를 때마다 한 단계씩 깊어집니다.
  key(`p 가
         p 나
       p 다|`, [tab, tab], `
       p 가
         p 나
           p 다|`);
});

test('Tab 을 눌러도 옮길 곳이 없으면 그대로 있다', () => {
  for (const s of ['p 가|', 'h2 가\np 나|', '``` 가\np 나|', '- 가|', 't 제목\n  p 나|', 'c 가\n  p 나|', 'h2 가\n- 나|']) key(s, tab, null);
});

test('Shift Tab 은 한 단계 바깥으로 내고 뒤따르던 블록은 보이던 순서를 지킨다', () => {
  key(`p 가
         p 나|`, untab, `
       p 가
       p 나|`);
  key(`p 가
         p 나|
         p 다`, untab, `
       p 가
       p 나|
         p 다`);
  key(`p 가
         p 나
         p 다|`, untab, `
       p 가
         p 나
       p 다|`);
  key(`- 가
         - 나|
         - 다
       - 라`, untab, `
       - 가
       - 나|
         - 다
       - 라`);
  key(`- 가
         p 나|
       - 다`, untab, `
       - 가
       p 나|
       - 다`);
  key(`t 제목
         p 나|
         p 다`, untab, `
       t 제목
         p 다
       p 나|`);
  key(`t 제목
         p 나|`, untab, `
       t 제목
       p 나|`);
  key(`c 콜아웃
         - 나|
         - 다`, untab, `
       c 콜아웃
         - 다
       - 나|`);
  key(`p 가
         h2 나|`, untab, `
       p 가
       h2 나|`);
  for (const s of ['p 가|', '- 가|', 't 제목|\n  p 나', 'q 인용|']) key(s, untab, null);
});

test('여러 블록을 고르고 Tab 을 누르면 함께 움직인다', () => {
  key(`p 가
       p |나
       p 다|`, tab, `
       p 가
         p |나
         p 다|`);
  key(`- 가
       - |나
       - 다|`, tab, `
       - 가
         - |나
         - 다|`);
  key(`p 가
         p |나
         p 다|`, untab, `
       p 가
       p |나
       p 다|`);
  key(`t 제목
       p |나
       - 다|`, tab, `
       t 제목
         p |나
         - 다|`);
});

test('Enter: 토글 제목은 펼쳐져 있으면 안으로, 접혀 있으면 새 토글로 이어진다', () => {
  key('t 제목|', enterKey, 't 제목\n  p |');
  key('t 제목|\n  p 나', enterKey, 't 제목\n  p |\n  p 나');
  key('t 제|목\n  p 나', enterKey, 't 제\n  p |목\n  p 나');
  const s = key('t 제|목\n  p 나', enterKey, 't 제\n  p 나\nt |목', { closed: true });
  assert.deepEqual(openToggles(s), []);
  key('t |', enterKey, 'p |');
  key('t |제목\n  p 나', enterKey, 'p\nt |제목\n  p 나');
  // 안쪽의 빈 줄에서 Enter 를 눌러도 토글 밖으로 나가지 않습니다.
  key('t 제목\n  p 나\n  p |', enterKey, 't 제목\n  p 나\n  p\n  p |');
});

test('Enter: 인용은 한 줄이고 콜아웃과 들여쓰기는 안에서 이어진다', () => {
  key('q 인용|', enterKey, 'q 인용\np |');
  key('q 인|용', enterKey, 'q 인\np |용');
  key('q |', enterKey, 'p |');
  key('q |인용', enterKey, 'q\np |인용');
  key('c 콜아웃\n  p |', enterKey, 'c 콜아웃\n  p\n  p |');
  key('p 가\n  p 나\n  p |', enterKey, 'p 가\n  p 나\n  p\n  p |');
  key('- 가\n  p 나|', enterKey, '- 가\n  p 나\n  p |');
  // 보통 문단과 목록은 편집기의 기본 동작에 맡깁니다.
  key('p 가|', enterKey, null);
  key('- 가|', enterKey, null);
});

test('Backspace: 먼저 본문이 되고, 바깥으로 나온 다음, 앞줄과 이어진다', () => {
  key('h2 |가', backspaceKey, 'p |가');
  key('p 가\nh2 |나', backspaceKey, 'p 가\np |나');
  key('q |가', backspaceKey, 'p |가');
  key('- 가\n- |나\n- 다', backspaceKey, '- 가\np |나\n- 다');
  key('t |제목\n  p 나', backspaceKey, 'p |제목\n  p 나');
  key('c |가\n  p 나', backspaceKey, 'p |가\n  p 나');
  key('p 가\n  p 나\n  p |다', backspaceKey, 'p 가\n  p 나\np |다');
  key('p 가\n  p |나\n  p 다', backspaceKey, 'p 가\np |나\n  p 다');
  key('t 제목\n  p |', backspaceKey, 't 제목\np |');
  key('- 가\n  p |나', backspaceKey, '- 가\np |나');
  // 글이 없는 중간 줄은 앞줄과 이어지게 편집기의 기본 동작에 맡깁니다.
  key('t 제목\n  p 가\n  p |나\n  p 다', backspaceKey, null);
  key('t 제목\n  p |가\n  p 나', backspaceKey, 't 제목|가\n  p 나');
  key('t 제목\n  p 가\np |나', backspaceKey, 't 제목\n  p 가|나');
  key('t 제목\n  p 가\np |나', backspaceKey, 't 제목|나\n  p 가', { closed: true });
  key('- 가\n  - 나\np |다', backspaceKey, '- 가\n  - 나|다');
  key('q 가\np |', backspaceKey, 'q 가|');
  key('p 가|', backspaceKey, null);
  // 바깥으로 나온 다음 한 번 더 누르면 앞줄과 이어집니다.
  key('p 가\n  p 나\n  p |다', [backspaceKey, backspaceKey], 'p 가\n  p 나|다');
});

test('Delete: 줄 끝에서 누르면 다음에 보이는 블록의 글이 올라온다', () => {
  key('t 가|\n  p 나\n  p 다', deleteKey, 't 가|나\n  p 다');
  key('t 가|\n  p 나', deleteKey, 't 가|나');
  key('t 가|\n  p 나\np 다', deleteKey, 't 가|다\n  p 나', { closed: true });
  key('p 가|\nt 나\n  p 다', deleteKey, 'p 가|나\n  p 다');
  key('p 가|\n- 나\n- 다', deleteKey, 'p 가|나\n- 다');
  key('c 가|\n  - 나', deleteKey, 'c 가|나');
  key('p 가|\np 나', deleteKey, null);
  key('- 가|\n- 나', deleteKey, null);
  key('p 가|\n``` 나', deleteKey, null);
  key('p 가|', deleteKey, null);
});

test('종류를 바꿔도 글과 하위 블록은 그대로 따라간다', () => {
  key('p 가|\n  p 나', type('accordion'), 't |가\n  p 나');
  key('p 가|', type('quote'), 'q |가');
  key('- 가\n- 나|\n  - 다\n- 라', type('accordion'), '- 가\nt |나\n  - 다\n- 라');
  key('- 가\n- 나|\n- 라', type('h2'), '- 가\nh2 |나\n- 라');
  key('- 가\n- 나|\n- 라', type('ol'), '- 가\n1. |나\n- 라');
  key('- 가\np 나|\n- 다', type('ul'), '- 가\n- |나\n- 다');
  key('p 가|', (s) => turnSelection(s, 'accordion'), 't 가|');
  key('t 가|', (s) => turnSelection(s, 'accordion'), 'p 가|');
  key('p |가\np 나|', (s) => turnSelection(s, 'ul'), '- |가\n- 나|');
  key('- |가\n- 나|', (s) => turnSelection(s, 'ul'), 'p |가\np 나|');
  key('p |가\np 나|', (s) => turnSelection(s, 'task'), '[ ] |가\n[ ] 나|');
  key('p |가\np 나|', (s) => turnSelection(s, 'quote'), 'q |가\nq 나|');
  key('c 가|', (s) => turnSelection(s, 'question'), 'p 가|');
  // 콜아웃 첫 줄에서 제목이나 목록을 고르면 상자는 남습니다.
  const inside = key('c |', (s) => turnSelection(s, 'ul'), 'c\n  - |');
  assert.equal(inside.doc.firstChild.firstChild.type.name, 'bulletList');
});

test('/ 메뉴: 빈 줄은 바뀌고, 글이 있는 줄은 아래에 새 블록이 생긴다', () => {
  key('p |', (s) => chooseBlock(s, 'accordion', false), 't |');
  key('p 가|', (s) => chooseBlock(s, 'accordion', false), 'p 가\nt |');
  key('p 가|', (s) => chooseBlock(s, 'h2', true), 'h2 가|');
  key('p 가|\n  p 나', (s) => chooseBlock(s, 'quote', false), 'p 가\n  p 나\nq |');
  key('- 가|\n- 나', (s) => chooseBlock(s, 'ul', false), '- 가\n- |\n- 나');
  key('- 가|\n- 나', (s) => chooseBlock(s, 'quote', false), '- 가\nq |\n- 나');
  key('t 제목|\n  p 나', (s) => chooseBlock(s, 'ul', false), 't 제목\n  - |\n  p 나');
  key('t 제목|', leaveTitle, 't 제목\n  p |');
});

test('코드에서는 고른 줄을 모두 밀고 당긴다', () => {
  key('``` 가/|나/다|', (s) => shiftCode(s, 1), '``` 가/|  나/  다|');
  key('``` 가/  |나/  다|', (s) => shiftCode(s, -1), '``` 가/|나/다|');
  key('``` 가|나', (s) => shiftCode(s, 1), '``` 가  |나');
  key('p 가|', (s) => shiftCode(s, 1), null);
});

test('토글은 접힌 채로 열리고, 커서가 들어가면 펼쳐지고, 접으면 커서가 제목으로 나온다', () => {
  const view = { state: stateOf('t 하나\n  p 안\nt 둘\n  p 안쪽|', true), dispatch(tr) { this.state = this.state.apply(tr); } };
  const [first, second] = [0, view.state.doc.firstChild.nodeSize];
  assert.equal(isOpen(view.state, first), false);
  assert.equal(isOpen(view.state, second), true);
  assert(switchCurrent(view));
  assert.equal(isOpen(view.state, second), false);
  assert.equal(view.state.selection.$from.parent.type.name, 'accordionTitle');
  switchAll(view);
  assert.deepEqual(openToggles(view.state), [first, second]);
  switchAll(view);
  assert.deepEqual(openToggles(view.state), []);
  // 앞에 글이 늘어나도 펼친 토글을 따라갑니다.
  switchAll(view);
  view.dispatch(view.state.tr.insert(0, schema.nodes.paragraph.create()));
  assert.deepEqual(openToggles(view.state), [2, second + 2]);
});

test('Esc 로 고른 블록에서 방향키로 옮기고 Enter 로 들어간다', () => {
  let state = stateOf('p 가|\nt 제목\n  p 안\np 다', true);
  state = state.apply(state.tr.setSelection(NodeSelection.create(state.doc, currentUnit(state).pos)));
  const names = [];
  for (let tr; (tr = stepUnit(state, 1));) { state = state.apply(tr); names.push(state.selection.node.textContent); }
  assert.deepEqual(names, ['제목안', '다'], '접힌 토글 안은 건너뜁니다');
  state = state.apply(enterUnit(state));
  assert.equal(show(state.doc, state.selection), 'p 가\nt 제목\n  p 안\np 다|');
});

test('상자의 하나뿐인 블록을 지워도 상자는 남는다', () => {
  for (const [before, after] of [['t 제목\n  p 나|', 't 제목'], ['p 가\n  p 나|', 'p 가'], ['- 가\n- 나|', '- 가'], ['p 가|', 'p']]) {
    const s = stateOf(before);
    const next = s.apply(removeUnit(s.tr, currentUnit(s).pos));
    next.doc.check();
    assert.equal(show(next.doc), after);
  }
});

test('블록 메뉴에서 다른 블록을 바꿔도 하위가 남는다', () => {
  const s = stateOf('p 끝|\nt 제목\n  p 안');
  const pos = s.doc.firstChild.nodeSize;
  assert.equal(show(s.apply(turnTo(s, pos, 'quote')).doc), 'p 끝\nq 제목\n  p 안');
  assert.equal(turnTo(s, pos, 'accordion'), null);
});

test('들여쓰기와 토글은 저장했다가 다시 열어도 같고 블로그에도 그려진다', async () => {
  const doc = stateOf(`
    p 가
      p 나
        - 다
      h2 라
    t 제목
      p 안
        p 더 안
    - 항목
      p 항목 안
        p 항목 더 안
    q 인용
      p 인용 안
        p 인용 더 안
    p 끝`).doc;
  const md = docToMarkdown(doc.toJSON());
  const again = schema.nodeFromJSON(markdownToDoc(md));
  assert.equal(show(again), show(doc));
  assert.equal(docToMarkdown(again.toJSON()), md);
  const { html } = await renderMarkdown(md);
  assert.equal(html.match(/<div class="indent">/g).length, 5);
  assert.equal(html.match(/<div/g).length, html.match(/<\/div>/g).length);
  assert.doesNotMatch(html, /<!--\/?indent/);
});

test('제목을 속성으로 들고 있던 예전 임시 저장본도 제목 줄이 있는 토글로 열린다', () => {
  const old = { type: 'doc', content: [{ type: 'accordion', attrs: { title: '왜 그럴까?', tag: '생각', color: 'sage', legacy: false, marker: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '안' }] }] }] };
  const doc = schema.nodeFromJSON(restoreEditorDoc(old));
  doc.check();
  assert.equal(show(doc), 't 왜 그럴까?\n  p 안');
  assert.equal(doc.firstChild.attrs.tag, '생각');
  assert.deepEqual(restoreEditorDoc(doc.toJSON()), restoreEditorDoc(restoreEditorDoc(doc.toJSON())));
});
