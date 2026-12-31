// 지금 배포된 앱을 응용 프로그램 폴더에 설치하고, 사이드바의 업데이트 단추와 같은 길로 방금 만든 앱을 받게 해 봅니다.
// GitHub Actions의 Mac에서만 돌립니다. github.com 을 이 컴퓨터의 가짜 릴리즈 서버로 돌리므로 쓰는 컴퓨터에서는 돌리지 않습니다.
//   node desktop/tests/mac-update.mjs <지난 릴리즈의 dmg> <화면을 남길 폴더>
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

if (process.platform !== 'darwin' || !process.env.CI) throw new Error('GitHub Actions의 Mac에서만 돌립니다.');
const [dmg, shots] = process.argv.slice(2);
const desktop = path.join(import.meta.dirname, '..');
const { version } = JSON.parse(fs.readFileSync(path.join(desktop, 'package.json'), 'utf8'));
const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();
const quiet = (cmd, ...args) => { try { return run(cmd, ...args); } catch { return ''; } };
const shot = (name) => run('/usr/sbin/screencapture', '-x', path.join(shots, `${name}.png`));
const plist = (app, key) => run('/usr/bin/plutil', '-extract', key, 'raw', '-o', '-', `${app}/Contents/Info.plist`);
const until = async (what, test, ms = 60_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await delay(400)) {
    const got = await Promise.resolve().then(test).catch(() => null);
    if (got) return got;
  }
  shot('failed');
  console.log(crashes().join('\n\n'), quiet('/usr/bin/defaults', 'read', 'com.apple.dock', 'persistent-apps'));
  throw new Error(`기다리다 멈췄습니다: ${what}\n${quiet('/bin/ps', 'axo', 'pid,command').split('\n').filter((l) => /\/Applications\/(Blog|6log)/.test(l)).join('\n')}\n${quiet('/bin/ls', '-la', '/Applications')}`);
};
/** 앱이 멈춘 기록. 있으면 업데이트 도중 '예기치 않게 종료되었습니다' 창이 뜬 것입니다. */
const crashes = () => {
  const dir = path.join(os.homedir(), 'Library/Logs/DiagnosticReports');
  return (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((n) => /^(Blog|6log)/.test(n)).map((n) => `${n}\n${fs.readFileSync(path.join(dir, n), 'utf8').slice(0, 6000)}`);
};
const step = (text) => console.log('통과', text);
const OLD = '/Applications/Blog.app';
const NEW = '/Applications/6log.app';
const TOKEN = 'TEST_ONLY_token_0000';
const alive = (app) => quiet('/usr/bin/pgrep', '-f', `^${app}/Contents/MacOS/`).split('\n').filter(Boolean);
fs.mkdirSync(shots, { recursive: true });

/* 켜진 앱의 화면에 말을 겁니다. */
async function page(port = 9333) {
  const { webSocketDebuggerUrl } = await until('앱 화면', async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.url.startsWith('yuwol://studio/studio/write')));
  const ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0;
  const wait = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m); };
  const send = (method, params = {}) => new Promise((ok) => { wait.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (expression) => {
    const answer = await Promise.race([send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }), delay(60_000)]);
    if (!answer) throw new Error(`앱이 답하지 않습니다: ${expression.slice(0, 120)}`);
    const { result } = answer;
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'js');
    return result.result.value;
  };
  return { js, send, close: () => ws.close() };
}
const open = (app) => run('/usr/bin/open', app, '--args', '--remote-debugging-port=9333', '--ignore-certificate-errors');
async function quit(app) {
  for (const pid of alive(app)) quiet('/bin/kill', pid);
  await until('앱 끝내기', () => !alive(app).length);
}

