/**
 * 글 카드가 깨지지 않는지 빌드한 화면을 브라우저로 열어 실제 크기로 잽니다. (npm run build 뒤에 npm run check:cards)
 *
 * 1. 지금 올라가 있는 글로: 글자가 카드 밖으로 나가거나, 그림과 겹치거나, 그림이 카드 밖으로 밀리지 않는지 봅니다.
 * 2. 앞으로 올릴 글을 대신해: 모든 카드의 제목, 설명, 태그를 아주 긴 말로 바꿔 넣고 같은 것을 다시 봅니다.
 *
 * 카드에는 data-card 를, 그 안의 글 칸과 그림에는 data-card-part="text" 와 "art" 를 답니다. 새 카드 모양을 만들면 이 표시부터 답니다.
 * 하나라도 어긋나면 배포를 멈춥니다. 핵심 태그가 말줄임으로 잘리는 것은 모양이 깨진 게 아니라서 알려 주기만 합니다.
 */
import { once } from 'node:events';
import { globSync, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const out = fileURLToPath(new URL('../out/', import.meta.url));
if (!existsSync(join(out, 'index.html'))) throw new Error('out 폴더가 없습니다. npm run build를 먼저 실행해 주세요.');

const project = globSync(join(out, 'projects/*/index.html')).map((f) => f.slice(out.length - 1).replace(/index\.html$/, ''));
const PAGES = ['/', '/posts/', '/posts/all/', '/posts/all/?s=woowa', ...project];
/** 카드 칸 수가 바뀌는 폭의 앞뒤를 함께 봅니다. */
const WIDTHS = [1440, 1180, 1101, 1024, 820, 721, 390, 340];

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), process.platform === 'darwin' ? 'Library/Caches' : '.cache', 'ms-playwright');
  return globSync(join(cache, 'chromium_headless_shell-*/*/{chrome-headless-shell,headless_shell}')).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))[0];
}

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.json': 'application/json',
};
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = resolve(out, '.' + path, path.endsWith('/') ? 'index.html' : '');
    if (!file.startsWith(out)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});

