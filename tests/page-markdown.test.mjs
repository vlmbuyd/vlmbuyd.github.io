import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markdownPieces, replacePiece } from '../src/lib/pageMarkdown.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';
import { pageDocument } from '../src/lib/pageDocument.ts';
import { pageTexts, patchPage } from '../src/lib/pagePatches.ts';

const texts = (value) => markdownPieces(value).map((p) => p.text);
const change = (value, piece, next) => value.slice(0, piece.start) + replacePiece(piece, next) + value.slice(piece.end);

test('화면에서 여러 문구를 한꺼번에 고쳐도 링크와 서식, 원래 개행을 보존한다', () => {
  const source = '---\ntitle: 제목 # 주석\n---\n## 얻은 것\n\n**강조.** 본문 [링크](/url)\n\n기존\\\n문장\n';
  const doc = pageDocument(source, { path: 'content/activities/woowacourse.md' }, true);
  const { fields, runs } = pageTexts(doc);
  const title = fields.get('title');
  const lead = runs.get('강조.')[0];
  const body = runs.get('본문')[0];
  const link = runs.get('링크')[0];
  title.text = '새 제목';
  lead.text = '새로운 강조.';
  body.text = '첫 줄\n두 번째 줄';
  link.text = '더 보기';
  const changed = patchPage(doc, [title, lead, body, link]);
  assert.equal(changed, '---\ntitle: "새 제목" # 주석\n---\n## 얻은 것\n\n**새로운 강조.** 첫 줄\n두 번째 줄 [더 보기](/url)\n\n기존\\\n문장\n');
  body.text = '  ';
  assert.throws(() => patchPage(doc, [lead, body]), /비어 있는/);
});

test('제목, 강조, 링크의 글자만 고치고 인접한 문구의 경계 공백과 링크 주소를 보존한다', () => {
  const value = '## 얻은 것\n\n**깊게 파려면 좁게.** 일반 [링크](https://a.com) 끝';
  const pieces = markdownPieces(value);
  assert.deepEqual(texts(value), ['얻은 것', '깊게 파려면 좁게.', ' 일반 ', '링크', ' 끝']);
  for (const p of pieces) assert.equal(value.slice(p.start, p.end), p.text);
  assert.equal(change(value, pieces[2], '다음'), value.replace(' 일반 ', ' 다음 '));
  assert.equal(change(value, pieces[3], '사진'), value.replace('[링크]', '[사진]'));
  assert.equal(change(value, pieces[1], '하나씩.'), value.replace('깊게 파려면 좁게.', '하나씩.'));
});

test('밑줄, 동그라미와 중첩한 강조를 구분하고 반복된 단어를 제자리에서 고친다', () => {
  const value = '별 ⭐\n둘째 줄\n\n**첫 ((생각))**은 ==생각==과 [생각](https://a.com/생각) 생각';
  assert.deepEqual(texts(value), ['별 ⭐\n둘째 줄', '첫 ', '생각', '은 ', '생각', '과 ', '생각', ' 생각']);
  const last = markdownPieces(value).at(-1);
  assert.equal(last.start, value.lastIndexOf(' 생각'));
  assert.equal(change(value, last, '끝'), value.slice(0, -2) + '끝');
});

test('인용문의 쪽수와 덧붙임 표지를 건드리지 않고 목록과 인용에서 추가한 줄을 들여쓴다', () => {
  const quote = '> **50p** 같은 문장\n>\n> 같은 문장';
  const pieces = markdownPieces(quote);
  assert.deepEqual(texts(quote), [' 같은 문장', '같은 문장']);
  assert.equal(change(quote, pieces[1], '다시\n시작'), '> **50p** 같은 문장\n>\n> 다시\n> 시작');
  const list = '> [!question]\n> - 첫째\n>   - 둘째';
  assert.deepEqual(texts(list), ['첫째', '둘째']);
  assert.equal(change(list, markdownPieces(list)[1], '둘째\n다음'), list + '\n>     다음');
});

