import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSchema, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { EditorState, NodeSelection } from '@tiptap/pm/state';
import { history, undo, undoDepth } from '@tiptap/pm/history';
import { allUnits, moveUnit, photoUnit } from '../src/app/studio/write/editor/blocks.ts';
import { addPhotos, arrangePhotos, clearDetachedCarousel, isPhotoCarousel, isPhotoRow, photoParagraphs, photoRowState, placeBeside, removeFromRow } from '../src/app/studio/write/editor/photoRows.ts';
import { BlogImage } from '../src/app/studio/write/editor/photoView.ts';
import { docToMarkdown, markdownToDoc } from '../src/app/studio/write/lib/markdown.ts';

const schema = getSchema([
  StarterKit,
  BlogImage,
  Node.create({ name: 'softBreak', group: 'inline', inline: true, atom: true }),
  Node.create({ name: 'inlineHtml', group: 'inline', inline: true, atom: true, addAttributes: () => ({ html: {} }) }),
]);
const pic = (src, photo = null, marks = [], originalHtml = null) =>
  schema.node('image', { src, alt: '사진 ' + src, title: '제목 ' + src, photo, originalHtml }, null, marks);
const p = (...children) => schema.node('paragraph', null, children);
const line = schema.node('softBreak');
const link = schema.mark('link', { href: '/posts/read/' });
const article = (...blocks) => EditorState.create({ doc: schema.node('doc', null, blocks), plugins: [history()] });
const names = row => row.content.content.filter(n => n.type.name === 'image').map(n => n.attrs.src);
function at(state, src) {
  let pos;
  state.doc.descendants((node, offset) => { if (node.attrs.src === src) pos = offset; });
  assert.ok(pos != null, src);
  return pos;
}
function apply(state, tr, src) {
  assert.ok(tr);
  tr.doc.check();
  assert.ok(tr.selection instanceof NodeSelection);
  assert.equal(tr.selection.node.attrs.src, src);
  return state.apply(tr);
}

test('사진첩의 첫 한 장과 두 장씩 이어진 두 줄은 저장 전후 같은 묶음으로 표시한다', () => {
  const source = '![](/camel.webp)\n\n![](/night.webp)\n![](/food.webp)\n\n![](/hill.webp)\n![](/stars.webp)\n';
  const doc = schema.nodeFromJSON(markdownToDoc(source));
  const layout = node => photoParagraphs(node).map(row => [row.count, row.stack, row.plain]);
  assert.deepEqual(layout(doc), [[1, true, true], [2, true, true], [2, true, true]]);
  const saved = docToMarkdown(doc.toJSON());
  assert.equal(saved, source);
  assert.deepEqual(layout(schema.nodeFromJSON(markdownToDoc(saved))), layout(doc));
});

test('자동으로 높이를 맞춘 사진은 좌우 이동과 같은 줄 안의 드래그 후에도 폭을 고정하지 않는다', () => {
  const state = article(p(pic('a')), p(pic('b'), line, pic('c')));
  for (const tr of [arrangePhotos(state, at(state, 'c'), 'left'), placeBeside(state, at(state, 'c'), at(state, 'b'), 'left')]) {
    const moved = apply(state, tr, 'c');
    assert.deepEqual(names(moved.doc.lastChild), ['c', 'b']);
    assert.ok(photoParagraphs(moved.doc).every(row => row.stack && row.plain));
    assert.doesNotMatch(docToMarkdown(moved.doc.toJSON()), /<!--photo:/);
  }
});

test('본문 바로 다음 줄에 이어진 HTML 사진 두 장도 한 행으로 편집하고 개행을 유지한다', () => {
  const source = '본문입니다.\n<img src="/night.jpg" />\n<img src="/food.jpg" />\n';
  const doc = schema.nodeFromJSON(markdownToDoc(source));
  assert.equal(doc.firstChild.textContent, '본문입니다.');
  assert.deepEqual(photoParagraphs(doc).map(row => row.count), [2]);
  assert.equal(docToMarkdown(doc.toJSON()), source);
  assert.equal(docToMarkdown(markdownToDoc('글\n![](/single.jpg)')), '글\n![](/single.jpg)\n');
});

