import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docToMarkdown, markdownToDoc } from '../src/app/studio/write/lib/markdown.ts';
import { bit, inkMarkdown, plainText, readInk, writeInk } from '../src/lib/inlineMarks.ts';
import { markdownPieces } from '../src/lib/pageMarkdown.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';

const save = (source) => docToMarkdown(markdownToDoc(source)).trimEnd();
const shaded = (html) => html.match(/hand-mark--shade/g)?.length ?? 0;

test('{{이렇게}} 쓰면 글자 뒤를 색연필로 칠한다', async () => {
  const { html } = await renderMarkdown('어차피 {{정답이 존재하는 세상}}을 살아가지 않으니');
  assert.match(html, /hand-mark--shade"[^>]*><span class="hand-mark-text">정답이 존재하는 세상<\/span><\/span>을/);
});

test('색연필은 줄이 바뀌거나 다른 표시가 섞여도 한 번에 칠해진다', async () => {
  const { html } = await renderMarkdown('{{첫 줄에서\n**둘째 줄**의 ==밑줄==과 ((원))까지}} 이어진다.', { breaks: true });
  assert.equal(shaded(html), 1);
  assert.match(html, /<strong>둘째 줄<\/strong>/);
  assert.match(html, /hand-mark--under/);
  assert.match(html, /hand-mark--circle/);
});

test('편집기에서 열었다 저장해도 칠한 자리가 그대로 남는다', () => {
  for (const source of [
    '어차피 {{정답이 존재하는 세상}}을 살아가지 않으니',
    '{{첫 줄에서\n둘째 줄까지}} 이어진다.',
    '{{길게 칠한 말 속의 ==밑줄==과 ((원))}}',
    '**{{굵은 칠}}**',
    '> **12p** {{책에서 칠한 구절}} 다음',
  ]) assert.equal(save(source), source);
});

test('중괄호를 글자로 쓰면 칠로 바뀌지 않는다', async () => {
  const doc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'style={{ color }} 와 {{이름}}' }] }] };
  const md = docToMarkdown(doc);
  const back = markdownToDoc(md).content[0].content;
  assert.equal(back.map((n) => n.text).join(''), 'style={{ color }} 와 {{이름}}');
  assert.ok(back.every((n) => !n.marks?.length));
  assert.equal(shaded((await renderMarkdown(md)).html), 0);
  assert.equal(shaded((await renderMarkdown(inkMarkdown('{{이름}}'))).html), 0);
  assert.equal(shaded((await renderMarkdown('`{{코드}}`\n\n```js\n{{ a }}\n```')).html), 0);
});

test('페이지에서 고칠 때 칠한 구절은 줄마다 칠해 저장하고, 안쪽 밑줄 때문에 토막 나지 않는다', async () => {
  const inks = [...'앞의 칠한 말 뒤'].map((ch) => ({ ch, on: 0 }));
  for (let i = 3; i < 7; i++) inks[i].on |= bit('shade');
  inks[3].on |= bit('under');
  const text = writeInk(inks);
  assert.equal(inkMarkdown(text), '앞의 {{==칠==한 말}} 뒤');
  assert.deepEqual(readInk(text), inks);
  assert.equal(plainText(text), '앞의 칠한 말 뒤');
  const [piece] = markdownPieces('{{첫 줄\n둘째 줄}} 끝', true);
  assert.equal(piece.text.split('\n').map((line) => inkMarkdown(line)).join('\n'), '{{첫 줄}}\n{{둘째 줄}} 끝');
  assert.equal(shaded((await renderMarkdown(inkMarkdown(writeInk([...'a}}b'].map((ch) => ({ ch, on: bit('shade') })))))).html), 0 + 1);
});

test('칠한 말의 일부만 굵어도 빈칸이 기호 안에 남지 않는다', async () => {
  const inks = (text, ...on) => [...text].map((ch) => ({ ch, on: on.reduce((all, m) => all | bit(m), 0) }));
  const node = (text, ...marks) => ({ type: 'text', text, marks: marks.map((type) => ({ type })) });
  const write = (...content) => docToMarkdown({ type: 'doc', content: [{ type: 'paragraph', content }] }).trimEnd();
  const cases = [
    [inkMarkdown(writeInk([...inks('앞 '), ...inks('듯이. ', 'shade'), ...inks('이것이다.', 'shade', 'bold')])), '앞 {{듯이.}} **{{이것이다.}}**'],
    [inkMarkdown(writeInk([...inks('굵고. ', 'shade', 'bold'), ...inks('아니다.', 'shade')])), '**{{굵고.}}** {{아니다.}}'],
    [write(node('굵고. ', 'bold', 'handShade'), node('아니다.', 'handShade')), '**{{굵고.}}** {{아니다.}}'],
    [write(node('굵고.', 'bold', 'handShade'), node(' ', 'handShade'), node('굵다.', 'bold', 'handShade')), '**{{굵고.}}** **{{굵다.}}**'],
    [write(node('듯이. ', 'handShade'), node('이것이다.', 'bold', 'handShade')), '{{듯이. **이것이다.**}}'],
  ];
  for (const [md, want] of cases) {
    assert.equal(md, want);
    assert.doesNotMatch((await renderMarkdown(md)).html, /[{}]/);
    assert.equal(save(md), md);
  }
});

test('전에 저장해 둔 고치던 글의 표시 번호는 바뀌지 않는다', () => {
  assert.deepEqual(['bold', 'strike', 'under', 'circle', 'bracket', 'shade'].map(bit), [1, 2, 4, 8, 16, 32]);
});
