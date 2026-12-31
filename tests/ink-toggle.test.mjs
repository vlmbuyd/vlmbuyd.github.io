// 표시 단추: 눈에 보이는 선은 한 번에 지워지고, 화면의 굵은 글꼴은 붙여 넣은 글에 따라오지 않습니다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSchema } from '@tiptap/core';
import { EditorState, TextSelection } from '@tiptap/pm/state';
import { blogExtensions } from '../src/app/studio/write/editor/extensions.ts';
import { clearInk, flipInk, hasInk, isInked } from '../src/app/studio/write/editor/ink.ts';
import { plainLook } from '../src/app/studio/write/editor/pasted.ts';
import { docToMarkdown, markdownToDoc } from '../src/app/studio/write/lib/markdown.ts';
import { flipSign } from '../src/lib/flipSign.ts';

globalThis.Element ??= class {};
const schema = getSchema(blogExtensions());
/** 문단 전체를 고르고 단추를 누릅니다. */
function press(md, ...steps) {
  const doc = schema.nodeFromJSON(markdownToDoc(md));
  return pressAt(doc, 1, doc.firstChild.nodeSize - 1, steps);
}
function pressAt(doc, start, end, steps) {
  let state = EditorState.create({ doc, selection: TextSelection.create(doc, start, end) });
  for (const step of steps) {
    const { tr, selection } = state;
    const { from, to } = selection;
    step()({ state, commands: {
      setMark: (name) => !!tr.addMark(from, to, schema.marks[name].create()),
      unsetMark: (name) => !!tr.removeMark(from, to, schema.marks[name]),
    } });
    state = state.apply(tr);
  }
  return { state, md: docToMarkdown(state.doc.toJSON()).trim() };
}
const under = () => flipInk('handUnder')();
const bold = () => flipInk('bold')();

test('굵은 글자 밑의 연필 선도 밑줄 단추 한 번에 지워진다', () => {
  for (const md of ['**늘 민감할 필요는 없다.**', '==늘 민감할 필요는 없다.==', '**==늘 민감할 필요는 없다.==**', '**늘 민감할** ==필요는 없다.==']) {
    assert.ok(isInked(press(md).state, 'handUnder'), md);
    assert.equal(press(md, under).md, '늘 민감할 필요는 없다.', md);
  }
  assert.equal(press('늘 **민감할** 필요', under).md.replaceAll('**', ''), '==늘 민감할 필요==');
  assert.equal(press('{{**늘 민감할**}}', under).md, '{{늘 민감할}}');
});

test('굵은 문장의 일부에는 밑줄을 따로 긋고 걷는다', () => {
  const on = pressAt(schema.nodeFromJSON(markdownToDoc('**벽을 눕히면 다리가 된다**')), 8, 10, [under]);
  assert.equal(on.md, '**벽을 눕히면 ==다리==가 된다**');
  assert.ok(isInked(on.state, 'handUnder'));
  const off = pressAt(on.state.doc, 8, 10, [under]);
  assert.equal(off.md, '**벽을 눕히면 다리가 된다**');
  assert.ok(!isInked(off.state, 'handUnder'));
});

test('표시 사이나 끝의 빈칸 때문에 단추가 꺼져 보이지 않는다', () => {
  const { state } = press('**가** **나**');
  assert.ok(isInked(state, 'bold'));
  assert.equal(press('**가** **나**', bold).md, '가 나');
  assert.equal(press('가 나', bold).md, '**가 나**');
  assert.ok(!isInked(press('**가** 나').state, 'bold'));
});

test('서식 지우기는 링크만 남기고 모두 벗긴다', () => {
  const md = '**가** *나* ~~다~~ `라` =={{마}}== ((바)) <<사>> [아](https://a.com)';
  assert.ok(hasInk(press(md).state));
  const out = press(md, () => clearInk());
  assert.equal(out.md, '가 나 다 라 마 바 사 [아](https://a.com)');
  assert.ok(!hasInk(out.state));
});

test('화면에서 물려받은 굵기와 기울기는 빼고, 글쓴이가 정한 굵기는 둔다', () => {
  assert.equal(plainLook('color: red; font-weight: 700; font-style: italic; orphans: 2; -webkit-text-stroke-width: 0px'), 'color: red; orphans: 2; -webkit-text-stroke-width: 0px');
  assert.equal(plainLook('font-weight: 500'), '');
  for (const own of ['font-weight: 700', 'font-weight: 600; font-style: italic', 'background: url("data:a;b"); font-weight: bold']) assert.equal(plainLook(own), own);
});

test('일기에서는 기호까지 골라도, 다른 기호가 사이에 있어도 걷힌다', () => {
  /** `[ ]` 는 고른 자리 */
  const flip = (text, open, end) => {
    const a = text.indexOf('[');
    const out = flipSign(text.replace(/[[\]]/g, ''), a, text.indexOf(']') - 1, open, end);
    return out.value.slice(0, out.a) + '[' + out.value.slice(out.a, out.b) + ']' + out.value.slice(out.b);
  };
  const cases = [
    ['앞 [말] 뒤', '==', '==', '앞 ==[말]== 뒤'],
    ['앞 ==[말]== 뒤', '==', '==', '앞 [말] 뒤'],
    ['앞 [==말==] 뒤', '==', '==', '앞 [말] 뒤'],
    ['==**[말]**==', '==', '==', '**[말]**'],
    ['[**==말==**]', '==', '==', '[**말**]'],
    ['**[==말==]**', '**', '**', '[==말==]'],
    ['{{[말]}}', '{{', '}}', '[말]'],
    ['**[말]**', '*', '*', '***[말]***'],
    ['***[말]***', '*', '*', '**[말]**'],
    ['***[말]***', '**', '**', '*[말]*'],
    ['*[말]*', '**', '**', '***[말]***'],
    ['**가**[나]**다**', '**', '**', '**가****[나]****다**'],
    ['[==가== 나 ==다==]', '==', '==', '==[==가== 나 ==다==]=='],
    ['가[]나', '==', '==', '가==[]==나'],
  ];
  for (const [text, open, end, want] of cases) assert.equal(flip(text, open, end), want, text);
});
