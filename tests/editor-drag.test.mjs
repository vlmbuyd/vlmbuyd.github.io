import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { NodeSelection } from '@tiptap/pm/state';
import { allUnits, dropAt, edgeSpeed, moveUnit, photoUnit } from '../src/app/studio/write/editor/blocks.ts';

const photo = (src) => ({ type: 'image', attrs: { src } });
const line = { type: 'hardBreak' };
const p = (...content) => ({ type: 'paragraph', content });
const text = (value) => ({ type: 'text', text: value });
function article(t, ...content) {
  const editor = new Editor({
    element: null,
    extensions: [StarterKit, Image.configure({ inline: true })],
    content: { type: 'doc', content },
  });
  t.after(() => editor.destroy());
  return editor.state;
}

test('도구 막대 안쪽에서부터 위아래로 가속하고 중앙에서는 멈춘다', () => {
  const speed = y => edgeSpeed(y, 65, 715);
  assert.ok(speed(65) < speed(100) && speed(100) < 0);
  assert.equal(speed(390), 0);
  assert.ok(speed(690) > 0 && speed(690) < speed(715));
  assert.equal(speed(800), -speed(0));
  assert.equal(edgeSpeed(190, 100, 280), 0);
});

test('포인터가 그대로여도 스크롤한 뒤 문단 여백과 글 끝을 다시 구분한다', t => {
  const state = article(t, p(photo('a')), p(text('둘')), p(text('셋')), p(text('넷')));
  const units = allUnits(state.doc);
  let scroll = 0;
  class Block {
    constructor(index) { this.index = index; }
    getBoundingClientRect() {
      const top = this.index * 100 - scroll;
      return { top, bottom: top + 60, height: 60, left: 10, right: 410 };
    }
  }
  globalThis.HTMLElement = Block;
  t.after(() => { delete globalThis.HTMLElement; });
  const blocks = new Map(units.map((unit, i) => [unit.pos, new Block(i)]));
  const view = { state, dom: new Block(0), nodeDOM: pos => blocks.get(pos) };
  const at = y => dropAt(view, 32, y, [units[0]]);
  assert.equal(at(170).unit.node.textContent, '둘');
  assert.equal(at(170).where, 'after');
  scroll = 100;
  const target = at(170);
  assert.equal(target.unit.node.textContent, '셋');
  const tr = moveUnit(state, units[0], target);
  assert.equal(tr.doc.child(2).firstChild.attrs.src, 'a');
  assert.ok(tr.selection instanceof NodeSelection);
  assert.equal(tr.selection.node.attrs.src, 'a');
  assert.equal(at(470).unit.node.textContent, '넷');
  scroll = 0;
  assert.equal(at(-20).where, 'before');
});

test('사진이 여러 장인 문단에서 한 장과 그 사진의 줄바꿈만 옮긴다', t => {
  const state = article(t, p(text('앞')), p(photo('a'), line, photo('b'), line, photo('c')), p(text('뒤')));
  const [first, group, last] = allUnits(state.doc);
  for (const [offset, name, remaining] of [[1, 'a', ['b', 'c']], [3, 'b', ['a', 'c']], [5, 'c', ['a', 'b']]]) {
    const src = photoUnit(state, group.pos + offset);
    for (const [unit, where, dest] of [[first, 'before', 0], [last, 'after', 3]]) {
      const tr = moveUnit(state, src, { unit, where });
      tr.doc.check();
      assert.equal(tr.doc.child(dest).firstChild.attrs.src, name);
      assert.equal(tr.selection.node.attrs.src, name);
      const left = tr.doc.child(dest === 0 ? 2 : 1);
      assert.deepEqual([left.firstChild.attrs.src, left.lastChild.attrs.src], remaining);
      assert.equal(left.childCount, 3);
      assert.equal(left.child(1).type.name, 'hardBreak');
    }
  }
});

test('글 옆의 사진을 옮겨도 글자는 원래 문단에 남는다', t => {
  const state = article(t, p(text('앞'), photo('a'), text('뒤')), p(text('끝')));
  const [, last] = allUnits(state.doc);
  const tr = moveUnit(state, photoUnit(state, 2), { unit: last, where: 'after' });
  tr.doc.check();
  assert.equal(tr.doc.firstChild.textContent, '앞뒤');
  assert.equal(tr.doc.lastChild.firstChild.attrs.src, 'a');
});
