// Claude 말고 다른 AI와 주고받기. 명령줄 프로그램과 서버는 모두 가짜입니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const { create, codex, grok, address } = createRequire(import.meta.url)('../ai.cjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), '6log-ai-'));
/** 받은 인자와 글을 적어 두고, 시킨 줄을 그대로 내보내는 가짜 프로그램 */
function program(name, rows, code = 0, err = '') {
  const file = path.join(root, name);
  fs.writeFileSync(file, `#!${process.execPath}\nlet t='';process.stdin.on('data',c=>t+=c).on('end',()=>{require('fs').writeFileSync(${JSON.stringify(file + '.log')},JSON.stringify({args:process.argv.slice(2),text:t,cwd:process.cwd()}));process.stdout.write(${JSON.stringify(rows.map(r => (typeof r === 'string' ? r : JSON.stringify(r)) + '\n').join(''))});process.stderr.write(${JSON.stringify(err)});process.exitCode=${code};});`, { mode: 0o755 });
  return file;
}
const log = file => JSON.parse(fs.readFileSync(file + '.log', 'utf8'));
const never = () => new AbortController().signal;

test('Codex: 도구를 끄고 부탁을 표준 입력으로 보내 답만 받는다', async () => {
  const file = program('codex', ['{"type":"thread.started"}', { type: 'item.completed', item: { type: 'reasoning', text: '생각' } }, { type: 'item.completed', item: { type: 'agent_message', text: '{"reply":"안녕"}' } }, '{"type":"turn.completed"}']);
  assert.equal(await codex.ask(file, '비밀스러운 글', never(), 'gpt-x'), '{"reply":"안녕"}');
  const { args, text, cwd } = log(file);
  assert.equal(text, '비밀스러운 글');
  assert.ok(!args.join(' ').includes('비밀스러운'));
  assert.deepEqual([args[0], args.at(-1), args.at(-2)], ['exec', '-', 'gpt-x']);
  for (const x of ['--ephemeral', '--ignore-user-config', 'read-only', 'shell_tool']) assert.ok(args.includes(x), x);
  assert.deepEqual(fs.readdirSync(cwd), []);
});
test('Grok: 오는 대로 이어 붙인다', async () => {
  const file = program('grok', [{ type: 'text', data: '안' }, { type: 'text', data: '녕' }, { type: 'end' }]);
  const parts = [];
  assert.equal(await grok.ask(file, '글', never(), '', t => parts.push(t)), '안녕');
  assert.deepEqual(parts, ['안', '안녕']);
  assert.ok(!log(file).args.includes('-m'));
});
test('Codex: 그림은 잠시 파일로 두었다가 지운다', async () => {
  const file = program('codex-i', [{ type: 'item.completed', item: { type: 'agent_message', text: '봤어요' } }]);
  assert.equal(await codex.ask(file, '글', never(), '', undefined, [{ id: 'g1', type: 'image/png', bytes: new Uint8Array([1]) }]), '봤어요');
  const { args } = log(file);
  assert.equal(path.basename(args[args.indexOf('-i') + 1]), 'g1.png');
  assert.equal(args.at(-1), '-');
  assert(!fs.existsSync(args[args.indexOf('-i') + 1]));
});
test('실패한 까닭을 나눈다', async () => {
  const code = async (run) => { try { await run; } catch (e) { return [e.code, e.message]; } };
  const limit = program('c1', [{ type: 'turn.failed', error: { message: "You've hit your usage limit." } }], 1);
  assert.equal((await code(codex.ask(limit, '글', never(), '')))[0], 'limit');
  const login = program('c2', [{ type: 'error', message: '401 Unauthorized: not logged in' }], 1);
  assert.deepEqual(await code(codex.ask(login, '글', never(), '')), ['login', 'Codex에 다시 로그인해 주세요.']);
  const old = program('g1', [], 2, "error: unexpected argument '--verbatim' found");
  assert.deepEqual(await code(grok.ask(old, '글', never(), '')), ['old', 'Grok이 오래되어 6log의 부탁을 알아듣지 못했어요.']);
  assert.equal((await code(codex.ask(program('c3', []), '글', never(), '')))[0], 'other');
});
test('주소는 https 이거나 이 Mac 안이어야 한다', () => {
  assert.equal(address('https://openrouter.ai/api/v1/'), 'https://openrouter.ai/api/v1');
  assert.equal(address(' https://a.kr/v1/chat/completions '), 'https://a.kr/v1');
  assert.equal(address('http://localhost:11434/v1'), 'http://localhost:11434/v1');
  for (const bad of ['http://a.kr/v1', 'a.kr', 'file:///etc', 'https://me:pw@a.kr/v1']) assert.throws(() => address(bad), /주소/);
});

async function server(answer) {
  const asked = [];
  const s = http.createServer((q, r) => {
    let b = '';
    q.on('data', c => { b += c; }).on('end', () => { asked.push({ url: q.url, key: q.headers.authorization, body: b && JSON.parse(b) }); answer(q, r); });
  });
  await new Promise(done => s.listen(0, '127.0.0.1', done));
  return { asked, url: `http://127.0.0.1:${s.address().port}/v1`, close: () => { s.closeAllConnections(); s.close(); } };
}
function app() {
  const kept = {};
  const config = path.join(fs.mkdtempSync(path.join(root, 'app-')), 'ai.json');
  const store = id => ({ read: async () => kept[id] ?? '', write: async v => { kept[id] = v; }, remove: async () => { delete kept[id]; } });
  return { kept, config, ai: create({ store, config, ways: [fetch] }) };
}
const KEY = 'sk-test-0123456789';

