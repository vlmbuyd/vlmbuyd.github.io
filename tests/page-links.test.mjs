// 내 블로그의 페이지로 가는 링크 카드가 편집기를 거쳐도 그대로인지, 글에서 알맞게 그려지는지 봅니다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSchema } from '@tiptap/core';
import { EditorState } from '@tiptap/pm/state';
import { blogExtensions } from '../src/app/studio/write/editor/extensions.ts';
import { looksFor, placeLink } from '../src/app/studio/write/editor/pageLinkView.ts';
import { findPages, ownPage, ownPages } from '../src/app/studio/write/lib/linkInfo.ts';
import { docToMarkdown, markdownToDoc } from '../src/app/studio/write/lib/markdown.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';
import { pageFinder, pagePath } from '../src/lib/pageLinks.ts';
import { retitleLinks } from '../src/lib/postRefs.ts';

globalThis.Element ??= class {};
const schema = getSchema(blogExtensions());
const PAGES = [
  { href: '/posts/글-하나/', kind: 'post', label: '개발', title: '글 하나', description: '설명 <하나>', date: '2026.01.02', art: '/link-art/a.png', cover: '/link-art/a.webp' },
  { href: '/maps/net/', kind: 'map', label: '컨셉 맵', title: '네트워크', description: '', art: '/link-art/b.png', cover: '/link-art/b.webp', map: { src: '/maps/net/map.json', ratio: 2 } },
];
const findPage = pageFinder(PAGES);
const html = async (md) => (await renderMarkdown(md, { findPage })).html;
const round = (md) => docToMarkdown(schema.nodeFromJSON(markdownToDoc(md)).toJSON()).trim();
const types = (md) => markdownToDoc(md).content.map((n) => n.type);

test('작은 카드, 큰 카드, 끼운 지도는 편집기를 거쳐도 글자 하나 바뀌지 않는다', () => {
  for (const md of [
    '앞\n\n[글 하나](/posts/글-하나/)<!--link:small-->\n\n뒤',
    '[글 하나](/posts/글-하나/)<!--link:big-->\n\n[네트워크](/maps/net/)<!--link:map-->',
    '- 목록\n\n  [글 하나](/posts/글-하나/)<!--link:small-->\n\n- 다음',
    '> 인용\n>\n> [글 하나](/posts/글-하나/)<!--link:small-->',
    '[배열 \\[0\\]](/posts/글-하나/)<!--link:small-->',
  ]) assert.equal(round(md), md);
  assert.deepEqual(types('[글 하나](/posts/글-하나/)<!--link:big-->\n\n[네트워크](/maps/net/)<!--link:map-->'), ['pageLink', 'pageLink']);
  assert.equal(markdownToDoc('[배열 \\[0\\] 이야기](/posts/글-하나/)<!--link:small-->').content[0].attrs.title, '배열 [0] 이야기');
});

test('문장 속의 링크와 다른 사이트의 링크는 카드가 되지 않는다', async () => {
  assert.deepEqual(types('문장 속 [글 하나](/posts/글-하나/)<!--link:small--> 이야기'), ['paragraph']);
  assert.deepEqual(types('[글 하나](/posts/글-하나/)'), ['paragraph']);
  assert.deepEqual(types('[남](https://example.com/)<!--link:small-->'), ['paragraph']);
  assert.doesNotMatch(await html('[남](https://example.com/)<!--link:big-->'), /page-card/);
  assert.doesNotMatch(await html('[글 하나](/posts/글-하나/)'), /page-card/);
});

