import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canMark, markdownPieces, replacePiece } from '../src/lib/pageMarkdown.ts';
import { bit, inkMarkdown, plainText, readInk, writeInk } from '../src/lib/inlineMarks.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';
import { pageDocument } from '../src/lib/pageDocument.ts';
import { mergeText } from '../src/lib/mergeText.ts';
import { pageTexts, patchPage, requiresText } from '../src/lib/pagePatches.ts';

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
  assert.equal(patchPage(doc, [lead, body]), source.replace('**강조.** 본문 ', '**새로운 강조.** '));
  title.text = ' ';
  assert.equal(requiresText(title), true);
  assert.throws(() => patchPage(doc, [title, body]), /제목/);
});

function deleteRuns(body, ...keys) {
  const header = '---\ndate: 2026-11-24\n---\n\n';
  const doc = pageDocument(header + body + '\n', { path: 'content/notebook/2026-11-24.md' }, true);
  const { runs } = pageTexts(doc);
  const edits = keys.map(key => runs.get(key)[0]);
  for (const edit of edits) {
    assert.equal(requiresText(edit), false);
    edit.text = '';
  }
  const saved = patchPage(doc, edits);
  assert.ok(saved.startsWith(header));
  return saved.slice(header.length, -1);
}

test('일기 마지막 여러 문단과 손 밑줄을 지워도 앞의 문장과 개행을 보존한다', () => {
  const keep = '처음.\n\n남기는 줄.\n어떻게 해야 용기를 내서 얘기할 수 있을까?';
  const body = keep + '\n\n==하나==\n\n둘\n셋\n\n넷';
  assert.equal(deleteRuns(body, '둘 셋', '하나', '넷'), keep);
  assert.equal(deleteRuns('앞\r\n\r\n삭제\r\n\r\n뒤', '삭제'), '앞\r\n\r\n뒤');
  assert.equal(deleteRuns('먼저\n\n남길 글', '먼저'), '남길 글');
});

test('삭제한 글에 딸린 서식만 걷고 사진과 코드, 남은 링크는 보존한다', () => {
  const photo = '![사진](/photos/diary/test.webp)';
  const after = '[다른 링크](/keep)와 `코드`';
  const body = [photo, '**처음 ((생각))**', '[링크](/remove)', '<<작품>>', after].join('\n\n');
  assert.equal(deleteRuns(body, '처음 생각', '링크', '작품'), photo + '\n\n' + after);
  assert.equal(deleteRuns('앞\n\n두 ((단어)) 사이\n\n뒤', '두 단어 사이'), '앞\n\n뒤');
});

test('목록이나 인용의 문장을 지워도 빈 기호가 남지 않는다', () => {
  assert.equal(deleteRuns('- 첫째\n- **둘째**\n- 셋째', '둘째'), '- 첫째\n- 셋째');
  assert.equal(deleteRuns('앞\n\n> 하나\n>\n> 둘\n\n뒤', '하나', '둘'), '앞\n\n뒤');
  assert.equal(deleteRuns('> 하나\n>\n> 둘', '하나'), '> 둘');
});