test('키를 확인한 뒤에만 저장하고, 답을 오는 대로 받고, 지우면 남지 않는다', async () => {
  const s = await server((q, r) => {
    if (q.headers.authorization !== `Bearer ${KEY}`) return r.writeHead(401).end('{"error":{"message":"bad key"}}');
    if (q.url.endsWith('/models')) return r.end(JSON.stringify({ data: [{ id: 'models/big-1' }, { id: 'text-embed-1' }] }));
    r.writeHead(200, { 'content-type': 'text/event-stream' });
    // 글자 한가운데에서 끊겨 와도 깨지지 않아야 합니다.
    const all = Buffer.from(['안', '녕'].map(c => `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}\n\n`).join('') + 'data: [DONE]\n\n');
    const cut = all.indexOf(Buffer.from('안')) + 1;
    r.write(all.subarray(0, cut));
    setTimeout(() => r.end(all.subarray(cut)), 20);
  });
  const { kept, config, ai } = app();
  assert.deepEqual(await ai.state('custom'), { ok: false, code: 'key' });
  await assert.rejects(ai.key('custom', 'wrong-key-000', s.url), { code: 'key' });
  assert.deepEqual([kept.custom, fs.existsSync(config)], [undefined, false]);
  assert.deepEqual(await ai.key('custom', `Bearer ${KEY}\n`, s.url + '/'), { models: [{ value: 'big-1', label: 'big-1' }], first: 'big-1' });
  assert.equal(kept.custom, KEY);
  assert.ok(!fs.readFileSync(config, 'utf8').includes(KEY));
  assert.equal((await ai.state('custom')).ok, true);
  const parts = [];
  assert.equal(await ai.ask('custom', '글', never(), 'big-1', t => parts.push(t)), '안녕');
  assert.deepEqual(parts, ['안', '안녕']);
  assert.equal(s.asked.at(-1).body.model, 'big-1');
  await ai.key('custom', null);
  assert.deepEqual([kept.custom, fs.existsSync(config), (await ai.state('custom')).ok], [undefined, false, false]);
  s.close();
});
test('멈추면 멈췄다고 하고, 한도와 없는 모델을 나눠 알린다', async () => {
  let how = 'hang';
  const s = await server((q, r) => {
    if (q.url.endsWith('/models')) return r.end('{"data":[{"id":"m1"}]}');
    if (how === 'hang') return r.writeHead(200, { 'content-type': 'text/event-stream' }).write(': 기다림\n\n');
    r.writeHead(how).end(JSON.stringify([{ error: { message: 'Resource exhausted' } }]));
  });
  const { ai } = app();
  await ai.key('custom', '', s.url);
  const ctl = new AbortController();
  setTimeout(() => ctl.abort(), 60);
  await assert.rejects(ai.ask('custom', '글', ctl.signal, 'm1'), { code: 'stop' });
  how = 429;
  await assert.rejects(ai.ask('custom', '글', never(), 'm1'), { code: 'limit' });
  how = 404;
  await assert.rejects(ai.ask('custom', '글', never(), 'm1'), { code: 'model' });
  s.close();
  await assert.rejects(ai.ask('custom', '글', never(), 'm1'), { code: 'network' });
});
test('서버에는 그림과 글을 함께 보내고, 그림이 아닌 것은 보내지 않는다', async () => {
  const s = await server((q, r) => r.end(q.url.endsWith('/models') ? '{"data":[{"id":"m1"}]}' : JSON.stringify({ choices: [{ message: { content: '봤어요' } }] })));
  const { ai } = app();
  await ai.key('custom', '', s.url);
  assert.equal(await ai.ask('custom', '글', never(), 'm1', undefined, [{ id: 'g1', type: 'image/jpeg', bytes: new Uint8Array([1, 2]) }]), '봤어요');
  assert.deepEqual(s.asked.at(-1).body.messages[0].content, [{ type: 'text', text: '그림 g1' }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AQI=' } }, { type: 'text', text: '글' }]);
  for (const bad of [[{ type: 'image/svg+xml', bytes: new Uint8Array([1]) }], [{ type: 'image/png', bytes: '../secret' }], [{ id: '../../x', type: 'image/png', bytes: new Uint8Array([1]) }], 'x']) await assert.rejects(ai.ask('custom', '글', never(), 'm1', undefined, bad), /그림을 확인/);
  s.close();
});
test('모르는 AI와 옵션처럼 생긴 모델은 받지 않는다', async () => {
  const { ai } = app();
  await assert.rejects(ai.ask('x', '글', never(), ''), /고를 수 없는/);
  await assert.rejects(ai.ask('codex', '글', never(), '--yolo'), { code: 'model' });
  await assert.rejects(ai.ask('gemini', '글', never(), ''), { code: 'key' });
});
