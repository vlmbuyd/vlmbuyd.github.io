// 실제 블로그를 앱 안에 띄워, 화면을 보면서 문구, 일기, 컨셉 맵을 고칩니다.
// 이 화면에는 토큰을 주지 않습니다. 주인이라는 표시만 넣고, 허용한 GitHub 요청에서 메인 프로세스가 토큰을 붙입니다.
const { WebContentsView, dialog, session, shell } = require('electron');
const path = require('node:path');
const { site, siteTarget } = require('./access.cjs');
const menu = require('./menu.cjs');

const PARTITION = 'persist:site';

function createSite({ win, send, guard }) {
  const ses = session.fromPartition(PARTITION);
  ses.setPermissionRequestHandler((_contents, permission, cb) => cb(permission === 'clipboard-sanitized-write'));
  let view = null;

  function state(extra = {}) {
    if (!view) return;
    const wc = view.webContents;
    send('site-state', { url: wc.getURL(), title: wc.getTitle(), loading: wc.isLoading(), back: wc.navigationHistory.canGoBack(), forward: wc.navigationHistory.canGoForward(), ...extra });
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
      webPreferences: { partition: PARTITION, preload: path.join(__dirname, 'site-preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false },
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
    for (const name of ['did-start-loading', 'did-stop-loading', 'did-navigate', 'page-title-updated']) wc.on(name, () => state());
    wc.on('did-fail-load', (_event, code, _why, _url, main) => { if (main && code !== -3) state({ failed: true }); });
    return view;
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
      if (!rect) return void win.contentView.removeChildView(it);
      const zoom = win.webContents.getZoomFactor();
      const n = ['x', 'y', 'width', 'height'].map(key => Math.round(Number(rect[key]) * zoom));
      if (!n.every(Number.isFinite)) return;
      win.contentView.addChildView(it);
      it.setBounds({ x: n[0], y: n[1], width: Math.max(0, n[2]), height: Math.max(0, n[3]) });
    },
    go(action) {
      if (!view) return;
      const { navigationHistory } = view.webContents;
      if (action === 'back') navigationHistory.goBack();
      else if (action === 'forward') navigationHistory.goForward();
      else if (action === 'reload') view.webContents.reload();
      else if (action === 'browser') void shell.openExternal(siteTarget(view.webContents.getURL()).kind === 'site' ? view.webContents.getURL() : site);
    },
    /** 앱의 창이 위에 뜰 동안 대신 보여 줄 사진 */
    async shot() {
      if (!view || view.webContents.isDestroyed()) return '';
      const image = await view.webContents.capturePage().catch(() => null);
      return image && !image.isEmpty() ? `data:image/jpeg;base64,${image.toJPEG(90).toString('base64')}` : '';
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
