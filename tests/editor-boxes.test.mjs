import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markdownToDoc, docToMarkdown, restoreEditorDoc } from '../src/app/studio/write/lib/markdown.ts';
import { splitPost } from '../src/app/studio/write/lib/frontmatter.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';
import { BOX_COLORS, CALLOUTS, foldMarker } from '../src/lib/writingBoxes.ts';
import { PENCILS, THEMES, WRITING_COLORS } from '../design-system/tokens.ts';

test('편집기와 디자인 시스템의 글 블록 색상 순서, 이름, 두 모드의 기본색이 같다', () => {
  const { color } = JSON.parse(readFileSync('design-system/tokens.json', 'utf8'));
  for (const theme of ['dark', 'navy', 'light']) {
    const palette = color.writing[theme];
    assert.deepEqual(Object.keys(palette), BOX_COLORS);
    for (const key of BOX_COLORS) {
      assert.equal(palette[key].$description, WRITING_COLORS[key]);
      assert.equal(palette[key].$value, key === 'blue' ? THEMES[theme].accent : PENCILS[key]);
    }
  }
});

const doc = (...content) => ({ type: 'doc', content });
const paragraph = text => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const heading = text => ({ ...paragraph(text), type: 'heading', attrs: { level: 2 } });
const fold = (...content) => ({
  type: 'accordion', attrs: { tag: '생각', color: 'sage', legacy: false, marker: false },
  content: [{ ...paragraph('왜 그럴까?'), type: 'accordionTitle' }, ...content],
});
const titleOf = node => node.content[0].content?.[0].text ?? '';
const titled = (node, title) => ({ ...node, content: [{ ...paragraph(title), type: 'accordionTitle' }, ...node.content.slice(1)] });
const box = (...content) => ({
  type: 'questionCallout', attrs: { kind: 'question', label: '비교해 보기', color: 'lavender' }, content,
});

