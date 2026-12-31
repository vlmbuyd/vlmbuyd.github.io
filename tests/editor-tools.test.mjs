// 편집기의 찾기, 표 도구, 제목 접기, 기본 틀, 글 정보 칸, 링크 카드가 글을 망가뜨리지 않는지 봅니다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { getSchema } from '@tiptap/core';
import { EditorState } from '@tiptap/pm/state';
import { blogExtensions } from '../src/app/studio/write/editor/extensions.ts';
import { findMatches, replaceAll, search, readFind, FindInBody } from '../src/app/studio/write/editor/find.ts';
import { sectionOf, wrapSection } from '../src/app/studio/write/editor/fold.ts';
import { cellAt, setAlign, tableAction } from '../src/app/studio/write/editor/tableTools.ts';
import { docToMarkdown, markdownToDoc } from '../src/app/studio/write/lib/markdown.ts';
import { readFields, withAlsoIn, withKeywords, withOrder } from '../src/app/studio/write/lib/fields.ts';
import { readMeta, splitPost, writeMeta } from '../src/app/studio/write/lib/frontmatter.ts';
import { linkCard, oneUrl, ownPost } from '../src/app/studio/write/lib/linkInfo.ts';
import { hasGuides, templateFor } from '../src/app/studio/write/lib/templates.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';

globalThis.Element ??= class {};
const schema = getSchema(blogExtensions());
/** 화면 없이 상태만 바꾸는 편집기 */
function editorOf(md) {
  const view = {
    state: EditorState.create({ doc: schema.nodeFromJSON(markdownToDoc(md)), plugins: FindInBody.config.addProseMirrorPlugins.call({}) }),
    dispatch(tr) { this.state = this.state.apply(tr); },
    focus() {},
  };
  return { view, get state() { return view.state; }, markdown: () => docToMarkdown(view.state.doc.toJSON()) };
}
const posOf = (ed, text) => {
  let at = -1;
  ed.state.doc.descendants((n, pos) => { if (at < 0 && n.isText && n.text.includes(text)) at = pos; });
  return at;
};

test('서식으로 나뉜 말도 찾고, 바꿔도 서식이 남는다', () => {
  const ed = editorOf('사과와 **사과**, `사과`\n\n사**과**나무 Apple apple');
  assert.equal(findMatches(ed.state.doc, '사과').length, 4);
  assert.equal(findMatches(ed.state.doc, 'apple').length, 2);
  assert.equal(findMatches(ed.state.doc, 'apple', true).length, 1);
  assert.equal(findMatches(ed.state.doc, '').length, 0);
  search(Object.assign(ed.view, { domAtPos: () => ({ node: {} }), nodeDOM: () => null, dom: { querySelector: () => null } }), '사과', false);
  assert.equal(readFind(ed.state).matches.length, 4);
  assert.equal(replaceAll(ed.view, '배'), 4);
  assert.match(ed.markdown(), /^배와 \*\*배\*\*, `배`/);
});

test('표의 줄과 칸을 바꿔도 첫 줄은 제목 줄이고 정렬이 칸을 따라간다', () => {
  const md = '| 가 | 나 |\n| :-- | --: |\n| 1 | 2 |\n| 3 | 4 |';
  const act = (text, action) => {
    const ed = editorOf(md);
    tableAction(ed, cellAt(ed.state, posOf(ed, text)), action);
    return ed.markdown().replace(/ +/g, ' ');
  };
  const rows = (out) => out.trim().split('\n').map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
  assert.deepEqual(rows(act('가', 'colRight')).filter((_, i) => i !== 1), [['나', '가'], ['2', '1'], ['4', '3']]);
  assert.match(rows(act('가', 'colRight'))[1].join(' '), /^-+: :-+$/);
  assert.deepEqual(rows(act('1', 'rowDown')).slice(2), [['3', '4'], ['1', '2']]);
  assert.deepEqual(rows(act('4', 'rowDelete')).slice(2), [['1', '2']]);
  assert.deepEqual(rows(act('나', 'colDelete')).map((r) => r.length), [1, 1, 1, 1]);
  assert.deepEqual(rows(act('2', 'colBefore'))[0], ['가', '', '나']);
  assert.deepEqual(rows(act('가', 'rowDelete')), rows(editorOf(md).markdown()));
  const ed = editorOf(md);
  setAlign(ed, cellAt(ed.state, posOf(ed, '1')), 'center');
  assert.match(rows(ed.markdown())[1][0], /^:-+:$/);
});

test('제목 접기는 글에 남지 않고, 접기 블록으로 묶으면 블로그가 아는 형식이 된다', async () => {
  const ed = editorOf('## 하나\n\n글\n\n### 작은 제목\n\n더\n\n## 둘\n\n끝');
  const at = posOf(ed, '하나') - 1;
  assert.equal(sectionOf(ed.state.doc, at).count, 3);
  ed.view.dispatch(wrapSection(ed.state, at));
  const { html } = await renderMarkdown(ed.markdown());
  assert.match(html, /<details[\s\S]*하나[\s\S]*더[\s\S]*<\/details>[\s\S]*<h2[^>]*>[\s\S]*둘/);
});