test('코드와 표, 사진, HTML 태그, 자동 링크는 편집 대상으로 노출하지 않는다', () => {
  const value = ['앞 `코드` <code>표기</code> <b>강조</b>', '~~~js\n안쪽\n~~~', '|항목|\n|---|\n|값|',
    '![그림](/img.webp)', '<figure><img src="/a"></figure>', 'https://example.com', '뒤'].join('\n\n');
  assert.deepEqual(texts(value), ['앞 ', '강조', '뒤']);
});

test('바뀌지 않은 이스케이프와 엔티티는 그대로 두고 붙여 넣은 문법은 글자로 보여 준다', async () => {
  const value = '한글\\* &amp; 한글\r\n다음';
  const piece = markdownPieces(value)[0];
  assert.equal(piece.text, '한글* & 한글\n다음');
  assert.equal(replacePiece(piece, piece.text), value);
  const next = '# 제목\n**강조** ==손== ((원)) [링크](https://example.com) <img src="foo">';
  const saved = change(value, piece, next);
  assert.deepEqual(texts(saved), [next]);
  const { html } = await renderMarkdown(saved, { breaks: true });
  assert.doesNotMatch(html, /<h1|<strong|hand-mark|<a |<img/);
  assert.match(html, /<br>/);
});

test('한 문단 안의 인용문과 들여쓴 줄, 원래 있던 줄바꿈은 화면처럼 함께 편집한다', () => {
  const value = '> 한 줄\n> 두 줄\n>\n> 다른 문단\n\n- 목록\n  다음 줄\n\n별빛  \n달빛\n\n**첫째<br>둘째**';
  const pieces = markdownPieces(value);
  assert.deepEqual(pieces.map(p => p.text), ['한 줄\n두 줄', '다른 문단', '목록\n다음 줄', '별빛\n달빛', '첫째\n둘째']);
  assert.equal(replacePiece(pieces[0], '처음\n나중'), '처음\n> 나중');
  assert.equal(replacePiece(pieces[2], '처음\n나중'), '처음\n  나중');
  assert.equal(replacePiece(pieces[3], '별빛\n달빛'), '별빛  \n달빛');
  assert.equal(replacePiece(pieces[4], '처음\n나중'), '처음<br>나중');
});

test('일기의 줄 사이에 동그라미나 밑줄이 있어도 양옆 문장만 이어 쓰고 다시 나눌 수 있다', () => {
  const source = { path: 'content/notebook/2021-04-25.md' };
  const header = '---\ndate: 2021-04-25\n---\n\n';
  const body = '강당으로 들어갔다.\n그 안에서 ((조금의 위로))를 받았다.\n그래도 ==괜찮다==.\n';
  const doc = pageDocument(header + body, source, true);
  const { runs } = pageTexts(doc);
  const [first] = runs.get('강당으로 들어갔다. 그 안에서');
  const [middle] = runs.get('를 받았다. 그래도');
  assert.equal(first.text, '강당으로 들어갔다.\n그 안에서 ');
  assert.equal(middle.text, '를 받았다.\n그래도 ');
  first.text = '강당으로 들어갔다. 그 안에서';
  middle.text = '를 받았다.\n오늘도\n그래도';
  assert.equal(patchPage(doc, [first, middle]), header + '강당으로 들어갔다. 그 안에서 ((조금의 위로))를 받았다.\n오늘도\n그래도 ==괜찮다==.\n');
});

test('손 밑줄과 동그라미 안에 괄호나 등호를 붙여 넣어도 원래 표시가 남는다', async () => {
  for (const value of ['==표시==', '((표시))']) {
    const result = change(value, markdownPieces(value)[0], 'a(b)=c');
    assert.match((await renderMarkdown(result)).html, /class="hand-mark /);
    assert.deepEqual(texts(result), ['a(b)=c']);
  }
});
