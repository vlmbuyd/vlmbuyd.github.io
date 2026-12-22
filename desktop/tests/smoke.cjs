// 앱을 실제로 켜서 쓰는 흐름을 처음부터 끝까지 따라가 봅니다. GitHub와 블로그, Claude는 가짜입니다(stage.cjs).
// STUDIO_CAPTURE=폴더 를 주면 화면을 그림으로 남깁니다.
const { app, BrowserWindow, dialog, safeStorage, shell, webContents } = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { repo, profile, TOKEN } = require('./stage.cjs').start();

if (process.platform === 'darwin') {
  // Mac에서 직접 돌릴 때 쓰던 화면을 가리지 않습니다.
  app.setActivationPolicy('prohibited');
  BrowserWindow.prototype.show = () => {};
}
dialog.showMessageBoxSync = () => 0;
shell.openExternal = async () => {};
shell.trashItem = async (file) => fs.rmSync(file);

const claude = require('../claude.cjs');
const asked = [];
claude.status = async () => '연결됨';
claude.ask = async (prompt, _signal, model) => {
  asked.push({ prompt, model });
  if (prompt.includes('<ask>')) return JSON.stringify({ reply: 'TEST-REPLY', edits: [{ original: 'TEST-PARAGRAPH', replacement: 'TEST-CHANGED', reason: '예시' }], insert: 'TEST-INSERT', title: 'TEST-NEW-TITLE' });
  return JSON.stringify({ edits: [], note: 'TEST-REVISE' });
};