/* 가짜 릴리즈 서버: 방금 만든 zip 을 최신 릴리즈로 내놓습니다. */
const release = (version, file) => {
  const zip = fs.readFileSync(file);
  return { version, zip, manifest: JSON.stringify({ version, sha256: createHash('sha256').update(zip).digest('hex'), size: zip.length }) };
};
let latest = release(version, path.join(desktop, `dist/blog-editor-${version}-arm64.zip`));
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'mac-update-'));
run('/usr/bin/openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=github.com', '-keyout', `${work}/key.pem`, '-out', `${work}/cert.pem`);
const server = https.createServer({ key: fs.readFileSync(`${work}/key.pem`), cert: fs.readFileSync(`${work}/cert.pem`) }, (req, res) => {
  console.log('받은 요청', req.url);
  if (req.url.endsWith('/latest/download/update.json')) return res.end(latest.manifest);
  if (req.url.endsWith(`/desktop-v${latest.version}/blog-editor-${latest.version}-arm64.zip`)) return res.writeHead(200, { 'Content-Length': latest.zip.length }).end(latest.zip);
  res.writeHead(404).end();
}).listen(8443);
run('/bin/sh', '-c', 'echo "127.0.0.1 github.com" | sudo tee -a /etc/hosts');
run('/bin/sh', '-c', 'echo "rdr pass on lo0 inet proto tcp from any to 127.0.0.1 port 443 -> 127.0.0.1 port 8443" | sudo pfctl -ef - 2>&1 || true');

