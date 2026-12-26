/** 발표용 슬라이드(content/slides)가 형식을 지키고 있는 글을 가리키는지 봅니다. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import matter from 'gray-matter';
import { deckSchema } from '../src/lib/slidesSchema.ts';
import { stepsOf } from '../src/lib/slideSteps.ts';

const decks = fs.readdirSync('content/slides').filter((f) => f.endsWith('.md')).map((f) => [f, matter(fs.readFileSync(path.join('content/slides', f), 'utf8')).data]);
const notes = new Set(fs.readdirSync('content/posts/study').map((f) => path.basename(f, '.md').normalize('NFC')));

test('슬라이드는 형식을 지키고 있는 공부 노트를 가리킨다', () => {
  for (const [file, data] of decks) {
    const parsed = deckSchema.safeParse(data);
    assert.ok(parsed.success, `${file}\n${parsed.error?.message}`);
    assert.ok(notes.has(data.post.split('/')[2].normalize('NFC')), `${file} 가 없는 노트를 가리킵니다: ${data.post}`);
    assert.doesNotMatch(JSON.stringify(data), /[·—]/, `${file} 에 쓰지 않기로 한 부호가 있습니다.`);
    const source = fs.readdirSync('content/posts/study').find((f) => path.basename(f, '.md').normalize('NFC') === data.post.split('/')[2].normalize('NFC'));
    const note = fs.readFileSync(path.join('content/posts/study', source), 'utf8');
    for (const x of data.slides) if (x.see) assert.ok(new RegExp(`^#{2,3} ${x.see.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm').test(note), `${file} 의 see 가 노트에 없는 제목입니다: ${x.see}`);
    for (const x of data.slides) assert.ok((JSON.stringify(x).match(/==[^=]+==/g) ?? []).length <= 1, `${file}: 밑줄은 한 장에 한 곳까지만 긋습니다.`);
  }
});

test('한 노트에는 슬라이드가 한 벌만 있다', () => {
  const posts = decks.map(([, d]) => d.post);
  assert.equal(new Set(posts).size, posts.length);
});

test('글이 길거나 표의 칸 수가 다르면 막는다', () => {
  const cover = { type: 'cover', title: '표지', memo: '말할 것' };
  const talk = { type: 'talk', part: '같이 이야기할 것', title: '질문', questions: ['왜 그럴까?'], memo: '말' };
  const deck = (slide, last = talk) => ({ post: '/posts/x/', slides: [cover, { part: '책에서 읽은 것', ...slide }, last] });
  assert.ok(deckSchema.safeParse(deck({ type: 'point', text: '짧은 말', memo: '말' })).success);
  assert.ok(!deckSchema.safeParse(deck({ type: 'point', text: '가'.repeat(61), memo: '말' })).success);
  assert.ok(!deckSchema.safeParse(deck({ type: 'point', text: '짧은 말' })).success);
  assert.ok(!deckSchema.safeParse(deck({ type: 'point', part: '더 파고든 것', text: '차례가 틀린 장', memo: '말' })).success);
  assert.ok(!deckSchema.safeParse(deck({ type: 'point', text: '짧은 말', memo: '말' }, cover)).success);
  assert.ok(!deckSchema.safeParse(deck({ type: 'table', title: '표', head: ['가', '나'], rows: [['1']], memo: '말' })).success);
});

test('표는 줄이나 칸마다, 흐름은 메시지마다 나타나고 마지막 한 줄이 뒤따른다', () => {
  const table = { type: 'table', title: '표', head: ['가', '나', '다'], rows: [['1', '2', '3']], end: '끝', memo: '말' };
  assert.equal(stepsOf({ ...table, by: 'row' }), 2);
  assert.equal(stepsOf({ ...table, by: 'column' }), 3);
  assert.equal(stepsOf({ type: 'flow', title: '흐름', from: '가', to: '나', messages: [{ go: '1' }, { back: '2' }], memo: '말' }), 2);
});
