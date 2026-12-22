import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { joinPost, splitPost } from '../src/app/studio/write/lib/frontmatter.ts';
import { docToMarkdown, looksLikeMarkdown, markdownToDoc, restoreEditorDoc } from '../src/app/studio/write/lib/markdown.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';

const text = (value) => ({ type: 'text', text: value });
const blank = { type: 'paragraph' };
const line = { type: 'hardBreak' };
const save = (source) => docToMarkdown(markdownToDoc(source));
const html = async (source) => (await renderMarkdown(source)).html.trim().replace(/<br\s*\/?>/gi, '<br>');

test('Enter와 Shift+Enter로 만든 문단, 줄바꿈, 빈 줄이 미리보기와 발행 후에도 같다', async () => {
  const editor = new Editor({ element: null, extensions: [StarterKit], content: markdownToDoc('') });
  try {
    editor.chain()
      .insertContent(text('처음')).splitBlock()
      .insertContent(text('둘째')).setHardBreak().insertContent(text('이어지는 줄'))
      .splitBlock().splitBlock().splitBlock().insertContent(text('끝')).run();
    const doc = editor.getJSON();
    const body = docToMarkdown(doc);
    const published = splitPost(joinPost('title: 시험', body)).body;
    assert.deepEqual(markdownToDoc(published), doc);
    assert.match(body, /^처음\n\n둘째\\\n이어지는 줄/);
    assert.equal(await html(body), '<p>처음</p>\n<p>둘째<br>이어지는 줄</p>\n<br>\n\n<br>\n\n<p>끝</p>');
    assert.equal(await html(published), await html(body));
  } finally {
    editor.destroy();
  }
});

test('줄바꿈 태그만 있던 블록은 각각 편집할 수 있는 빈 문단이 된다', () => {
  const source = '앞\r\n\r\n<BR />\r\n<br/>\r\n\r\n뒤';
  const doc = markdownToDoc(source);
  assert.deepEqual(doc.content.slice(1, -1), [blank, blank]);
  assert.deepEqual(markdownToDoc(docToMarkdown(doc)), doc);
  doc.content[1].content = [text('사이')];
  assert.equal(docToMarkdown(doc), '앞\n\n사이\n\n<br/>\n\n뒤\n');
  assert.equal(docToMarkdown(markdownToDoc('')), '');
  const title = markdownToDoc('## 제목');
  title.content.push(blank); // Tiptap이 자동으로 추가하는 마지막 입력 칸
  assert.equal(docToMarkdown(title), '## 제목\n');
});

test('저장해 둔 예전 편집기 문서도 원본을 바꾸지 않고 복원한다', () => {
  const draft = { type: 'doc', content: [
    { type: 'paragraph', content: [text('첫째'), { type: 'inlineHtml', attrs: { html: '<br/>' } }, { type: 'softBreak' }, text('둘째')] },
    { type: 'rawBlock', content: [text('<br/>')] },
    { type: 'paragraph', content: [text('다음')] },
  ] };
  const restored = restoreEditorDoc(draft);
  assert.deepEqual(restored.content[0].content, [text('첫째'), line, text('둘째')]);
  assert.deepEqual(restored.content[1], blank);
  assert.equal(draft.content[1].type, 'rawBlock');
  assert.deepEqual(restoreEditorDoc(restored), restored);
});

test('문장 중간과 끝의 명시적 줄바꿈은 유지하고 원래 띄어쓰기였던 소프트 개행은 구분한다', async () => {
  for (const source of ['첫째<br/>둘째', '첫째\n<br />\n둘째', '첫째\\\n둘째', '첫째  \n둘째']) {
    assert.ok(looksLikeMarkdown(source));
    assert.deepEqual(markdownToDoc(source).content[0].content, [text('첫째'), line, text('둘째')]);
    assert.equal(await html(save(source)), '<p>첫째<br>둘째</p>');
  }
  assert.equal(save('첫째\n둘째'), '첫째\n둘째\n');
  for (const source of ['첫째\n\t\n<br>', '첫째<br><br>둘째<br>', '<br/><br/>', '**첫째<br/>둘째**']) {
    const body = save(source);
    assert.equal(save(body), body);
    assert.equal(await html(body), (await html(source)).replace(/\s+<br>/g, '<br>'));
  }
});

test('표와 제목, 인용문, 목록, 사진 묶음의 줄바꿈은 다시 저장해도 표시가 같다', async () => {
  for (const source of [
    '## 하나<br/>둘',
    '| 항목 |\n| --- |\n| 하나<br/>둘 |',
    '> 하나<br>둘\n>\n> <br/>\n>\n> 셋',
    '> [!note]\n> 하나<br/>둘\n>\n> <br/>\n>\n> 셋',
    '- 하나<br/>둘\n- 셋',
    '![첫 사진](/1.jpg)\n\n![둘](/2.jpg)\n![셋](/3.jpg)\n\n![넷](/4.jpg)<br/>![다섯](/5.jpg)',
  ]) {
    const body = save(source);
    assert.equal(await html(body), await html(source), source);
    assert.equal(save(body), body);
  }
});

test('원문 HTML, 코드 예시와 이스케이프한 태그는 줄바꿈으로 해석하지 않는다', () => {
  const source = ['<div>\n<br/>\n</div>', '예시 <br class="special">', '`<br/>`', '```html\n<br/>\n```', '\\<br/>'].join('\n\n');
  const doc = markdownToDoc(source);
  assert.equal(doc.content[0].type, 'rawBlock');
  assert.equal(doc.content[1].content[1].type, 'inlineHtml');
  assert.equal(doc.content[2].content[0].marks[0].type, 'code');
  assert.equal(doc.content[3].type, 'codeBlock');
  assert.doesNotMatch(JSON.stringify(doc), /hardBreak/);
  assert.equal(docToMarkdown(doc).trim(), source);
});

test('블로그 글과 편집기 미리보기는 벨로그처럼 엔터 한 번을 줄바꿈으로 보여 준다', async () => {
  const { readFileSync } = await import('node:fs');
  for (const file of ['src/app/posts/[slug]/page.tsx', 'src/app/studio/write/editor/Preview.tsx']) {
    assert.match(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), /renderMarkdown\([^)]*breaks: true/, file);
  }
  const shown = (await renderMarkdown('첫째 줄\n둘째 줄\n\n> 인용 첫 줄\n> 인용 둘째 줄', { breaks: true })).html.replace(/<br\s*\/?>/gi, '<br>');
  assert.match(shown, /<p>첫째 줄<br>\s*둘째 줄<\/p>/);
  assert.match(shown, /인용 첫 줄<br>\s*인용 둘째 줄/);
});