test('빈 문단, 본문과 인용문의 경계에서는 사진첩을 끊고 각 행의 개별 설정은 유지한다', () => {
  const pair = p(pic('a'), line, pic('b'));
  const single = p(pic('c'));
  const film = p(pic('d', { carousel: true }), line, pic('e', { carousel: true }));
  const quote = schema.node('blockquote', null, [single, pair]);
  const { doc } = article(single, p(), pair, quote, single, p(schema.text('글')), film, p(pic('f', { width: 55 })));
  const rows = photoParagraphs(doc);
  for (const row of rows) assert.equal(doc.nodeAt(row.pos), row.node);
  assert.deepEqual(rows.map(r => [r.count, r.stack, r.plain, r.carousel]), [
    [1, false, true, false], [2, false, true, false],
    [1, true, true, false], [2, true, true, false],
    [1, false, true, false], [2, true, false, true], [1, true, false, false],
  ]);
});

test('빈 문단을 사이에 둔 행끼리 위아래 어느 쪽에서 합쳐도 사진 순서와 주변 빈 줄을 지킨다', () => {
  const state = article(p(), p(pic('a'), line, pic('b')), p(), p(), p(pic('c'), line, pic('d')), p());
  for (const [src, action] of [['a', 'joinNext'], ['d', 'joinPrevious']]) {
    const next = apply(state, arrangePhotos(state, at(state, src), action), src);
    assert.equal(next.doc.childCount, 3);
    assert.ok(next.doc.firstChild.eq(p()) && next.doc.lastChild.eq(p()));
    const row = next.doc.child(1);
    assert.ok(isPhotoRow(row));
    assert.deepEqual(names(row), ['a', 'b', 'c', 'd']);
    row.forEach((node, _, i) => {
      if (i % 2) assert.equal(node.type.name, 'softBreak');
      else assert.deepEqual(node.attrs.photo, { width: 100 });
    });
  }
});

test('행을 나누면 자동 너비만 지우고 크기, 링크와 원본 HTML을 지킨다', () => {
  const html = '<img src="a" width="300">';
  const a = pic('a', { width: 65 }, [link], html);
  const b = pic('b', { width: 100, align: 'left' });
  const state = article(p(a, line, b, line, pic('c', { width: 100 })));
  const next = apply(state, arrangePhotos(state, at(state, 'b'), 'split'), 'b');
  assert.equal(next.doc.childCount, 3);
  assert.ok(next.doc.child(0).eq(p(a)));
  assert.ok(next.doc.child(1).eq(p(pic('b', { align: 'left' }))));
  assert.ok(next.doc.child(2).eq(p(pic('c'))));
  assert.equal(isPhotoRow(next.doc.firstChild), false);
  assert.equal(arrangePhotos(next, at(next, 'c'), 'split'), null);
});

test('좌우 이동을 연달아 실행해도 각 동작과 선택한 사진을 한 번씩 되돌린다', () => {
  const first = article(p(pic('a'), schema.node('hardBreak'), pic('b', null, [link]), line, pic('c')));
  const state = first.apply(first.tr.setSelection(NodeSelection.create(first.doc, at(first, 'b'))));
  const moved = apply(state, arrangePhotos(state, state.selection.from, 'left'), 'b');
  assert.deepEqual(names(moved.doc.firstChild), ['b', 'a', 'c']);
  assert.ok(moved.selection.node.eq(pic('b', { width: 100 }, [link])));
  assert.equal(arrangePhotos(moved, moved.selection.from, 'left'), null);
  const back = apply(moved, arrangePhotos(moved, moved.selection.from, 'right'), 'b');
  assert.deepEqual(names(back.doc.firstChild), ['a', 'b', 'c']);
  assert.equal(undoDepth(back), 2);
  let current = back;
  for (const expected of [moved, state]) {
    assert.ok(undo(current, tr => { current = current.apply(tr); }));
    assert.ok(current.doc.eq(expected.doc));
    assert.ok(current.selection.eq(expected.selection));
  }
});

