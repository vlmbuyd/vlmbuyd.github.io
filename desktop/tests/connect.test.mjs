// 설정의 연결 단추. 다른 프로그램의 설정 파일에서 6log 칸만 바뀌어야 합니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const { state, connect } = createRequire(import.meta.url)('../connect.cjs');
const server = { command: '/Applications/6log.app/Contents/MacOS/6log', args: ['/A/mcp.cjs', "/Users/o'k/블로그 보관함", '/i "n'], env: { ELECTRON_RUN_AS_NODE: '1' } };
const old = { ...server, args: ['/B/mcp.cjs'] };
function stage(cli = '') {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), '6log-connect-'));
  return { home, options: { home, apps: path.join(home, 'Applications'), cli: () => cli }, desktop: path.join(home, 'Library/Application Support/Claude/claude_desktop_config.json'), codex: path.join(home, '.codex/config.toml') };
}
const put = (file, text) => (fs.mkdirSync(path.dirname(file), { recursive: true }), fs.writeFileSync(file, text));
const read = file => fs.readFileSync(file, 'utf8');

test('설치하지 않은 프로그램은 없다고 알린다', () => {
  const s = stage();
  assert.deepEqual(state(server, s.options), { desktop: { found: false, linked: false }, codex: { found: false, linked: false }, claude: { found: false, linked: false } });
});
test('Claude 앱의 다른 설정과 서버는 그대로 두고 6log만 넣는다', async () => {
  const s = stage();
  put(s.desktop, JSON.stringify({ theme: 'dark', mcpServers: { other: { command: 'x' }, 'blog-6log': old } }));
  assert.deepEqual(state(server, s.options).desktop, { found: true, linked: false });
  await connect('desktop', server, s.options);
  assert.deepEqual(JSON.parse(read(s.desktop)), { theme: 'dark', mcpServers: { other: { command: 'x' }, 'blog-6log': server } });
  assert.equal(state(server, s.options).desktop.linked, true);
  assert.deepEqual(fs.readdirSync(path.dirname(s.desktop)), ['claude_desktop_config.json']);
});
test('읽을 수 없는 설정 파일은 고치지 않는다', async () => {
  const s = stage();
  put(s.desktop, '{ 깨진');
  await assert.rejects(connect('desktop', server, s.options), e => e.friendly);
  assert.equal(read(s.desktop), '{ 깨진');
  put(s.codex, 'mcp_servers = { a = { command = "x" } }\n');
  await assert.rejects(connect('codex', server, s.options), e => e.friendly);
  assert.equal(read(s.codex), 'mcp_servers = { a = { command = "x" } }\n');
  assert.equal(state(server, s.options).codex.linked, false);
});
test('ChatGPT와 Codex의 설정은 6log 표만 바꾸고, 여러 번 눌러도 하나만 남는다', async () => {
  const s = stage();
  const rest = '# 내 설정\nmodel = "gpt"\n\n[mcp_servers.other]\ncommand = "x" # 메모';
  put(s.codex, rest + '\n\n[mcp_servers.blog-6log]\ncommand = "old"\n\n[mcp_servers.blog-6log.env]\nA = "1"\n\n[projects."/a"]\ntrust_level = "trusted"\n');
  await connect('codex', server, s.options);
  const once = read(s.codex);
  await connect('codex', server, s.options);
  assert.equal(read(s.codex), once);
  assert.ok(once.startsWith(rest));
  assert.match(once, /\[projects\."\/a"\]\ntrust_level = "trusted"/);
  assert.equal(once.match(/\[mcp_servers\.blog-6log\]/g).length, 1);
  assert.ok(!once.includes('"old"'));
  assert.equal(state(server, s.options).codex.linked, true);
});
test('Claude Code는 그 프로그램의 명령으로 등록한다', async () => {
  const s = stage('/bin/claude');
  const file = path.join(s.home, '.claude.json');
  const run = async command => { assert.equal(command, '/bin/claude'); put(file, JSON.stringify({ mcpServers: { 'blog-6log': { type: 'stdio', ...server } } })); };
  await connect('claude', server, { ...s.options, run });
  assert.equal(state(server, s.options).claude.linked, true);
  await assert.rejects(connect('claude', old, { ...s.options, run: async () => {} }), /찾지 못했어요/);
  await assert.rejects(connect('__proto__', server, s.options), /모르는/);
});
