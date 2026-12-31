// 어디서든 이어지는 채팅: 답이 오는 동안 읽기, 참고할 것, 화면을 옮긴 뒤의 답, 까닭별 안내
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { assistPrompt, screenHint } from '../../src/app/studio/write/lib/assist.ts';
import { partialReply } from '../../src/app/studio/write/lib/partial.ts';
import { startersFor } from '../../src/app/studio/write/lib/starters.ts';
import * as chat from '../../src/app/studio/write/desktop/chat.ts';

const claude = createRequire(import.meta.url)('../claude.cjs');

test('다 오지 않은 답에서 읽을 수 있는 말만 꺼낸다', () => {
  const whole = JSON.stringify({ reply: '첫 줄\n"둘째" \\ 줄', insert: '## 제목\n본문' });
  for (let i = 0; i <= whole.length; i++) {
    const { reply, insert } = partialReply(whole.slice(0, i));
    assert('첫 줄\n"둘째" \\ 줄'.startsWith(reply) && '## 제목\n본문'.startsWith(insert), whole.slice(0, i));
  }
  assert.deepEqual(partialReply(whole), { reply: '첫 줄\n"둘째" \\ 줄', insert: '## 제목\n본문' });
  assert.equal(partialReply('```json\n{ "reply": "안녕').reply, '안녕');
  assert.equal(partialReply('{"reply":"\\uac00\\uac').reply, '가');
  assert.equal(partialReply('그냥 말로').reply, '그냥 말로');
  assert.equal(partialReply('```').reply, '');
});

const base = { title: 'TEST-TITLE', description: '', tags: [], body: 'TEST-BODY', keep: [], history: [], ask: 'TEST-ASK' };
test('붙이기로 한 것만 Claude에게 보낸다', () => {
  assert.match(assistPrompt(base), /TEST-TITLE[^]*TEST-BODY[^]*TEST-ASK/);
  const off = assistPrompt({ ...base, body: '', noPost: true });
  assert(!off.includes('TEST-TITLE') && off.includes('붙이지 않았다'));
  const home = assistPrompt({ ...base, home: true, shelf: { drafts: [{ title: 'TEST-DRAFT', kind: '회고', at: '어제' }], posts: [{ title: 'TEST-POST', kind: '개발', series: 'TEST-SERIES' }] } });
  assert(!home.includes('TEST-BODY') && /TEST-DRAFT \(회고, 어제\)[^]*TEST-POST \(개발, 시리즈 TEST-SERIES\)/.test(home));
  const diary = assistPrompt({ ...base, home: true, screen: { path: '/diary/', title: '생각들', text: '', picked: '', diary: { title: '', body: 'TEST-DIARY', date: '2026-01-01' } } });
  assert(/<diary date="2026-01-01">[^]*TEST-DIARY/.test(diary) && diary.includes('가볍게 정리'));
  assert.notEqual(screenHint('/shelf/'), screenHint('/diary/'));
});

test('빈 글, 쓰는 중, 발행이 가까운 글에 맞는 부탁을 먼저 권한다', () => {
  assert.match(startersFor({ kind: 'article', letters: 0, titled: false })[0], /뼈대/);
  assert.match(startersFor({ kind: 'article', letters: 300, titled: false })[0], /흐름/);
  assert.match(startersFor({ kind: 'journal', letters: 500, titled: true })[0], /제목 후보/);
  assert(startersFor({ kind: 'study', letters: 300, titled: false }).some((x) => x.includes('콜아웃')));
});

function studio(t) {
  const calls = [];
  const parts = new Set();
  globalThis.window = { studio: {
    ask: (id, prompt, _ai, _model, pictures) => new Promise((done) => calls.push({ id, prompt, pictures, done: (reply) => done({ text: JSON.stringify(reply) }), fail: (error, code) => done({ error, code }), part: (text) => parts.forEach((run) => run(id, text)) })),
    onPart: (run) => (parts.add(run), () => parts.delete(run)),
    cancel: () => {},
  } };
  t.after(() => delete globalThis.window);
  return calls;
}
const input = async () => ({ title: '', description: '', tags: [], body: 'TEST-BODY', keep: [] });
const tick = () => new Promise((done) => setTimeout(done, 5));

test('화면을 옮기거나 새 페이지로 이어져도 기다리던 답을 받는다', async (t) => {
  const calls = studio(t);
  const wait = chat.ask(chat.HOME, { text: '하나', title: '', input });
  await tick();
  calls[0].part('{"reply":"TEST-PA');
  assert.equal(chat.threadOf(chat.HOME).turns[0].partial.reply, 'TEST-PA');
  chat.moveTalk(chat.HOME, 'page-1');
  assert.equal(chat.threadOf(chat.HOME), undefined);
  calls[0].done({ reply: 'TEST-REPLY', edits: [{ original: 'TEST-BODY', replacement: 'x', reason: '' }] });
  await wait;
  const thread = chat.threadOf('page-1');
  assert.equal(thread.turns[0].reply.reply, 'TEST-REPLY');
  assert.equal(thread.turns[0].partial, undefined);
  // 편집기가 닫혀 있었으면 표시하지 않고 단추로 남기고, 새 답이 왔다고 알립니다.
  assert.equal(thread.turns[0].used, undefined);
  assert.equal(thread.fresh, true);
  chat.lookAt('page-1')();
  assert.equal(chat.threadOf('page-1').fresh, false);
});