test('손대지 않은 기본 틀은 빈 글이고, 쓴 칸만 글에 남는다', () => {
  for (const meta of [{ category: 'article' }, { category: 'study' }, { category: 'journal' }, { category: 'review', review: { kind: 'book' } }, { category: 'review', review: { kind: 'movie' } }]) {
    const doc = templateFor(meta);
    assert(hasGuides(doc.content));
    schema.nodeFromJSON(doc).check();
    assert.equal(docToMarkdown(doc), '', meta.category);
  }
  const doc = templateFor({ category: 'article' });
  doc.content[3].content = [{ type: 'text', text: '이렇게 풀었어요.' }];
  assert.equal(docToMarkdown(doc).trim(), '## 어떻게 풀었나\n\n이렇게 풀었어요.');
  // 토글은 제목만 고쳐 써도 남습니다.
  const study = templateFor({ category: 'study' });
  study.content.find((n) => n.type === 'accordion').content[0].content[0].text = '내가 쓴 제목';
  const saved = docToMarkdown(study);
  assert.equal(markdownToDoc(saved).content.find((n) => n.type === 'accordion').content[0].content[0].text, '내가 쓴 제목');
});

test('글 정보에서 한 칸을 고쳐도 다른 머리말은 한 글자도 바뀌지 않는다', () => {
  let seen = 0;
  for (const dir of ['article', 'journal', 'review', 'study']) for (const name of readdirSync(`content/posts/${dir}`).filter((n) => n.endsWith('.md'))) {
    const { frontMatter } = splitPost(readFileSync(`content/posts/${dir}/${name}`, 'utf8'));
    const meta = readMeta(frontMatter);
    const fields = readFields(meta.extra);
    if (fields.keywords.length) {
      seen++;
      assert.equal(withKeywords(withKeywords(meta.extra, ['임시']), fields.keywords).replace(/["'\s]/g, ''), meta.extra.replace(/keywords:\s*\n((?:\s*- .*\n?)+)/, (_, l) => `keywords: [${l.trim().split(/\s*\n?\s*- /).filter(Boolean).join(', ')}]\n`).replace(/["'\s]/g, ''), name);
    }
    const line = 'seriesOrder: 3';
    const rest = (extra) => extra.split('\n').filter((l) => !l.startsWith('seriesOrder:')).join('\n');
    assert.equal(rest(withOrder(meta.extra, 3)), rest(meta.extra), name);
    assert(withOrder(meta.extra, 3).split('\n').includes(line));
    assert.deepEqual(readMeta(writeMeta({ ...meta, extra: withOrder(meta.extra, 3) }, frontMatter)).tags, meta.tags);
  }
  assert(seen > 10);
  const also = withAlsoIn('series: "가"\nkeywords: [a]', { category: 'review', photo: '/images/a.webp' });
  assert.equal(also, 'series: "가"\nkeywords: [a]\nalsoIn:\n  category: review\n  photo: /images/a.webp');
  assert.deepEqual(readFields(also), { keywords: ['a'], alsoIn: { category: 'review', photo: '/images/a.webp' } });
  assert.equal(withAlsoIn(also), 'series: "가"\nkeywords: [a]');
});

test('링크 카드는 블로그가 그릴 수 있는 인용 상자다', async () => {
  assert.equal(oneUrl(' https://a.com/b '), 'https://a.com/b');
  for (const text of ['https://a.com 와 글', 'a.com', 'javascript:alert(1)', 'https://a']) assert.equal(oneUrl(text), '');
  const posts = [{ slug: '첫-글', path: 'content/posts/article/첫-글.md', title: '첫 글' }];
  assert.equal(ownPost(`https://vlmbuyd.github.io/posts/${encodeURIComponent('첫-글')}/`, posts)?.title, '첫 글');
  assert.equal(ownPost('https://example.com/posts/첫-글/', posts), undefined);
  const md = docToMarkdown({ type: 'doc', content: [linkCard({ href: 'https://a.com/?a=1&b=2', title: '제목 [1] <b>', description: '설명 *별*', site: 'a.com' }, '/images/x.webp')] });
  assert.equal(docToMarkdown(markdownToDoc(md)), md);
  const { html } = await renderMarkdown(md);
  assert.match(html, /<blockquote[\s\S]*<img src="\/images\/x\.webp"[\s\S]*href="https:\/\/a\.com\/\?a=1&(?:amp;|#x26;)b=2"[\s\S]*제목 \[1\] &lt;b&gt;[\s\S]*설명 \*별\*/);
});

test('올린 썸네일 사진은 분류와 상관없이 쓰고, 벨로그 표지는 썸네일로 세지 않는다', async () => {
  const { thumbPhoto } = await import('../src/lib/journalPhoto.ts');
  const { keptId } = await import('../src/app/studio/write/lib/images.ts');
  for (const category of ['article', 'study', 'journal', 'review']) assert.equal(thumbPhoto({ category, photo: '/images/a/b.webp' }), '/images/a/b.webp');
  assert.equal(thumbPhoto({ category: 'article', photo: '/velog/a.webp', velogThumbnail: '/velog/a.webp' }), undefined);
  assert.equal(thumbPhoto({ category: 'journal', photo: '/velog/a.webp', velogThumbnail: '/velog/a.webp' }), '/velog/a.webp');
  assert.equal(thumbPhoto({ category: 'article' }), undefined);
  assert.equal(keptId('draft-image:123abc456def'), '123abc456def');
  assert.equal(keptId('/images/첫-글/123abc456def.webp'), '123abc456def');
  assert.equal(keptId('/photos/exam.webp'), '');
  assert.equal(keptId(), '');
});
