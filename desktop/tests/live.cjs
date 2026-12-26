// 진짜 GitHub에 앱이 토큰을 제대로 보내는지 봅니다. 토큰은 이 작업에만 쓰는 임시 토큰이고 읽기만 합니다.
const { app, safeStorage, webContents } = require('electron');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const real = process.env.LIVE_TOKEN; delete process.env.LIVE_TOKEN;
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'live-')));
app.whenReady().then(() => process.platform === 'linux' && safeStorage.setUsePlainTextEncryption(true));
app.once('browser-window-created', (_, win) => win.webContents.once('did-finish-load', async () => {
  try {
    const js = (x) => win.webContents.executeJavaScript(x, true);
    await delay(2500);
    const get = (p, t) => js(`fetch('https://api.github.com${p}', { cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + ${JSON.stringify(t)}, 'X-GitHub-Api-Version': '2022-11-28' } }).then(async r => r.status + ' limit ' + r.headers.get('x-ratelimit-limit') + ' ' + (r.ok ? '' : (await r.json()).message), String)`);
    const ref = '/repos/vlmbuyd/vlmbuyd.github.io/git/ref/heads/main';
    console.log('origin', await js('location.origin'));
    console.log('없는 토큰 /user', await get('/user', 'ghp_' + 'A'.repeat(36)));
    console.log('없는 토큰 저장소', await get(ref, 'github_pat_' + 'A'.repeat(82)));
    console.log('살아 있는 토큰을 그대로', await get(ref, real));
    console.log('저장', await js(`window.studio.token(${JSON.stringify(real)}).then(String, String)`));
    console.log('저장한 뒤 표시만 보냄', await get(ref, 'desktop-session'));
    console.log('사라지는 토큰인지 /user', await get('/user', 'desktop-session'));
    for (const [name, text] of [['없는 토큰', 'ghp_' + 'A'.repeat(36)], ['이름', 'blog-writer'], ['잘린 토큰', 'github_pat_AAAA']]) {
      await js(`window.studio.token(null)`);
      win.webContents.send('studio:command', 'settings'); await delay(1200);
      await js(`(() => { const f = document.getElementById('setup-github'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(f, ${JSON.stringify(text)}); f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
      await delay(100); await js(`document.querySelector('#setup-github ~ button').click()`); await delay(2500);
      console.log('화면:', name, '=>', await js(`[...document.querySelectorAll('[role="dialog"] p')].map(p => p.innerText).filter(t => /토큰.*(답|잘린|복사)/.test(t)).join(' / ')`));
    }
    app.exit(0);
  } catch (e) { console.error(e); app.exit(1); }
}));
setTimeout(() => app.exit(1), 60000);
require('../main.cjs');
