// 실제 블로그를 앱 안에 띄워, 화면을 보면서 문구, 일기, 컨셉 맵을 고칩니다.
// 이 화면에는 토큰을 주지 않습니다. 주인이라는 표시만 넣고, 허용한 GitHub 요청에서 메인 프로세스가 토큰을 붙입니다.
const { WebContentsView, dialog, session, shell } = require('electron');
const path = require('node:path');
const { site, siteTarget } = require('./access.cjs');
const menu = require('./menu.cjs');

const PARTITION = 'persist:site';

// 블로그 화면의 스크립트와 섞이지 않는 자리에서 읽고 씁니다.
const WORLD = 991;
const FIELDS = `const box = document.querySelector('dialog[open]');
  const field = (name) => box?.querySelector('[aria-label="' + name + '"]');
  const title = field('일기 제목'), body = field('일기 내용'), date = field('일기 날짜');`;
/** 보고 있는 화면의 글과, 쓰고 있는 일기. 입력 칸의 값은 일기만 읽습니다. */
const READ = `(() => { ${FIELDS}
  const text = (el) => (el?.innerText ?? '').replace(/\\n{3,}/g, '\\n\\n').trim();
  return {
    path: decodeURI(location.pathname), title: document.title,
    text: text(document.querySelector('main')).slice(0, 6000),
    picked: String(getSelection()).trim().slice(0, 4000),
    diary: body ? { title: title?.value ?? '', body: body.value, date: date?.value ?? '' } : null,
  };
})()`;
/** 다듬은 일기를 입력 칸에 넣고 전에 있던 글을 돌려줍니다. 올리기는 사람이 직접 누릅니다. */
const WRITE = patch => `(async () => { ${FIELDS}
  if (!body || body.disabled || body.readOnly) return null;
  const patch = ${JSON.stringify(patch)}, before = { title: title?.value ?? '', body: body.value };
  if (patch.expect !== undefined && patch.expect !== body.value) return { changed: true };
  const put = (el, value) => {
    if (!el || typeof value !== 'string' || el.value === value) return;
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  put(body, patch.body);
  // 본문이 화면의 상태에 들어간 뒤에 제목을 넣어야 서로 덮어쓰지 않습니다.
  await new Promise(done => setTimeout(done));
  put(title, patch.title);
  return before;
})()`;

