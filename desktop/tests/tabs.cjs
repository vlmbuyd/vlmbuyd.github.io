// 탭과 나란히 보기를 진짜 마우스 끌기로 따라가 봅니다. GitHub와 블로그는 가짜입니다(stage.cjs).
// STUDIO_CAPTURE=폴더 를 주면 화면을 그림으로 남깁니다.
const { app, BrowserWindow, Menu, dialog, safeStorage, shell, webContents } = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { repo, profile, TOKEN } = require('./stage.cjs').start();

if (process.platform === 'darwin') {
  app.setActivationPolicy('prohibited');
  BrowserWindow.prototype.show = () => {};
}
dialog.showMessageBoxSync = () => 0;
shell.openExternal = async () => {};
shell.trashItem = async (file) => fs.rmSync(file);
require('../claude.cjs').status = async () => '연결됨';

const timer = setTimeout(() => (console.error('시간이 다 됐습니다.'), app.exit(1)), 110_000);
app.whenReady().then(() => {
  if (process.platform === 'linux') safeStorage.setUsePlainTextEncryption(true);
});
app.once('browser-window-created', (_, win) => {
  const wc = win.webContents;
  wc.on('console-message', (d) => d.level === 'error' && console.log('콘솔:', d.message.slice(0, 300)));
  const js = (expr) => wc.executeJavaScript(expr, true);
  const shot = async (name) => {
    if (!process.env.STUDIO_CAPTURE) return;
    await delay(450);
    fs.writeFileSync(path.join(process.env.STUDIO_CAPTURE, `${name}.png`), (await wc.capturePage()).toPNG());
  };
  const until = async (what, test, ms = 9_000) => {
    for (const end = Date.now() + ms; Date.now() < end; await delay(60)) if (await test()) return;
    await shot('failed-tabs');
    throw new Error(`기다리다 멈췄습니다: ${what}\n지금: ${await tabs()}`);
  };
  const wait = (expr) => until(expr, () => js(`Boolean(${expr})`));
  /** 탭은 / 로, 나란히 놓인 칸은 | 로. 지금 탭에는 *, 커서가 있는 칸에는 ' */
  const tabs = () => js(`(() => {
    const box = [...document.querySelectorAll('[data-box]')].filter(b => !b.hidden).sort((a, b) => a.style.order - b.style.order);
    const head = (b) => (b.querySelector('header span')?.innerText ?? '') + (/(^| )[^ ]*on( |$)|_on_|__on/.test(b.className) ? "'" : '');
    return [...document.querySelectorAll('[data-tab]')].map(t => {
      const now = t.querySelector('[role=tab]').ariaSelected === 'true';
      return now ? '*' + (box.length > 1 ? box.map(head).join('|') : t.querySelector('span').innerText) : t.querySelector('[role=tab]').title;
    }).join(' / ');
  })()`);
  const shows = (what) => until(what, async () => (await tabs()) === what);
  const command = (name, arg) => wc.send('studio:command', name, arg);
  const center = async (find) => {
    await wait(find);
    // 자리를 옮기는 움직임이 끝난 뒤에 누릅니다.
    await wait(`![...document.querySelectorAll('[data-box], [data-tab]')].some(x => x.getAnimations().length)`);
    // 폴더가 펼쳐지는 동안에는 그 안의 글도 함께 밀리므로, 자리가 멈춘 뒤에 잽니다.
    return js(`(async () => {
      let r, was;
      for (let i = 0; i < 40; i++) {
        const el = ${find};
        el.scrollIntoView({ block: 'nearest' });
        r = el.getBoundingClientRect();
        if (was && was.left === r.left && was.top === r.top && was.width === r.width && was.height === r.height) break;
        was = r;
        await new Promise((ok) => setTimeout(ok, 60));
      }
      return [r.left + Math.min(r.width / 2, 60), r.top + r.height / 2];
    })()`);
  };
  const row = (title) => `document.querySelector('nav [title=${JSON.stringify(title)}]')`;
  const tab = (title) => `[...document.querySelectorAll('[data-tab] [role=tab]')].find(t => t.title === ${JSON.stringify(title)})`;
  const head = (title) => `[...document.querySelectorAll('[data-box]:not([hidden]) > header')].find(h => h.innerText.trim() === ${JSON.stringify(title)})`;
  const pane = (at) => `[...document.querySelectorAll('[data-box]:not([hidden])')].sort((a, b) => a.style.order - b.style.order)[${at}]`;
  /** 칸이나 탭 줄 안의 자리. x, y 는 0 부터 1 */
  /** 탭과 칸이 미끄러지는 동안에는 자리가 달라지므로, 움직임이 멈춘 뒤의 자리를 잽니다. */
  const at = (find, x, y = 0.5) => js(`(async () => {
    let r, was;
    for (let i = 0; i < 40; i++) {
      r = ${find}.getBoundingClientRect();
      if (was && was.left === r.left && was.width === r.width && was.top === r.top) break;
      was = r;
      await new Promise((ok) => setTimeout(ok, 60));
    }
    return [r.left + r.width * ${x}, r.top + r.height * ${y}];
  })()`);
  const send = (method, params) => wc.debugger.sendCommand(method, params);
  const mouse = (type, [x, y], extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...extra });
  const press = async (find, modifiers = 0, button = 'left') => {
    const spot = await center(find);
    await mouse('mousePressed', spot, { modifiers, button, buttons: button === 'middle' ? 4 : 1 });
    await mouse('mouseReleased', spot, { modifiers, button });
  };
  const ALT = 1, META = 4;
  let dragged = null;
  const move = (type, [x, y]) => send('Input.dispatchDragEvent', { type, x, y, data: dragged });
  const drag = async (find, to, look) => {
    const from = await center(find);
    dragged = null;
    await mouse('mousePressed', from);
    await mouse('mouseMoved', [from[0] + 6, from[1] + 3]);
    await mouse('mouseMoved', [from[0] + 14, from[1] + 6]);
    await until('끌기 시작', () => dragged);
    await delay(60);
    await move('dragEnter', to);
    await move('dragOver', to);
    await delay(40);
    await move('dragOver', to);
    if (look) await look();
    await move('drop', to);
    await mouse('mouseReleased', to);
    await delay(80);
    assert.equal(await js(`!!document.querySelector('[class*="dropLayer"]')`), false, '놓은 뒤에는 놓을 자리 표시가 사라집니다.');
  };
  const typeIn = async (at_, text) => {
    await wait(`${pane(at_)}?.querySelector('.ProseMirror')?.editor`);
    await js(`(() => { const e = ${pane(at_)}.querySelector('.ProseMirror').editor; e.view.focus(); e.commands.setTextSelection(e.state.doc.content.size - 1); })()`);
    await wc.insertText(text);
  };
  const text = (at_) => js(`${pane(at_)}.querySelector('.ProseMirror')?.innerText ?? ''`);
  const page = async (title, body) => {
    command('new');
    await wait(`${pane(0)}.querySelector('#title-input')?.value === ''`);
    await js(`(() => { const f = ${pane(0)}.querySelector('#title-input'); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(f), 'value').set.call(f, ${JSON.stringify(title)}); f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await typeIn(0, body);
    await wait(row(title));
  };
  const step = (what) => console.log('통과', what);

  wc.once('did-finish-load', async () => {
    try {
      win.setContentSize(1440, 900);
      wc.debugger.attach('1.3');
      wc.debugger.on('message', (_e, method, params) => method === 'Input.dragIntercepted' && (dragged = params.data));
      await send('Input.setInterceptDrags', { enabled: true });
      await wait(`document.querySelector('nav[aria-label="작업 공간"]')`);
      await js(`window.studio.token(${JSON.stringify(TOKEN)})`);
      await shows('*글쓰기');

      /* ── 탭 ── */
      for (const x of ['가', '나', '다', '라']) await page(x, `${x} 본문`);
      // 새 페이지는 보던 탭을 바꾸지 않고 옆에 쌓입니다. 빈 글쓰기 탭만 그 자리에서 바뀝니다.
      await shows('가 / 나 / 다 / *라');
      for (let i = 0; i < 3; i++) {
        command('tab-1');
        await delay(80);
        command('tab-close');
        await delay(80);
      }
      await shows('*라');
      await press(row('가'));
      await shows('라 / *가');
      await press(row('나'), META);
      await shows('라 / 가 / *나');
      // 이미 열어 둔 페이지는 하나 더 열지 않고 그 탭으로 갑니다.
      await press(row('라'));
      await shows('*라 / 가 / 나');
      command('tab-next');
      await shows('라 / *가 / 나');
      command('tab-back');
      command('tab-back');
      await shows('라 / 가 / *나');
      command('tab-2');
      await shows('라 / *가 / 나');
      command('tab-9');
      await shows('라 / 가 / *나');
      command('tab-new');
      await shows('라 / 가 / 나 / *글쓰기');
      await shot('tabs-new');
      command('tab-close');
      await shows('라 / 가 / *나');
      command('tab-close');
      await shows('라 / *가');
      command('tab-reopen');
      await shows('라 / 가 / *나');
      // 글쓰기 화면도 하나만 두고, 거기서 고른 것은 그 탭에서 열립니다.
      await press(row('글쓰기'));
      await shows('라 / 가 / 나 / *글쓰기');
      command('tab-1');
      await press(row('글쓰기'));
      await shows('라 / 가 / 나 / *글쓰기');
      command('tab-close');
      await shows('라 / 가 / *나');
      command('tab-others');
      await shows('*나');
      command('tab-reopen');
      command('tab-reopen');
      await shows('라 / *가 / 나');
      command('tab-3');
      await shows('라 / 가 / *나');
      step('탭 열기, 옮겨 다니기, 닫기, 되살리기');

      // 다른 탭에 다녀와도 되돌리기 기록과 커서가 남습니다.
      await typeIn(0, ' 더 씀');
      assert.equal(await text(0), '나 본문 더 씀');
      command('tab-1');
      await shows('*라 / 가 / 나');
      command('tab-3');
      await shows('라 / 가 / *나');
      await wait(`${pane(0)}.querySelector('.ProseMirror') === document.activeElement`);
      await js(`document.activeElement.editor.commands.undo()`);
      assert.equal(await text(0), '나 본문');
      step('탭을 오가도 남는 되돌리기 기록과 커서');

      await drag(tab('나'), await at(tab('라'), 0.2));
      await shows('*나 / 라 / 가');
      step('탭을 끌어 순서 바꾸기');

      // 보고 있는 탭을 제 화면에 놓으면 바로 앞에 보던 탭과 나란히 섭니다.
      await drag(tab('나'), await at(pane(0), 0.9), async () => {
        await wait(`[...document.querySelectorAll('[class*="dropHint"]')].map(x => x.innerText).join() === '라,오른쪽에 나란히'`);
        await shot('split-self');
      });
      await shows("*라|나' / 가");
      await drag(head('나'), await at(tab('라, 나'), 0.2));
      await shows('*나 / 라 / 가');
      await drag(row('나'), await at(pane(0), 0.4), () => wait(`[...document.querySelectorAll('[class*="dropHint"]')].map(x => x.innerText).join() === '라,왼쪽에 나란히'`));
      await shows("*나'|라 / 가");
      await drag(head('나'), await at(tab('나, 라'), 0.2));
      await shows('*나 / 라 / 가');
      // 끌던 채로 다른 탭 위에 멈추면 그 탭이 펼쳐집니다. 지나가기만 하면 그대로입니다.
      const over = await at(tab('가'), 0.5);
      const side = await at(pane(0), 0.9);
      await drag(tab('나'), side, async () => {
        for (let i = 0; i < 9; i++) await move('dragOver', [over[0] - 45 + i * 10, over[1]]), await delay(90);
        assert.equal(await tabs(), '*나 / 라 / 가');
        for (let i = 0; i < 9; i++) await move('dragOver', over), await delay(90);
        await shows('나 / 라 / *가');
        // 자리를 옮긴 첫 신호는 떠나고 들어왔다는 것뿐이라 한 번 더 보냅니다.
        for (let i = 0; i < 2; i++) await move('dragOver', side), await delay(60);
        await wait(`document.querySelector('[class*="dropHint"]')?.innerText === '오른쪽에 나란히'`);
      });
      await shows("라 / *가|나'");
      await drag(head('나'), await at(tab('라'), 0.2));
      await shows('*나 / 라 / 가');
      await press(tab('가'), ALT);
      await shows("*나|가' / 라");
      await drag(head('가'), await js(`(() => { const r = document.querySelector('#new-tab').getBoundingClientRect(); return [r.right + 30, r.top + 12]; })()`));
      await shows('나 / 라 / *가');
      command('tab-1');
      await shows('*나 / 라 / 가');
      step('보고 있는 탭과 이미 열린 글을 끌어 나란히 보기');

      /* ── 나란히 보기 ── */
      await drag(row('다'), await at(pane(0), 0.9), async () => {
        await wait(`document.querySelector('[class*="dropHint"]')?.innerText === '오른쪽에 나란히'`);
        await shot('split-hint');
      });
      await shows("*나|다' / 라 / 가");
      await drag(row('라'), await at(pane(0), 0.1));
      await shows("*라'|나|다 / 가");
      await wait(`${pane(2)}.querySelector('.ProseMirror')?.innerText.includes('다 본문')`);
      await shot('split-three');
      await drag(tab('가'), await at(pane(2), 0.9));
      await shows("*라|나|다|가'");
      // 넷이 찼으면 놓을 자리를 보여 주지 않습니다.
      await drag(row('홈'), await at(pane(1), 0.95), () => wait(`!document.querySelector('[class*="dropHint"]')`));
      await shows("*라|나|다|가'");
      assert.deepEqual(await js(`[...document.querySelectorAll('[data-box]:not([hidden]) [data-pane]')].filter(v => v.scrollWidth > v.clientWidth).length`), 0, '좁은 칸에서도 옆으로 넘치지 않습니다.');
      await shot('split-four');
      await drag(head('가'), await at(pane(0), 0.2));
      await shows("*가'|라|나|다");
      step('페이지와 탭을 끌어 넷까지 나란히 놓고 자리 바꾸기');

      await drag(head('나'), await js(`(() => { const r = document.querySelector('#new-tab').getBoundingClientRect(); return [r.right + 30, r.top + 12]; })()`));
      await shows('가, 라, 다 / *나');
      await drag(tab('나'), await at(pane(0), 0.95));
      await shows("*가|라|다|나'");
      await drag(head('나'), await js(`(() => { const r = document.querySelector('#new-tab').getBoundingClientRect(); return [r.right + 30, r.top + 12]; })()`));
      await shows('가, 라, 다 / *나');
      command('tab-1');
      await shows("*가|라|다' / 나");
      await press(head('가'));
      await shows("*가'|라|다 / 나");
      command('tab-close');
      await shows("*라'|다 / 나");
      step('칸을 탭으로 빼고, 칸 닫기');

      // 단축키와 채팅은 커서가 있는 칸의 것만 움직입니다.
      await press(`${pane(1)}.querySelector('.ProseMirror')`);
      await shows("*라|다' / 나");
      command('find');
      await wait(`${pane(1)}.querySelector('#find-text')`);
      assert.equal(await js(`document.querySelectorAll('#find-text').length`), 1);
      await js(`document.querySelector('[aria-label="찾기 닫기"]').click()`);
      command('chat');
      await wait(`document.querySelectorAll('[data-chat]').length === 1 && document.querySelector('[data-chat]').innerText.includes('이 글: 다')`);
      const inside = (at_) => js(`(() => { const c = document.querySelector('[data-chat]').getBoundingClientRect(), p = ${pane(at_)}.getBoundingClientRect(); return c.left >= p.left && c.right <= p.right && c.bottom <= innerHeight && c.top >= p.top; })()`);
      await delay(500);
      assert(await inside(1), '채팅은 커서가 있는 칸 안에 놓입니다.');
      await shot('split-chat');
      await press(`${pane(0)}.querySelector('.ProseMirror')`);
      await wait(`document.querySelector('[data-chat]')?.innerText.includes('이 글: 라')`);
      await delay(500);
      assert(await inside(0));
      await js(`document.querySelector('[data-chat] [aria-label*="닫기"]').click()`);
      await wait(`!document.querySelector('[data-chat]')`);
      // 두 글을 번갈아 써도 서로 섞이지 않습니다.
      await typeIn(0, '하나');
      await typeIn(1, '둘');
      assert.deepEqual([(await text(0)).includes('하나'), (await text(0)).includes('둘'), (await text(1)).includes('둘')], [true, false, true]);
      await typeIn(1, ' /');
      await wait(`document.querySelectorAll('[class*="slash"]').length`);
      assert.equal(await js(`[...document.querySelectorAll('[role="listbox"]')].length`), 1, '블록 메뉴는 하나만 뜹니다.');
      await shot('split-slash');
      await js(`document.activeElement.editor.commands.undo()`);
      step('칸마다 따로 쓰고, 단축키와 채팅은 커서가 있는 칸에서');

      // 폭 바꾸기
      const width = (at_) => js(`${pane(at_)}.getBoundingClientRect().width`);
      const before = await width(0);
      const [bx, by] = await center(`document.querySelector('[role="separator"]')`);
      await mouse('mousePressed', [bx, by]);
      await mouse('mouseMoved', [bx - 80, by]);
      await mouse('mouseMoved', [bx - 160, by]);
      await mouse('mouseReleased', [bx - 160, by]);
      await until('경계 끌기', async () => Math.abs((await width(0)) - (before - 160)) < 4);
      await js(`document.querySelector('[role="separator"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))`);
      await until('똑같이 나누기', async () => Math.abs((await width(0)) - (await width(1))) < 3);
      step('칸의 폭 바꾸기');

      // 긴 글은 칸마다 따로 스크롤합니다.
      await js(`${pane(0)}.querySelector('.ProseMirror').editor.commands.insertContentAt(0, '<p>긴 글</p>'.repeat(60))`);
      await js(`${pane(0)}.querySelector('[data-pane]').scrollTop = 500`);
      assert.deepEqual([await js(`${pane(0)}.querySelector('[data-pane]').scrollTop`), await js(`${pane(1)}.querySelector('[data-pane]').scrollTop`), await js('scrollY')], [500, 0, 0]);
      await delay(100);
      command('tab-2');
      await shows('라, 다 / *나');
      command('tab-1');
      await shows("*라|다' / 나");
      assert.equal(await js(`${pane(0)}.querySelector('[data-pane]').scrollTop`), 500, '다른 탭에 다녀와도 보던 자리입니다.');
      step('칸마다 따로 스크롤');

      /* ── 블로그 글과 화면 ── */
      await press(row('홈'), ALT);
      await shows("*라|다|홈' / 나");
      let site;
      await until('블로그 화면', () => (site = webContents.getAllWebContents().find((c) => c.getURL().startsWith('https://vlmbuyd.github.io/'))));
      const laid = () => win.contentView.children.find((v) => v.webContents === site);
      await until('블로그 화면이 칸 안에', async () => {
        const b = laid()?.getBounds();
        const p = await js(`(() => { const r = ${pane(2)}.getBoundingClientRect(); return [r.left, r.width]; })()`);
        return b && Math.abs(b.x - p[0]) < 3 && Math.abs(b.width - p[1]) < 3;
      });
      command('tab-2');
      await until('다른 탭에서는 블로그 화면을 떼기', () => !laid());
      command('tab-1');
      await until('돌아오면 다시 얹기', () => laid());
      await drag(head('홈'), await at(pane(0), 0.1), () => until('끄는 동안은 사진으로', () => !laid()));
      await shows("*홈'|라|다 / 나");
      await until('옮긴 자리에 얹기', async () => Math.abs((laid()?.getBounds().x ?? -99) - (await js(`${pane(0)}.getBoundingClientRect().left`))) < 3);
      await shot('split-site');
      step('블로그 화면을 글 옆에');

      await js(`[...document.querySelectorAll('nav [class*="rowName"]')].find(b => b.innerText.trim() === '개발').click()`);
      const post = await js(`(async () => { for (let i = 0; i < 60; i++) { const b = document.querySelector('nav li li [draggable] button[title]'); if (b) return b.title; await new Promise(r => setTimeout(r, 50)); } })()`);
      await drag(row(post), await js(`(() => { const r = document.querySelector('#new-tab').getBoundingClientRect(); return [r.right + 30, r.top + 12]; })()`));
      await shows(`홈, 라, 다 / 나 / *${post}`);
      await wait(`${pane(0)}.querySelector('#title-input')?.value === ${JSON.stringify(post)}`);
      await press(row('나'));
      await press(row(post));
      await shows(`홈, 라, 다 / 나 / *${post}`);
      await shot('tab-post');
      step('블로그 글을 탭 줄로 끌어 열기');

      // 단축키가 메뉴에 제대로 걸려 있는지
      const keys = Menu.getApplicationMenu().items.flatMap((m) => m.submenu.items).filter((m) => m.accelerator && m.registerAccelerator !== false).map((m) => m.accelerator);
      assert.equal(new Set(keys).size, keys.length, '겹치는 단축키가 없습니다.');
      for (const k of ['T', 'W', 'Shift+T', 'Shift+W', '1', '9']) assert(keys.includes(`CommandOrControl+${k}`), k);

      command('settings');
      await wait(`document.querySelector('[aria-modal="true"]')`);
      command('tab-close');
      await delay(150);
      await js(`document.querySelector('[aria-label="설정 닫기"]').click()`);
      await wait(`!document.querySelector('[aria-modal="true"]')`);
      await shows(`홈, 라, 다 / 나 / *${post}`);
      await press(`document.querySelector('nav [class*="search"], nav [title="찾아서 열기"]')`);
      await wait(`document.getElementById('quick-open')`);
      await js(`(() => { const f = document.getElementById('quick-open'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(f, '가 본문'); f.dispatchEvent(new Event('input', { bubbles: true })); })()`);
      await wait(`document.querySelector('#quick-list li')?.innerText.startsWith('가')`);
      await js(`document.getElementById('quick-open').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', metaKey: true, bubbles: true, cancelable: true }))`);
      await shows(`홈, 라, 다 / 나 / ${post} / *가`);
      step('찾아서 새 탭으로 열기, 설정 창 뒤의 탭 지키기');

      // 지운 페이지는 열려 있던 칸에서도 사라집니다.
      await js(`window.confirm = () => true; 0`);
      await js(`document.querySelector('nav [aria-label="나 더 보기"]').click()`);
      await js(`[...document.querySelectorAll('nav [role="menuitem"]')].find(b => b.innerText === '지우기').click()`);
      await shows(`홈, 라, 다 / ${post} / *가`);
      await delay(500);
      assert.equal(await js(`!!${row('나')}`), false);
      step('지운 페이지의 탭 닫기');

      // 보고 있지 않은 탭의 글도 닫기 전에 저장하고, 다시 켜면 탭과 칸이 그대로입니다.
      await typeIn(0, '마지막');
      command('tab-1');
      await shows(`*홈'|라|다 / ${post} / 가`);
      await press(`${pane(2)}.querySelector('.ProseMirror')`);
      await shows(`*홈|라|다' / ${post} / 가`);
      await typeIn(2, '끝');
      const quit = new Promise((done) => win.webContents.ipc.once('studio:saved', (_e, ok) => done(ok)));
      wc.send('studio:save');
      assert.equal(await Promise.race([quit, delay(5000, 'late')]), true);
      wc.reload();
      await delay(600);
      await shows(`*홈|라|다' / ${post} / 가`);
      await wait(`${pane(2)}.querySelector('.ProseMirror')?.innerText.includes('끝')`);
      command('tab-9');
      await wait(`${pane(0)}.querySelector('.ProseMirror')?.innerText.includes('마지막')`);
      step('다시 켜도 그대로인 탭과 칸, 모두 저장');

      assert.equal(repo.commits.length, 0, '아무 글도 발행하지 않았습니다.');
      // 빈 글쓰기 탭 하나만 남으면 창을 닫습니다.
      await until('탭을 모두 닫기', async () => {
        if ((await tabs()) === '*글쓰기') return true;
        command('tab-close');
        await delay(120);
      });
      const closed = new Promise((done) => win.once('closed', done));
      clearTimeout(timer);
      wc.debugger.detach();
      command('tab-close');
      assert.notEqual(await Promise.race([closed, delay(8000, 'open')]), 'open');
      console.log('통과 마지막 탭까지 닫으면 창 닫기');
      app.exit(0);
    } catch (err) {
      console.error(err);
      app.exit(1);
    }
  });
});
require('../main.cjs');
