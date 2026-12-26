import { test } from 'node:test';
import assert from 'node:assert/strict';
import { josa } from '../src/lib/josa.ts';
import { shadedPassages } from '../src/lib/passages.ts';
import { readingInsights } from '../src/lib/reading.ts';

const say = (lines) => lines.map((line) => line.map((p) => (typeof p === 'string' ? p : p.text)).join(''));
const book = (title, author, o = {}) => ({ id: title, title, author, status: 'finished', year: '2024', stars: 0, categories: [], ...o });

test('조사는 끝소리에 맞춘다', () => {
  assert.deepEqual(['이연', '에세이', '니체의 말Ⅰ', '아몬드', '습관 2', '습관 3'].map((w) => w + josa(w, '은')), ['이연은', '에세이는', '니체의 말Ⅰ은', '아몬드는', '습관 2는', '습관 3은']);
  assert.equal(josa('', '이'), '가');
});

test('색연필로 칠한 구절만 꺼내고 파란 밑줄은 꺼내지 않는다', () => {
  assert.deepEqual(shadedPassages('**굵은 말**과 ==밑줄==, {{칠한 말}} 그리고 {{**또** 칠한 ((말))}}.'), ['칠한 말', '또 칠한 말']);
  assert.deepEqual(shadedPassages('아무 표시도 없는 글'), []);
});

test('줄마다 나뉜 칠은 한 구절로 잇는다', () => {
  assert.deepEqual(shadedPassages('{{첫 줄}}\n{{둘째 줄}}\n\n{{다음 문단}} 사이 {{다른 구절}}'), ['첫 줄\n둘째 줄\n다음 문단', '다른 구절']);
  assert.deepEqual(shadedPassages('**{{앞}}** {{뒤}}'), ['앞 뒤']);
});

test('코드 속 중괄호는 구절이 아니다', () => {
  assert.deepEqual(shadedPassages('```jsx\n<a style={{color}} />\n```\n본문 `{{x}}` {{진짜 구절}}'), ['진짜 구절']);
});

test('기록에 있는 것만 문장으로 적는다', () => {
  const lines = say(
    readingInsights([
      book('매일', '이연', { categories: ['에세이'], stars: 5 }),
      book('그림', '이연', { categories: ['에세이'] }),
      book('불안', '보통', { categories: ['에세이', '철학'] }),
      book('명상', '아우', { categories: ['철학'] }),
    ]),
  );
  assert.deepEqual(lines, [
    '이연의 책을 가장 자주 펼쳤습니다. 매일과 그림까지 모두 두 권입니다.',
    '에세이와 철학을 즐겨 읽습니다. 4권 가운데 에세이가 3권, 철학이 2권입니다.',
    '별 다섯 개를 준 책은 매일입니다.',
  ]);
});

test('두드러지는 작가나 갈래가 없으면 적지 않는다', () => {
  assert.deepEqual(readingInsights([book('가', '갑'), book('나', '을')]), []);
  assert.deepEqual(readingInsights([]), []);
});
