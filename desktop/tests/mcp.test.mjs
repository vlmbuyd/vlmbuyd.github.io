// 다른 AI 프로그램이 켜는 MCP 서버. 실제로 켜서 표준 입출력으로 주고받습니다.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const { received, taken, setup } = createRequire(import.meta.url)('../mcp.cjs');
const script = path.join(import.meta.dirname, '../mcp.cjs');

function stage() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), '6log-mcp-'));
  const vault = path.join(root, '보관함');
  const inbox = path.join(root, 'inbox');
  fs.mkdirSync(vault);
  fs.writeFileSync(path.join(vault, '첫 글 abc123def456.md'), '---\ntitle: "첫 글"\n---\n브라우저 캐시를 살펴봅니다.\n');
  fs.writeFileSync(path.join(vault, '둘째 글 fff123def456.md'), '---\ntitle: "둘째 글"\n---\n영화 이야기입니다.\n');
  fs.writeFileSync(path.join(root, '밖 abc999def456.md'), '보관함 밖의 글');
  return { root, vault, inbox };
}
async function talk({ vault, inbox }, messages) {
  const child = spawn(process.execPath, [script, vault, inbox], { stdio: ['pipe', 'pipe', 'inherit'] });
  child.stdin.end(messages.map(m => (typeof m === 'string' ? m : JSON.stringify({ jsonrpc: '2.0', ...m })) + '\n').join(''));
  let out = '';
  for await (const chunk of child.stdout) out += chunk;
  return out.trim().split('\n').filter(Boolean).map(row => JSON.parse(row));
}
const call = (id, name, args) => ({ id, method: 'tools/call', params: { name, arguments: args } });

test('인사하고 도구를 알려 준다. 알림에는 답하지 않는다', async () => {
  const s = stage();
  const [hello, list, unknown, broken] = await talk(s, [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } },
    { method: 'notifications/initialized' }, { id: 2, method: 'tools/list' }, { id: 3, method: 'resources/list' }, '{깨진 줄',
  ]);
  assert.equal(hello.result.protocolVersion, '2025-06-18');
  assert.equal(hello.result.serverInfo.name, '6log');
  assert.deepEqual(list.result.tools.map(t => t.name), ['list_pages', 'read_page', 'add_page']);
  assert.equal(unknown.error.code, -32601);
  assert.equal(broken.error.code, -32700);
});
test('보관함의 글을 찾고 읽는다. 보관함 밖의 글은 읽지 못한다', async () => {
  const s = stage();
  const [all, found, none, read, outside, trick] = await talk(s, [
    call(1, 'list_pages', {}), call(2, 'list_pages', { query: '캐시' }), call(3, 'list_pages', { query: '없는 말' }),
    call(4, 'read_page', { id: 'abc123def456' }), call(5, 'read_page', { id: 'abc999def456' }), call(6, 'read_page', { id: '../밖 abc999def456' }),
  ]);
  const text = r => r.result.content[0].text;
  assert.match(text(all), /첫 글[\s\S]*둘째 글|둘째 글[\s\S]*첫 글/);
  assert.match(text(found), /첫 글/);
  assert.doesNotMatch(text(found), /둘째 글/);
  assert.match(text(none), /없습니다/);
  assert.match(text(read), /title: "첫 글"[\s\S]*브라우저 캐시/);
  assert.equal(outside.result.isError, true);
  assert.equal(trick.result.isError, true);
});
test('새 초안은 받은 자리에만 놓이고, 꺼낸 뒤 한 번만 치운다', async () => {
  const s = stage();
  const before = fs.readdirSync(s.vault).map(n => [n, fs.readFileSync(path.join(s.vault, n), 'utf8')]);
  const [made, empty] = await talk(s, [call(1, 'add_page', { title: '새 글', body: '## 시작\n본문' }), call(2, 'add_page', { title: '', body: 'x' })]);
  assert.match(made.result.content[0].text, /새 글/);
  assert.equal(empty.result.isError, true);
  fs.writeFileSync(path.join(s.inbox, '이상한 파일.json'), '{}');
  const got = received(s.inbox);
  assert.equal(got.length, 1);
  assert.equal(got[0].title, '새 글');
  assert.match(got[0].id, /^[0-9a-f]{12}$/);
  assert.equal(received(s.inbox)[0].id, got[0].id);
  taken(s.inbox, '../보관함/첫 글 abc123def456.md');
  taken(s.inbox, got[0].name);
  assert.deepEqual(received(s.inbox), []);
  assert.deepEqual(fs.readdirSync(s.vault).map(n => [n, fs.readFileSync(path.join(s.vault, n), 'utf8')]), before);
});
test('연결 방법은 빈칸과 따옴표가 든 길도 그대로 옮긴다', () => {
  const s = setup('/Applications/6log.app/Contents/MacOS/6log', '/A/app.asar/mcp.cjs', { vault: "/Users/o'k/Documents/블로그 보관함", inbox: '/Users/ok/in box' });
  assert.match(s.claude, /^claude mcp add blog-6log --scope user -e ELECTRON_RUN_AS_NODE=1 -- '\/Applications/);
  assert.match(s.codex, /'\/Users\/o'\\''k\/Documents\/블로그 보관함' '\/Users\/ok\/in box'$/);
  assert.equal(JSON.parse(s.json).mcpServers['blog-6log'].args.length, 3);
});