test('한 행에 네 장을 넘기는 합치기와 다른 행에서 끌어 넣기를 막는다', () => {
  const state = article(p(pic('a')), p(pic('b'), line, pic('c'), line, pic('d'), line, pic('e')));
  assert.deepEqual(photoRowState(state, at(state, 'b')), {
    count: 4, carousel: false, adjacentCount: 5, canJoinPrevious: false, canJoinNext: false, canSplit: true, canMoveLeft: false, canMoveRight: true,
  });
  assert.equal(arrangePhotos(state, at(state, 'a'), 'joinNext'), null);
  assert.equal(placeBeside(state, at(state, 'a'), at(state, 'd'), 'left'), null);
  assert.equal(arrangePhotos(state, at(state, 'e'), 'right'), null);
  const moved = apply(state, placeBeside(state, at(state, 'b'), at(state, 'e'), 'right'), 'b');
  assert.deepEqual(names(moved.doc.lastChild), ['c', 'd', 'e', 'b']);
});

test('본문이 섞였거나 커서가 사진에 없을 때는 옆 사진과 합치거나 순서를 바꾸지 않는다', () => {
  for (const between of [schema.text('설명', [link]), schema.text(' ', [link]), schema.node('inlineHtml', { html: '<em>말</em>' })]) {
    const mixed = p(pic('a'), between, pic('b'));
    const state = article(mixed, p(), p(pic('c')));
    assert.equal(isPhotoRow(mixed), false);
    assert.equal(photoRowState(state, at(state, 'c')).canJoinPrevious, false);
    assert.equal(placeBeside(state, at(state, 'c'), at(state, 'a'), 'left'), null);
    for (const pos of [-1, 0, 1, 2, state.doc.content.size + 1]) {
      assert.equal(photoRowState(state, pos).count, 0);
      for (const action of ['left', 'right', 'split', 'joinPrevious', 'joinNext']) {
        assert.equal(arrangePhotos(state, pos, action), null);
      }
    }
  }
  assert.equal(isPhotoRow(p(pic('a'), line, line, pic('b'))), false);
});

test('사진만 담은 예전 HTML 행에서도 태그를 수정하지 않고 옆으로 옮긴다', () => {
  const inline = schema.node('inlineHtml', { html: '<img alt="예전 사진" width="320" src="/a.jpg" />' });
  const state = article(p(pic('b'), schema.text('  '), inline));
  const next = apply(state, arrangePhotos(state, 1, 'right'), 'b');
  assert.ok(next.doc.firstChild.firstChild.eq(inline));
  assert.ok(isPhotoRow(next.doc.firstChild));
});

test('같은 원본을 두 번 써도 선택한 위치를 따라가고 사진 배치는 저장한 뒤에도 유지된다', () => {
  const same = pic('/a.jpg');
  const state = article(p(same, line, same), p(pic('/b.jpg', { width: 70, caption: '한 장 더' })));
  const joined = apply(state, arrangePhotos(state, 3, 'joinNext'), '/a.jpg');
  assert.equal(joined.selection.from, 3);
  const moved = apply(joined, arrangePhotos(joined, 3, 'right'), '/a.jpg');
  assert.equal(moved.selection.from, 5);
  const saved = docToMarkdown(moved.doc.toJSON());
  assert.ok(schema.nodeFromJSON(markdownToDoc(saved)).eq(moved.doc));
  const split = apply(moved, arrangePhotos(moved, 5, 'split'), '/a.jpg');
  assert.equal(split.selection.from, 7);
  const vertical = docToMarkdown(split.doc.toJSON());
  assert.ok(schema.nodeFromJSON(markdownToDoc(vertical)).eq(split.doc));
});

test('인용문 안에서 합치되 인용문의 경계나 필수 문단을 지우지 않는다', () => {
  const quote = schema.node('blockquote', null, [p(pic('a')), p(pic('b'))]);
  const state = article(quote, p(pic('c')));
  const joined = apply(state, arrangePhotos(state, at(state, 'b'), 'joinPrevious'), 'b');
  assert.deepEqual(names(joined.doc.firstChild.firstChild), ['a', 'b']);
  assert.equal(arrangePhotos(joined, at(joined, 'b'), 'joinNext'), null);
  const single = article(schema.node('blockquote', null, [p(pic('a'))]), p(pic('b')));
  assert.equal(placeBeside(single, at(single, 'a'), at(single, 'b'), 'right'), null);
});

