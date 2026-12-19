const { app, BrowserWindow, dialog, ipcMain, net, protocol, safeStorage, session, shell } = require('electron');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { page, site, isEditor, localFile, githubRoute } = require('./access.cjs');
const claude = require('./claude.cjs');

protocol.registerSchemesAsPrivileged([{ scheme: 'yuwol', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
const ui = path.join(__dirname, 'ui');
let win;
let secret = '';
const pending = new Map();
// 이름을 바꾸기 전에 쓴 초안과 설정은 기존 프로필에서 계속 읽습니다.
const previousProfile = path.join(app.getPath('appData'), 'Yuwol Studio');
if (app.isPackaged && fs.existsSync(previousProfile)) {
  app.setPath('userData', previousProfile);
  app.setPath('sessionData', previousProfile);
}
const tokenPath = path.join(app.getPath('userData'), 'github.bin');

function trusted(event) {
  return win && !win.isDestroyed() && event.sender === win.webContents &&
    event.senderFrame === win.webContents.mainFrame && isEditor(event.senderFrame.url);
}
function handle(name, fn) {
  ipcMain.handle('studio:' + name, (event, ...args) => {
    if (!trusted(event)) throw new Error('편집기에서만 사용할 수 있어요.');
    return fn(...args);
  });
}

function installBridge() {
  handle('status', () => claude.status());
  handle('ask', async (id, prompt) => {
    if (typeof id !== 'string' || pending.has(id) || pending.size >= 3) return { error: '진행 중인 작업이 끝난 뒤 다시 눌러 주세요.' };
    const ctl = new AbortController();
    pending.set(id, ctl);
    try { return { text: await claude.ask(prompt, ctl.signal) }; }
    catch (error) { return { error: error.message }; }
    finally { pending.delete(id); }
  });
  ipcMain.on('studio:cancel', (event, id) => { if (trusted(event)) pending.get(id)?.abort(); });
  handle('writing', async () => {
    const dir = path.join(app.getPath('home'), '.local/share/agent-skills/writing');
    const files = {};
    const names = ['SKILL.md', 'voice/profile.md', 'voice/revisions.md', 'references/banned-patterns.md',
      'references/editor.md', 'references/technical-writing.md', 'scripts/rules.mjs',
      ...['essay', 'retrospective', 'tech-blog', 'polish'].map(name => 'references/modes/' + name + '.md')];
    for (const name of names) {
      try { files[name] = await fs.promises.readFile(path.join(dir, name), 'utf8'); } catch {}
    }
    return files['SKILL.md'] ? files : null;
  });
  handle('token', value => {
    if (value === undefined) return !!secret;
    if (value === null) {
      fs.rmSync(tokenPath, { force: true });
      secret = '';
      return false;
    }
    if (typeof value !== 'string' || !/^[\w-]{10,512}$/.test(value) || !safeStorage.isEncryptionAvailable()) throw new Error('토큰을 저장할 수 없어요.');
    fs.writeFileSync(tokenPath + '.tmp', safeStorage.encryptString(value), { mode: 0o600 });
    fs.renameSync(tokenPath + '.tmp', tokenPath);
    secret = value;
    return true;
  });
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://api.github.com/*'] }, (details, done) => {
    const headers = details.requestHeaders;
    const key = Object.keys(headers).find(k => k.toLowerCase() === 'authorization');
    if (key && headers[key] === 'Bearer desktop-session') {
      if (!secret || details.webContentsId !== win?.webContents.id || !githubRoute(details.url, details.method)) return done({ cancel: true });
      headers[key] = 'Bearer ' + secret;
    }
    done({ requestHeaders: headers });
  });
}

async function serve(request) {
  const file = localFile(request.url, ui);
  if (!file) return new Response(null, { status: 404 });
  if (!fs.existsSync(file)) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/images/')) return net.fetch(site + pathname, { credentials: 'omit' });
    return new Response(null, { status: 404 });
  }
  const response = await net.fetch(pathToFileURL(file).href);
  if (!isEditor(request.url)) return response;
  const headers = new Headers(response.headers);
  const html = await response.text();
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .filter(match => match[1])
    .map(match => "'sha256-" + createHash('sha256').update(match[1]).digest('base64') + "'");
  headers.set('Content-Security-Policy', `default-src 'self'; script-src 'self' ${scripts.join(' ')}; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; img-src 'self' data: blob: https:; connect-src 'self' https://api.github.com https://vlmbuyd.github.io; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'`);
  return new Response(html, { headers });
}

function external(url) {
  const target = new URL(url);
  if (target.protocol === 'yuwol:' && target.host === 'studio') return external(site + target.pathname + target.search + target.hash);
  if (target.origin === site || target.origin === 'https://github.com') void shell.openExternal(target.href);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1240, height: 850, minWidth: 800, minHeight: 580, show: false, title: '블로그',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  win.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (event, url) => {
    if (!isEditor(url)) { event.preventDefault(); external(url); }
  });
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  win.webContents.on('did-start-navigation', (_event, _url, inPlace) => {
    if (!inPlace) for (const ctl of pending.values()) ctl.abort();
  });
  let closing = false;
  let saved = false;
  win.on('close', event => {
    if (saved || win.webContents.isCrashed() || !win.webContents.getURL() || !isEditor(win.webContents.getURL())) return;
    event.preventDefault();
    if (closing) return;
    closing = true;
    const finish = async (ok) => {
      clearTimeout(timeout);
      ipcMain.removeListener('studio:saved', reply);
      if (!ok) {
        const result = await dialog.showMessageBox(win, { message: '마지막 수정을 저장하지 못했어요.', buttons: ['계속 쓰기', '저장하지 않고 닫기'], cancelId: 0 });
        if (!result.response) { closing = false; return; }
      }
      saved = true;
      win.close();
    };
    const reply = (event, ok) => { if (trusted(event)) void finish(ok === true); };
    const timeout = setTimeout(() => finish(false), 5000);
    ipcMain.on('studio:saved', reply);
    win.webContents.send('studio:save');
  });
  win.on('closed', () => {
    for (const ctl of pending.values()) ctl.abort();
    win = null;
  });
  win.once('ready-to-show', () => win?.show());
  void win.loadURL(page);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (win?.isMinimized()) win.restore();
    win?.show();
  });
  app.whenReady().then(() => {
    if (fs.existsSync(tokenPath)) {
      try { secret = safeStorage.decryptString(fs.readFileSync(tokenPath)); } catch {}
    }
    protocol.handle('yuwol', serve);
    session.defaultSession.setPermissionRequestHandler((_contents, permission, cb) => cb(permission === 'persistent-storage'));
    installBridge();
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
