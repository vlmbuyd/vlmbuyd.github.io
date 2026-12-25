import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { sentenceSpans } from '../src/lib/sentences.ts';

const cut = (text) => sentenceSpans(text).map(([a, b]) => text.slice(a, b));

test('마침표와 닫는 따옴표까지를 한 장으로 나눕니다', () => {
  assert.deepEqual(cut('나는 빵을 좋아하지 않아. 밀은 나에게 아무 필요가 없거든.\n“그게 무슨 뜻이지?”\n여우가 이렇게 물었다.'), [
    '나는 빵을 좋아하지 않아.',
    '밀은 나에게 아무 필요가 없거든.',
    '“그게 무슨 뜻이지?”',
    '여우가 이렇게 물었다.',
  ]);
});
test('줄을 바꾸거나 말을 옮겨 적어도 이어지는 문장은 끊지 않습니다', () => {
  for (const one of [
    '하나뿐인 꽃을 사랑하는 사람은\n별을 바라보는 것만으로도 행복할 거예요.',
    '그는 ‘내 꽃이 저 별에 있겠지…….’\n생각할 테니까요.',
    '“부탁인데…… 나를 길들여 주겠니?”',
    '“놀라면 ‘저 별들은 나를 웃게 해.’ 하고 말해 주세요.”',
    '어떻게 적용하라는 말이지? 라는 생각도 많이 들었다.',
    '1. 첫째로 할 일을 적는다.',
    '키는 3.5미터였다고 한다.',
  ])
    assert.deepEqual(cut(one), [one]);
});
test('아주 짧은 말과 줄임표는 옆 문장과 함께 둡니다', () => {
  assert.deepEqual(cut('“그래. 그랬어.”\n“그런데 너는 자꾸 울려고 하잖아.”'), ['“그래. 그랬어.”', '“그런데 너는 자꾸 울려고 하잖아.”']);
  assert.deepEqual(cut('…\n그렇게 하루가 지나갔다.'), ['…\n그렇게 하루가 지나갔다.']);
});
test('서평의 모든 글이 빠짐없이 순서대로 장에 담깁니다', () => {
  const dir = new URL('../content/books/', import.meta.url);
  for (const f of fs.readdirSync(dir))
    for (const para of fs.readFileSync(new URL(f, dir), 'utf8').replace(/^>\s?/gm, '').split(/\n\s*\n/)) assert.equal(cut(para).join('').replace(/\s/g, ''), para.replace(/\s/g, ''), f);
});
