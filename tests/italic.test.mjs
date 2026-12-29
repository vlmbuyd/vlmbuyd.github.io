// 기울임: 렌더러, 글쓰기 편집기, 페이지 고치기가 같은 원문을 같은 모습으로 읽고 씁니다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inkMarkdown, readInk, writeInk, bit } from '../src/lib/inlineMarks.ts';
import { markdownPieces } from '../src/lib/pageMarkdown.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';
import { docToMarkdown, markdownToDoc } from '../src/app/studio/write/lib/markdown.ts';

/** 화면의 글자마다 굵은지(B), 기울었는지(I) 적습니다. */
function look(html) {
  const out = [];
  let [b, i] = [0, 0];
  for (const [part] of html.matchAll(/<[^>]*>|[^<]/g)) {
    if (/^<\/?strong>/.test(part)) b += part[1] === '/' ? -1 : 1;
    else if (/^<\/?em>/.test(part)) i += part[1] === '/' ? -1 : 1;
    else if (part[0] !== '<' && part.trim()) out.push(part + (b ? 'B' : '') + (i ? 'I' : ''));
  }
  return out.join(' ');
}
const seen = async (md) => look((await renderMarkdown(md)).html);

test('따옴표나 마침표로 끝난 말 뒤에 조사가 붙어도 기울어진다', async () => {
  assert.equal(await seen('*가*는 *“나”*는 *다.*고 말한*(라)*'), '가I 는 “I 나I ”I 는 다I .I 고 말 한 (I 라I )I');
  assert.equal(await seen('**가*나*다.**은'), '가B 나BI 다B .B 은');
  assert.equal(await seen('***가***나 *가**나**다*'), '가BI 나 가I 나BI 다I');
});

test('별표를 글자로 쓴 자리는 기울이지 않는다', async () => {
  for (const md of ['2 * 3 * 4', 'foo*.ts 와 bar*.js 를', '`*가*`는', '\\*가\\*는']) assert.doesNotMatch((await renderMarkdown(md)).html, /<em>/);
});

const cases = [];
for (let n = 0; n < 4 ** 5; n++) cases.push([...'가나.다라'].map((ch, i) => ({ ch, on: [0, bit('bold'), bit('italic'), bit('bold') | bit('italic')][Math.floor(n / 4 ** i) % 4] })));

test('페이지를 고칠 때 굵게와 기울임을 어떻게 겹쳐도 별표가 글자로 새지 않고, 다시 열어도 그대로다', async () => {
  for (const inks of cases) {
    const text = writeInk(inks);
    const md = '앞' + inkMarkdown(text) + '뒤';
    const want = readInk(text).map(({ ch, on }) => ch + (on & bit('bold') ? 'B' : '') + (on & bit('italic') ? 'I' : '')).join(' ');
    assert.equal(await seen(md), `앞 ${want} 뒤`, md);
    if (/\*/.test(md)) assert.equal(markdownPieces(md, true)[0].text, '앞' + text + '뒤', md);
  }
});

test('글쓰기 편집기에서 겹친 굵게와 기울임도 저장했다가 다시 열면 그대로다', () => {
  for (const inks of cases) {
    const content = [{ type: 'text', text: '앞' }, ...inks.map(({ ch, on }) => ({ type: 'text', text: ch, marks: [...(on & bit('bold') ? [{ type: 'bold' }] : []), ...(on & bit('italic') ? [{ type: 'italic' }] : [])] })), { type: 'text', text: '뒤' }];
    const md = docToMarkdown({ type: 'doc', content: [{ type: 'paragraph', content }] });
    assert.equal(docToMarkdown(markdownToDoc(md)), md);
    assert.equal(markdownToDoc(md).content[0].content.map((n) => n.text).join(''), '앞가나.다라뒤', md);
  }
});
