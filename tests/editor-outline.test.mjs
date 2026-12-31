// 편집기 옆 목차에는 발행된 글의 목차와 같은 제목만 나옵니다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { getSchema } from '@tiptap/core';
import { blogExtensions } from '../src/app/studio/write/editor/extensions.ts';
import { outlineOf } from '../src/app/studio/write/editor/headings.ts';
import { splitPost } from '../src/app/studio/write/lib/frontmatter.ts';
import { markdownToDoc } from '../src/app/studio/write/lib/markdown.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';

globalThis.Element ??= class {};
const schema = getSchema(blogExtensions());
const outline = (md) => outlineOf(schema.nodeFromJSON(markdownToDoc(md)));

test('## 와 ### 만 차례대로 담고, 빈 제목과 토글 안의 제목은 뺀다', () => {
  const md = '# 하나\n\n## 둘 **굵게**\n\n글\n\n### 셋\n\n#### 넷\n\n## \n\n## 다섯';
  assert.deepEqual(outline(md).map(({ slug, depth, text }) => [slug, depth, text]), [['heading-0', 2, '둘 굵게'], ['heading-1', 3, '셋'], ['heading-2', 2, '다섯']]);
  const doc = schema.nodeFromJSON(markdownToDoc(md));
  for (const { pos, text } of outlineOf(doc)) assert.equal(doc.nodeAt(pos).textContent, text);
});

test('이미 올린 글은 블로그의 목차와 똑같이 나온다', async () => {
  const root = new URL('../content/posts/', import.meta.url);
  const flat = (text) => text.replace(/<[^>]*>|&[^;]+;|[^\p{L}\p{N}]/gu, '');
  let seen = 0;
  for (const file of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.md'))) {
    const { body } = splitPost(readFileSync(new URL(file, root), 'utf8'));
    const { headings } = await renderMarkdown(body);
    const want = headings.filter((h) => h.depth === 2 || h.depth === 3).map((h) => [h.depth, flat(h.text)]);
    assert.deepEqual(outline(body).map((h) => [h.depth, flat(h.text)]), want, file);
    seen += want.length;
  }
  assert.ok(seen > 100);
});
