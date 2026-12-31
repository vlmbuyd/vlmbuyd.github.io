import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docToMarkdown, markdownToDoc } from '../src/app/studio/write/lib/markdown.ts';
import { draftImageIds } from '../src/app/studio/write/lib/images.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';
import { normalizePhoto, photoComment, readPhotoComment } from '../src/lib/photoLayout.ts';
import { rememberEditPosition, takeEditPosition } from '../src/lib/editPosition.ts';

const attrs = {
  src: 'draft-image:123abc456def',
  alt: '두 번째 [여행] & "여름" \\ 가을',
  title: '기록 "둘" & 셋',
  photo: {
    width: 60, align: 'right', ratio: 2, crop: { x: 10, y: 20, width: 50, height: 40 },
    caption: '산책 중에 만난 꽃 🌼 --> [하나] (둘) | 셋\n<태그> & "인용"',
  },
};
const image = { type: 'image', attrs, marks: [{ type: 'link', attrs: { href: 'https://example.com/?a=1&b=2', title: '사진 모음' } }] };
const body = docToMarkdown({ type: 'doc', content: [{ type: 'paragraph', content: [image] }] });
const html = async (md) => (await renderMarkdown(md)).html;

test('편집한 사진을 다시 열면 링크, 대체 텍스트, 제목, 자르기와 설명이 모두 남는다', async () => {
  assert.deepEqual(markdownToDoc(body).content[0].content, [image]);
  assert.equal(docToMarkdown(markdownToDoc(body)), body);
  assert.deepEqual(draftImageIds(body), ['123abc456def']);
  assert.match(await html(body), /data-draft-image="123abc456def"/);
  const published = body.replace(attrs.src, '/images/post/123abc456def.webp');
  const out = await html(published);
  assert.match(out, /<a href="https:\/\/example.com\/\?a=1&amp;b=2" title="사진 모음"/);
  assert.match(out, /<span class="photo-clip"><img src="\/images\/post\/123abc456def.webp"/);
  assert.match(out, /title="기록 &quot;둘&quot; &amp; 셋"/);
  assert.match(out, /<span class="photo-caption">산책 중에 만난 꽃 🌼 --&gt;/);
  assert.match(out, /&lt;태그&gt; &amp; &quot;인용&quot;/);
  assert.doesNotMatch(out, /<!--photo:|draft-image|<태그>/);
  assert.deepEqual(markdownToDoc(published).content[0].content[0].attrs.photo, attrs.photo);
});

test('원본 주소를 유지하고 자른 영역의 비율과 이동량만 표시한다', async () => {
  const out = await html(body);
  assert.match(out, /class="photo-frame" data-align="right"/);
  for (const rule of ['--photo-width:60', '--photo-ratio:2.5', '--photo-scale:200%', '--photo-x:-10%', '--photo-y:-20%']) {
    assert.ok(out.includes(rule), rule);
  }
  assert.equal(photoComment(null), '');
  assert.equal(photoComment({}), '');
  assert.deepEqual(readPhotoComment(photoComment(attrs.photo)), attrs.photo);
});

test('일반 Markdown 사진은 저장 방식과 기존 사진첩 구조를 유지한다', async () => {
  const source = '![첫 사진](/a.jpg "처음")\n\n![둘](/b.jpg)\n![셋](/c.jpg)\n';
  assert.equal(docToMarkdown(markdownToDoc(source)), source);
  const out = await html(source);
  assert.doesNotMatch(out, /photo-frame|photo-caption|<!--photo/);
  assert.match(out, /<div class="img-stack"><span class="img-row" data-count="1"><img src="\/a.jpg"/);
  assert.match(out, /<span class="img-row" data-count="2"><img src="\/b.jpg"/);
});

test('링크 사진과 편집하지 않은 사진도 한 행의 너비를 함께 나눈다', async () => {
  const out = await html(body + '![둘](/b.jpg)\n\n![셋](/c.jpg)');
  assert.match(out, /<div class="img-stack"><span class="img-row" data-count="2"><a [^>]*style="--photo-width:60">/);
  assert.match(out, /<\/a><span class="photo-frame"><span class="photo-clip"><img src="\/b.jpg"/);
  assert.equal(out.match(/class="photo-frame"/g).length, 2);
  assert.match(out, /<span class="img-row" data-count="1"><img src="\/c.jpg"/);
});

test('예전 HTML 사진은 직접 편집한 경우에만 마크다운 사진으로 변환한다', () => {
  const original = '<img width="450px" height="auto" alt="책 &amp; 영화" src="/a.jpeg" />';
  const doc = markdownToDoc(original);
  const img = doc.content[0].content[0];
  assert.equal(img.type, 'image');
  assert.equal(img.attrs.width, 450);
  assert.equal(img.attrs.alt, '책 & 영화');
  assert.equal(docToMarkdown(doc), original + '\n');
  img.attrs.photo = { width: 100 };
  assert.match(docToMarkdown(doc), /^!\[책 & 영화\]\(\/a.jpeg\)<!--photo:/);
  img.attrs.photo = null;
  assert.equal(docToMarkdown(doc), original + '\n');
  const pair = markdownToDoc(original + '\n' + original);
  pair.content[0].content[2].attrs.photo = { width: 50 };
  const again = markdownToDoc(docToMarkdown(pair)).content[0].content;
  assert.equal(again[0].attrs.originalHtml, original);
  assert.equal(again[2].attrs.photo.width, 50);
  assert.equal(markdownToDoc(original + '\n<small>설명</small>').content[0].type, 'rawBlock');
  assert.equal(markdownToDoc('<img src="/a" onerror="bad()" />').content[0].type, 'rawBlock');
});

