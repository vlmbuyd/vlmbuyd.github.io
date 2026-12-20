import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docToMarkdown, markdownToDoc } from '../src/app/studio/write/lib/markdown.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';

const save = (source) => docToMarkdown(markdownToDoc(source)).trimEnd();

test('<<작품 이름>> 은 연필 낫표로 그려지고, 복사하면 진짜 낫표 글자가 따라간다', async () => {
  const { html } = await renderMarkdown('<<진격의 거인>>에서는 아르민과 지크가 대화하는 장면이 그랬어요.');
  assert.match(html, /hand-mark--bracket/);
  assert.match(html, /<span class="hand-mark-char">「<\/span>/);
  assert.match(html, /<span class="hand-mark-text">진격의 거인<\/span>/);
  assert.match(html, /<span class="hand-mark-char">」<\/span>/);
  assert.equal((html.match(/hand-mark-corner--/g) ?? []).length, 2);
});

test('편집기에서 낫표를 붙였다 저장해도 <<작품 이름>> 그대로 남는다', () => {
  const doc = markdownToDoc('그동안 아껴 두었던 <<장송의 프리렌>> 2기를 보았어요.');
  const marked = doc.content[0].content.find((n) => n.text === '장송의 프리렌');
  assert.deepEqual(marked.marks, [{ type: 'handBracket' }]);
  assert.equal(save('그동안 아껴 두었던 <<장송의 프리렌>> 2기를 보았어요.'), '그동안 아껴 두었던 <<장송의 프리렌>> 2기를 보았어요.');
});

test('낫표가 아닌 꺾쇠 두 개는 글자 그대로 남는다', async () => {
  const doc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a <<b>> c' }] }] };
  const md = docToMarkdown(doc);
  const back = markdownToDoc(md).content[0].content;
  assert.equal(back.map((n) => n.text).join(''), 'a <<b>> c');
  assert.ok(back.every((n) => !n.marks?.length));
  const { html } = await renderMarkdown(md);
  assert.doesNotMatch(html, /hand-mark--bracket/);
});
