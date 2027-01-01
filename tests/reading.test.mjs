import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAt, readWhen, toStatus } from '../src/lib/bookStatus.ts';
import { groupBooks } from '../src/lib/bookGroups.ts';
import { josa } from '../src/lib/josa.ts';
import { shadeAnchors, shadedPassages } from '../src/lib/passages.ts';
import { readingInsights } from '../src/lib/reading.ts';

const texts = (source) => shadedPassages(source).map((p) => p.text);
const say = (lines) => lines.map((line) => line.map((p) => (typeof p === 'string' ? p : p.text)).join(''));
const book = (author, categories = [], more = {}) => ({ title: '책', status: 'finished', author, categories, ...more });

test('조사는 끝소리에 맞춘다', () => {
  assert.deepEqual(['이연', '에세이', '니체의 말Ⅰ', '아몬드', '습관 2', '습관 3'].map((w) => w + josa(w, '은')), ['이연은', '에세이는', '니체의 말Ⅰ은', '아몬드는', '습관 2는', '습관 3은']);
  assert.equal(josa('', '이'), '가');
});

test('색연필로 칠한 구절만 꺼내고 파란 밑줄은 꺼내지 않는다', () => {
  assert.deepEqual(texts('**굵은 말**과 ==밑줄==, {{칠한 말}} 그리고 {{**또** 칠한 ((말))}}.'), ['칠한 말', '또 칠한 말']);
  assert.deepEqual(texts('아무 표시도 없는 글'), []);
});

test('줄마다 나뉜 칠은 한 구절로 잇는다', () => {
  assert.deepEqual(texts('{{첫 줄}}\n{{둘째 줄}}\n\n{{다음 문단}} 사이 {{다른 구절}}'), ['첫 줄\n둘째 줄\n\n다음 문단', '다른 구절']);
  assert.deepEqual(texts('**{{앞}}** {{뒤}}'), ['앞 뒤']);
});

test('한 카드에 떨어져 칠한 구절은 줄을 바꿔 한 구절로 묶는다', () => {
  const quote = '**{{첫 문단.}}**\n\n그냥 둔 말. {{이어서.}} **{{굵은 말.}}** 사이 말 {{끝말.}}';
  const one = [{ text: '첫 문단.\n\n이어서. 굵은 말.\n끝말.', mark: 0 }];
  assert.deepEqual(shadedPassages(quote, true), one);
  // 글에서는 이어진 인용 줄이 카드 하나다.
  const post = quote.split('\n').map((line) => ('> ' + line).trim()).join('\n');
  assert.deepEqual(shadedPassages(post), one);
  assert.deepEqual(shadedPassages(post + '\n\n> {{다른 카드}}\n\n본문 {{하나}} 와 {{둘}}').map((p) => [p.text, p.mark]), [[one[0].text, 0], ['다른 카드', 4], ['하나', 5], ['둘', 6]]);
});

test('구절의 주소는 글에 그려진 칠의 차례와 같다', () => {
  assert.deepEqual(shadedPassages('{{하나}}\n{{이어서}} 사이 {{둘}} `{{x}}` {{셋}}').map((p) => p.mark), [0, 2, 3]);
  const anchor = shadeAnchors('shade-7');
  const mark = '<span class="hand-mark hand-mark--shade" data-draw>';
  assert.equal(anchor(mark + mark), '<span class="hand-mark hand-mark--shade" id="shade-7-0" data-draw><span class="hand-mark hand-mark--shade" id="shade-7-1" data-draw>');
  assert.match(anchor(mark), /id="shade-7-2"/);
});

test('코드 속 중괄호는 구절이 아니다', () => {
  assert.deepEqual(texts('```jsx\n<a style={{color}} />\n```\n본문 `{{x}}` {{진짜 구절}}'), ['진짜 구절']);
});

test('기록에 있는 것만 짧은 문장으로 적는다', () => {
  const list = [book('이연', ['에세이']), book('이연', ['에세이']), book('보통', ['에세이', '철학']), book('아우', ['철학'])];
  assert.deepEqual(say(readingInsights(list)), ['이연의 책을 가장 자주 펼쳤습니다.', '에세이와 철학을 즐겨 읽습니다.']);
  assert.deepEqual(say(readingInsights(list.slice(0, 2))), ['이연의 책을 가장 자주 펼쳤습니다.', '에세이를 즐겨 읽습니다.']);
});

test('요즘 읽은 책과 읽는 버릇을 적는다', () => {
  const read = (title, status, started, finished) => book('', [], { title, status, started, finished });
  const list = [read('불안', 'finished', '2023-03-07', '2023-03-20'), read('어린 왕자', 'finished', '2026-12-23', '2026-12-24'), read('명상록', 'part', '2023-03-03'), read('유연함의 힘', 'part', '2026-04-26'), read('습관', 'part', '2023-05-01')];
  // 끝까지 읽지 않은 책을 지금 읽고 있다고 적지 않는다.
  assert.deepEqual(say(readingInsights(list)), ['최근에는 『어린 왕자』를 읽었습니다.', '봄에 새 책을 가장 많이 펼치는 편입니다.']);
  assert.deepEqual(say(readingInsights([...list.slice(0, 2), read('명상록', 'reading', '2026-12-25')])), ['최근에는 『어린 왕자』를 읽었고, 지금은 『명상록』을 읽고 있습니다.']);
  assert.deepEqual(say(readingInsights(list.slice(2))), []);
});

test('책의 상태와 때', () => {
  assert.deepEqual(['done', 'part', 'reading', undefined].map(toStatus), ['finished', 'part', 'reading', 'finished']);
  const b = { started: '2026-02-26', when: '' };
  assert.deepEqual([readWhen({ ...b, status: 'part' }), readWhen({ ...b, status: 'reading' }), readAt({ ...b, status: 'part' })], ['2026.02', '2026.02부터', '2026-02-26']);
});

test('두드러지는 작가나 갈래가 없으면 적지 않는다', () => {
  assert.deepEqual(readingInsights([book('갑'), book('을')]), []);
  assert.deepEqual(readingInsights([]), []);
});

test('책장은 해마다 나누거나, 많은 갈래부터 나누고 한 권뿐인 갈래는 그 밖에로 모은다', () => {
  const shelf = [['2026', '소설'], ['2026', '에세이'], ['2025', '철학'], ['2024', '에세이'], ['2024']].map(([year, kind]) => ({ year, kind }));
  const sum = (groups) => groups.map((g) => [g.name, g.list.length, g.note]);
  assert.deepEqual(sum(groupBooks(shelf, 'year')), [['2026', 2, undefined], ['2025', 1, undefined], ['2024', 2, undefined]]);
  assert.deepEqual(sum(groupBooks(shelf, 'kind')), [['에세이', 2, undefined], ['그 밖에', 3, '소설, 철학']]);
});