test('예전 HTML 사진 행에서 뒤쪽 사진의 대체 텍스트만 바꿔도 발행과 재편집 시 한 행으로 남는다', async () => {
  const first = '<img width="450px" height="auto" src="/a.jpeg" />';
  const second = '<img width="450px" height="auto" src="/b.jpeg" />';
  const source = first + '\n' + second + '\n';
  const doc = markdownToDoc(source);
  assert.equal(docToMarkdown(doc), source);
  doc.content[0].content[2].attrs.alt = '밤하늘';
  const saved = docToMarkdown(doc);
  const out = await html(saved);
  assert.match(out, /class="img-row" data-count="2"/);
  assert.match(out, /<img src="\/b.jpeg" alt="밤하늘"/);
  const reopened = markdownToDoc(saved);
  assert.equal(reopened.content[0].content[0].attrs.originalHtml, first);
  assert.equal(reopened.content[0].content[2].attrs.alt, '밤하늘');
  assert.equal(docToMarkdown(reopened), saved);
});

test('범위를 벗어난 값이나 태그를 넣어도 스타일과 속성으로 실행되지 않는다', async () => {
  for (const width of [-1, 0, 9, 101, Infinity, NaN, '100;background:red']) assert.equal(normalizePhoto({ width }), null);
  assert.equal(normalizePhoto({ align: 'x" autofocus', ratio: -1, caption: false, crop: { x: 60, y: 0, width: 50, height: 100 } }), null);
  assert.equal(readPhotoComment('<!--photo:%ZZ-->'), null);
  const comment = photoComment({ caption: '</span><img onerror="bad()">', width: 50, extra: 'color:red' });
  const out = await html('![꽃" onerror="bad](javascript:demo)' + comment);
  assert.equal(out.match(/<img /g).length, 1);
  assert.match(out, /src="" alt="꽃&quot; onerror=&quot;bad"/);
  assert.doesNotMatch(out, /javascript:| onerror="|color:red/);
  assert.match(out, /&lt;\/span&gt;&lt;img onerror=&quot;bad\(\)&quot;&gt;/);
});

test('캐러셀은 명시적으로 선택한 행에만 표시하고 링크와 임시 이미지 주소를 유지한다', async () => {
  for (const carousel of [false, 1, 'true', null, {}]) assert.equal(normalizePhoto({ carousel }), null);
  const photo = { ...attrs.photo, carousel: true };
  assert.deepEqual(readPhotoComment(photoComment(photo)), photo);
  const first = { ...image, attrs: { ...attrs, photo } };
  const second = { type: 'image', attrs: { src: '/두번째.jpg', alt: '둘', title: null, photo: { carousel: true } } };
  const content = [first, { type: 'softBreak' }, second];
  const md = docToMarkdown({ type: 'doc', content: [{ type: 'paragraph', content }] });
  assert.deepEqual(draftImageIds(md), ['123abc456def']);
  assert.deepEqual(markdownToDoc(md).content[0].content, content);
  const out = await html(md);
  assert.match(out, /class="img-row" data-count="2" data-film/);
  assert.equal(out.match(/class="photo-frame"[^>]*data-carousel/g)?.length, 2);
  assert.doesNotMatch(await html(body), /data-carousel/);
});

test('같은 높이의 사진 중 캐러셀에서 보고 있던 장만 편집기로 넘긴다', t => {
  const track = { getBoundingClientRect: () => ({ left: 100, right: 500 }) };
  class Photo {
    tagName = 'IMG';
    constructor(src, left) { this.src = src; this.left = left; }
    matches() { return false; }
    closest(selector) { return selector.includes('[data-film]') ? track : null; }
    getBoundingClientRect() {
      return { left: this.left, right: this.left + 360, top: 100, bottom: 400, height: 300 };
    }
  }
  // 앞뒤 장의 가장자리가 함께 보이고 같은 사진이 두 번 나오는 경우입니다.
  const root = {
    closest: () => null,
    querySelectorAll: () => [new Photo('/a.jpg', -260), new Photo('/a.jpg', 120), new Photo('/b.jpg', 500)],
    getBoundingClientRect: () => ({ top: -100, height: 1500 }),
  };
  const globals = { window: globalThis, HTMLImageElement: Photo, document: { querySelector: () => root, documentElement: { clientWidth: 600 } }, innerWidth: 600, innerHeight: 800, scrollY: 100 };
  Object.assign(globalThis, globals);
  t.after(() => { for (const key of Object.keys(globals)) delete globalThis[key]; });
  for (const scroll of [100, 0]) {
    globalThis.scrollY = scroll;
    rememberEditPosition('post.md');
    const position = takeEditPosition('post.md');
    assert.deepEqual(position.visible.map(it => it.key), ['1:IMG:/a.jpg']);
    assert.equal(position.progress > 0, scroll > 0);
    assert.equal(takeEditPosition('post.md'), undefined);
  }
});

test('목록 안에서 줄을 나눠 놓은 사진은 글 화면에서도 나란히 붙지 않는다', async () => {
  const photo = (src) => ({ type: 'paragraph', content: [{ type: 'image', attrs: { src, alt: '' } }] });
  const text = { type: 'paragraph', content: [{ type: 'text', text: '하나' }] };
  const md = docToMarkdown({ type: 'doc', content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [text, photo('/a.png'), photo('/b.png')] }] }] });
  assert.equal(md, '- 하나\n  ![](/a.png)\n\n  ![](/b.png)\n');
  assert.doesNotMatch(await html(md), /img-row/);
  assert.equal(docToMarkdown(markdownToDoc(md)).match(/\n\n  !/g).length, 1);
});
