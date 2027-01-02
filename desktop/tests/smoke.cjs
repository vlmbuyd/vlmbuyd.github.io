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
let hold = null;
// 그림 속 글자 읽기도 가짜로 답합니다. 가린 뒤에 다시 읽으면 아무 글자도 남지 않은 것으로 합니다.
let looks = 0;
require('../look.cjs').read = async () => (looks++ ? [] : [{ box: [0.1, 0.11, 0.64, 0.15], words: [{ text: 'TEST-COMPANY에서', box: [229 / 900, 57 / 520, 392 / 900, 76 / 520] }] }]);
claude.ask = async (prompt, _signal, model, onText, _command, pictures = []) => {
  asked.push({ prompt, model, pictures });
  if (prompt.includes('<ask>\nHIDE-PICTURE')) return JSON.stringify({ reply: 'TEST-HIDDEN', images: [{ image: 'g1', do: [{ op: 'hide', text: 'TEST-COMPANY', what: '회사 이름' }, { op: 'hide', box: [31, 58, 84, 150], what: '프로필 사진' }] }] });
  if (prompt.includes('<ask>\nTURN-BLOCK')) return JSON.stringify({ reply: 'TEST-TURNED', blocks: [{ do: 'replace', block: Number(/<picked blocks="(\d+)/.exec(prompt)[1]), markdown: '| TEST-HEAD |\n| --- |\n| TEST-CELL |' }] });
  if (prompt.includes('<ask>\nHOLD-ANSWER')) {
    onText?.('{"reply":"TEST-PARTIAL');
    await new Promise((done) => { hold = done; });
    return JSON.stringify({ reply: 'TEST-LATE-REPLY', edits: [{ original: 'TEST-CHANGED', replacement: 'TEST-LATER', reason: '예시' }] });
  }
  if (prompt.includes('<ask>\nHIT-LIMIT')) throw Object.assign(new Error('이번에 쓸 수 있는 만큼 다 썼어요.'), { code: 'limit' });
  if (prompt.includes('<diary date=')) return JSON.stringify({ reply: 'TEST-DIARY-REPLY', insert: 'TEST-DIARY-BODY 다듬음', title: 'TEST-DIARY-TITLE' });
  if (prompt.includes('<ask>')) return JSON.stringify({ reply: 'TEST-REPLY', edits: [{ original: 'TEST-PARAGRAPH', replacement: 'TEST-CHANGED', reason: '예시' }], insert: 'TEST-INSERT', title: 'TEST-NEW-TITLE' });
  return JSON.stringify({ edits: [], note: 'TEST-REVISE' });
};

// 붙여 넣은 링크의 제목은 가짜로 답합니다. 실제 사이트에는 묻지 않습니다.
require('../link.cjs').info = async (url) => ({ url, title: 'TEST-LINK-TITLE', description: 'TEST-LINK-DESC', site: 'example.com', image: null });

const timer = setTimeout(() => (console.error('시간이 다 됐습니다.'), app.exit(1)), 230_000);
app.whenReady().then(() => {
  if (process.platform === 'linux') safeStorage.setUsePlainTextEncryption(true);
});
app.once('browser-window-created', (_, win) => {
  const wc = win.webContents;
  wc.on('console-message', (d) => d.level === 'error' && console.log('콘솔:', d.message.slice(0, 300)));
  // 여는 글마다 탭이 쌓이고 가려진 탭의 편집기도 문서에 남아 있어서, 지금 보이는 탭에서만 찾습니다.
  const FRONT = `globalThis.front ??= {
    querySelectorAll: (s) => [...document.querySelectorAll(s)].filter((el) => !el.closest('[data-box][hidden]')),
    querySelector: (s) => front.querySelectorAll(s)[0] ?? null,
    getElementById: (id) => front.querySelector('#' + CSS.escape(id)),
  };`;
  const js = (expr) => wc.executeJavaScript(FRONT + expr.replace(/\bdocument\.(querySelectorAll|querySelector|getElementById)\(/g, 'front.$1('), true);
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
  /** 찾아서 열기로 블로그 화면을 엽니다. */
  const visit = async (name) => {
    command('search');
    await wait(`document.getElementById('quick-open')`);
    await fill('quick-open', name);
    const find = `[...document.querySelectorAll('#quick-list li')].find((b) => b.innerText.includes(${JSON.stringify(name)}) && b.innerText.includes('블로그 화면'))`;
    await wait(find);
    await js(`${find}.click()`);
  };

  /* 노션처럼 쓰는 도구들과 종류별 틀. 편집기 안쪽 상태는 화면의 단추로 바꾸고 마크다운과 화면으로 확인합니다. */
  const ed = `document.querySelector('.ProseMirror').editor`;
  const press = (key, shiftKey = false) => js(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, shiftKey: ${shiftKey}, bubbles: true, cancelable: true }))`);
  const paste = (text, html = '') => js(`(() => { const d = new DataTransfer(); d.setData('text/plain', ${JSON.stringify(text)}); if (${JSON.stringify(html)}) d.setData('text/html', ${JSON.stringify(html)}); document.querySelector('.ProseMirror').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); })()`);
  const menuItem = async (text) => {
    const find = `[...document.querySelectorAll('[role="menu"] button')].find(b => b.innerText.trim().startsWith(${JSON.stringify(text)}) && !b.disabled)`;
    await wait(find);
    await js(`${find}.click()`);
  };
  const hover = async (selector) => {
    await js(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const at = { clientX: r.left + 8, clientY: r.top + 8, bubbles: true, pointerType: 'mouse' }; el.dispatchEvent(new PointerEvent('pointermove', at)); el.dispatchEvent(new PointerEvent('pointerover', at)); el.dispatchEvent(new MouseEvent('mousemove', at)); })()`);
    // 손잡이와 표 도구는 다음 그리기 때 따라옵니다.
    await delay(200);
  };
  /** 가리키면 나오는 단추를 누릅니다. 느린 기계에서는 다시 그리는 사이에 사라질 수 있어 나올 때까지 가리킵니다. */
  const hoverClick = async (over, selector) => {
    const there = () => js(`!!document.querySelector(${JSON.stringify(selector)})`);
    await until(selector, async () => {
      await hover(over);
      for (const end = Date.now() + 900; Date.now() < end; await delay(60)) if (await there()) return true;
      return false;
    });
    await click(selector);
  };
  const body = () => js(`document.querySelector('.ProseMirror').innerText`);

  const kind = async (name) => {
    command('compose');
    const find = `[...document.querySelectorAll('button')].find(b => b.querySelector('b')?.innerText === ${JSON.stringify(name)})`;
    await wait(find);
    await js(`${find}.click()`);
  };

  async function tools() {
    await kind('학습 노트');
    await wait(`document.querySelectorAll('.ProseMirror .ed-guide').length >= 3`);
    await sees('흐린 글은 무엇을 적는 칸인지');
    await shot('template-study');
    await kind('서평');
    await wait(`document.querySelector('.ProseMirror .ed-guide')`);
    await shot('template-book');
    await click('#editor-publish');
    await wait(`document.querySelector('[data-check="work"]') && document.querySelector('[data-check="title"][data-state="need"]') && document.querySelector('[data-check="body"][data-state="need"]')`);
    await shot('publish-check');
    await js(`document.querySelector('[data-check="title"] button').click()`);
    await wait(`document.activeElement?.id === 'title-input'`);
    step('종류별 기본 틀과 발행 전 확인');

    await kind('개발 글');
    await wait(`document.querySelector('.ProseMirror .ed-guide')`);
    await shot('template-article');
    await click('#template-clear');
    await wait(`!document.querySelector('.ProseMirror .ed-guide')`);
    await fill('title-input', 'TEST-TOOLS');
    await click('#editor-more');
    await click('#editor-info');
    await wait(`document.getElementById('info-keywords')`);
    await fill('info-keywords', 'TEST-KEYWORD, 두 번째');
    await shot('info');
    await click('[role="dialog"] button[aria-label*="닫기"]');
    await click('#editor-preview');
    await wait(`document.querySelector('[aria-label="미리보기"]')?.innerText.includes('TEST-KEYWORD')`);
    await click('#preview-card');
    await wait(`document.querySelector('[data-card-preview]')?.innerText.includes('TEST-TOOLS')`);
    await shot('preview-card');
    await click('#preview-post');
    await click('#editor-preview');
    step('글 정보와 목록 카드 미리보기');

    await js(`${ed}.commands.setContent('<h2>첫 제목</h2><p>사과와 배, 그리고 사과</p><h2>둘째 제목</h2><p>TEST-UNFOLD</p>', { emitUpdate: true })`);
    command('replace');
    await wait(`document.getElementById('replace-text')`);
    await fill('find-text', '사과');
    await wait(`document.querySelectorAll('.ProseMirror .ed-found').length === 2`);
    await fill('replace-text', '포도');
    await shot('find');
    await click('#replace-all');
    await wait(`document.querySelector('.ProseMirror').innerText.includes('포도와 배, 그리고 포도')`);
    await click('[aria-label="찾기 닫기"]');
    await wait(`!document.getElementById('find-text')`);
    step('찾기와 바꾸기');

    await js(`[...document.querySelectorAll('.ProseMirror .ed-fold')].at(-1).click()`);
    await wait(`!document.querySelector('.ProseMirror').innerText.includes('TEST-UNFOLD')`);
    command('find');
    await wait(`document.getElementById('find-text')`);
    await fill('find-text', 'TEST-UNFOLD');
    await wait(`document.querySelector('.ProseMirror').innerText.includes('TEST-UNFOLD')`);
    await click('[aria-label="찾기 닫기"]');
    step('제목 아래 접어 두기');

    await js(`${ed}.chain().focus('end').splitBlock().insertContent('칠할 말').run()`);
    await js(`(() => { const e = ${ed}; const to = e.state.selection.to; e.commands.setTextSelection({ from: to - 4, to }); })()`);
    await click('button[aria-label^="색연필로 칠하기"]');
    await wait(`document.querySelector('.ProseMirror [data-hand="shade"]')?.innerText === '칠할 말'`);
    // 질감 그림이 앱 안에 들어 있어 인터넷 없이도 보이는지 함께 봅니다.
    await wait(`fetch(getComputedStyle(document.querySelector('.ProseMirror [data-hand="shade"]')).backgroundImage.match(/url\\("([^"]+shade\\.webp)"/)[1]).then(r => r.ok)`);
    await js(`${ed}.commands.setTextSelection(1)`);
    await shot('shade');
    step('색연필로 칠하기');

    // 굵은 글꼴로 보이는 화면에서 복사한 두 문단. 굵기는 두고 문단은 나뉘어야 합니다.
    const look = (text) => `<span style="display: block; font-weight: 700; orphans: 2;">${text}</span>`;
    const mine = `[...document.querySelectorAll('.ProseMirror p')].filter(p => /TEST-(ONE|TWO)/.test(p.innerText))`;
    await js(`${ed}.chain().focus('end').splitBlock().run()`);
    await paste('TEST-ONE TEST-TWO', look('TEST-ONE') + look('TEST-TWO'));
    await wait(`${mine}.length === 2 && !${mine}.some(p => p.querySelector('strong'))`);
    // 굵게는 글자만 굵게 하고, 밑줄 단추는 굵기를 둔 채 연필 선만 긋고 걷습니다.
    await js(`(() => { const e = ${ed}; const to = e.state.selection.to; e.chain().setTextSelection({ from: to - 8, to }).toggleBold().run(); })()`);
    await wait(`document.querySelector('[aria-label="손 밑줄"][aria-pressed="false"]') && getComputedStyle(${mine}[1].querySelector('strong')).backgroundImage === 'none'`);
    await click('[aria-label="손 밑줄"][aria-pressed="false"]');
    await wait(`${mine}[1].querySelector('strong') && ${mine}[1].querySelector('[data-hand]')`);
    await shot('bold-under');
    await click('[aria-label="손 밑줄"][aria-pressed="true"]');
    await wait(`${mine}[1].querySelector('strong') && !${mine}[1].querySelector('[data-hand]')`);
    step('화면에서 복사한 글 붙여 넣기, 굵게와 밑줄 나누기');

    // 쓰는 글의 목차: 제목을 적으면 따라 늘고, 누르면 그 제목이 위쪽 막대 아래에 섭니다.
    const toc = `[...document.querySelectorAll('[data-editor-toc] a')]`;
    await wait(`${toc}.length >= 2`);
    const before = await js(`${toc}.length`);
    await js(`${ed}.chain().focus('end').splitBlock().run()`);
    await wc.insertText('##');
    await wc.insertText(' ');
    await wc.insertText('TEST-OUTLINE');
    await wait(`${toc}.length === ${before} + 1 && ${toc}.at(-1).textContent.trim() === 'TEST-OUTLINE'`);
    await js(`${toc}[0].click()`);
    await wait(`${toc}[0].hasAttribute('aria-current')`);
    await wait(`(() => { const h = document.querySelector('.ProseMirror h2').getBoundingClientRect(); return h.top > 90 && h.bottom < innerHeight; })()`);
    await wait(`(() => { const p = document.querySelector('.ProseMirror').closest('[data-pane]'); return p.scrollWidth <= p.clientWidth; })()`);
    await shot('outline');
    step('쓰는 글의 목차');

    await js(`${ed}.chain().focus('end').splitBlock().run()`);
    await paste('https://example.com/a');
    await wait(`document.querySelector('#link-paste [data-choice="card"]')`);
    await shot('link-paste');
    await click('#link-paste [data-choice="card"]');
    await wait(`document.querySelector('.ProseMirror blockquote a[href="https://example.com/a"]')?.innerText.includes('TEST-LINK-TITLE')`);
    await shot('link-card');
    await js(`${ed}.chain().focus('end').splitBlock().insertContent('고른 말').run()`);
    await js(`(() => { const e = ${ed}; const to = e.state.selection.to; e.commands.setTextSelection({ from: to - 4, to }); })()`);
    await paste('https://example.com/b');
    await wait(`document.querySelector('.ProseMirror a[href="https://example.com/b"]')?.innerText === '고른 말'`);
    step('링크 붙여 넣기와 링크 카드');

    // 노션과 같은 키 동작: 토글을 만들고 안쪽에서 이어 쓰고 들여 쓴 다음 접어 봅니다.
    await js(`${ed}.chain().focus('end').splitBlock().run()`);
    await wc.insertText('>');
    await wc.insertText(' ');
    await wc.insertText('TEST-TOGGLE');
    await wait(`document.querySelector('.ProseMirror .book-summary.is-open summary')?.innerText.trim() === 'TEST-TOGGLE'`);
    await press('Enter');
    await wc.insertText('TEST-INSIDE');
    await press('Enter');
    await wc.insertText('TEST-NESTED');
    await press('Tab');
    await wait(`document.querySelector('.ProseMirror .book-summary .indent')?.innerText.trim() === 'TEST-NESTED'`);
    await shot('toggle');
    await click('.ProseMirror .ed-toggle-arrow');
    await wait(`!document.querySelector('.ProseMirror .book-summary.is-open') && !document.querySelector('.ProseMirror').innerText.includes('TEST-INSIDE')`);
    step('노션처럼 토글과 들여쓰기');

    // | 로 인용을 만들고, 여러 블록을 골라 함께 복제하고 지웁니다.
    const count = (text) => `(document.querySelector('.ProseMirror').innerText.match(/${text}/g) ?? []).length`;
    await js(`${ed}.chain().focus('end').splitBlock().run()`);
    await wc.insertText('|');
    await wc.insertText(' ');
    await wc.insertText('TEST-PIPE');
    await wait(`[...document.querySelectorAll('.ProseMirror blockquote')].some(q => q.innerText.includes('TEST-PIPE'))`);
    await press('Enter');
    await wc.insertText('TEST-AFTER');
    await press('Escape');
    await press('ArrowUp', true);
    await wait(`document.querySelectorAll('.ProseMirror .ed-picked').length === 2`);
    await shot('picked');
    await js(`${ed}.commands.duplicateBlock()`);
    await wait(`${count('TEST-PIPE')} === 2 && ${count('TEST-AFTER')} === 2`);
    await press('Backspace');
    await wait(`${count('TEST-PIPE')} === 1 && ${count('TEST-AFTER')} === 1`);
    step('여러 블록을 골라 복제하고 지우기');

    // 인용 안에서 - 를 치면 인용은 남고 그 안에 목록이 생깁니다. Shift-Enter 로 나눈 줄에서도 같습니다.
    const quoted = `[...document.querySelectorAll('.ProseMirror blockquote')].find(q => q.innerText.includes('TEST-QUOTE'))`;
    const keys = async (...all) => { for (const text of all) await wc.insertText(text); };
    await js(`${ed}.chain().focus('end').splitBlock().run()`);
    await keys('|', ' ', 'TEST-QUOTE');
    await press('Enter', true);
    await keys('-', ' ', 'TEST-DOT');
    await press('Enter');
    await keys('TEST-SECOND');
    await wait(`${quoted}?.querySelectorAll('ul > li').length === 2 && ${quoted}.querySelector('p').innerText.trim() === 'TEST-QUOTE'`);
    await shot('quote-list');
    // 빈 항목에서 Enter 를 누르면 인용 속 문단이 되고, 한 번 더 누르면 인용 밖으로 나옵니다.
    for (let i = 0; i < 3; i++) await press('Enter');
    await keys('TEST-OUT');
    await wait(`${quoted}.querySelectorAll('li').length === 2 && !${quoted}.innerText.includes('TEST-OUT')`);
    await js(`${ed}.chain().focus('end').splitBlock().run()`);
    await keys('"', ' ', '-', ' ', 'TEST-FIRST');
    await wait(`[...document.querySelectorAll('.ProseMirror blockquote > .ed-quote-body > ul li, .ProseMirror blockquote > ul li')].some(li => li.innerText.trim() === 'TEST-FIRST')`);
    step('인용 안의 목록');

    await js(`${ed}.chain().focus('end').splitBlock().run()`);
    await wc.insertText('[[Debounce');
    await wait(`[...document.querySelectorAll('[role="option"]')].some(o => o.innerText.includes('Debounce'))`);
    await shot('post-link');
    await press('Enter');
    await wait(`[...document.querySelectorAll('.ProseMirror a')].some(a => a.getAttribute('href').startsWith('/posts/') && a.innerText.includes('Debounce'))`);
    // 넣자마자 카드로 바꾸고, 카드의 단추로 큰 카드와 글자 링크로 다시 바꿉니다.
    await js(`document.querySelector('#link-paste [data-choice="small"]').click()`);
    await wait(`!!document.querySelector('.ProseMirror .ed-page [data-page-link="small"] img')`);
    await js(`document.querySelector('.ProseMirror .ed-page [data-look="big"]').click()`);
    await wait(`${ed}.getJSON().content.some(n => n.type === 'pageLink' && n.attrs.look === 'big' && n.attrs.href.startsWith('/posts/'))`);
    await shot('page-card');
    await js(`document.querySelector('.ProseMirror .ed-page [data-look="text"]').click()`);
    await wait(`!document.querySelector('.ProseMirror .ed-page') && [...document.querySelectorAll('.ProseMirror p > a')].some(a => a.innerText.includes('Debounce'))`);
    step('내 글로 가는 링크와 카드');

    await js(`${ed}.chain().focus('end').splitBlock().run()`);
    await wc.insertText('[[컨셉맵');
    await wait(`[...document.querySelectorAll('[role="option"]')].some(o => o.id.includes('maps') || o.innerText.includes('컨셉 맵'))`);
    await press('Enter');
    await js(`document.querySelector('#link-paste [data-choice="map"]').click()`);
    await wait(`!!document.querySelector('.ProseMirror .ed-page .concept-map-view[data-live] .atlas-node')`);
    await shot('page-map');
    step('컨셉 맵 끼우기');

    await js(`${ed}.chain().focus('end').splitBlock().insertContent('<pre><code class="language-ts">const a = 1;</code></pre><table><tbody><tr><th><p>가</p></th><th><p>나</p></th></tr><tr><td><p>1</p></td><td><p>2</p></td></tr></tbody></table><p></p>').run()`);
    await js(`(() => { const f = document.querySelector('.ProseMirror .ed-code select'); f.value = 'python'; f.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await wait(`${ed}.getJSON().content.some(n => n.type === 'codeBlock' && n.attrs.language === 'python')`);
    await hoverClick('.ProseMirror table td', '[aria-label="맨 아래에 줄 더하기"]');
    await wait(`document.querySelectorAll('.ProseMirror table tr').length === 3`);
    await hoverClick('.ProseMirror table td', '[aria-label="오른쪽 끝에 칸 더하기"]');
    await wait(`document.querySelectorAll('.ProseMirror table tr:first-child > *').length === 3`);
    await hoverClick('.ProseMirror table td', '[data-table-bar] [aria-label$="칸 메뉴"]');
    await shot('code-table');
    await js(`document.querySelector('[data-table-bar] [role="menu"] [aria-pressed]:nth-child(2)').click()`);
    step('코드 언어와 표 도구');

    await hoverClick('.ProseMirror > h2', '[aria-label^="블록 메뉴"]');
    await sees('종류 바꾸기');
    await shot('block-menu');
    await menuItem('복제');
    await wait(`[...document.querySelectorAll('.ProseMirror > h2')].filter(h => h.innerText.includes('첫 제목')).length === 2`);
    await hoverClick('.ProseMirror > h2', '[aria-label^="블록 메뉴"]');
    await menuItem('삭제');
    await wait(`[...document.querySelectorAll('.ProseMirror > h2')].filter(h => h.innerText.includes('첫 제목')).length === 1`);
    await click('#editor-more');
    await wait(`/자/.test(document.getElementById('editor-counts')?.innerText)`);
    await shot('more-menu');
    await click('#editor-more');
    await wait(`!document.getElementById('editor-counts')`);
    // 손잡이를 누르면 블록이 골라지고, 메뉴가 떠 있어도 지우기 한 번에 사라집니다.
    await js(`${ed}.chain().focus('end').insertContentAt(${ed}.state.doc.content.size, '<p>TEST-PICK</p>').run()`);
    await hoverClick('.ProseMirror > p:last-of-type', '[aria-label^="블록 메뉴"]');
    await wait(`document.querySelectorAll('[data-picked-area]').length === 1 && document.activeElement?.classList.contains('ProseMirror')`);
    await shot('picked');
    await press('Backspace');
    await wait(`!document.querySelector('.ProseMirror').innerText.includes('TEST-PICK') && !document.querySelector('[data-picked-area]')`);
    step('손잡이로 고른 블록 바로 지우기');

    // 글을 쓰면 위쪽 막대와 손잡이가 물러나고, 마우스를 움직이면 돌아옵니다.
    const bar = `getComputedStyle(document.querySelector('header[data-tools]')).opacity`;
    await js(`${ed}.chain().focus('end').run()`);
    await wc.insertText('TEST-QUIET');
    await wait(`${bar} === '0'`);
    await shot('quiet');
    for (const x of [700, 720]) wc.sendInputEvent({ type: 'mouseMove', x, y: 400 });
    await wait(`${bar} === '1'`);
    assert.equal(await js(`!!document.getElementById('save-trouble')`), false);
    // 저장하지 못하면 까닭을 알리고, 다시 되면 스스로 저장하고 물러납니다.
    await js(`(() => { const put = IDBObjectStore.prototype.put; window.__put = put; IDBObjectStore.prototype.put = function () { throw new DOMException('full', 'QuotaExceededError'); }; })()`);
    await wc.insertText('!');
    await wait(`document.getElementById('save-trouble')?.innerText.includes('저장 공간')`);
    assert(await js(`(() => { const r = document.getElementById('save-trouble').getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight / 2; })()`));
    await shot('save-trouble');
    await js(`void (IDBObjectStore.prototype.put = window.__put)`);
    await wait(`!document.getElementById('save-trouble')`);
    step('저장하지 못했을 때만 알리기');
    step('쓰는 동안 물러나는 도구들');
    assert((await body()).includes('포도'));
    step('블록 메뉴와 글자 수');
  }

  wc.once('did-finish-load', async () => {
    try {
      await sees('무엇을 쓸까요');
      await wait(`document.querySelector('nav[aria-label="작업 공간"]')`);
      assert.deepEqual([win.getTitle(), await js('typeof require'), await js('window.isSecureContext')], ['6log', 'undefined', true]);
      await sees('GitHub를 연결하면');
      await shot('home');
      step('첫 화면과 사이드바');

      await click('#desktop-settings');
      await fill('setup-github', 'github_pat_TEST-SHORT');
      await click('#setup-github ~ button');
      await sees('복사가 잘린 것 같아요');
      await shot('token-refused');
      // 따옴표나 보이지 않는 글자가 섞여 와도 토큰만 꺼내 씁니다.
      await fill('setup-github', `"${TOKEN}\u200b" `);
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
      repo.update.version = '99.0.0';
      command('update');
      await sees('설치한 Mac 앱에서만');
      await sees('99.0.0 버전으로 업데이트');
      repo.update.version = '0.0.1';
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
      // 열리는 움직임이 끝난 자리를 잽니다. 느린 기계에서는 늦게 시작하기도 합니다.
      await wait(`document.querySelector('[data-chat]')`);
      await delay(100);
      await wait(`!document.querySelector('[data-chat]').getAnimations().some((a) => a.playState === 'running')`);
      const box = await js(`(() => { const r = document.querySelector('[data-chat]').getBoundingClientRect(); return { w: r.width, h: r.height, right: innerWidth - r.right, bottom: innerHeight - r.bottom, full: innerHeight }; })()`);
      assert(box.w < 400 && box.h < box.full * 0.7 && box.right < 40 && box.bottom < 40, JSON.stringify(box));
      await shot('chat-editor');
      await click('[aria-label="채팅창 닫기"]');

      // 고른 글을 붙여 묻고, 받은 제안과 넣은 글, 제목을 하나씩 되돌려 봅니다.
      await js(`(() => { const e = ${ed}; e.commands.focus(); e.commands.setTextSelection({ from: 1, to: e.state.doc.content.size - 1 }); })()`);
      await click('[aria-label="고른 글을 붙여 Claude에게 묻기"]');
      await wait(`document.querySelector('[data-chip="picked"]')?.innerText.includes('TEST-PARAGRAPH')`);
      await shot('ask-picked');
      await button('다듬기', '[data-chat]');
      await sees('TEST-REPLY');
      assert.equal(asked.at(-1).model, 'sonnet');
      assert.match(asked.at(-1).prompt, /<picked blocks="1">\nTEST-PARAGRAPH\n<\/picked>/);
      assert.equal(await js(`!!document.querySelector('[data-chip="picked"]')`), false);
      await wait(`document.querySelector('.ProseMirror .rv-ins')`);
      assert((await body()).includes('TEST-PARAGRAPH'));
      await shot('assist');
      await click('.ProseMirror .rv-yes');
      const changed = `!document.querySelector('.ProseMirror .rv-ins') && document.querySelector('.ProseMirror').innerText.includes('TEST-CHANGED')`;
      await wait(changed);
      await shot('accepted');
      await click('[data-chat] ol button');
      await wait(`document.querySelector('.ProseMirror .rv-ins') && document.querySelector('.ProseMirror').innerText.includes('TEST-PARAGRAPH')`);
      await shot('taken-back');
      await click('.ProseMirror .rv-yes');
      await wait(changed);
      await js(`${ed}.commands.undo()`);
      await wait(`document.querySelector('.ProseMirror .rv-ins') && !document.querySelector('.ProseMirror').innerText.includes('TEST-CHANGED TEST')`);
      await click('.ProseMirror .rv-yes');
      await wait(changed);
      await button('커서 자리에 넣기', 'aside');
      await wait(`document.querySelector('.ProseMirror').innerText.includes('TEST-INSERT')`);
      await js(`document.querySelector('[data-piece] [class*="linkBtn"]').click()`);
      await wait(`!document.querySelector('.ProseMirror').innerText.includes('TEST-INSERT') && document.querySelector('.ProseMirror').innerText.includes('TEST-CHANGED')`);
      await button('커서 자리에 넣기', 'aside');
      await wait(`document.querySelector('.ProseMirror').innerText.includes('TEST-INSERT')`);
      await wait(`document.querySelector('[data-field="title"]').innerText.includes('TEST-TITLE') && document.querySelector('[data-field="title"]').innerText.includes('TEST-NEW-TITLE')`);
      await js(`document.querySelector('[data-meta]').scrollIntoView({ block: 'center' })`);
      await shot('meta-compare');
      await click('[aria-label="제목 바꾸기"]');
      await wait(`document.getElementById('title-input').value === 'TEST-NEW-TITLE'`);
      await click('[aria-label="제목 되돌리기"]');
      await wait(`document.getElementById('title-input').value === 'TEST-TITLE'`);
      await click('[aria-label="제목 바꾸기"]');
      await wait(`document.getElementById('title-input').value === 'TEST-NEW-TITLE'`);
      step('고른 글로 묻기, 받기, 넣기, 제목 바꾸기와 그 자리에서 되돌리기');

      // 참고 칩을 빼면 글을 보내지 않습니다.
      await click('[data-chip="post"]');
      await fill('assist-ask', 'HIT-LIMIT');
      await click('aside form button[type="submit"]');
      await wait(`document.querySelector('[data-trouble="limit"]')`);
      assert(!asked.at(-1).prompt.includes('TEST-CHANGED') && asked.at(-1).prompt.includes('붙이지 않았다'));
      await shot('trouble');
      await click('[data-chip="post"]');
      step('참고 칩 빼기와 한도 안내');

      // 미리보기에서도 같은 창을 쓰고, 거기서 고른 글을 붙입니다.
      await click('#editor-preview');
      await wait(`document.querySelector('[aria-label="미리보기"] .prose')?.innerText.includes('TEST-CHANGED')`);
      await js(`(() => { const p = document.querySelector('[aria-label="미리보기"] .prose p'); getSelection().selectAllChildren(p); })()`);
      await wait(`document.querySelector('[data-chip="picked"]')?.innerText.includes('TEST-CHANGED')`);
      await js(`document.getElementById('assist-ask').focus()`);
      await delay(150);
      assert(await js(`!!document.querySelector('[data-chip="picked"]')`));
      await shot('chat-preview');
      await click('#editor-preview');
      step('미리보기에서 고른 글 붙이기');

      // 답을 기다리다 창을 닫고 홈으로 가도 요청이 이어집니다.
      await fill('assist-ask', 'HOLD-ANSWER');
      await click('aside form button[type="submit"]');
      await sees('TEST-PARTIAL');
      await shot('streaming');
      command('compose');
      await sees('무엇을 쓸까요');
      await wait(`document.querySelector('[data-chat]') && document.querySelector('[data-chip="list"]')`);
      await shot('chat-home');
      await click('[aria-label="채팅창 닫기"]');
      await wait(`document.getElementById('open-chat')?.dataset.news === 'busy'`);
      hold();
      await wait(`document.getElementById('open-chat')?.dataset.news === 'fresh'`);
      command('chat');
      await click('#chat-list');
      await wait(`document.querySelector('[data-chat] ul')?.innerText.includes('TEST-NEW-TITLE')`);
      await shot('chat-list');
      await js(`document.querySelector('[data-chat] ul button').click()`);
      await button('페이지를 열고 이어 하기', '[data-chat]');
      await wait(`document.getElementById('title-input')?.value === 'TEST-NEW-TITLE' && document.querySelector('[data-chat]').innerText.includes('HOLD-ANSWER')`);
      assert.equal(await js(`document.getElementById('open-chat') && document.getElementById('open-chat').dataset.news || ''`), '');
      // 글이 탭에 열려 있었으므로, 다른 화면을 보는 동안 온 답도 본문에 이미 표시되어 있습니다.
      await wait(`document.querySelector('.ProseMirror .rv-ins')?.innerText.includes('TEST-LATER')`);
      step('답을 기다리다 다른 화면으로 가도 이어지기, 이야기 목록');

      // 검색이나 설정 창이 떠 있어도 같은 단축키로 그 위에 열고 닫습니다.
      for (const sheet of ['search', 'settings']) {
        await js(`document.activeElement?.blur()`);
        await click('[aria-label="채팅창 닫기"]').catch(() => {});
        command(sheet);
        await wait(`document.querySelector('[aria-modal="true"]')`);
        command('chat');
        await wait(`document.activeElement?.id === 'assist-ask'`);
        await shot('chat-over-' + sheet);
        const over = await js(`(() => { const r = document.getElementById('assist-ask').getBoundingClientRect(); const e = document.elementFromPoint(r.left + 9, r.top + 9); return e?.id || document.querySelector('[data-chat]').className + getComputedStyle(document.querySelector('[data-chat]')).zIndex; })()`);
        assert.equal(over, 'assist-ask', sheet);
        command('chat');
        await wait(`!document.querySelector('[data-chat]')`);
        await js(`document.querySelector('[aria-modal="true"] input, [aria-modal="true"] button').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))`);
        await wait(`!document.querySelector('[aria-modal="true"]')`);
        command('chat');
        await wait(`document.querySelector('[data-chat]')`);
      }
      await click('[aria-label="채팅창 닫기"]');
      step('검색과 설정 창 위에서도 같은 단축키');

      // 그림 하나를 골라 가려 달라고 하면 새 그림으로 바꿔 넣고, 한 번에 되돌립니다.
      const kept = await js(`JSON.stringify(${ed}.getJSON())`);
      const talk = fs.readFileSync(path.join(__dirname, 'talk.png')).toString('base64');
      await js(`(() => { const e = ${ed}; e.commands.focus('end'); const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob('${talk}'), (c) => c.charCodeAt(0))], 'talk.png', { type: 'image/png' })); e.view.dom.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); })()`);
      const sources = `(() => { const out = []; ${ed}.state.doc.descendants((n) => void (n.type.name === 'image' && out.push(n.attrs.src))); return out; })()`;
      await wait(`${sources}.length === 1 && document.querySelector('.ProseMirror .photo-frame img')?.naturalWidth`);
      const [first] = await js(sources);
      /** 그림의 한 부분이 얼마나 어두운지. 글자가 있던 자리와 그대로여야 하는 자리를 견줍니다. */
      const shade = (x, y, w, h) => js(`(() => { const i = document.querySelector('.ProseMirror .photo-frame img'); const c = document.createElement('canvas'); [c.width, c.height] = [i.naturalWidth, i.naturalHeight]; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return [...g.getImageData(${x}, ${y}, ${w}, ${h}).data].reduce((a, b) => a + b, 0) / ${w * h * 4}; })()`);
      const [name, face, rest] = [await shade(232, 60, 150, 14), await shade(40, 40, 24, 24), await shade(104, 160, 260, 20)];
      // 사진을 누르면 나오는 도구에서도, 블록 메뉴에서도 부탁할 수 있습니다.
      await js(`(() => { const e = ${ed}; let at = 0; e.state.doc.descendants((n, pos) => void (n.type.name === 'image' && (at = pos))); e.commands.focus(); e.commands.setNodeSelection(at); })()`);
      await wait(`document.querySelector('[data-photo-tools]')`);
      await shot('photo-ask');
      await button('Claude에게 부탁', '[data-photo-tools]');
      await wait(`document.querySelector('[data-chip="picked"]')?.innerText.includes('고른 블록: 그림')`);
      await click('[aria-label="고른 글 빼기"]');
      await click('[aria-label="채팅창 닫기"]');
      await js(`document.activeElement?.blur()`);
      await hoverClick('.ProseMirror .photo-frame img', '[aria-label^="블록 메뉴"]');
      await wait(`document.querySelector('[role="menu"]')`);
      await shot('block-ask');
      await menuItem('Claude에게 부탁');
      await wait(`document.querySelector('[data-chip="picked"]')?.innerText.includes('고른 블록: 그림') && document.activeElement?.id === 'assist-ask'`);
      await wait(`document.querySelector('[data-chip="pictures"]')?.innerText === '그림 1장'`);
      await shot('ask-picture');
      await fill('assist-ask', 'HIDE-PICTURE');
      await click('aside form button[type="submit"]');
      await wait(`document.querySelector('[data-work="on"] img')?.naturalWidth && ${sources}[0] !== ${JSON.stringify(first)}`);
      assert.equal(asked.at(-1).pictures[0].type, 'image/jpeg');
      assert(asked.at(-1).pictures[0].bytes.length > 3000 && asked.at(-1).prompt.includes('TEST-COMPANY에서'));
      await wait(`document.querySelector('.ProseMirror .photo-frame img')?.naturalWidth === 900`);
      // 새 그림을 받는 동안에는 예전 그림이 그대로 보입니다.
      await until('가릴 자리가 바뀌기', async () => Math.abs((await shade(232, 60, 150, 14)) - name) > 8 && Math.abs((await shade(40, 40, 24, 24)) - face) > 8);
      assert(Math.abs((await shade(104, 160, 260, 20)) - rest) < 2, '가리지 않을 자리가 바뀌었습니다.');
      await js(`document.querySelector('[data-work]').scrollIntoView({ block: 'center' })`);
      await shot('picture-hidden');
      await button('되돌리기', '[data-work]');
      await wait(`${sources}[0] === ${JSON.stringify(first)} && document.querySelector('[data-work="off"]')`);
      await button('글에 적용하기', '[data-work]');
      await wait(`${sources}[0] !== ${JSON.stringify(first)}`);
      step('그림을 보여 주고 가려서 바꿔 넣기, 되돌리기');

      // 블록 하나만 부탁하면 그 블록만 바뀝니다.
      await js(`(() => { const e = ${ed}; e.commands.insertContentAt(0, [{ type: 'paragraph', content: [{ type: 'text', text: 'TEST-BLOCK' }] }]); })()`);
      await click('[aria-label="채팅창 닫기"]');
      await hoverClick('.ProseMirror > p', '[aria-label^="블록 메뉴"]');
      await menuItem('Claude에게 부탁');
      await wait(`document.querySelector('[data-chip="picked"]')?.innerText.includes('TEST-BLOCK')`);
      await fill('assist-ask', 'TURN-BLOCK');
      await click('aside form button[type="submit"]');
      await wait(`document.querySelector('.ProseMirror table')?.innerText.includes('TEST-CELL') && !document.querySelector('.ProseMirror').innerText.includes('TEST-BLOCK')`);
      await shot('block-turned');
      await js(`(() => { const e = ${ed}; e.commands.insertContentAt(e.state.doc.content.size, [{ type: 'paragraph', content: [{ type: 'text', text: 'TEST-AFTER' }] }]); })()`);
      await js(`[...document.querySelectorAll('[data-work="on"]')].at(-1).querySelector('[class*="pieceActions"] button').click()`);
      await wait(`!document.querySelector('.ProseMirror table') && document.querySelector('.ProseMirror').innerText.includes('TEST-BLOCK') && document.querySelector('.ProseMirror').innerText.includes('TEST-AFTER')`);
      await js(`${ed}.commands.undo()`);
      await wait(`document.querySelector('.ProseMirror table')`);
      await js(`${ed}.commands.setContent(${kept})`);
      await click('[aria-label="채팅창 닫기"]');
      step('블록 하나만 부탁하기, 그 뒤에 쓴 글은 두고 되돌리기');

      // 채팅창 위의 이름을 눌러 다른 AI를 잇고, 그 AI의 답을 받은 뒤 Claude로 돌아옵니다.
      const heard = [];
      const other = require('node:http').createServer((q, r) => {
        let b = '';
        q.on('data', c => { b += c; }).on('end', () => {
          if (q.headers.authorization !== 'Bearer TEST-AI-KEY') return r.writeHead(401).end('{}');
          if (q.url === '/v1/models') return r.end('{"data":[{"id":"test-small"},{"id":"test-large"}]}');
          heard.push(JSON.parse(b));
          r.writeHead(200, { 'content-type': 'text/event-stream' });
          r.end(`data: ${JSON.stringify({ choices: [{ delta: { content: JSON.stringify({ reply: 'TEST-OTHER-REPLY' }) } }] })}\n\ndata: [DONE]\n\n`);
        });
      });
      await new Promise(done => other.listen(0, '127.0.0.1', done));
      command('chat');
      await click('#chat-ai');
      await wait(`document.querySelector('[data-ai="claude"]')?.innerText.includes('연결됨') && document.querySelector('[data-ai="gemini"]').innerText.includes('연결 전')`);
      await shot('ai-list');
      await click('[data-ai="custom"] > button');
      await fill('ai-url', `http://127.0.0.1:${other.address().port}/v1`);
      await fill('ai-key-custom', 'WRONG-KEY-0000');
      await button('연결', '[data-ai="custom"]');
      await wait(`document.querySelector('[data-ai="custom"] [role="alert"]')?.innerText.includes('키')`);
      await fill('ai-key-custom', 'TEST-AI-KEY');
      await button('연결', '[data-ai="custom"]');
      await wait(`document.querySelector('#ai-model-custom')?.innerText.includes('test-')`);
      await click('#ai-model-custom');
      await js(`[...document.querySelectorAll('[data-ai="custom"] [role="option"]')].find(o => o.innerText.includes('test-large')).click()`);
      await wait(`document.querySelector('#ai-model-custom').innerText.includes('test-large')`);
      await shot('ai-linked');
      await button('지금 이야기로', '[data-chat]');
      await wait(`document.querySelector('#chat-ai')?.innerText.includes('test-large')`);
      const claudeAsked = asked.length;
      await fill('assist-ask', '다른 AI에게 묻기');
      await click('aside form button[type="submit"]');
      await wait(`document.querySelector('[data-chat]').innerText.includes('TEST-OTHER-REPLY')`);
      assert.equal(heard.at(-1).model, 'test-large');
      assert.equal(asked.length, claudeAsked);
      assert.equal(await js(`JSON.stringify(localStorage).includes('TEST-AI-KEY')`), false);
      await click('#chat-ai');
      await click('[data-ai="claude"] > button');
      await button('지금 이야기로', '[data-chat]');
      await wait(`document.querySelector('#chat-ai').innerText.includes('Claude') && document.querySelector('[data-chat]').innerText.includes('연결한 AI가 쓴 답')`);
      await click('[aria-label="채팅창 닫기"]');
      other.closeAllConnections();
      other.close();
      step('다른 AI를 잇고 모델을 바꿔 묻고 Claude로 돌아오기');

      // 설정에서 이을 프로그램을 보여 줍니다. 단추는 이 컴퓨터의 진짜 설정을 고치므로 누르지 않습니다(tests/connect.test.mjs).
      command('settings');
      await wait(`document.querySelectorAll('[data-program]').length === 3`);
      await js(`document.querySelector('[data-program="codex"]').scrollIntoView({ block: 'center' })`);
      await wait(`[...document.querySelectorAll('[data-program]')].every((x) => /연결|설치되어/.test(x.innerText))`);
      await delay(400);
      await shot('mcp-settings');
      await click('[aria-label="설정 닫기"]');

      // 다른 AI 프로그램이 하듯 앱을 MCP 서버로 켜서 글을 읽고 고칩니다.
      const mcp = JSON.parse(await js(`window.studio.mcp.setup().then(x => x.json)`)).mcpServers['blog-6log'];
      const child = require('node:child_process').spawn(mcp.command, mcp.args, { env: { ...process.env, ...mcp.env }, stdio: ['pipe', 'pipe', 'ignore'] });
      const answers = new Map();
      let half = '';
      child.stdout.setEncoding('utf8').on('data', t => { const all = (half + t).split('\n'); half = all.pop(); for (const x of all) { const row = JSON.parse(x); answers.set(row.id, row); } });
      const rpc = async (method, params) => {
        const id = answers.size + 1;
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
        await until(`MCP의 답 (${params.name ?? method})`, async () => answers.has(id), 20_000);
        return answers.get(id).result;
      };
      const ask = async (name, args = {}, fails = false) => {
        const r = await rpc('tools/call', { name, arguments: args });
        assert.equal(!!r.isError, fails, `${name}: ${r.content[0].text}`);
        return r.content.map((c) => c.text ?? c.mimeType).join('\n');
      };
      const at = (text) => /version: (\S+)/.exec(text)[1];
      const written = () => js(`document.querySelector('.ProseMirror').innerText`);
      await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'claude-ai', version: '1' } });
      assert.match(await ask('list_pages', { query: 'test-new' }), /TEST-NEW-TITLE.*내 페이지/);
      const added = await ask('add_page', { title: 'TEST-FROM-MCP', body: '## TEST-HEADING\n\nTEST-MCP-BODY\n\n' + Array.from({ length: 40 }, (_, i) => `TEST-LINE-${i}.`).join('\n\n') });
      await wait(`document.querySelector('nav [title="TEST-FROM-MCP"]')`);
      const page = /id: (\S+)/.exec(added)[1];
      // 열지 않은 글을 고칩니다.
      let seen = await ask('edit_page', { version: at(added), edits: [{ do: 'text', old: 'TEST-MCP-BODY', new: 'TEST-CLOSED-EDIT' }] });
      await sees('Claude가 \'TEST-FROM-MCP\' 글에서 1곳을 고쳤어요');
      await click('nav [title="TEST-FROM-MCP"]');
      await wait(`document.getElementById('title-input')?.value === 'TEST-FROM-MCP' && document.querySelector('.ProseMirror')?.innerText.includes('TEST-CLOSED-EDIT')`);
      step('다른 AI 프로그램에서 글을 읽고 새 초안을 쓰고 닫힌 글 고치기');

      // 글쓴이가 쓰는 중인 글을 고쳐도 커서, 초점, 스크롤, 쓰던 글자는 그대로입니다.
      await js(`(() => { const e = ${ed}; let at = 0; e.state.doc.descendants((n, pos) => { if (n.isText && n.text.startsWith('TEST-LINE-20')) at = pos + 5; }); e.commands.focus(); e.commands.setTextSelection(at); e.commands.scrollIntoView(); })()`);
      await delay(700);
      const spot = () => js(`(() => { const e = ${ed}; const a = e.state.selection.$from; return JSON.stringify([a.parent.textContent, a.parentOffset, Math.round(e.view.coordsAtPos(a.pos).top), document.activeElement === e.view.dom]); })()`);
      const stay = await spot();
      assert.match(await ask('read_page'), /제목: TEST-FROM-MCP[\s\S]*⟦2⟧\nTEST-CLOSED-EDIT/);
      seen = await ask('edit_page', { version: at(seen), edits: [{ do: 'text', old: 'TEST-LINE-0.', new: 'TEST-OPEN-EDIT' }, { do: 'insert', after: 42, markdown: '- TEST-LIST\n- 둘' }, { do: 'delete', block: 41 }] });
      const edited = await written();
      assert(edited.includes('TEST-OPEN-EDIT') && edited.includes('TEST-LIST') && !edited.includes('TEST-LINE-38.'), edited);
      assert.equal(await spot(), stay, '고치는 동안 커서나 화면이 움직였습니다.');
      await shot('mcp-edited');
      // 그 사이에 글쓴이가 고친 블록은 두고, 맞지 않는 부탁은 하나도 하지 않습니다.
      await wc.insertText('MINE');
      const both = await ask('edit_page', { version: at(seen), edits: [{ do: 'text', old: 'TEST-LINE-20.', new: 'TEST-LOST' }, { do: 'text', old: 'TEST-LINE-3.', new: 'TEST-THIRD' }] });
      assert.match(both, /글쓴이가 고친 1곳은 건드리지 않았습니다/);
      assert.match(await written(), /TEST-THIRD[\s\S]*TEST-MINELINE-20/);
      await ask('edit_page', { version: at(both), edits: [{ do: 'text', old: 'TEST-LINE-5.', new: 'x' }, { do: 'text', old: '없는 말', new: 'x' }] }, true);
      assert((await written()).includes('TEST-LINE-5.'));
      await ask('undo_edit');
      await ask('undo_edit');
      const back = await written();
      assert(back.includes('TEST-LINE-0.') && back.includes('TEST-LINE-38.') && !back.includes('TEST-LIST') && back.includes('TEST-MINELINE-20'), back);
      await ask('edit_info', { title: 'TEST-MCP-TITLE', description: '새 설명', tags: ['캐시', '#브라우저'] });
      await wait(`document.getElementById('title-input').value === 'TEST-MCP-TITLE' && document.querySelector('nav [title="TEST-MCP-TITLE"]')`);
      assert.match(await ask('read_page', { id: page }), /설명: 새 설명\n태그: 캐시, 브라우저/);
      step('다른 AI가 열린 글을 고쳐도 커서와 화면은 그대로, 되돌리기');

      // 그림을 넣고, 보고, 가립니다.
      const shown = await ask('add_picture', { version: at(await ask('read_page')), after: 1, file: path.join(__dirname, 'talk.png'), alt: 'TEST-TALK' });
      assert.match(await ask('view_picture', { version: at(shown), picture: 'g1' }), /image\/[\s\S]*g1, 2번 블록/);
      const hidden = await ask('edit_picture', { version: at(shown), picture: 'g1', jobs: [{ op: 'hide', box: [0, 0, 300, 300], what: '얼굴' }] });
      assert.match(hidden, /바꿔 넣었습니다[\s\S]*image\//);
      await ask('undo_edit');
      step('다른 AI가 그림을 넣고 보고 가리기');

      // 올라간 글은 이 Mac의 사본만 바뀌고 블로그에는 아무것도 올라가지 않습니다.
      const live = [...repo.files.keys()].filter((n) => /^content\/posts\/article\/[^_].*\.md$/.test(n))[1];
      const commits = repo.commits.length;
      const post = await ask('read_page', { id: `https://vlmbuyd.github.io/posts/${encodeURIComponent(path.basename(live, '.md'))}/` });
      assert.match(post, /상태: 블로그에 올라간 글/);
      assert.match(await ask('edit_page', { version: at(post), edits: [{ do: 'insert', after: 0, markdown: 'TEST-LIVE-EDIT' }] }), /글쓴이가 6log에서 발행하면/);
      await wait(`document.querySelector('nav').innerText.includes('고치는 중')`);
      assert.match(await ask('list_pages', { limit: 5 }), /올라간 글을 고치는 중/);
      await ask('undo_edit', { id: live });
      assert.doesNotMatch(await ask('read_page', { id: live }), /TEST-LIVE-EDIT/);
      assert.equal(repo.commits.length, commits);
      child.kill();
      step('다른 AI가 올라간 글의 사본만 고치기');

      command('compose');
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

      await click('#editor-more');
      await click('#editor-thumbnail');
      await click('#thumb-doodle');
      await sees('Claude로 그려요');
      // 썸네일로 사진을 올리면 창의 카드와 글 머리에 바로 보이고, 빼면 낙서로 돌아옵니다.
      await click('#thumb-photo');
      await js(`(async () => {
        const c = Object.assign(document.createElement('canvas'), { width: 900, height: 600 });
        const g = c.getContext('2d'); g.fillStyle = '#c96f4a'; g.fillRect(0, 0, 900, 600);
        const d = new DataTransfer(); d.items.add(new File([await new Promise((ok) => c.toBlob(ok))], 'thumb.png', { type: 'image/png' }));
        document.getElementById('thumb-upload').dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, cancelable: true }));
      })()`);
      const thumbIn = (at) => `[...document.querySelectorAll('${at} img')].some((i) => i.src.startsWith('blob:') && i.naturalWidth === 900 && i.getBoundingClientRect().width > 60)`;
      await wait(thumbIn('[data-card-preview]'));
      await wait(thumbIn('button[aria-label="썸네일 바꾸기"]'));
      wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
      wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
      await wait(`!document.querySelector('[role="dialog"]')`);
      await shot('thumb-photo');
      await click('#editor-preview');
      await wait(thumbIn('[aria-label="미리보기"] header'));
      await click('#editor-preview');
      await click('button[aria-label="썸네일 바꾸기"]');
      await click('#thumb-remove');
      await wait(`!document.querySelector('[data-card-preview] img')`);
      wc.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
      wc.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
      await wait(`!document.querySelector('[role="dialog"]')`);
      step('썸네일 사진 올리기와 빼기');

      command('search');
      await wait(`document.getElementById('quick-open')`);
      await fill('quick-open', 'TEST-CHILD');
      await wait(`document.querySelector('#quick-list [aria-selected="true"]')?.innerText.includes('TEST-CHILD')`);
      await js(`document.getElementById('quick-open').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))`);
      await wait(`document.getElementById('title-input')?.value === 'TEST-CHILD'`);
      step('찾아서 열기');

      await tools();

      // 편집기에서 본 사진과 미리보기의 사진은 자리, 크기, 보이는 부분이 같아야 합니다.
      await kind('개발 글');
      await click('#template-clear');
      await fill('title-input', 'TEST-PHOTOS');
      await js(`(async () => {
        const db = await new Promise((ok, no) => { const r = indexedDB.open('blog-writer', 1); r.onsuccess = () => ok(r.result); r.onerror = no; });
        const id = { tall: 'aaaaaaaaaaa1', wide: 'aaaaaaaaaaa2' };
        for (const [name, w, h] of [['tall', 900, 1600], ['wide', 1600, 900]]) {
          const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
          c.getContext('2d').fillRect(0, 0, w, h);
          const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp'));
          await new Promise((ok, no) => { const t = db.transaction('images', 'readwrite'); t.objectStore('images').put({ id: id[name], draftId: 'TEST', name, blob, width: w, height: h }); t.oncomplete = ok; t.onabort = no; });
        }
        const photo = (name, photo = null) => ({ type: 'image', attrs: { src: 'draft-image:' + id[name], alt: name, photo } });
        const row = (...content) => ({ type: 'paragraph', content });
        const text = { type: 'paragraph', content: [{ type: 'text', text: '사이 글' }] };
        const film = { carousel: true };
        document.querySelector('.ProseMirror').editor.commands.setContent({ type: 'doc', content: [
          row(photo('tall')), text, row(photo('wide', { align: 'left' })), text, row(photo('tall'), photo('wide')), text,
          row(photo('tall'), photo('wide')), row(photo('wide')), text, row(photo('tall', film), photo('wide', film)), text,
          row(photo('wide', { width: 50, ratio: 16 / 9, crop: { x: 10, y: 10, width: 50, height: 80 } })), text,
        ] });
      })()`);
      const photos = (root) => js(`(() => {
        const root = document.querySelector(${JSON.stringify(root)}), style = getComputedStyle(root), left = root.getBoundingClientRect().left + parseFloat(style.paddingLeft);
        return [...root.querySelectorAll('img:not(.ProseMirror-separator)')].map((img) => {
          const a = img.getBoundingClientRect(), b = (img.closest('.photo-clip') ?? img).getBoundingClientRect();
          return [b.left - left, b.width, b.height, a.width, a.height, img.naturalWidth && 100 * a.width / a.height / (img.naturalWidth / img.naturalHeight)].map(Math.round);
        });
      })()`);
      const still = async (root) => {
        let last = '';
        await until('사진 자리 잡기', async () => {
          const now = JSON.stringify(await photos(root));
          const same = now === last && !now.includes(',0]') && JSON.parse(now).length === 10;
          last = now;
          return same;
        });
        return JSON.parse(last);
      };
      const inEditor = await still('.ProseMirror');
      await click('#editor-preview');
      await wait(`document.querySelectorAll('[aria-label="미리보기"] .prose img').length === 10`);
      await js(`document.querySelectorAll('[aria-label="미리보기"] .prose img').forEach((img) => { img.loading = 'eager'; })`);
      const inPreview = await still('[aria-label="미리보기"] .prose');
      inEditor.forEach((a, i) => assert.ok(a.every((v, k) => Math.abs(v - inPreview[i][k]) <= 2), `${i + 1}번째 사진이 다릅니다: 편집기 ${a}, 미리보기 ${inPreview[i]}`));
      await click('#editor-preview');
      step('편집기와 미리보기의 사진이 같은 크기로 보이기');

      // 미리보기로 바꾸거나 돌아와도 보던 문단이 화면의 같은 높이에 남습니다.
      await js(`document.querySelector('.ProseMirror').editor.commands.setContent({ type: 'doc', content: Array.from({ length: 60 }, (_, i) => ({ type: 'paragraph', content: [{ type: 'text', text: 'TEST-PLACE-' + i + '. ' + '읽던 자리를 확인하는 글입니다. '.repeat(9) }] })) })`);
      const height = (root) => js(`Math.round([...document.querySelectorAll(${JSON.stringify(root + ' p')})].find((p) => p.textContent.startsWith('TEST-PLACE-30.')).getBoundingClientRect().top)`);
      await js(`(() => { const p = [...document.querySelectorAll('.ProseMirror p')].find((x) => x.textContent.startsWith('TEST-PLACE-30.')); p.closest('[data-pane]').scrollTop += p.getBoundingClientRect().top - 300; })()`);
      await delay(400);
      const from = await height('.ProseMirror');
      await click('#editor-preview');
      await wait(`document.querySelectorAll('[aria-label="미리보기"] .prose p').length === 60`);
      await delay(500);
      const seenAt = await height('[aria-label="미리보기"] .prose');
      await click('#editor-preview');
      await wait(`document.querySelector('.ProseMirror')`);
      await delay(500);
      const again = await height('.ProseMirror');
      assert(from > 200 && Math.abs(seenAt - from) <= 2 && Math.abs(again - from) <= 2, `보던 자리가 옮겨졌습니다: ${from}, ${seenAt}, ${again}`);
      step('미리보기를 오가도 보던 자리 그대로');

      // 새 글을 올리면 내 페이지에서 나와 블로그 글의 제자리로 바로 들어갑니다.
      await kind('개발 글');
      await click('#template-clear');
      await fill('title-input', 'TEST-PUBLISHED');
      await fill('desc-input', '내 페이지에서 블로그 글로 옮겨 가는 글');
      await type('올리면 제자리로 갑니다.');
      const mine = `[...document.querySelectorAll('nav section')].find((x) => x.querySelector('header')?.innerText.includes('내 페이지'))`;
      await wait(`${mine}?.innerText.includes('TEST-PUBLISHED')`);
      await click('#editor-publish');
      await delay(400);
      await shot('publish-new');
      await click('#publish-confirm:not([disabled])');
      await until('새 글 커밋', () => repo.commits.length === 1);
      const fresh = [...repo.files.keys()].find((n) => n.startsWith('content/posts/article/') && repo.blobs.get(repo.files.get(n))?.toString().includes('올리면 제자리로 갑니다.'));
      assert(fresh, '개발 글의 자리에 파일이 생깁니다.');
      // 썸네일을 정하지 않고 올려도 이 글만의 일러스트가 같은 커밋에 함께 올라갑니다.
      const doodles = () => JSON.parse(repo.blobs.get(repo.files.get('src/data/doodles.json')).toString());
      const drawn = /^motif: (\S+)$/m.exec(repo.blobs.get(repo.files.get(fresh)).toString())?.[1];
      assert(drawn && /^color: \S+$/m.test(repo.blobs.get(repo.files.get(fresh)).toString()), '머리말에 새 낙서와 색이 적힙니다.');
      assert(doodles()[drawn]?.strokes.length >= 3, '낙서 모음에도 같은 이름으로 들어갑니다.');
      const drawings = Object.keys(doodles()).length;
      await wait(`document.getElementById('publish-drew')`);
      await wait(`document.querySelector('nav [data-fresh] [title="TEST-PUBLISHED"][aria-current="page"]')`);
      assert.equal(await js(`${mine}.innerText.includes('TEST-PUBLISHED')`), false);
      await delay(700);
      assert(await js(`(() => { const r = document.querySelector('nav [title="TEST-PUBLISHED"]').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; })()`), '새 자리가 보이는 데까지 넘깁니다.');
      await shot('published-place');
      repo.commits.length = 0;
      step('새 글을 올리면 블로그 글의 제자리로');

      // 올라간 글을 고쳐 확인 창 없이 바로 올립니다.
      const target = [...repo.files.keys()].find((n) => /^content\/posts\/article\/.+\.md$/.test(n) && !path.basename(n).startsWith('_'));
      command('write', `?open=${encodeURIComponent(target)}`);
      await wait(`document.getElementById('title-input')?.value && document.getElementById('title-input').value !== 'TEST-PUBLISHED' && document.getElementById('editor-publish')?.innerText.includes('다시')`);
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
      assert.equal(Object.keys(doodles()).length, drawings, '이미 그림이 있는 글은 다시 그리지 않습니다.');
      step('고친 글을 바로 발행하고 배포까지 확인');

      // 고치는 사이 다른 곳에서 같은 글이 먼저 올라가도 양쪽에서 고친 것이 모두 남습니다.
      const now = () => repo.blobs.get(repo.files.get(target)).toString();
      const elsewhere = (change) => {
        const buf = Buffer.from(change(now()));
        const sha = require('node:crypto').createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
        repo.blobs.set(sha, buf);
        repo.files.set(target, sha);
      };
      const upload = () => {
        wc.sendInputEvent({ type: 'keyDown', keyCode: 'Enter', modifiers: mods });
        wc.sendInputEvent({ type: 'keyUp', keyCode: 'Enter', modifiers: mods });
      };
      elsewhere((md) => md.replace(/^title: .*$/m, 'title: "[다른 곳] 먼저 고친 제목"'));
      await js(`document.querySelector('.ProseMirror').focus()`);
      await wc.insertText('겹쳐도 남는 고침이에요. ');
      await delay(300);
      upload();
      await until('합친 커밋', () => repo.commits.length === 2);
      assert(now().includes('title: "[다른 곳] 먼저 고친 제목"') && now().includes('겹쳐도 남는 고침이에요.'), '양쪽에서 고친 것이 모두 올라갑니다.');
      await wait(`document.getElementById('title-input').value === '[다른 곳] 먼저 고친 제목'`);
      await sees('다른 곳에서 먼저 고친 내용도 함께 담아 올렸어요');
      assert(await js(`document.querySelector('.ProseMirror').innerText.includes('겹쳐도 남는 고침이에요.')`));

      // 같은 자리를 다르게 고쳤을 때만 멈춰서 어디인지 보여 줍니다.
      elsewhere((md) => md.replace(/^title: .*$/m, 'title: "저장소에서 고친 제목"').replace(/^tags: .*$/m, 'tags: ["저장소 태그"]'));
      await fill('title-input', '내가 고친 제목');
      await delay(300);
      upload();
      await wait(`document.getElementById('publish-mine')`);
      await sees('저장소에서 고친 제목');
      assert.equal(repo.commits.length, 2);
      await delay(300);
      await shot('publish-clash');
      await click('#publish-mine');
      await until('내 글로 정한 커밋', () => repo.commits.length === 3);
      assert(now().includes('title: "내가 고친 제목"') && now().includes('tags: ["저장소 태그"]'), '겹친 곳만 내 글로 올립니다.');
      await js(`document.querySelector('[role="dialog"] button[aria-label="닫기"]')?.click()`);
      step('다른 곳에서 먼저 올라간 글과 합쳐서 발행');

      await visit('생각들');
      let site;
      await until('블로그 화면', () => (site = webContents.getAllWebContents().find((c) => c.getURL().startsWith('https://vlmbuyd.github.io/diary'))));
      await until('블로그 화면 그리기', () => site.executeJavaScript(`document.readyState === 'complete' && localStorage.getItem('site-editor:github-token') === 'desktop-session'`).catch(() => false));
      const covered = `document.querySelector('[data-chat]') && document.querySelector('section[aria-label="블로그 화면"] > div').style.backgroundImage.startsWith('url("data:image/jpeg')`;
      command('chat');
      await wait(covered);
      await until('블로그 화면을 사진으로 바꾸기', () => !win.contentView.children.some((v) => v.webContents === site));
      await wait(`document.querySelector('[data-chip="screen"]')?.innerText.includes('생각들')`);
      await shot('chat-diary');
      await click('[aria-label="채팅창 닫기"]');
      await until('블로그 화면이 돌아오기', () => win.contentView.children.some((v) => v.webContents === site));
      await delay(300);
      await shot('site-bar');
      const edge = await js(`(() => { const r = document.querySelector('[role="tablist"]').getBoundingClientRect(); const x = document.querySelector('[role="tab"][aria-selected="true"]').nextElementSibling.getBoundingClientRect(); return [x.left >= r.left, x.right <= r.right + 1]; })()`);
      assert.deepEqual(edge, [true, true], '탭이 가득 쌓여도 지금 탭의 닫는 단추까지 보입니다.');
      step('블로그 화면에서 열고 닫기');

      // 쓰던 일기를 다듬어 넣고 되돌립니다. 올리지는 않습니다.
      const count = repo.commits.length;
      // 가짜 블로그는 앱용 빌드라 일기 창이 없습니다. 블로그의 일기 창과 같은 이름표를 단 창을 띄워 씁니다.
      await site.executeJavaScript(`(() => {
        const box = document.createElement('dialog');
        box.innerHTML = '<input type="date" aria-label="일기 날짜" value="2026-01-01"><input aria-label="일기 제목"><textarea aria-label="일기 내용" rows="6"></textarea>';
        document.body.append(box);
        box.showModal();
        box.querySelector('textarea').focus();
      })()`);
      const field = (name) => site.executeJavaScript(`document.querySelector('dialog[open] [aria-label="${name}"]')?.value ?? null`).catch(() => null);
      await site.insertText('TEST-DIARY-BODY 원래');
      await until('일기 쓰기', async () => (await field('일기 내용')) === 'TEST-DIARY-BODY 원래');
      await delay(400);
      command('chat');
      await wait(covered);
      await wait(`document.querySelector('[data-chip="diary"]')`);
      await shot('diary-ask');
      await fill('assist-ask', '가볍게 정리해 줘');
      await click('aside form button[type="submit"]');
      await sees('TEST-DIARY-REPLY');
      assert.match(asked.at(-1).prompt, /<diary date="[\d-]+">[^]*TEST-DIARY-BODY 원래/);
      await button('일기에 넣기', '[data-chat]');
      await until('일기에 넣기', async () => (await field('일기 내용')) === 'TEST-DIARY-BODY 다듬음');
      await click('[aria-label="제목 바꾸기"]');
      await until('일기 제목', async () => (await field('일기 제목')) === 'TEST-DIARY-TITLE' && (await field('일기 내용')) === 'TEST-DIARY-BODY 다듬음');
      await delay(1200);
      await shot('diary-put');
      await js(`document.querySelector('[data-piece] [class*="linkBtn"]').click()`);
      await until('일기 되돌리기', async () => (await field('일기 내용')) === 'TEST-DIARY-BODY 원래');
      await click('[aria-label="제목 되돌리기"]');
      await until('일기 제목 되돌리기', async () => (await field('일기 제목')) === '');
      assert.equal(repo.commits.length, count);
      step('쓰던 일기를 다듬어 넣고 되돌리기');

      await visit('서재');
      await wait(`document.querySelector('[data-chip="screen"]')?.innerText.includes('서재') && document.querySelector('[data-chat]').innerText.includes('TEST-DIARY-REPLY')`, 15_000);
      await delay(1500);
      await shot('chat-shelf');
      await until('블로그 화면을 사진으로 바꾸기', () => !win.contentView.children.some((v) => v.webContents === site));
      await click('[aria-label="채팅창 닫기"]');
      await until('블로그 화면이 돌아오기', () => win.contentView.children.some((v) => v.webContents === site));
      step('서재로 옮겨도 이어지는 이야기');
      await site.executeJavaScript(`location.assign('/studio/write/?new&category=journal')`, true);
      await wait(`document.getElementById('title-input')?.value === ''`);
      step('블로그 화면에서 앱의 편집기로');

      command('sidebar');
      await wait(`!document.querySelector('nav[aria-label="작업 공간"]')`);
      // 창을 옮기는 자리에 깔린 단추는 Mac에서 눌리지 않습니다. 문서에서 가장 뒤에 있는 app-region 이 이깁니다.
      const stuck = await js(`(() => {
        const zones = [...document.querySelectorAll('*')].map((el) => ({ kind: getComputedStyle(el).getPropertyValue('-webkit-app-region'), r: el.getBoundingClientRect() })).filter((z) => z.kind === 'drag' || z.kind === 'no-drag');
        if (!zones.some((z) => z.kind === 'drag')) return ['끌 자리를 찾지 못했습니다'];
        return [...document.querySelectorAll('button')].filter((b) => b.offsetWidth).filter((b) => {
          const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
          return zones.filter((z) => x >= z.r.left && x <= z.r.right && y >= z.r.top && y <= z.r.bottom).at(-1)?.kind === 'drag';
        }).map((b) => b.getAttribute('aria-label') || b.innerText);
      })()`);
      assert.deepEqual(stuck, []);
      await click('#show-sidebar');
      await click('nav [title="TEST-NEW-TITLE"]');
      await wait(`document.getElementById('title-input')?.value === 'TEST-NEW-TITLE'`);
      await delay(300);
      wc.reload();
      await delay(800);
      await wait(`document.getElementById('title-input')?.value === 'TEST-NEW-TITLE' && document.querySelector('.ProseMirror').innerText.includes('TEST-CHANGED')`);
      command('chat');
      await wait(`document.querySelector('[data-chat]')?.innerText.includes('HOLD-ANSWER')`);
      step('다시 켜면 쓰던 페이지와 이야기에서 시작');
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
