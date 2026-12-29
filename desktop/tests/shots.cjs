// README 의 앱 그림(docs/app*.webp)을 다시 찍습니다. npm --prefix desktop run prepare:ui 뒤에 npm --prefix desktop run shots
// GitHub와 블로그, Claude는 가짜입니다(stage.cjs). 녹화에 쓰는 글도 여기 적은 예시입니다.
const { app, BrowserWindow, dialog, safeStorage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const sharp = require('sharp');
const { version } = require('../package.json');

app.commandLine.appendSwitch('force-device-scale-factor', '2');
const { TOKEN } = require('./stage.cjs').start();
app.getVersion = () => version;
dialog.showMessageBoxSync = () => 0;
if (process.platform === 'darwin') {
  app.setActivationPolicy('prohibited');
  BrowserWindow.prototype.show = () => {};
}

const claude = require('../claude.cjs');
claude.status = async () => '연결됨';
claude.ask = async () => {
  await delay(1300);
  return JSON.stringify({
    reply: '첫 문장에서 언제 이야기인지 먼저 알려 주면 바로 따라올 수 있어요. 한 곳만 고쳐 봤어요.',
    edits: [{ original: '처음에는 글을 쓸 자리가 너무 많았다.', replacement: '블로그를 만들기 전에는 글을 쓸 자리가 너무 많았다.', reason: '언제 이야기인지 먼저 밝혔어요.' }],
  });
};

const docs = path.join(__dirname, '../../docs');
/** 넓은 화면으로 보여 줄 글 */
const POST = 'content/posts/article/한-곳에서만-쓰는-훅은-어디에-둘까.md';
if (!fs.existsSync(path.join(docs, '..', POST))) throw new Error(`찍을 글이 없습니다. shots.cjs 의 POST 를 고쳐 주세요: ${POST}`);
const timer = setTimeout(() => (console.error('시간이 다 됐습니다.'), app.exit(1)), 110_000);
app.whenReady().then(() => {
  if (process.platform === 'linux') safeStorage.setUsePlainTextEncryption(true);
});

app.once('browser-window-created', (_, win) => {
  win.setContentSize(1360, 873);
  const wc = win.webContents;
  // 여는 글마다 탭이 쌓이고 가려진 탭의 편집기도 문서에 남아 있어서, 지금 보이는 탭에서만 찾습니다.
  const FRONT = `globalThis.front ??= {
    querySelectorAll: (s) => [...document.querySelectorAll(s)].filter((el) => !el.closest('[data-box][hidden]')),
    querySelector: (s) => front.querySelectorAll(s)[0] ?? null,
    getElementById: (id) => front.querySelector('#' + CSS.escape(id)),
  };`;
  const js = (expr) => wc.executeJavaScript(FRONT + expr.replace(/\bdocument\.(querySelectorAll|querySelector|getElementById)\(/g, 'front.$1('), true);
  const wait = async (expr) => {
    for (const end = Date.now() + 12_000; Date.now() < end; await delay(80)) if (await js(`Boolean(${expr})`)) return;
    throw new Error(`기다리다 멈췄습니다: ${expr}`);
  };
  const click = async (selector) => {
    await wait(`document.querySelector(${JSON.stringify(selector)})`);
    await js(`document.querySelector(${JSON.stringify(selector)}).click()`);
  };
  const type = async (selector, text, ms) => {
    await js(`document.querySelector(${JSON.stringify(selector)}).focus()`);
    for (const c of text) {
      await wc.insertText(c);
      await delay(ms);
    }
  };
  const command = (name, arg) => wc.send('studio:command', name, arg);
  const still = async (name) => {
    await delay(900);
    await sharp((await wc.capturePage()).toPNG()).resize({ width: 1600 }).webp({ quality: 84, effort: 6 }).toFile(path.join(docs, name));
  };

  async function tour() {
    const frames = [];
    let on = true;
    const recording = (async () => {
      while (on) {
        const at = Date.now();
        frames.push({ at, png: (await wc.capturePage()).resize({ width: 1200, quality: 'best' }).toPNG() });
        await delay(Math.max(0, 70 - (Date.now() - at)));
      }
    })();
    await delay(1000);
    await js(`[...document.querySelectorAll('li button b')].find((b) => b.innerText === '회고').parentElement.click()`);
    await wait(`document.getElementById('title-input')`);
    await delay(600);
    await type('#title-input', '글 쓰는 자리를 옮기며', 75);
    await delay(300);
    await type('#desc-input', '흩어진 메모를 한곳에 모은 이야기', 45);
    await delay(300);
    await type('.ProseMirror', '처음에는 글을 쓸 자리가 너무 많았다. 메모와 초안이 따로 있어서, 다시 찾는 데 시간이 더 걸렸다.', 42);
    await delay(600);
    await click('#open-chat');
    await wait(`document.getElementById('assist-ask')`);
    await delay(400);
    await type('#assist-ask', '첫 문장을 더 분명하게 다듬어 줘', 45);
    await click('aside form button[type="submit"]');
    await wait(`document.querySelector('.rv-ins')`);
    await delay(2200);
    await click('.ProseMirror .rv-yes');
    await delay(1500);
    await click('[aria-label="채팅창 닫기"]');
    await delay(400);
    command('search');
    await wait(`document.getElementById('quick-open')`);
    await delay(400);
    await type('#quick-open', '훅은 어디', 90);
    await delay(600);
    await js(`document.getElementById('quick-open').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))`);
    await wait(`document.getElementById('editor-publish')?.innerText.includes('다시')`);
    await delay(1500);
    on = false;
    await recording;
    const gap = frames.map((f, i) => (frames[i + 1]?.at ?? f.at + 1500) - f.at);
    await sharp(frames.map((f) => f.png), { join: { animated: true } }).webp({ quality: 72, effort: 4, loop: 0, delay: gap }).toFile(path.join(docs, 'app.webp'));
    console.log(`앱 화면 ${frames.length}장을 이어 붙였습니다.`);
  }

  wc.once('did-finish-load', async () => {
    try {
      await wait(`document.querySelector('nav[aria-label="작업 공간"]')`);
      await js(`window.studio.token(${JSON.stringify(TOKEN)})`);
      wc.reload();
      await delay(1200);
      await wait(`document.body?.innerText.includes('GitHub, Claude 연결됨')`);
      await still('app-home.webp');
      await tour();
      command('write', `?open=${encodeURIComponent(POST)}`);
      await wait(`document.querySelector('.ProseMirror')`);
      // 단축키 창과 커서가 남지 않은 화면으로, 밝은 색에서 찍습니다.
      await click('nav footer button:last-of-type');
      await still('app-write.webp');
      // 올라간 글을 보면서 새 글을 쓰는 모습
      await js(`document.querySelector('nav [title="글 쓰는 자리를 옮기며"]').dispatchEvent(new MouseEvent('click', { bubbles: true, altKey: true }))`);
      await wait(`document.querySelectorAll('[data-box]:not([hidden]) .ProseMirror').length === 2`);
      await js(`document.activeElement?.blur()`);
      await still('app-split.webp');
      clearTimeout(timer);
      app.exit(0);
    } catch (error) {
      console.error(error);
      app.exit(1);
    }
  });
});

require('../main.cjs');