const timer = setTimeout(() => (console.error('시간이 다 됐습니다.'), app.exit(1)), 100_000);
app.whenReady().then(() => {
  if (process.platform === 'linux') safeStorage.setUsePlainTextEncryption(true);
});
app.once('browser-window-created', (_, win) => {
  const wc = win.webContents;
  wc.on('console-message', (d) => d.level === 'error' && console.log('콘솔:', d.message.slice(0, 300)));
  const js = (expr) => wc.executeJavaScript(expr, true);
  const until = async (what, test, ms = 9_000) => {
    for (const end = Date.now() + ms; Date.now() < end; await delay(80)) if (await test()) return;
    await shot('failed');
    throw new Error(`기다리다 멈췄습니다: ${what}\n${await js('document.body.innerText.slice(0, 900)')}`);
  };
  const wait = (expr, ms) => until(expr, () => js(`Boolean(${expr})`), ms);
  const sees = (text, ms) => wait(`document.body.innerText.includes(${JSON.stringify(text)})`, ms);
  const click = async (selector) => {
    await wait(`document.querySelector(${JSON.stringify(selector)})`);
    await js(`document.querySelector(${JSON.stringify(selector)}).click()`);
  };
  const button = async (text, within = 'body') => {
    const find = `[...document.querySelector(${JSON.stringify(within)}).querySelectorAll('button')].find(b => b.innerText.trim() === ${JSON.stringify(text)} && !b.disabled)`;
    await wait(find);
    await js(`${find}.click()`);
  };
  const fill = (id, value) => js(`(() => { const f = document.getElementById(${JSON.stringify(id)}); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(f), 'value').set.call(f, ${JSON.stringify(value)}); f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  const type = async (text) => {
    await js(`document.querySelector('.ProseMirror').focus()`);
    await wc.insertText(text);
  };
  const command = (name, arg) => wc.send('studio:command', name, arg);
  const shot = async (name) => {
    if (!process.env.STUDIO_CAPTURE) return;
    await delay(500);
    fs.writeFileSync(path.join(process.env.STUDIO_CAPTURE, `${name}.png`), (await wc.capturePage()).toPNG());
  };
  const step = (text) => console.log('통과', text);

  wc.once('did-finish-load', async () => {
    try {
      await sees('무엇을 쓸까요');
      await wait(`document.querySelector('nav[aria-label="작업 공간"]')`);
      assert.deepEqual([win.getTitle(), await js('typeof require'), await js('window.isSecureContext')], ['블로그', 'undefined', true]);
      await sees('GitHub를 연결하면');
      await shot('home');
      step('첫 화면과 사이드바');

      await click('#desktop-settings');
      await fill('setup-github', TOKEN);
      await click('#setup-github ~ button');
      await until('토큰 저장', () => js('window.studio.token()'));
      await sees('vlmbuyd 계정으로 연결');
      assert(!(await js(`JSON.stringify({ ...localStorage })`)).includes(TOKEN));
      await sees('바로 올리기');
      await shot('settings');
      await click('[aria-label="설정 닫기"]');
      await sees('GitHub, Claude 연결됨');
      step('토큰은 메인 프로세스에만 저장');

      // 바꿔 끼우기는 설치한 Mac 앱에서만 됩니다. 여기서는 확인하고, 못 할 때 까닭을 알리는 데까지 봅니다.
      await click('#app-update');
      await sees('가장 새로운 버전이에요');
      repo.releases.unshift({ tag_name: 'desktop-v99.0.0' });
      command('update');
      await sees('설치한 Mac 앱에서만');
      await sees('99.0.0 버전으로 업데이트');
      repo.releases.shift();
      step('사이드바에서 업데이트 확인');

      command('new');
      await wait(`document.getElementById('title-input') && document.querySelector('.ProseMirror')`);
      await fill('title-input', 'TEST-TITLE');
      await type('TEST-PARAGRAPH');
      const vault = path.join(profile, 'documents', '블로그 보관함');
      await until('보관함 사본', () => fs.existsSync(vault) && fs.readdirSync(vault).some((n) => n.startsWith('TEST-TITLE') && fs.readFileSync(path.join(vault, n), 'utf8').includes('TEST-PARAGRAPH')));
      await wait(`document.querySelector('nav').innerText.includes('TEST-TITLE')`);
      step('빈 페이지, 자동 저장, 마크다운 사본');

      await click('[aria-label="TEST-TITLE 안에 새 페이지"]');
      await wait(`document.getElementById('title-input')?.value === ''`);
      await fill('title-input', 'TEST-CHILD');
      await wait(`document.querySelector('nav li li [title="TEST-CHILD"]')`);
      await click('nav [title="TEST-TITLE"]');
      await wait(`document.getElementById('title-input')?.value === 'TEST-TITLE' && document.querySelector('.ProseMirror').innerText.includes('TEST-PARAGRAPH')`);
      step('하위 페이지와 오가기');

      await click('#open-chat');
      const box = await js(`(() => { const r = document.querySelector('[data-chat]').getBoundingClientRect(); return { w: r.width, h: r.height, right: innerWidth - r.right, bottom: innerHeight - r.bottom, full: innerHeight }; })()`);
      assert(box.w < 400 && box.h < box.full * 0.7 && box.right < 40 && box.bottom < 40, JSON.stringify(box));
      await fill('assist-ask', '다듬어 줘');
      await click('aside form button[type="submit"]');
      await sees('TEST-REPLY');
      assert.equal(asked.at(-1).model, 'sonnet');
      await wait(`document.querySelector('.ProseMirror .rv-ins')`);
      assert((await js(`document.querySelector('.ProseMirror').innerText`)).includes('TEST-PARAGRAPH'));
      await shot('assist');
      await click('.ProseMirror .rv-yes');
      await wait(`!document.querySelector('.ProseMirror .rv-ins') && document.querySelector('.ProseMirror').innerText.includes('TEST-CHANGED')`);
      await button('커서 자리에 넣기', 'aside');
      await wait(`document.querySelector('.ProseMirror').innerText.includes('TEST-INSERT')`);
      await button('이대로 바꾸기', 'aside');
      await wait(`document.getElementById('title-input').value === 'TEST-NEW-TITLE'`);
      await click('[aria-label="Claude 닫기"]');
      step('Claude의 제안, 넣기, 제목 바꾸기');

      command('home');
      await sees('무엇을 쓸까요');
      command('chat');
      await wait(`document.activeElement?.id === 'assist-ask'`);
      await fill('assist-ask', '새 글을 써 줘');
      await click('aside form button[type="submit"]');
      await button('새 페이지로 만들기', 'aside');
      await wait(`document.getElementById('title-input')?.value === 'TEST-NEW-TITLE' && document.querySelector('.ProseMirror').innerText.trim() === 'TEST-INSERT' && document.querySelector('[data-chat]')?.innerText.includes('새 글을 써 줘')`);
      await js(`document.getElementById('assist-ask').focus()`);
      command('chat');
      await wait(`!document.querySelector('[data-chat]')`);
      await fill('title-input', 'TEST-FROM-CHAT');
      await wait(`document.querySelector('nav').innerText.includes('TEST-FROM-CHAT')`);
      step('어디서든 여는 채팅창에서 새 페이지 만들기');

      await click('#editor-thumbnail');
      await sees('Claude Code로 그려요');
      wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
      wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
      await wait(`!document.querySelector('[role="dialog"]')`);

      command('search');
      await wait(`document.getElementById('quick-open')`);
      await fill('quick-open', 'TEST-CHILD');
      await wait(`document.querySelector('#quick-list [aria-selected="true"]')?.innerText.includes('TEST-CHILD')`);
      await js(`document.getElementById('quick-open').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))`);
      await wait(`document.getElementById('title-input')?.value === 'TEST-CHILD'`);
      step('찾아서 열기');

      // 올라간 글을 고쳐 확인 창 없이 바로 올립니다.
      const target = [...repo.files.keys()].find((n) => /^content\/posts\/article\/.+\.md$/.test(n) && !path.basename(n).startsWith('_'));
      command('write', `?open=${encodeURIComponent(target)}`);
      await wait(`document.getElementById('title-input')?.value && document.getElementById('title-input').value !== 'TEST-CHILD' && document.getElementById('editor-publish')?.innerText.includes('다시')`);
      await shot('article');
      const before = repo.files.get(target);
      await js(`document.querySelector('.ProseMirror').focus()`);
      await wc.insertText('바로 올리는 짧은 고침이에요. ');
      await wait(`document.querySelector('nav').innerText.includes('고치는 중')`);
      const mods = [process.platform === 'darwin' ? 'meta' : 'control', 'shift'];
      wc.sendInputEvent({ type: 'keyDown', keyCode: 'Enter', modifiers: mods });
      wc.sendInputEvent({ type: 'keyUp', keyCode: 'Enter', modifiers: mods });
      await until('커밋', () => repo.commits.length === 1);
      assert.notEqual(repo.files.get(target), before);
      assert.match(repo.commits[0].message, /^Update post /);
      assert.equal(repo.commits[0].author.name, 'vlmbuyd');
      assert(repo.blobs.get(repo.files.get(target)).toString().includes('바로 올리는 짧은 고침이에요.'));
      assert.equal(await js(`!!document.querySelector('[role="dialog"]')`), false);
      await sees('블로그에 올라갔어요', 25_000);
      await shot('published');
      assert(repo.seen.some((r) => r.auth === `Bearer ${TOKEN}`) && !repo.seen.some((r) => r.auth?.includes('desktop-session')));
      step('고친 글을 바로 발행하고 배포까지 확인');

      await click('nav [title="생각들"]');
      let site;
      await until('블로그 화면', () => (site = webContents.getAllWebContents().find((c) => c.getURL().startsWith('https://vlmbuyd.github.io/diary'))));
      await until('블로그 화면 그리기', () => site.executeJavaScript(`document.readyState === 'complete' && localStorage.getItem('site-editor:github-token') === 'desktop-session'`).catch(() => false));
      command('chat');
      await wait(`document.querySelector('[data-chat]') && document.querySelector('section[aria-label="블로그 화면"] > div').style.backgroundImage.startsWith('url("data:image/jpeg')`);
      assert.equal(win.contentView.children.some((v) => v.webContents === site), false);
      await shot('site-chat');
      await click('[aria-label="Claude 닫기"]');
      await until('블로그 화면이 돌아오기', () => win.contentView.children.some((v) => v.webContents === site));
      await site.executeJavaScript(`location.assign('/studio/write/?new&category=journal')`, true);
      await wait(`document.getElementById('title-input')?.value === ''`);
      step('블로그 화면에서 앱의 편집기로');

      command('sidebar');
      await wait(`!document.querySelector('nav[aria-label="작업 공간"]')`);
      command('sidebar');
      await click('nav [title="TEST-NEW-TITLE"]');
      await wait(`document.getElementById('title-input')?.value === 'TEST-NEW-TITLE'`);
      await delay(300);
      wc.reload();
      await delay(800);
      await wait(`document.getElementById('title-input')?.value === 'TEST-NEW-TITLE' && document.querySelector('.ProseMirror').innerText.includes('TEST-CHANGED')`);
      step('다시 켜면 쓰던 페이지에서 시작');
      clearTimeout(timer);
      setTimeout(() => (console.error('창이 닫히지 않았습니다.'), app.exit(1)), 8000);
      win.close();
    } catch (err) {
      console.error(err);
      app.exit(1);
    }
  });
});
require('../main.cjs');