test('글에서는 카드에 설명과 그림을 넣고, 지도는 움직여 볼 자리와 지도 페이지 링크를 둔다', async () => {
  const small = await html('[글 하나](/posts/글-하나/)<!--link:small-->');
  assert.match(small, /data-page-link="small"/);
  assert.match(small, /\/link-art\/a\.png/);
  assert.match(small, /개발, 2026\.01\.02/);
  assert.match(small, /설명 &lt;하나&gt;/);
  assert.doesNotMatch(small, /<p>\s*<a/);
  assert.match(await html('[글 하나](/posts/글-하나/)<!--link:big-->'), /data-page-link="big"[\s\S]*\/link-art\/a\.webp/);
  const map = await html('[네트워크](/maps/net/)<!--link:map-->');
  assert.match(map, /<figure class="concept-map"[^>]*data-map-src="\/maps\/net\/map\.json"/);
  assert.match(map, /<a href="\/maps\/net\/">지도 페이지로 가기/);
  // 아직 배포되지 않은 글은 제목만 있는 카드로 보입니다.
  const unknown = await html('[새 글](/posts/새-글/)<!--link:big-->');
  assert.match(unknown, /page-card-title">새 글/);
  assert.doesNotMatch(unknown, /<img/);
});

test('글의 제목이 바뀌면 카드의 제목도 다른 링크처럼 함께 바뀐다', () => {
  assert.equal(retitleLinks('[글 하나](/posts/글-하나/)<!--link:small-->', ['글-하나'], '글 하나', '새 이름'), '[새 이름](/posts/글-하나/)<!--link:small-->');
});

test('내 페이지를 주소와 낱말로 찾고, 지도 끼우기는 컨셉 맵에서만 고른다', () => {
  assert.equal(pagePath('https://vlmbuyd.github.io/maps/net/?a=1#b'), '/maps/net');
  assert.equal(pagePath('/posts/' + encodeURIComponent('글-하나')), '/posts/글-하나');
  assert.equal(pagePath('https://example.com/maps/net/'), '');
  const post = { slug: '새-글', title: '새 글', date: '2026-02-03', category: 'article', path: 'content/posts/article/새-글.md' };
  const pages = ownPages([post], PAGES);
  // 글은 편집기가 아는 목록을 따르므로 지운 글은 빠지고, 방금 올린 글은 들어갑니다.
  assert.deepEqual(pages.map((p) => p.title), ['새 글', '네트워크']);
  assert.equal(ownPage('https://vlmbuyd.github.io/maps/net/', pages).title, '네트워크');
  assert.deepEqual(findPages('컨셉맵 네트', pages).map((p) => p.href), ['/maps/net/']);
  assert.deepEqual(findPages('컨셉 맵', pages).length, 1);
  assert.deepEqual(looksFor('/posts/a/').map((l) => l.id), ['text', 'small', 'big']);
  assert.deepEqual(looksFor('/maps/net/').map((l) => l.id), ['text', 'small', 'big', 'map']);
});

test('고른 모양대로 링크를 놓고, 문장 속 링크를 남기라고 하면 카드만 아래에 더한다', () => {
  const editorOf = (md) => {
    const view = { state: EditorState.create({ doc: schema.nodeFromJSON(markdownToDoc(md)) }), dispatch(tr) { this.state = this.state.apply(tr); }, focus() {} };
    return { view, get state() { return view.state; } };
  };
  const place = (md, look, keep) => {
    const ed = editorOf(md);
    let at;
    ed.state.doc.descendants((n, pos) => { if (n.marks.some((m) => m.type.name === 'link')) at ??= { from: pos, to: pos + n.nodeSize }; });
    placeLink(ed, at, look, PAGES[0], keep);
    return docToMarkdown(ed.state.doc.toJSON()).trim();
  };
  const card = '[글 하나](/posts/글-하나/)<!--link:small-->';
  assert.equal(place('[https://a](/posts/글-하나/)', 'text'), '[글 하나](/posts/글-하나/)');
  assert.equal(place('[글 하나](/posts/글-하나/)', 'small'), card);
  assert.equal(place('앞 [글 하나](/posts/글-하나/)', 'small'), `앞\n\n${card}`);
  assert.equal(place('앞 [이 글](/posts/글-하나/) 뒤', 'small', true), `앞 [이 글](/posts/글-하나/) 뒤\n\n${card}`);
});