/** 브라우저 안에서 카드를 잽니다. */
function measure(stress) {
  const TITLE = '관심사를 나누고 또 나눠도 여전히 찜찜했던 함수를 처음부터 다시 정의해 보며 배운 것들을 남기는 아주 긴 제목 (feat. TypeScriptAndReactServerComponents)';
  const DESC = '설명이 아주 길어져도 카드의 높이와 그림 자리는 그대로 있어야 합니다. '.repeat(6);
  const problems = [];
  const cut = new Set();
  const cards = [...document.querySelectorAll('[data-card]')];
  if (stress)
    for (const card of cards) {
      card.querySelectorAll('h3').forEach((el) => (el.textContent = TITLE));
      card.querySelectorAll('[data-card-part="text"] h3 + p').forEach((el) => (el.textContent = DESC));
      card.querySelectorAll('.hashtags li').forEach((el, i) => (el.lastChild.textContent = i ? 'ReactServerComponents' : '함수형 프로그래밍과 관심사 분리'));
    }
  let seen = 0;
  for (const card of cards) {
    // 기울기와 떠오르는 움직임을 뺀 자리로 잽니다.
    const c = card.getBoundingClientRect();
    if (c.width < 60 || c.height < 60 || getComputedStyle(card).visibility === 'hidden') continue;
    // 책등처럼 접어 둔 칸의 카드는 펼쳤을 때 다시 봅니다.
    if (card.closest('[data-slot]:not([data-active])')) continue;
    seen++;
    const name = (card.querySelector('h3')?.textContent ?? '').slice(0, 24);
    const arts = [...card.querySelectorAll('[data-card-part="art"]')].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height);
    for (const a of arts)
      if (a.left < c.left - 1 || a.right > c.right + 1 || a.top < c.top - 1 || a.bottom > c.bottom + 1) problems.push(`"${name}" 그림이 카드 밖으로 나갔습니다.`);
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim() || node.parentElement.closest('svg, [data-card-part="art"]')) continue;
      range.selectNodeContents(node);
      // 말줄임으로 가려진 줄은 빼고, 눈에 보이는 부분만 셉니다.
      let clip = { left: -1e6, right: 1e6, top: -1e6, bottom: 1e6 };
      for (let el = node.parentElement; el !== card; el = el.parentElement)
        if (getComputedStyle(el).overflowX !== 'visible') {
          const b = el.getBoundingClientRect();
          clip = { left: Math.max(clip.left, b.left), right: Math.min(clip.right, b.right), top: Math.max(clip.top, b.top), bottom: Math.min(clip.bottom, b.bottom) };
        }
      for (const r of range.getClientRects()) {
        const v = { left: Math.max(r.left, clip.left), right: Math.min(r.right, clip.right), top: Math.max(r.top, clip.top), bottom: Math.min(r.bottom, clip.bottom) };
        if (v.right - v.left < 2 || v.bottom - v.top < 2) continue;
        const word = node.textContent.trim().slice(0, 16);
        if (v.left < c.left + 6 || v.right > c.right - 6 || v.top < c.top + 4 || v.bottom > c.bottom - 6) problems.push(`"${name}" 글자(${word})가 카드 끝에 닿거나 잘립니다.`);
        if (arts.some((a) => v.left < a.right - 3 && v.right > a.left + 3 && v.top < a.bottom - 3 && v.bottom > a.top + 3)) problems.push(`"${name}" 글자(${word})가 그림과 겹칩니다.`);
      }
    }
    card.querySelectorAll('.hashtags li').forEach((li) => li.scrollWidth > li.clientWidth + 1 && cut.add(li.textContent));
  }
  return { seen, problems: [...new Set(problems)], cut: [...cut] };
}

const executablePath = chromePath();
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
const problems = [];
const cut = new Set();
let total = 0;
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const queue = [...PAGES];
  const run = async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce', locale: 'ko-KR' });
    await page.route('**/*', (route) => (new URL(route.request().url()).origin === origin ? route.continue() : route.abort()));
    for (let path; (path = queue.shift()); ) {
      await page.setViewportSize({ width: WIDTHS[0], height: 900 });
      await page.goto(origin + path);
      await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important}' });
      // 더 꺼내야 나오는 글까지 모두 펼친 뒤에 잽니다.
      await page.evaluate(async () => {
        await document.fonts.ready;
        for (let i = 0; i < 40; i++) {
          const more = document.querySelector('#shelves button[aria-busy], #shelves button[class*="loader"]');
          if (!more) break;
          more.click();
          await new Promise((done) => setTimeout(done, 60));
        }
      });
      for (const stress of [false, true])
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
          const got = await page.evaluate(measure, stress);
          total += got.seen;
          problems.push(...got.problems.map((p) => `${decodeURI(path)} ${width}px${stress ? ' (긴 글 시험)' : ''}: ${p}`));
          if (!stress) got.cut.forEach((t) => cut.add(t));
        }
    }
    await page.close();
  };
  await Promise.all([run(), run(), run()]);
} finally {
  server.close();
  await browser.close();
}
if (cut.size) console.warn(`말줄임으로 잘리는 핵심 태그가 있습니다. 짧은 말로 바꿔 주세요: ${[...cut].join(', ')}`);
if (problems.length) {
  console.error(problems.slice(0, 40).join('\n'));
  console.error(`카드 모양이 깨지는 곳이 ${problems.length}군데 있습니다.`);
  process.exitCode = 1;
} else if (!total) {
  console.error('잰 카드가 없습니다. data-card 표시가 사라졌는지 확인해 주세요.');
  process.exitCode = 1;
} else console.log(`카드 ${total}장을 쟀습니다. 넘치거나 겹치는 카드가 없습니다.`);