function createSite({ win, send, guard }) {
  const ses = session.fromPartition(PARTITION);
  ses.setPermissionRequestHandler((_contents, permission, cb) => cb(permission === 'clipboard-sanitized-write'));
  let view = null;

  function state(extra = {}) {
    if (!view) return;
    const wc = view.webContents;
    send('site-state', { url: wc.getURL(), title: wc.getTitle(), loading: wc.isLoading(), back: wc.navigationHistory.canGoBack(), forward: wc.navigationHistory.canGoForward(), ...extra });
  }

  /** 화면이 잰 자리를 창의 자리로 바꿉니다. */
  function place(rect) {
    const zoom = win.webContents.getZoomFactor();
    const [x, y, width, height] = ['x', 'y', 'width', 'height'].map(key => Math.round(Number(rect?.[key]) * zoom));
    return [x, y, width, height].every(Number.isFinite) ? { x, y, width: Math.max(0, width), height: Math.max(0, height) } : null;
  }

  function route(url) {
    const target = siteTarget(url);
    if (target.kind === 'site') return target.url;
    if (target.kind === 'write') send('command', 'write', target.search);
    if (target.kind === 'external') void shell.openExternal(target.url);
  }

  function ensure() {
    if (view) return view;
    view = new WebContentsView({
      webPreferences: { partition: PARTITION, preload: path.join(__dirname, 'site-preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, focusOnNavigation: false },
    });
    view.setBackgroundColor('#121110');
    const wc = view.webContents;
    guard(ses, wc);
    menu.context(wc);
    wc.setWindowOpenHandler(({ url }) => {
      const next = route(url);
      if (next) void wc.loadURL(next).catch(() => {});
      return { action: 'deny' };
    });
    for (const name of ['will-navigate', 'will-redirect']) wc.on(name, (event) => {
      if (siteTarget(event.url).kind === 'site') return;
      event.preventDefault();
      if (event.isMainFrame !== false) route(event.url);
    });
    wc.on('did-navigate-in-page', (_event, url, main) => {
      // 블로그의 '이 글 고치기' 는 페이지를 새로 읽지 않고 편집기 주소로 옮깁니다. 앱의 편집기로 넘기고 보던 자리로 돌아갑니다.
      if (main && siteTarget(url).kind === 'write') {
        route(url);
        wc.navigationHistory.goBack();
        return;
      }
      state();
    });
    wc.on('will-prevent-unload', (event) => {
      if (leave()) event.preventDefault();
    });
    wc.on('focus', () => send('command', 'site-focus'));
    for (const name of ['did-start-loading', 'did-stop-loading', 'did-navigate', 'page-title-updated']) wc.on(name, () => state());
    wc.on('did-fail-load', (_event, code, _why, _url, main) => { if (main && code !== -3) state({ failed: true }); });
    return view;
  }

  function onSite() {
    return !!view && !view.webContents.isDestroyed() && siteTarget(view.webContents.getURL()).kind === 'site';
  }

  function leave() {
    return dialog.showMessageBoxSync(win, { message: '블로그 화면에서 고치던 내용이 있어요.', detail: '지금 나가면 저장하지 않은 내용은 사라져요.', buttons: ['계속 고치기', '나가기'], cancelId: 0, defaultId: 0 }) === 1;
  }

  return {
    open(pathname) {
      const target = siteTarget(typeof pathname === 'string' ? pathname : '/');
      if (target.kind === 'site') void ensure().webContents.loadURL(target.url).catch(() => {});
    },
    bounds(rect) {
      if (!view && !rect) return;
      const it = ensure();
      if (!rect) {
        // 블로그 화면에서 ⌘1 처럼 다른 탭으로 가면, 눌러 주지 않아도 앱에서 이어 쓸 수 있게 합니다.
        const typing = it.webContents.isFocused();
        win.contentView.removeChildView(it);
        if (typing) win.webContents.focus();
        return;
      }
      const at = place(rect);
      if (!at) return;
      win.contentView.addChildView(it);
      it.setBounds(at);
    },
    go(action) {
      if (!view) return;
      const { navigationHistory } = view.webContents;
      // 옆 칸에서 글을 쓰는 동안 블로그 화면이 새로 열려도 커서를 뺏지 않고, 그 칸을 보고 있을 때만 커서를 줍니다.
      if (action === 'focus') view.webContents.focus();
      else if (action === 'back') navigationHistory.goBack();
      else if (action === 'forward') navigationHistory.goForward();
      else if (action === 'reload') view.webContents.reload();
      else if (action === 'browser') void shell.openExternal(siteTarget(view.webContents.getURL()).kind === 'site' ? view.webContents.getURL() : site);
    },
    /** 앱의 창이 위에 뜰 동안 대신 보여 줄 사진 */
    /** 보고 있는 화면을 찍습니다. 채팅에 덮여 떼어 둔 동안에는 그림이 멈춰 있어서, 창 왼쪽 밖에 잠깐 붙여 새로 그리게 합니다. */
    async shot(rect) {
      if (!view || view.webContents.isDestroyed()) return '';
      const it = view, away = !win.contentView.children.includes(it);
      if (away) {
        const at = place(rect);
        if (!at?.width || !at.height) return '';
        win.contentView.addChildView(it);
        it.setBounds({ ...at, x: 1 - at.width });
        await new Promise(done => setTimeout(done, 220));
      }
      const image = await Promise.race([it.webContents.capturePage(), new Promise(done => setTimeout(done, 1500))]).catch(() => null);
      // 찍는 사이에 채팅을 닫아 제자리로 돌아왔으면 그대로 둡니다.
      if (away && !win.isDestroyed() && it.getBounds().x < 0) win.contentView.removeChildView(it);
      return image && !image.isEmpty() ? `data:image/jpeg;base64,${image.toJPEG(90).toString('base64')}` : '';
    },
    /** 채팅이 참고할, 지금 보고 있는 화면 */
    async read() {
      if (!onSite()) return null;
      return view.webContents.executeJavaScriptInIsolatedWorld(WORLD, [{ code: READ }]).catch(() => null);
    },
    async diary(patch) {
      const { title, body, expect } = patch ?? {};
      if (!onSite() || [title, body, expect].some(v => v !== undefined && (typeof v !== 'string' || v.length > 200000))) return null;
      return view.webContents.executeJavaScriptInIsolatedWorld(WORLD, [{ code: WRITE({ title, body, expect }) }]).catch(() => null);
    },
    /** 창을 닫기 전에 저장하지 않은 내용이 있는지 블로그 화면에 묻습니다. */
    async mayClose() {
      if (!view || view.webContents.isCrashed() || !view.webContents.getURL()) return true;
      const dirty = await view.webContents.executeJavaScript('(() => { const e = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; })()').catch(() => false);
      return !dirty || leave();
    },
    destroy() {
      if (view && !view.webContents.isDestroyed()) view.webContents.close();
      view = null;
    },
  };
}

module.exports = { createSite, PARTITION };