test('다른 사진 옆으로 끌어 놓아도 중간 글, 남은 사진과 빈 줄을 보존하고 한 번에 되돌린다', () => {
  const caption = p(schema.text('사이의 링크', [link]));
  const state = article(p(pic('a'), line, pic('b')), p(), caption, p(), p(pic('c')), p());
  for (const [from, to, edge, expected] of [
    ['a', 'c', 'right', [p(pic('b')), p(), caption, p(), p(pic('c', { width: 100 }), line, pic('a', { width: 100 })), p()]],
    ['c', 'b', 'left', [p(pic('a', { width: 100 }), line, pic('c', { width: 100 }), line, pic('b', { width: 100 })), p(), caption, p(), p()]],
  ]) {
    const next = apply(state, placeBeside(state, at(state, from), at(state, to), edge), from);
    assert.ok(next.doc.eq(article(...expected).doc));
    assert.ok(undo(next, tr => assert.ok(tr.doc.eq(state.doc))));
  }
  assert.equal(placeBeside(state, at(state, 'a'), at(state, 'b'), 'left'), null);
  assert.equal(placeBeside(state, at(state, 'a'), at(state, 'a'), 'right'), null);
});

test('가로와 세로로 섞인 사진 9장을 한 번에 모아도 순서와 서식, 선택 위치를 저장한다', () => {
  const meta = { caption: '여름 산책', width: 57, align: 'right', crop: { x: 1, y: 2, width: 40, height: 55 }, ratio: 1.5 };
  const middle = pic('g', meta, [link]);
  const before = p(schema.text('여행을 시작하며'));
  const after = p(schema.text('돌아오는 길'));
  const state = article(p(pic('이전')), before, p(), p(pic('a'), line, pic('b')), p(pic('c')), p(),
    p(pic('d'), line, pic('e'), line, pic('f')), p(middle), p(pic('h')), p(pic('i')), p(), after, p(pic('다음')));
  assert.equal(photoRowState(state, at(state, 'g')).adjacentCount, 9);
  const next = apply(state, arrangePhotos(state, at(state, 'g'), 'carousel'), 'g');
  assert.equal(next.doc.childCount, 7);
  const row = next.doc.child(3);
  assert.ok(isPhotoCarousel(row));
  assert.deepEqual(names(row), [...'abcdefghi']);
  assert.deepEqual(next.selection.node.attrs.photo, { ...meta, carousel: true });
  assert.ok(next.selection.node.marks[0].eq(link));
  assert.ok(next.doc.child(1).eq(before) && next.doc.child(5).eq(after));
  assert.ok(next.doc.child(2).eq(p()) && next.doc.child(4).eq(p()));
  const saved = docToMarkdown(next.doc.toJSON());
  const reopened = schema.nodeFromJSON(markdownToDoc(saved));
  assert.ok(reopened.child(3).eq(row));
  assert.equal(undoDepth(next), 1);
  assert.ok(undo(next, tr => assert.ok(tr.doc.eq(state.doc))));
  const rows = apply(next, arrangePhotos(next, at(next, 'g'), 'rows'), 'g');
  assert.deepEqual([3, 4, 5].map(i => names(rows.doc.child(i))), [[...'abc'], [...'def'], [...'ghi']]);
  assert.ok(rows.selection.node.eq(middle));
  assert.ok(!isPhotoCarousel(rows.doc.child(4)));
  const vertical = apply(next, arrangePhotos(next, at(next, 'g'), 'split'), 'g');
  assert.ok(vertical.selection.node.eq(middle));
  assert.deepEqual([...Array(9).keys()].map(i => names(vertical.doc.child(i + 3))[0]), [...'abcdefghi']);
  assert.doesNotMatch(docToMarkdown(vertical.doc.toJSON()), /carousel/);
});

