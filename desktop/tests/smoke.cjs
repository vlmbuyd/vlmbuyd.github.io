// Test-only entry point. Never open a visible window or write to the real user profile.
const { app, BrowserWindow, session } = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { setTimeout: delay } = require('node:timers/promises');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
app.setPath('userData', profile);
if (process.platform === 'darwin') app.setActivationPolicy('prohibited');
BrowserWindow.prototype.show = () => {};
const claude = require('../claude.cjs');
claude.ask = async prompt => {
  assert(prompt.includes('TEST-PARAGRAPH') || prompt.includes('TEST-TITLE'));
  return JSON.stringify({ edits: [], note: 'TEST-REPLY' });
};
const timer = setTimeout(() => app.exit(1), 45000);
app.on('browser-window-created', (_, win) => {
  const wc = win.webContents;
  wc.on('console-message', detail => { if (detail.level === 'error') console.log(detail.message.slice(0, 300)); });
  wc.on('did-fail-load', (_event, code, why) => console.log('load failed', code, why));
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['https://*/*'] }, (req, next) => {
    if (!['GET', 'OPTIONS'].includes(req.method)) throw new Error('Unexpected remote write');
    next({});
  });
  const js = expr => wc.executeJavaScript(expr);
  const wait = async expr => {
    for (let i = 0; i < 100; i++) {
      if (await js('Boolean(' + expr + ')')) return;
      await delay(100);
    }
    throw new Error('Timeout ' + expr + ' ' + (await js('document.body.innerText.slice(0, 380)')));
  };
  const click = selector => js('document.querySelector(' + JSON.stringify(selector) + ').click()');
  const button = text => js('[...document.querySelectorAll("button")].find(b=>b.innerText.trim()===' + JSON.stringify(text) + ').click()');
  wc.once('did-finish-load', async () => {
    try {
      await wait('document.body.innerText.includes("새 글 쓰기")');
      await wait('!document.body.innerText.includes("확인 중") && !document.body.innerText.includes("목록을 읽고")');
      assert.equal(win.getTitle(), '블로그');
      assert.equal(await js('document.title'), '블로그');
      console.log('home', await js('document.body.innerText.slice(0, 190)'));
      assert.equal(await js('typeof require'), 'undefined');
      assert.equal(await js('window.isSecureContext'), true);
      assert.equal(await js('!!window.studio'), true);
      assert(await js('document.body.innerText.includes("글 목록을 업데이트했어요")'));
      if (process.env.STUDIO_CAPTURE) fs.writeFileSync(path.join(process.env.STUDIO_CAPTURE, 'home.png'), (await wc.capturePage()).toPNG());
      await button('설정');
      await wait('document.body.innerText.includes("Mac에 설치한")');
      assert.equal(await js('document.body.innerText.includes("Anthropic API")'), false);
      await click('[aria-label="설정 닫기"]');
      await js(`document.querySelector('input[aria-label="올라간 글 찾기"]').nextElementSibling.querySelector('li button').click()`);
      await wait('document.querySelector("#title-input")?.value.length > 0 && document.querySelector(".ProseMirror")');
      await button('← 글 목록');
      await wait('document.body.innerText.includes("새 글 쓰기")');
      await button('새 글 쓰기');
      await wait('document.querySelector(".ProseMirror")');
      await js(`const field = document.getElementById('title-input');
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, 'TEST-TITLE');
        field.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('.ProseMirror').focus(); document.execCommand('insertText', false, 'TEST-PARAGRAPH');`);
      await delay(850);
      if (process.env.STUDIO_CAPTURE) fs.writeFileSync(path.join(process.env.STUDIO_CAPTURE, 'editor.png'), (await wc.capturePage()).toPNG());
      await click('#editor-revise');
      await wait('document.querySelector("aside button[type=submit]:enabled")');
      await click('aside button[type=submit]');
      await wait('document.body.innerText.includes("TEST-REPLY")');
      await click('[aria-label="퇴고 닫기"]');
      await click('#editor-thumbnail');
      await wait('document.body.innerText.includes("Claude Code로 그려요")');
      console.log('local skill, draft, revision, thumbnail passed');
      wc.reload();
      await delay(800);
      await wait('document.querySelector("#title-input")?.value==="TEST-TITLE" && document.querySelector(".ProseMirror").innerText.includes("TEST-PARAGRAPH")');
      console.log('draft restored');
      clearTimeout(timer);
      win.close();
      setTimeout(() => app.exit(1), 7000);
    } catch (err) { console.error(err); app.exit(1); }
  });
});
app.on('quit', () => fs.rmSync(profile, { recursive: true, force: true }));
require('../main.cjs');