test('열려 있는 편집기에는 고칠 곳을 바로 표시하고, 다시 받으면 마지막 답만 바꾼다', async (t) => {
  const calls = studio(t);
  const shown = [];
  const off = chat.onEdits('page-2', (turn) => shown.push(turn.reply.edits.length));
  const first = chat.ask('page-2', { text: '하나', title: 'T', input });
  await tick();
  calls[0].done({ reply: 'a', edits: [{ original: 'TEST-BODY', replacement: 'x', reason: '' }] });
  await first;
  assert.deepEqual(shown, [1]);
  assert.equal(chat.threadOf('page-2').turns[0].used.edits, true);
  off();
  const again = chat.ask('page-2', { text: '하나', title: 'T', input, again: chat.threadOf('page-2').turns[0].id });
  await tick();
  assert(!calls[1].prompt.includes('<앞선 이야기>'));
  calls[1].fail('한도', 'limit');
  await again;
  const { turns } = chat.threadOf('page-2');
  assert.equal(turns.length, 1);
  assert.deepEqual(turns[0].error, { code: 'limit', message: '한도' });
});

test('그림을 보여 달라고 하면 붙여서 한 번 더 묻고, 한 일을 편집기에 넘긴다', async (t) => {
  const calls = studio(t);
  const got = [];
  const off = chat.onEdits('page-3', (turn) => (got.push(turn.work), { work: true }));
  const shown = [{ id: 'g1', src: 'draft-image:abc', alt: '', block: 1 }];
  const wait = chat.ask('page-3', {
    text: '하나', title: 'T',
    input: async () => ({ ...(await input()), blocks: ['![](draft-image:abc)'], pictures: shown }),
    look: async (ids) => ({ seen: ids.map(() => ({ ...shown[0], width: 9, height: 9, lines: [] })), files: [{ id: 'g1', type: 'image/png', bytes: new Uint8Array([1]) }] }),
    work: async (reply) => ({ before: ['a'], after: ['b'], changed: 1, pictures: [], notes: reply.images.map((x) => x.image) }),
  });
  await tick();
  assert.equal(calls[0].pictures.length, 0);
  calls[0].done({ reply: '볼게요', look: ['g1'] });
  await tick();
  assert.equal(calls[1].pictures[0].id, 'g1');
  assert(calls[1].prompt.includes('함께 보냄'));
  // 두 번째에도 보여 달라고 하면 더 묻지 않고 답으로 둡니다.
  calls[1].done({ reply: '가렸어요', look: ['g1'], images: [{ image: 'g1', do: [{ op: 'hide', text: '이름' }] }] });
  await wait;
  off();
  assert.equal(calls.length, 2);
  const [turn] = chat.threadOf('page-3').turns;
  assert.deepEqual([got[0].notes, turn.used.work, turn.reply.reply, turn.step], [['g1'], true, '가렸어요', undefined]);
});

/** 진짜 Claude Code 처럼 답하는 스크립트 */
function cli(body) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), 'cli-')), 'claude');
  writeFileSync(file, `#!${process.execPath}\nconst args = process.argv.slice(2);\nif (args[0] === 'auth') { console.log(JSON.stringify({ loggedIn: true, authMethod: 'claude.ai' })); process.exit(0); }\nconst say = (x) => console.log(JSON.stringify(x));\n${body}`);
  chmodSync(file, 0o755);
  return file;
}
const delta = (text) => `say({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: ${JSON.stringify(text)} } } });`;

test('답을 조각으로 받고, 조각을 모르는 Claude Code에서는 한 번에 받는다', async () => {
  const seen = [];
  const command = cli(`${delta('안')}${delta('녕')}say({ type: 'result', result: '안녕' });`);
  assert.equal(await claude.ask('q', undefined, 'sonnet', (x) => seen.push(x), command), '안녕');
  assert.deepEqual(seen, ['안', '안녕']);
  const old = cli(`if (args.includes('--include-partial-messages')) { console.error("error: unknown option '--include-partial-messages'"); process.exit(1); }\nsay({ result: '한 번에' });`);
  assert.equal(await claude.ask('q', undefined, 'sonnet', () => {}, old), '한 번에');
});

test('그림은 글과 함께 표준 입력으로만 보낸다', async () => {
  const command = cli(`let t = ''; process.stdin.on('data', (c) => { t += c; }).on('end', () => { const { message } = JSON.parse(t); say({ type: 'result', result: JSON.stringify([args.includes('--input-format'), args[args.indexOf('--tools') + 1], message.content.map((c) => c.text ?? c.source.data)]) }); });`);
  assert.deepEqual(JSON.parse(await claude.ask('q', undefined, 'sonnet', undefined, command, [{ id: 'g1', type: 'image/png', bytes: new Uint8Array([1, 2]) }])), [true, '', ['그림 g1', 'AQI=', 'q']]);
});

test('안 되는 까닭을 나눠서 알려 준다', async () => {
  const code = async (command) => claude.ask('q', undefined, 'sonnet', () => {}, command).then(() => 'ok', (e) => e.code);
  assert.equal(await code(null), 'install');
  assert.equal(await code(cli(`say({ type: 'result', is_error: true, result: "You've hit your session limit, resets 3pm" });`)), 'limit');
  assert.equal(await code(cli(`say({ type: 'result', is_error: true, result: 'Please run /login' });`)), 'login');
  assert.equal(await code(cli(`console.error('getaddrinfo ENOTFOUND'); process.exit(1);`)), 'network');
  assert.equal(await code(cli(`process.exit(1);`)), 'other');
});