test('소개 문구를 지워도 같은 파일의 다른 페이지와 제목은 그대로 남는다', () => {
  const data = { '/diary': { '소개 1': '지우기', '2026년 제목': '제목' }, '/': { '인사': '인사' } };
  const doc = pageDocument(JSON.stringify(data), { path: 'src/data/page-copy.json', copy: '/diary' });
  const { fields } = pageTexts(doc);
  const intro = fields.get('소개 1');
  intro.text = ' ';
  assert.deepEqual(JSON.parse(patchPage(doc, [intro])), { ...data, '/diary': { ...data['/diary'], '소개 1': '' } });
  assert.equal(requiresText(fields.get('2026년 제목')), true);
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

test('표시가 든 문단도 한 번에 이어 쓰고, 표시 바로 앞뒤에서도 줄을 나누거나 합칠 수 있다', () => {
  const body = '강당으로 들어갔다.\n그 안에서 ((조금의 위로))를 받았다.\n그래도 ==괜찮다==.\n';
  const edit = (from, to) => {
    const { doc, value } = whole(body, '강당으로 들어갔다. 그 안에서 조금의 위로를 받았다. 그래도 괜찮다.');
    assert.ok(value.text.includes(from));
    value.text = value.text.replace(from, to);
    return saved(doc, value);
  };
  assert.equal(edit('들어갔다.\n그', '들어갔다. 그'), body.replace('들어갔다.\n그', '들어갔다. 그'));
  assert.equal(edit(ink('circle', '조금의 위로'), '\n' + ink('circle', '조금의 위로') + '\n'), body.replace(' ((조금의 위로))', ' \n((조금의 위로))\n'));
  assert.equal(edit(ink('circle', '조금의 위로'), '위로'), body.replace('((조금의 위로))', '위로'));
});

const ink = (mark, text) => writeInk(text.split('').map(ch => ({ ch, on: bit(mark) })));
function whole(body, key) {
  const doc = pageDocument('---\ndate: 2021-04-25\n---\n\n' + body, { path: 'content/notebook/2021-04-25.md' }, true);
  return { doc, value: pageTexts(doc).runs.get(key)[0] };
}
const saved = (doc, value) => patchPage(doc, [value]).split('---\n\n')[1];

test('고른 말에 밑줄, 동그라미, 굵게, 낫표를 입히고 걷으면 원문의 표시도 그대로 생기고 사라진다', async () => {
  const { doc, value } = whole('평범한 하루였다. (정말로)\n그래도 좋았다.\n', '평범한 하루였다. (정말로) 그래도 좋았다.');
  assert.ok(canMark(value.piece));
  const inks = readInk(value.text);
  const put = (word, mark) => { const at = value.text.indexOf(word); for (let i = at; i < at + word.length; i++) inks[i].on |= bit(mark); };
  put('평범한 하루였다', 'under'); put('하루', 'circle'); put('(정말로)', 'bold'); put('그래도 좋았다', 'bracket');
  value.text = writeInk(inks);
  const out = saved(doc, value);
  assert.equal(out, '==평범한 ((하루))였다==. **&#40;정말로&#41;**\n<<그래도 좋았다>>.\n');
  const { html } = await renderMarkdown(out, { breaks: true });
  assert.equal(html.match(/class="hand-mark /g).length, 3);
  const again = whole(out, '평범한 하루였다. (정말로) 그래도 좋았다.');
  assert.equal(again.value.text, value.text);
  again.value.text = plainText(again.value.text);
  assert.equal(saved(again.doc, again.value), '평범한 하루였다. (정말로)\n그래도 좋았다.\n');
});

test('표시는 줄마다 따로 긋고 양 끝 빈칸을 빼며, 24자를 넘긴 동그라미는 글자만 남긴다', () => {
  assert.equal(writeInk(' 가 \n나 '.split('').map(ch => ({ ch, on: bit('under') }))), ' ' + ink('under', '가') + ' \n' + ink('under', '나') + ' ');
  assert.equal(ink('circle', '가'.repeat(25)), '가'.repeat(25));
  assert.equal(inkMarkdown(ink('circle', 'a(b)')), '((a&#40;b&#41;))');
});

test('링크가 섞인 문단은 지금처럼 조각마다 고치고, 표시 안의 조각에는 겹쳐 긋지 않는다', () => {
  const doc = pageDocument('---\ndate: 2021-04-25\n---\n\n**앞 말** 가운데 [링크](/a) 뒤\n', { path: 'content/notebook/2021-04-25.md' }, true);
  const { runs } = pageTexts(doc);
  assert.equal(canMark(runs.get('앞 말')[0].piece), false);
  const [link, mid] = [runs.get('링크')[0], runs.get('가운데')[0]];
  link.text = ink('under', '링크');
  mid.text = ink('circle', '가운데');
  assert.equal(patchPage(doc, [link, mid]).split('---\n\n')[1], '**앞 말** ((가운데)) [==링크==](/a) 뒤\n');
});

test('손 밑줄과 동그라미 안에 괄호나 등호를 붙여 넣어도 원래 표시가 남는다', async () => {
  for (const value of ['==표시==', '((표시))']) {
    const result = change(value, markdownPieces(value)[0], 'a(b)=c');
    assert.match((await renderMarkdown(result)).html, /class="hand-mark /);
    assert.deepEqual(texts(result), ['a(b)=c']);
  }
});

test('서평은 인용문마다 쪽수를 적고 고치고 지우며, 다 지운 인용문은 쪽수도 함께 없앤다', () => {
  const header = '---\ntitle: 책\n---\n\n';
  const body = '> 하나\n> 둘\n\n> **71p** 셋\n>\n> 넷\n\n> **80-81p** 다섯\n\n> 여섯\n';
  const load = () => {
    const doc = pageDocument(header + body, { path: 'content/books/book.md' }, true);
    return { doc, ...pageTexts(doc) };
  };
  const save = (doc, edits) => patchPage(doc, edits).slice(header.length);
  const set = (value, text) => Object.assign(value, { text });
  let { doc, pages, runs } = load();
  assert.deepEqual(pages.map(p => p.text.original), ['', '71', '80-81', '']);
  assert.equal(save(doc, [
    set(pages[0].text, '12'), set(runs.get('하나 둘')[0], '새 문장'), set(pages[1].text, 'p. 72~73쪽'), set(runs.get('셋')[0], ''),
    set(pages[2].text, ''), set(pages[3].text, '99'), set(runs.get('여섯')[0], '일곱'),
  ]), '> **12p** 새 문장\n\n> **72-73p**\n>\n> 넷\n\n> 다섯\n\n> **99p** 일곱\n');
  ({ doc, pages, runs } = load());
  assert.equal(save(doc, [set(runs.get('셋')[0], ''), set(runs.get('넷')[0], '')]), '> 하나\n> 둘\n\n> **80-81p** 다섯\n\n> 여섯\n');
  ({ doc, pages, runs } = load());
  assert.equal(save(doc, [set(runs.get('다섯')[0], ''), set(pages[2].text, '90'), set(runs.get('여섯')[0], '')]), '> 하나\n> 둘\n\n> **71p** 셋\n>\n> 넷\n');
  assert.throws(() => save(doc, [set(pages[0].text, '앞쪽')]), /쪽수/);
});

test('편집하는 사이 다른 줄이 바뀌었으면 합쳐서 저장하고, 같은 줄이면 덮어쓰지 않는다', () => {
  const base = '> **1p** 가\n> 나\n\n> 다\n\n> 라\n';
  assert.equal(mergeText(base, base.replace('라', '마'), base.replace('> 나\n\n> 다', '> 나\n> 다').replace('1p', '1-2p')), '> **1-2p** 가\n> 나\n> 다\n\n> 마\n');
  assert.equal(mergeText(base, base.replace('> 나\n', ''), base.replace('라', '마')), '> **1p** 가\n\n> 다\n\n> 마\n');
  assert.equal(mergeText(base, base.replace('나', '바'), base.replace('나', '사')), undefined);
  assert.equal(mergeText(base, base + '끝\n', base + '다른 끝\n'), undefined);
  assert.equal(mergeText(base, base.replace('나', '바'), base.replace('나', '바').replace('라', '마')), base.replace('나', '바').replace('라', '마'));
  assert.equal(mergeText(base, base.replace('가', '하'), base), base.replace('가', '하'));
});