test('선택한 행만 캐러셀로 묶고 여러 장을 이어 넣거나, 한 장을 옆으로 끌어넣고 꺼낸다', () => {
  const state = article(p(pic('a')), p(pic('b'), line, pic('c')), p(pic('d')));
  const grouped = apply(state, arrangePhotos(state, at(state, 'b'), 'carouselRow'), 'b');
  assert.deepEqual(names(grouped.doc.child(1)), ['b', 'c']);
  assert.equal(photoRowState(grouped, 1).adjacentCount, 1);
  const next = apply(grouped, addPhotos(grouped, at(grouped, 'b'), ['x', 'y', 'z'], true), 'z');
  assert.deepEqual(names(next.doc.child(1)), [...'bxyzc']);
  assert.equal(addPhotos(grouped, at(grouped, 'b'), ['x', 'y', 'z'], false), null);
  const joined = apply(next, arrangePhotos(next, at(next, 'c'), 'joinNext'), 'c');
  assert.ok(isPhotoCarousel(joined.doc.lastChild));
  const dropped = apply(joined, placeBeside(joined, at(joined, 'a'), at(joined, 'd'), 'left'), 'a');
  assert.ok(isPhotoCarousel(dropped.doc.firstChild));
  assert.deepEqual(names(dropped.doc.firstChild), [...'bxyzcad']);
  const moved = apply(dropped, arrangePhotos(dropped, at(dropped, 'a'), 'right'), 'a');
  assert.ok(isPhotoCarousel(moved.doc.firstChild));
  assert.deepEqual(names(moved.doc.firstChild), [...'bxyzcda']);
  const out = apply(next, placeBeside(next, at(next, 'z'), at(next, 'a'), 'right'), 'z');
  assert.equal(out.selection.node.attrs.photo.carousel, undefined);
  assert.ok(isPhotoCarousel(out.doc.child(1)));
  assert.deepEqual(names(out.doc.child(1)), [...'bxyc']);
});

test('한 장에서 캐러셀을 만들고 다시 한 장만 남으면 캐러셀 표시가 사라진다', () => {
  const one = article(p(pic('a', { width: 100, caption: '첫 장' })));
  assert.equal(arrangePhotos(one, 1, 'carousel'), null);
  const next = apply(one, addPhotos(one, 1, ['draft-image:new'], true), 'draft-image:new');
  assert.ok(isPhotoCarousel(next.doc.firstChild));
  const remaining = apply(next, removeFromRow(next, next.selection.from), 'a');
  assert.ok(remaining.doc.eq(one.doc));
  assert.equal(removeFromRow(remaining, 1), null);
});

test('캐러셀은 본문이나 임의의 HTML을 넘지 않으며, 인용문 안쪽과 바깥쪽을 나눈다', () => {
  const inline = schema.node('inlineHtml', { html: '<img src="/a.jpg">' });
  const quote = schema.node('blockquote', null, [p(pic('a')), p(pic('b'))]);
  const state = article(quote, p(pic('c')), p(inline), p(pic('d')), p(schema.text('설명')), p(pic('e')));
  for (const src of ['c', 'd', 'e']) assert.equal(arrangePhotos(state, at(state, src), 'carousel'), null);
  const next = apply(state, arrangePhotos(state, at(state, 'b'), 'carousel'), 'b');
  assert.ok(isPhotoCarousel(next.doc.firstChild.firstChild));
  assert.equal(next.doc.childCount, state.doc.childCount);
});

test('캐러셀에서 사진을 위나 아래로 끌어내면 혼자 남은 사진도 일반 사진으로 바뀐다', () => {
  for (const count of [2, 3]) {
    const blocks = [...'abc'].slice(0, count).map(src => p(pic(src, { width: 72, caption: src })));
    const original = article(p(schema.text('앞')), ...blocks, p(schema.text('뒤')));
    const state = original.apply(arrangePhotos(original, at(original, 'a'), 'carousel'));
    const [first, , last] = allUnits(state.doc);
    const pos = at(state, 'b');
    for (const [unit, where] of [[first, 'before'], [last, 'after']]) {
      const tr = moveUnit(state, photoUnit(state, pos), { unit, where });
      clearDetachedCarousel(tr, pos);
      const next = apply(state, tr, 'b');
      assert.deepEqual(next.selection.node.attrs.photo, { width: 72, caption: 'b' });
      const other = next.doc.nodeAt(at(next, 'a'));
      assert.equal(!!other.attrs.photo.carousel, count === 3);
    }
  }
});
