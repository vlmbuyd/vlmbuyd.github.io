const { app, BrowserWindow, dialog, ipcMain, net, protocol, safeStorage, screen, session, shell } = require('electron');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { page, site, SESSION, isEditor, localFile, githubRoute, siteRoute } = require('./access.cjs');
const { create: createAI } = require('./ai.cjs');
const link = require('./link.cjs');
const look = require('./look.cjs');
const dock = require('./dock.cjs');
const bridge = require('./bridge.cjs');
const connect = require('./connect.cjs');
const mcp = require('./mcp.cjs');
const menu = require('./menu.cjs');
const { createSite } = require('./site.cjs');
const token = require('./token.cjs');
const update = require('./update.cjs');
const vault = require('./vault.cjs');

protocol.registerSchemesAsPrivileged([{ scheme: 'yuwol', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
const ui = path.join(__dirname, 'ui');
const releases = 'https://github.com/vlmbuyd/vlmbuyd.github.io/releases';
let win;
let blog;
let secret = '';
/** 받아 둔 새 앱. 창이 저장을 마치고 닫히면 바꿔 끼웁니다. */
let staged = null;
let updating = false;
const pending = new Map();
/** 다른 AI가 뒤에서 켠 앱이면, 글쓴이가 부를 때까지 창을 띄우지 않습니다. */
let hush = process.argv.includes(bridge.QUIET);
/** 다른 AI 프로그램의 부탁이 들어오는 길 */
let outside;
// package.json 의 productName('블로그')은 사람 눈에 보이지 않는 이름입니다. 초안이 든 폴더와 0.6.0까지 쓰던 토큰 열쇠가
// 이 이름으로 묶여 있어 그대로 둡니다. 보이는 이름은 build.productName(6log)이 정합니다.
app.setAboutPanelOptions({ applicationName: '6log', applicationVersion: app.getVersion(), copyright: '' });
// 이름을 바꾸기 전에 쓴 초안과 설정은 기존 프로필에서 계속 읽습니다.
const previousProfile = path.join(app.getPath('appData'), 'Yuwol Studio');
if (app.isPackaged && fs.existsSync(previousProfile)) {
  app.setPath('userData', previousProfile);
  app.setPath('sessionData', previousProfile);
}
const before = token.file(path.join(app.getPath('userData'), 'github.bin'), safeStorage);
const mac = process.platform === 'darwin' && app.isPackaged;
const store = mac ? token.moving(token.keychain(), before) : before;
const ai = createAI({
  store: id => (mac ? token.keychain('6log AI', id) : token.file(path.join(app.getPath('userData'), `ai-${id}.bin`), safeStorage)),
  config: path.join(app.getPath('userData'), 'ai.json'),
  ways: [(url, init) => fetch(url, init), (url, init) => net.fetch(url, init)],
});
const windowPath = path.join(app.getPath('userData'), 'window.json');
const vaultPath = () => path.join(app.getPath('documents'), '블로그 보관함');
/** 다른 AI 프로그램이 남긴 새 초안이 잠시 머무는 자리. 앱의 폴더 안이라 Mac이 접근을 묻지 않습니다. */
const inbox = path.join(app.getPath('userData'), 'inbox');
const send = (name, ...args) => { if (win && !win.isDestroyed()) win.webContents.send('studio:' + name, ...args); };

/** 저장해 둔 토큰을 읽습니다. 저장한 것이 없으면 거짓이고, 있는데 읽지 못하면 던집니다. 켜질 때와 화면이 함께 물어도 한 번만 읽습니다. */
let reading;
function unlock() {
  reading ??= store.read().then(value => { secret ||= value; }).finally(() => { reading = undefined; });
  return reading.then(() => !!secret);
}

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

function listen(name, fn) {
  ipcMain.on('studio:' + name, (event, ...args) => { if (trusted(event)) fn(...args); });
}

/** 토큰 대신 표시를 보낸 요청에만, 허용한 길에서만 진짜 토큰을 붙입니다. */
function guard(target, contents, allowed) {
  target.webRequest.onBeforeSendHeaders({ urls: ['https://api.github.com/*'] }, (details, done) => {
    const headers = details.requestHeaders;
    const key = Object.keys(headers).find(k => k.toLowerCase() === 'authorization');
    if (key && headers[key] === 'Bearer ' + SESSION) {
      if (!secret || details.webContentsId !== contents()?.id || !allowed(details.url, details.method)) return done({ cancel: true });
      headers[key] = 'Bearer ' + secret;
    }
    done({ requestHeaders: headers });
  });
}

function installBridge() {
  handle('ai-state', id => ai.state(id));
  handle('ai-models', id => ai.models(id));
  handle('ai-key', async (id, value, url) => {
    try { return await ai.key(id, value, url); } catch (error) { return { error: error.friendly ? error.message : '키를 저장하지 못했어요. 다시 눌러 주세요.' }; }
  });
  const mine = make => make(process.execPath, path.join(__dirname, 'mcp.cjs'), { vault: vaultPath(), inbox });
  handle('mcp-setup', () => mine(mcp.setup));
  handle('mcp-state', () => connect.state(mine(mcp.server)));
  handle('mcp-connect', async id => {
    try { await connect.connect(id, mine(mcp.server)); } catch (error) {
      if (!error.friendly) console.error('다른 AI에 등록하지 못했습니다.', error);
      return { error: error.friendly ? error.message : '설정 파일을 고치지 못했어요. 아래의 다른 프로그램에서 내용을 복사해 직접 넣어 주세요.' };
    }
    return {};
  });
  listen('mcp-ready', () => outside?.ready());
  listen('mcp-answer', (id, answer) => outside?.answer(id, answer));
  handle('mcp-received', () => mcp.received(inbox));
  handle('mcp-taken', name => mcp.taken(inbox, String(name)));
  handle('ask', async (id, prompt, who, model, pictures) => {
    if (typeof id !== 'string' || pending.has(id) || pending.size >= 3) return { error: '먼저 부탁한 일이 끝난 뒤 다시 눌러 주세요.', code: 'busy' };
    const ctl = new AbortController();
    pending.set(id, ctl);
    // 답이 오는 대로 보여 줍니다. 조각마다 보내면 화면이 바빠서 모아 보냅니다.
    let last = 0;
    const part = text => {
      if (Date.now() - last < 90) return;
      last = Date.now();
      send('ask-part', id, text);
    };
    try { return { text: await ai.ask(who, prompt, ctl.signal, model, part, pictures ?? []) }; }
    catch (error) { return { error: error.message, code: error.code }; }
    finally { pending.delete(id); }
  });
  handle('look', bytes => look.read(bytes));
  listen('cancel', id => pending.get(id)?.abort());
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
  handle('token', async value => {
    // 키체인을 거절했거나 잠겨 있으면 연결한 적이 없는 것처럼 보이지 않게 던집니다.
    if (value === undefined) return !!secret || unlock();
    if (value === null) {
      await reading?.catch(() => {});
      await store.remove();
      secret = '';
      return false;
    }
    if (typeof value !== 'string' || !/^[\x21-\x7e]{10,1024}$/.test(value)) throw new Error('토큰을 저장할 수 없어요.');
    await reading?.catch(() => {});
    await store.write(value);
    secret = value;
    return true;
  });
  listen('site-open', pathname => blog?.open(pathname));
  listen('site-bounds', rect => blog?.bounds(rect));
  listen('site-go', action => blog?.go(action));
  handle('site-shot', rect => blog?.shot(rect) ?? '');
  handle('site-read', () => blog?.read() ?? null);
  handle('site-diary', patch => blog?.diary(patch) ?? null);
  ipcMain.on('site:session', event => { event.returnValue = secret && event.senderFrame?.origin === site ? SESSION : ''; });
  handle('vault-save', note => vault.save(vaultPath(), note));
  handle('vault-image', (name, bytes) => vault.image(vaultPath(), name, bytes));
  handle('vault-remove', id => vault.remove(vaultPath(), id, file => shell.trashItem(file)));
  handle('vault-open', () => {
    fs.mkdirSync(vaultPath(), { recursive: true });
    return shell.openPath(vaultPath());
  });
  handle('link', (url, withImage) => link.info(String(url), withImage === true));
  handle('version', () => app.getVersion());
  const ways = [fetch, net.fetch, fetch];
  handle('update', () => update.check(app.getVersion(), ways));
  handle('update-install', async () => {
    if (updating || staged) return { error: '이미 업데이트하고 있어요.' };
    updating = true;
    try {
      const release = await update.check(app.getVersion(), ways);
      if (!release) return { latest: true };
      staged = await update.prepare(release, update.bundleOf(process.execPath), ways, percent => send('update-progress', percent));
      // 창을 닫을 때와 같은 길로 저장하고 나갑니다. 저장하지 못했으면 그대로 남습니다.
      if (win) win.close();
      return { version: release.version };
    } catch (error) {
      console.error('업데이트하지 못했습니다.', error);
      return { error: error.message };
    } finally { updating = false; }
  });
  guard(session.defaultSession, () => win?.webContents, githubRoute);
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
  headers.set('Content-Security-Policy', `default-src 'self'; script-src 'self' 'wasm-unsafe-eval' ${scripts.join(' ')}; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; img-src 'self' data: blob: https:; connect-src 'self' https://api.github.com https://vlmbuyd.github.io; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'`);
  return new Response(html, { headers });
}

function external(url) {
  const target = new URL(url);
  if (target.protocol === 'yuwol:' && target.host === 'studio') return external(site + target.pathname + target.search + target.hash);
  if ([site, 'https://github.com', 'https://aistudio.google.com', 'https://dev.meta.ai'].includes(target.origin)) void shell.openExternal(target.href);
}

function createWindow() {
  let last = {};
  try { last = JSON.parse(fs.readFileSync(windowPath, 'utf8')); } catch {}
  const seen = Number.isFinite(last.x) && screen.getAllDisplays().some(({ workArea: a }) => last.x < a.x + a.width - 80 && last.x + last.width > a.x + 80 && last.y >= a.y - 10 && last.y < a.y + a.height - 80);
  win = new BrowserWindow({
    width: 1360, height: 900, ...(seen ? { x: last.x, y: last.y, width: last.width, height: last.height } : {}),
    minWidth: 860, minHeight: 580, show: false, title: '6log', backgroundColor: '#121110',
    titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 16, y: 18 },
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  blog = createSite({ win, send, guard: (target, contents) => guard(target, () => (contents.isDestroyed() ? undefined : contents), siteRoute) });
  menu.context(win.webContents);
  win.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (event, url) => {
    if (!isEditor(url)) { event.preventDefault(); external(url); }
  });
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  win.webContents.on('did-start-navigation', (_event, _url, inPlace, mainFrame) => {
    if (inPlace) return;
    for (const ctl of pending.values()) ctl.abort();
    if (mainFrame) outside?.lost();
  });
  win.webContents.on('render-process-gone', () => outside?.lost());
  let closing = false;
  const stay = () => {
    closing = false;
    if (!staged) return;
    void update.clear(staged.bundle).catch(() => {});
    staged = null;
    send('update-progress', null);
  };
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
        if (!result.response) return stay();
      }
      if (!(await blog.mayClose())) return stay();
      try { fs.writeFileSync(windowPath, JSON.stringify(win.getNormalBounds())); } catch {}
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
    outside?.lost();
    blog?.destroy();
    blog = null;
    win = null;
  });
  win.once('ready-to-show', () => { if (!hush) win?.show(); });
  void win.loadURL(page);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  // 뒤에서 켤 때는 독에도 나타나지 않고, 글쓴이가 쓰던 앱의 초점을 가져오지 않습니다.
  if (hush && process.platform === 'darwin') app.setActivationPolicy('accessory');
  const appear = () => {
    if (hush && process.platform === 'darwin') {
      app.setActivationPolicy('regular');
      app.show();
      app.focus({ steal: true });
    }
    hush = false;
    if (win?.isMinimized()) win.restore();
    win?.show();
  };
  app.on('second-instance', (_event, args) => { if (!args.includes(bridge.QUIET)) appear(); });
  // 독이나 Finder에서 부르면, 뒤에서 켜져 있던 창을 보여 줍니다.
  // 두 AI가 거의 함께 깨우면 켜지는 도중에도 이 알림이 오므로, 막 켜진 동안에는 듣지 않습니다.
  const born = Date.now();
  app.on('activate', () => { if (win && !win.isVisible() && !(hush && Date.now() - born < 4000)) appear(); });
  app.whenReady().then(async () => {
    // 예전 이름(Blog.app)으로 켜졌으면 6log.app 으로 바꾸고 다시 켭니다.
    if (app.isPackaged) {
      const moved = await update.settle(process.execPath, { version: app.getVersion(), trash: file => shell.trashItem(file), repin: dock.repin }).catch(error => console.error('앱 이름을 바꾸지 못했습니다.', error));
      if (moved) {
        update.reopen(moved.now, { from: moved.from });
        return app.exit(0);
      }
    }
    void unlock().catch(() => {});
    protocol.handle('yuwol', serve);
    session.defaultSession.setPermissionRequestHandler((_contents, permission, cb) => cb(permission === 'persistent-storage'));
    installBridge();
    // 블로그 화면에 커서가 있어도 메뉴로 연 창에 바로 쓸 수 있게 초점을 옮깁니다.
    menu.install((...args) => { if (win) { win.webContents.focus(); send('command', ...args); } else createWindow(); }, releases);
    outside = bridge.serve(bridge.socketOf(inbox), ask => send('mcp-call', ask));
    app.on('will-quit', () => outside.close());
    createWindow();
    if (hush && process.platform === 'darwin') app.hide();
    // 지난 업데이트가 남긴 이전 앱을 치웁니다.
    try { void update.clear(update.bundleOf(process.execPath)).catch(() => {}); } catch {}
  });
  app.on('window-all-closed', () => {
    if (staged) {
      const { bundle } = staged;
      try {
        update.swap(staged);
        update.reopen(bundle);
      } catch {
        void update.clear(bundle).catch(() => {});
        dialog.showMessageBoxSync({ message: '새 버전으로 바꾸지 못했어요.', detail: '쓰던 앱은 그대로예요. 시스템 설정의 개인정보 보호 및 보안에서 앱 관리를 열어 6log를 허용한 뒤 다시 눌러 주세요.', buttons: ['확인'] });
        staged = null;
        return createWindow();
      }
    }
    app.quit();
  });
}