test('기존 학습 노트의 종료 주석과 다음 제목으로 나뉘는 토글, 목차, 그림을 보존한다', async () => {
  for (const name of ['js-01-스코프', 'object-05-녹음-방식이-늘어날-때']) {
    const { body } = splitPost(readFileSync('content/posts/study/' + name + '.md', 'utf8'));
    const source = markdownToDoc(body);
    const folds = source.content.filter(item => item.type === 'accordion');
    assert.deepEqual(folds.map(titleOf), ['책 내용 정리', '스터디에서 나눈 이야기']);
    assert.equal(folds[0].attrs.marker, body.includes('<!-- /책 내용 정리 -->'));
    const saved = docToMarkdown(source);
    assert.doesNotMatch(saved, /<!--fold:/);
    assert.equal(docToMarkdown(markdownToDoc(saved)), saved);
    const rendered = await renderMarkdown(body);
    assert.deepEqual(await renderMarkdown(saved), rendered);
    assert.equal(rendered.html.match(/<details class="book-summary/g).length, 2);
    assert.ok(!rendered.headings.some(h => folds.some(f => titleOf(f) === h.text)));
  }
});

test('예전 임시 저장본에서 접은 절을 옮기거나 이름과 색을 바꿔도 뒷문단은 밖에 남는다', async () => {
  const original = doc(heading('책 내용 정리'), paragraph('책 속 문장'), heading('다음'), paragraph('내 생각'));
  const restored = restoreEditorDoc(original);
  assert.equal(original.content[0].type, 'heading');
  assert.deepEqual(restoreEditorDoc(restored), restored);
  const first = restored.content[0];
  assert.equal(first.type, 'accordion');
  const moved = doc(first, paragraph('별도 문단'));
  assert.match(docToMarkdown(moved), /<!-- \/책 내용 정리 -->\n\n별도 문단/);
  for (const change of [{ title: '내 요약' }, { color: 'clay' }, { tag: '예시' }]) {
    const { title, ...attrs } = change;
    const edit = { ...(title ? titled(first, title) : first), attrs: { ...first.attrs, ...attrs } };
    const saved = docToMarkdown(doc(edit, paragraph('다음')));
    assert.match(saved, /<!--fold:[^>]+-->/);
    const result = markdownToDoc(saved);
    assert.equal(result.content[0].attrs.legacy, false);
    assert.deepEqual(result.content[1], paragraph('다음'));
    assert.match((await renderMarkdown(saved)).html, /<\/details>\s*<p>다음<\/p>/);
  }
  first.content.push(heading('안쪽 제목'));
  assert.match(docToMarkdown(moved), /<!--fold:/);
  assert.deepEqual((await renderMarkdown(docToMarkdown(moved))).headings, []);
});

test('토글과 콜아웃을 중첩하고 같은 제목을 써도 목차에는 펼쳐진 글의 제목만 남는다', async () => {
  const source = doc(fold(box(fold(heading('중복'), paragraph('안쪽')), heading('역시 안쪽')), paragraph('끝')), heading('중복'));
  const saved = docToMarkdown(source);
  assert.deepEqual(markdownToDoc(saved), source);
  const { html, headings } = await renderMarkdown(saved);
  assert.match(html, /<details[^>]+sage[\s\S]*<aside[^>]+lavender[\s\S]*<details[^>]+sage/);
  assert.match(html, /비교해 보기/);
  assert.doesNotMatch(html, /<!--\/?fold|\[!question/);
  assert.deepEqual(headings.map(h => h.text), ['중복']);
  assert.ok(html.lastIndexOf('id="' + headings[0].slug + '"') > html.lastIndexOf('</details>'));
});

test('표에 붙여 넣은 상자는 일반 줄로 풀어 제목과 본문을 보존한다', async () => {
  const table = markdownToDoc('| 항목 |\n| --- |\n| 예시 |');
  const cell = table.content[0].content[1].content[0];
  cell.content.push(fold(box(paragraph('다음 | 문장'))));
  const body = docToMarkdown(table);
  assert.match((await renderMarkdown(body)).html, /예시<br>왜 그럴까\?<br>생각<br>비교해 보기<br>다음 \| 문장/);
  assert.equal(docToMarkdown(markdownToDoc(body)), body);
});

test('목록 안의 콜아웃, 빈 문단, 토글과 뒤따르는 문단은 서로 합쳐지지 않는다', () => {
  const source = markdownToDoc('- 첫 항목');
  const item = source.content[0].content[0];
  item.content.push(box({ type: 'paragraph' }, paragraph('첫 블록')), box(paragraph('둘째 블록')), paragraph('밖'), fold(paragraph('접은 부분')));
  const saved = docToMarkdown(source);
  const restored = markdownToDoc(saved);
  assert.deepEqual(restored.content[0].content[0], item);
  assert.equal(docToMarkdown(restored), saved);
});

test('일곱 콜아웃 이름표와 색상, 첫 줄 강조, 가로선을 다시 열 수 있다', async () => {
  for (const [i, kind] of Object.keys(CALLOUTS).entries()) {
    const color = BOX_COLORS[i] ?? null;
    const callout = box({ ...paragraph('첫 줄'), content: [{ type: 'text', text: '첫 줄', marks: [{ type: 'bold' }] }] });
    callout.attrs = { kind, label: '주석 --> **괄호** [가] _나_', color };
    const saved = docToMarkdown(doc(callout));
    assert.deepEqual(markdownToDoc(saved), doc(callout));
    const rendered = await renderMarkdown(saved, { breaks: true });
    assert.match(rendered.html, /<p><strong>첫 줄<\/strong><\/p>/);
    if (color) assert.ok(rendered.html.includes('data-box-color="' + color + '"'));
  }
  const hr = doc(box({ type: 'horizontalRule' }));
  assert.deepEqual(markdownToDoc(docToMarkdown(hr)), hr);
});

test('이름표에 넣은 태그와 잘못된 색상은 실행되지 않고, 짝 없는 표지와 코드 예제는 접지 않는다', async () => {
  const unsafe = '"><img src=x onerror=alert(1)> --><script>';
  const callout = box(paragraph('본문'));
  callout.attrs = { kind: 'constructor', label: unsafe, color: unsafe };
  const outer = titled(fold(callout), unsafe);
  outer.attrs = { tag: unsafe, color: unsafe };
  const { html } = await renderMarkdown(docToMarkdown(doc(outer)));
  assert.doesNotMatch(html, /<img|<script|data-box-color|callout-constructor/);
  assert.match(html, /&lt;img/);
  for (const md of [foldMarker({ title: '끝 없음' }), '<!--fold:%xx-->\n\n뒤\n\n<!--/fold-->', '~~~\n' + foldMarker() + '\n<!--/fold-->\n~~~', '> [!question:bad]\n> 뒤']) {
    const out = markdownToDoc(md);
    assert.ok(!out.content.some(it => ['accordion', 'questionCallout'].includes(it.type)));
    assert.doesNotMatch((await renderMarkdown(md)).html, /<details|<aside/);
  }
});

const quote = (color, ...content) => ({ type: 'blockquote', attrs: { color }, content });

test('일반 인용문의 기본 파랑은 기존 문법을 쓰고 책 속 문장 콜아웃과 구별한다', async () => {
  const body = '> 첫 문단\n>\n> 다음 문단\n';
  const source = doc(quote(null, paragraph('첫 문단'), paragraph('다음 문단')));
  assert.deepEqual(markdownToDoc(body), source);
  assert.deepEqual(markdownToDoc('> <!--quote:blue-->\n' + body), source);
  source.content[0].attrs.color = 'blue';
  assert.equal(docToMarkdown(source), body);
  assert.match((await renderMarkdown(body)).html, /^<blockquote>\s*<p>첫 문단<\/p>\s*<p>다음 문단<\/p>\s*<\/blockquote>/);
  const callout = '> [!quote]\n> 책에서';
  assert.equal(markdownToDoc(callout).content[0].type, 'questionCallout');
  assert.match((await renderMarkdown(callout)).html, /<aside[^>]+callout-quote/);
});

test('인접하거나 중첩된 인용문은 여러 문단을 저장하고 다시 열어도 각자의 색을 유지한다', async () => {
  assert.deepEqual(BOX_COLORS, ['blue', 'lavender', 'sage', 'ochre', 'clay']);
  const source = doc(
    quote('sage', paragraph('첫 문단'), paragraph('다음 문단'),
      quote('ochre', paragraph('안쪽')), quote(null, paragraph('안쪽 둘')), paragraph('마지막')),
    quote('clay', paragraph('다른 색')),
    quote(null, paragraph('기본')),
    quote('lavender', fold(box(quote('sage', paragraph('접은 글 속 인용'))))),
  );
  const saved = docToMarkdown(source);
  assert.deepEqual(markdownToDoc(saved), source);
  assert.equal(docToMarkdown(markdownToDoc(saved)), saved);
  for (const breaks of [true, false]) {
    const { html } = await renderMarkdown(saved, { breaks });
    const colors = Array.from(html.matchAll(/<blockquote(?: data-box-color="(\w+)")?>/g), m => m[1] ?? null);
    assert.deepEqual(colors, ['sage', 'ochre', null, 'clay', null, 'lavender', 'sage']);
    assert.doesNotMatch(html, /<!--quote:/);
  }
});

test('들여쓴 목록 안에서도 인용문과 뒤따르는 본문이 합쳐지지 않는다', async () => {
  const tight = '- 첫 항목\n  > 인용\n- 다음 항목\n';
  assert.equal(docToMarkdown(markdownToDoc(tight)), tight);
  const tinted = tight.replace('> 인용', '> <!--quote:sage-->\n  > 인용');
  assert.equal(docToMarkdown(markdownToDoc(tinted)), tinted);
  for (const markdown of ['- 첫 항목', '10. 첫 항목', '- 바깥\n  - 첫 항목']) {
    const source = markdownToDoc(markdown);
    const outer = source.content[0].content[0];
    const item = outer.content[1]?.content[0] ?? outer;
    item.content.push(quote('sage', paragraph('인용')), quote('clay', paragraph('둘')), paragraph('밖'));
    const saved = docToMarkdown(source);
    const restored = markdownToDoc(saved);
    const parent = restored.content[0].content[0];
    assert.deepEqual(parent.content[1]?.type === 'bulletList' ? parent.content[1].content[0] : parent, item);
    assert.equal(docToMarkdown(restored), saved);
    assert.match((await renderMarkdown(saved)).html, /<blockquote data-box-color="sage">[\s\S]*<blockquote data-box-color="clay">[\s\S]*<\/blockquote>\s*<p>밖<\/p>/);
  }
});

test('지원하지 않는 인용문 색상과 코드 예제의 주석은 스타일에 영향을 주지 않는다', async () => {
  for (const color of ['oat', 'constructor', '"><script>']) {
    assert.equal(docToMarkdown(doc(quote(color, paragraph('본문')))), '> 본문\n');
  }
  for (const md of ['> <!--quote:unknown-->\n> 본문', '~~~\n> <!--quote:sage-->\n~~~']) {
    assert.doesNotMatch((await renderMarkdown(md)).html, /data-box-color/);
  }
});

test('편집기가 끝에 붙인 빈 문단 때문에 열어 보기만 한 글이 바뀌지 않는다', () => {
  const markdown = '## 스터디에서 나눈 이야기\n\n함께 나눈 이야기예요.\n';
  const opened = markdownToDoc(markdown);
  assert.equal(opened.content.at(-1).type, 'accordion');
  opened.content.push({ type: 'paragraph' });
  assert.equal(docToMarkdown(opened), docToMarkdown(markdownToDoc(markdown)));
});