/* 지난 릴리즈를 설치하고, 예전 프로필과 토큰, 독에 고정한 자리까지 쓰던 Mac처럼 만듭니다. */
const mount = path.join(work, 'dmg');
run('/usr/bin/hdiutil', 'attach', '-nobrowse', '-mountpoint', mount, dmg);
const from = fs.readdirSync(mount).find((n) => /^(Blog|6log)\.app$/.test(n));
const start = `/Applications/${from}`;
run('/usr/bin/ditto', path.join(mount, from), start);
run('/usr/bin/hdiutil', 'detach', mount);
const was = plist(start, 'CFBundleShortVersionString');
fs.mkdirSync(path.join(os.homedir(), 'Library/Application Support/Yuwol Studio'), { recursive: true });
// 0.6.0까지 쓰던 열쇠는 새 앱이 처음 읽을 때 한 번 허용을 눌러야 합니다. 여기서는 누를 사람이 없어 두 앱에 모두 허용해 둡니다.
const chain = path.join(work, 'test.keychain-db');
const cdhash = (app) => `cdhash:${/CDHash=(\w+)/.exec(run('/bin/sh', '-c', `/usr/bin/codesign -dvvv "${app}" 2>&1`))[1]}`;
run('/usr/bin/security', 'create-keychain', '-p', 'test', chain);
run('/usr/bin/security', 'set-keychain-settings', chain);
run('/usr/bin/security', 'unlock-keychain', '-p', 'test', chain);
run('/usr/bin/security', 'list-keychains', '-d', 'user', '-s', chain);
run('/usr/bin/security', 'default-keychain', '-d', 'user', '-s', chain);
for (const account of ['블로그', '블로그 Key']) run('/usr/bin/security', 'add-generic-password', '-A', '-s', '블로그 Safe Storage', '-a', account, '-w', Buffer.from('0123456789abcdef').toString('base64'), chain);
run('/usr/bin/security', 'set-generic-password-partition-list', '-s', '블로그 Safe Storage', '-S', ['apple-tool:', 'apple:', 'unsigned:', cdhash(start), cdhash(path.join(desktop, 'dist/mac-arm64/6log.app'))].join(','), '-k', 'test', chain);
run('/usr/bin/defaults', 'write', 'com.apple.dock', 'persistent-apps', '-array', `<dict><key>tile-data</key><dict><key>file-data</key><dict><key>_CFURLString</key><string>file://${start}/</string><key>_CFURLStringType</key><integer>15</integer></dict></dict></dict>`);
run('/usr/bin/defaults', 'write', 'com.apple.dock', 'tilesize', '-int', '96');
quiet('/usr/bin/killall', 'Dock');
const pinned = () => (quiet('/usr/bin/defaults', 'read', 'com.apple.dock', 'persistent-apps').match(/_CFURLString" = "?([^";]+)/g) ?? []).join(' ');

open(start);
let app = await page();
await until('첫 화면', () => app.js(`document.body.innerText.includes('무엇을 쓸까요')`));
await app.js(`window.studio.token(${JSON.stringify(TOKEN)})`);
console.log('토큰 저장');
await app.js(`document.querySelector('nav[aria-label="작업 공간"]') && [...document.querySelectorAll('button')].find(b => b.innerText.includes('빈 페이지')).click()`);
await until('새 글', () => app.js(`!!document.querySelector('.ProseMirror')`));
await app.js(`document.querySelector('.ProseMirror').focus()`);
await app.send('Input.insertText', { text: '업데이트 전에 쓴 초안' });
// 저장은 조용히 되므로 화면 대신 저장소를 봅니다.
await until('저장', () => app.js(`new Promise((ok, no) => { const r = indexedDB.open('blog-writer'); r.onerror = no; r.onsuccess = () => { const all = r.result.transaction('drafts').objectStore('drafts').getAll(); all.onsuccess = () => { r.result.close(); ok(all.result.some((d) => d.body.includes('업데이트 전에 쓴 초안'))); }; }; })`));
await delay(1500);
shot('1-before');
step(`${from} ${was} 설치, 토큰과 초안 저장`);

/* 사이드바의 업데이트 단추와 같은 함수로 업데이트합니다. */
void app.js(`window.studio.install()`).then((r) => console.log('업데이트 결과', JSON.stringify(r)), () => {});
await until('6log.app 으로 다시 켜짐', () => fs.existsSync(NEW) && !fs.existsSync(OLD) && plist(NEW, 'CFBundleShortVersionString') === version && alive(NEW).length > 0, 120_000);
app.close();
await delay(6000);
await until('업데이트에 쓴 폴더 치우기', () => !fs.existsSync('/Applications/.blog-update'));
assert.equal(plist(NEW, 'CFBundleShortVersionString'), version);
for (const key of ['CFBundleName', 'CFBundleDisplayName', 'CFBundleExecutable']) assert.equal(plist(NEW, key), '6log');
assert.equal(plist(NEW, 'CFBundleIdentifier'), 'io.github.vlmbuyd.studio');
run('/usr/bin/codesign', '--verify', '--deep', '--strict', NEW);
assert.deepEqual(fs.readdirSync('/Applications').filter((n) => /^(Blog|6log)\.app$|^\.blog-update$/.test(n)), ['6log.app']);
await until('독의 고정 자리', () => /6log\.app/.test(pinned()) && !/Blog\.app/.test(pinned()));
await delay(2500);
shot('2-after');
step(`${was}에서 ${version}으로 업데이트하고 6log.app 하나만 남음`);

await quit(NEW);
open(NEW);
app = await page();
await until('첫 화면', () => app.js(`document.querySelector('nav[aria-label="작업 공간"]') && !!document.body.innerText.trim()`));
assert.equal(await app.js('window.studio.token()'), true);
assert.equal(await app.js('document.title'), '6log');
await until('쓰던 초안', () => app.js(`document.body.innerText.includes('업데이트 전에 쓴 초안') || [...document.querySelectorAll('nav button')].some(b => /제목 없음/.test(b.innerText + b.title))`));
shot('3-reopen');
step('토큰과 초안이 그대로 이어짐');

/* 토큰은 security 가 맡습니다. 예전 열쇠를 없앤 뒤 파일이 다른 다음 버전으로 업데이트해도, 아무도 허용을 누르지 않고 토큰을 읽어야 합니다. */
const SAFE = '블로그 Safe Storage';
const has = (service) => !!quiet('/usr/bin/security', 'find-generic-password', '-s', service);
/** 암호를 묻는 창은 SecurityAgent 가 띄웁니다. */
const asking = () => quiet('/usr/bin/pgrep', '-x', 'SecurityAgent') !== '';
/** 내용은 같고 파일만 다른 앱을 만듭니다. 서명이 없는 앱에는 이것만으로도 다른 앱이 됩니다. */
const restamp = (app, next) => {
  run('/usr/bin/plutil', '-replace', 'CFBundleShortVersionString', '-string', next, `${app}/Contents/Info.plist`);
  run('/usr/bin/codesign', '--force', '--sign', '-', app);
};
assert.ok(has('6log GitHub'));
assert.ok(!fs.existsSync(path.join(os.homedir(), 'Library/Application Support/Yuwol Studio/github.bin')));
while (has(SAFE)) run('/usr/bin/security', 'delete-generic-password', '-s', SAFE);
const next = version.replace(/\d+$/, (n) => Number(n) + 1);
const twin = path.join(work, 'twin/6log.app');
fs.mkdirSync(path.dirname(twin));
run('/usr/bin/ditto', NEW, twin);
restamp(twin, next);
assert.notEqual(cdhash(twin), cdhash(NEW));
run('/usr/bin/ditto', '-c', '-k', '--keepParent', twin, path.join(work, 'twin.zip'));
latest = release(next, path.join(work, 'twin.zip'));
void app.js(`window.studio.install()`).then((r) => console.log('업데이트 결과', JSON.stringify(r)), () => {});
await until('다음 버전으로 다시 켜짐', () => plist(NEW, 'CFBundleShortVersionString') === next && alive(NEW).length > 0, 120_000);
app.close();
await delay(6000);
await quit(NEW);
open(NEW);
app = await page();
await until('첫 화면', () => app.js(`document.querySelector('nav[aria-label="작업 공간"]') && !!document.body.innerText.trim()`));
assert.equal(await app.js('window.studio.token()'), true);
await delay(3000);
shot('4-next');
assert.ok(!asking(), '암호를 묻는 창이 떴습니다');
assert.ok(!has(SAFE), '예전 열쇠를 다시 만들었습니다');
step(`${version}에서 ${next}으로 업데이트해도 묻지 않고 토큰을 읽음`);
assert.equal(await app.js(`window.studio.token('TEST_ONLY_token_1111')`), true);
assert.equal(run('/usr/bin/security', 'find-generic-password', '-s', '6log GitHub', '-w'), 'TEST_ONLY_token_1111');
assert.equal(await app.js('window.studio.token(null)'), false);
assert.ok(!has('6log GitHub'));
step('토큰 바꾸기와 연결 끊기');

/* API 키는 확인된 뒤 키체인에만 들어가고, 연결을 끊으면 지워집니다. */
const models = http.createServer((_, res) => res.end('{"data":[{"id":"test-model"}]}'));
await new Promise((ok) => models.listen(0, '127.0.0.1', ok));
assert.equal(await app.js(`window.studio.ai.key('custom', 'TEST_ONLY_ai_key', 'http://127.0.0.1:${models.address().port}/v1').then((r) => r.first ?? r.error)`), 'test-model');
assert.equal(run('/usr/bin/security', 'find-generic-password', '-s', '6log AI', '-a', 'custom', '-w'), 'TEST_ONLY_ai_key');
await app.js(`window.studio.ai.key('custom', null)`);
assert.ok(!has('6log AI'));
models.close();
assert.ok(!asking(), '암호를 묻는 창이 떴습니다');
step('AI의 API 키를 키체인에 넣고 지우기');

/* 설치한 앱을 다른 AI 프로그램이 하듯 MCP 서버로 켭니다. */
const mcp = JSON.parse(await app.js(`window.studio.mcp.setup().then((x) => x.json)`)).mcpServers['blog-6log'];
/** 다른 AI 프로그램처럼 MCP 서버를 켜서 도구 하나를 씁니다. */
const tool = (name, args = {}) => {
  const out = execFileSync(mcp.command, mcp.args, { encoding: 'utf8', timeout: 60_000, env: { ...process.env, ...mcp.env }, input: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) + '\n' });
  const { result } = JSON.parse(out);
  assert.ok(!result.isError, out);
  return result.content[0].text;
};
const from6log = (text, key) => new RegExp(`^${key}: (\\S+)`, 'm').exec(text)[1];
const sent = tool('add_page', { title: 'TEST-FROM-MCP', body: 'TEST-BODY' });
await until('MCP로 보낸 초안', () => app.js(`!!document.querySelector('nav [title="TEST-FROM-MCP"]')`));
tool('edit_page', { version: from6log(sent, 'version'), edits: [{ do: 'text', old: 'TEST-BODY', new: 'TEST-EDITED' }] });
step('다른 AI 프로그램이 새 초안을 쓰고 고치기');

/* 새 앱을 직접 받아 옮긴 경우: 옆에 남은 Blog.app 은 휴지통으로 갑니다. */
if (from === 'Blog.app') {
  await quit(NEW);
  run('/usr/bin/hdiutil', 'attach', '-nobrowse', '-mountpoint', mount, dmg);
  run('/usr/bin/ditto', path.join(mount, from), OLD);
  run('/usr/bin/hdiutil', 'detach', mount);
  open(NEW);
  await until('남은 Blog.app 치우기', () => !fs.existsSync(OLD));
  app = await page();
  step('나란히 남은 Blog.app 을 휴지통으로');
}

/* 독과 Finder, 메뉴 막대 화면 */
quiet('/usr/bin/open', '-R', NEW);
await delay(2500);
shot('5-finder');
quiet('/usr/bin/open', NEW);
await app.js(`[...document.querySelectorAll('nav button')].find(b => b.innerText.trim().startsWith('글쓰기')).click()`);
await until('글쓰기 화면', () => app.js(`document.body.innerText.includes('무엇을 쓸까요')`));
await delay(1500);
shot('6-home');
await app.js(`[...document.querySelectorAll('button')].find(b => b.innerText.includes('개발 글')).click()`);
await until('새 개발 글', () => app.js(`!!document.querySelector('.ProseMirror')`));
await delay(2500);
shot('7-write');
assert.match(pinned(), /6log\.app/);
assert.doesNotMatch(pinned(), /Blog\.app/);
step('독에 고정한 자리도 6log로 바뀜');
await quit(NEW);

/* 앱이 꺼져 있을 때 다른 AI가 부르면, 창을 띄우지 않고 뒤에서 켜져 답합니다. */
const read = tool('read_page', { id: from6log(sent, 'id') });
assert.match(read, /TEST-EDITED/);
assert.doesNotMatch(read, /보관함 사본/);
assert.equal(alive(NEW).length > 0, true);
const front = () => run('/usr/bin/lsappinfo', 'info', '-only', 'name', run('/usr/bin/lsappinfo', 'front'));
/** 화면에 보이는 6log 창의 수 */
const windows = () => Number(run('/usr/bin/osascript', '-l', 'JavaScript', '-e', `ObjC.import('CoreGraphics'); ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(17, 0))).filter((w) => w.kCGWindowOwnerName === '6log' && w.kCGWindowLayer === 0).length`));
for (let i = 0; i < 8; i++, await delay(700)) {
  console.log('뒤에서 켠 뒤', front(), windows());
  assert.doesNotMatch(front(), /6log/);
  assert.equal(windows(), 0);
}
shot('8-quiet');
step('꺼져 있던 앱을 뒤에서 켜서 답하기');
run('/usr/bin/open', NEW);
await until('부르면 앞으로 나온 창', () => /6log/.test(front()) && windows() === 1, 20_000);
shot('9-called');
step('뒤에서 켜져 있던 앱을 부르면 창이 나오기');
await quit(NEW);
assert.deepEqual(crashes(), []);
step('멈춘 기록 없음');

/* 이 검사가 암호 창을 알아보는지: safeStorage 를 쓰던 앱은 파일이 바뀌면 창을 띄우고 기다립니다. */
if (process.env.PROVE) {
  run('/bin/rm', '-rf', NEW);
  run('/usr/bin/hdiutil', 'attach', '-nobrowse', '-mountpoint', mount, dmg);
  run('/usr/bin/ditto', path.join(mount, from), start);
  run('/usr/bin/hdiutil', 'detach', mount);
  open(start);
  app = await page();
  await until('예전 앱의 첫 화면', () => app.js(`document.querySelector('nav[aria-label="작업 공간"]') && !!document.body.innerText.trim()`));
  assert.equal(await app.js(`window.studio.token(${JSON.stringify(TOKEN)})`), true);
  await delay(3000);
  await quit(start);
  restamp(start, next);
  open(start);
  await until('암호를 묻는 창', asking, 40_000);
  await delay(2500);
  shot('8-asks');
  step(`${was}은 파일이 바뀌면 암호를 물음`);
}
server.close();
process.exit(0);
