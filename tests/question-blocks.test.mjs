/** 궁금한 점과 답을 한 묶음으로 잇는 규칙(src/lib/questionBlocks.ts)을 봅니다. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';

const html = async (md) => (await renderMarkdown(md)).html;
const count = (text, part) => text.split(part).length - 1;

test('질문, 풀이, 내 정리를 한 묶음으로 잇고 다음 제목에서 끝낸다', async () => {
  const out = await html('> [!question]\n> 왜 그럴까?\n\n답이다.\n\n**내 정리** 내 말이다.\n\n## 다음\n\n다른 글');
  assert.equal(count(out, 'class="qa"'), 1);
  assert.match(out, /<summary class="qa-question">[\s\S]*왜 그럴까\?[\s\S]*<\/summary>/);
  assert.match(out, /class="qa-answer"><p>답이다\.<\/p>/);
  assert.match(out, /class="qa-end"><p><strong>내 정리<\/strong> 내 말이다\./);
  assert.ok(out.indexOf('</details>') < out.indexOf('다음'));
});

test('답이 없는 질문은 콜아웃으로 남고, 이어진 질문은 서로 섞이지 않는다', async () => {
  const out = await html('> [!question]\n> 하나일까?\n\n> [!question]\n> 둘일까?\n\n둘의 답');
  assert.equal(count(out, 'callout-question'), 1);
  assert.equal(count(out, 'class="qa"'), 1);
  assert.ok(out.indexOf('하나일까') < out.indexOf('class="qa"'));
});

test('같은 상자에 적어 둔 답은 풀이로 옮기고, 물음표로 끝나지 않는 부탁은 통째로 질문이다', async () => {
  const both = await html('> [!question]\n> 스레드가 뭘까?\n>\n> 실행 흐름이다.');
  assert.match(both, /qa-ask"><p>스레드가 뭘까\?<\/p>\n<\/div>/);
  assert.match(both, /qa-answer"><p>실행 흐름이다\./);
  const ask = await html('> [!question]\n> 적어 보기.\n>\n> - 누가 부를까?\n\n답');
  assert.match(ask, /qa-ask">[\s\S]*누가 부를까\?[\s\S]*<\/summary>/);
});

test('답 뒤에 나온 굵은 작은 제목과 접힌 칸은 묶음에 넣지 않는다', async () => {
  const out = await html('> [!question]\n> 왜?\n\n답\n\n**코드 추적**\n\n다른 이야기\n\n## 스터디에서 나눈 이야기\n\n논의');
  assert.ok(out.indexOf('</details>') < out.indexOf('코드 추적'));
  assert.equal(count(out, '<details'), 2);
});

test('풀이를 닫는 핵심 콜아웃은 정리 자리에 놓고, 풀이 속 코드와 링크도 그대로 그린다', async () => {
  const out = await html('> [!question]\n> 왜?\n\n[글](https://example.com)\n\n```js\nconst a = 1;\n```\n\n> [!tip]\n> 핵심이다.');
  assert.match(out, /class="qa-end"><aside[^>]*callout-tip/);
  assert.match(out, /qa-answer">[\s\S]*target="_blank"[\s\S]*<pre class="shiki/);
});

test('공부 노트의 큰 부분에만 머리를 달고, 책 내용 다음에 내 정리의 시작을 알린다', async () => {
  const md = '## 책 내용 정리\n\n책\n\n<!-- /책 내용 정리 -->\n\n들어가는 말\n\n## 작은 제목\n\n글\n\n## 출처\n\n- 책';
  const note = (await renderMarkdown(md, { parts: true })).html;
  assert.match(note, /<details class="book-summary" data-part="From the book"/);
  assert.match(note, /<\/details>\s*<div class="part-head" data-part="My notes"/);
  assert.match(note, /<h2 id="[^"]*">작은 제목/);
  assert.match(note, /<h2 id="[^"]*" data-part="Sources">출처/);
  assert.doesNotMatch(await html(md), /data-part|part-head/);
  const thought = (await renderMarkdown('## 책 내용 정리\n\n책\n\n<!-- /책 내용 정리 -->\n\n## 읽으며 생각한 것\n\n글', { parts: true })).html;
  assert.doesNotMatch(thought, /part-head/);
});
