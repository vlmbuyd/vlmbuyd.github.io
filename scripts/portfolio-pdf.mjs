import assert from 'node:assert/strict';
import { once } from 'node:events';
import { globSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const out = fileURLToPath(new URL('../out/', import.meta.url));
const output = join(out, 'portfolio/kim-yean-knot.pdf');
const site = 'https://vlmbuyd.github.io';
const a4 = { width: 794, height: 1123 }; // 210 × 297 mm, 96 CSS px/in

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), process.platform === 'darwin' ? 'Library/Caches' : '.cache', 'ms-playwright');
  const shells = globSync(join(cache, 'chromium_headless_shell-*/*/{chrome-headless-shell,headless_shell}'));
  return shells.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))[0];
}

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.avif': 'image/avif',
};
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, site).pathname);
    const file = resolve(out, '.' + path, path.endsWith('/') ? 'index.html' : '');
    if (!file.startsWith(out) || !mime[extname(file)]) return res.writeHead(404).end();
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] }).end(data);
  } catch {
    res.writeHead(404).end();
  }
});

async function print(browser, origin) {
  // 정적 HTML만 인쇄합니다. 방문 통계나 화면 효과를 실행하지 않습니다.
  const page = await browser.newPage({ javaScriptEnabled: false, locale: 'ko-KR', viewport: a4 });
  await page.emulateMedia({ media: 'print', colorScheme: 'light', reducedMotion: 'reduce' });
  await page.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const response = await page.goto(origin + '/portfolio/');
  assert(response.ok(), 'out/portfolio/index.html이 없습니다. npm run build를 먼저 실행해 주세요.');

  // 포트폴리오를 다시 다듬는 동안(src/data/site.ts 의 PORTFOLIO_OPEN)에는 배포 화면에 안내만 있고
  // 내려받기 링크도 없으니 PDF를 만들지 않고 넘어갑니다. 열려 있는데 쪽이 없으면 아래에서 그대로 멈춥니다.
  const closed = await page.evaluate(() =>
    !document.querySelector('.pf-sheet') && /noindex/.test(document.querySelector('meta[name="robots"]')?.content ?? ''));
  if (closed) {
    console.log('포트폴리오를 다듬는 중이라 PDF 만들기를 건너뜁니다.');
    return;
  }

  const sizes = await page.evaluate(async (site) => {
    document.documentElement.dataset.theme = 'light';
    for (const link of document.querySelectorAll('a[href]')) {
      if (link.origin === location.origin) link.href = site + link.pathname + link.search + link.hash;
    }
    const images = [...document.querySelectorAll('.pf-sheet img')];
    await Promise.all(images.map((img) => {
      img.loading = 'eager';
      return img.decode().catch(() => { throw new Error('이미지를 읽지 못했습니다. ' + img.src); });
    }));
    const fonts = await document.fonts.load('16px "Pretendard Variable"', '김예안 포트폴리오');
    await document.fonts.ready;
    if (!fonts.length || [...document.fonts].some((face) => face.status === 'error')) throw new Error('인쇄용 글꼴을 읽지 못했습니다.');
    return [...document.querySelectorAll('.pf-sheet')].map((el) => ({
      width: el.offsetWidth, height: el.offsetHeight, contentWidth: el.scrollWidth, contentHeight: el.scrollHeight,
    }));
  }, site);
  assert(sizes.length, '인쇄할 .pf-sheet가 없습니다.');
  // 넘치는 쪽을 한 번에 모두 알려 줘서, 여러 쪽을 고칠 때 빌드를 여러 번 돌리지 않게 합니다.
  const problems = sizes.flatMap(({ width, height, contentWidth, contentHeight }, i) => [
    ...(Math.abs(width - a4.width) <= 2 && height >= a4.height - 8 && height <= a4.height + 1 ? [] : [`${i + 1}쪽 크기를 확인해 주세요. ${width} × ${height}px`]),
    ...(contentWidth <= width + 1 && contentHeight <= height + 1 ? [] : [`${i + 1}쪽 본문이 넘칩니다. ${contentWidth} × ${contentHeight}px`]),
  ]);
  assert(!problems.length, `${problems.join('\n')}\n(쪽마다 높이 ${sizes.map((s) => s.height).join(', ')}px, A4는 ${a4.height}px)`);

  // 인쇄용 한글 머리말이 시스템 글꼴로 대체되면 Linux에서는 빈 사각형으로 남습니다.
  const session = await page.context().newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root } = await session.send('DOM.getDocument');
  const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '.pf-folio > span' });
  assert.equal(nodeIds.length, sizes.length * 2, '머리말의 장 제목과 이름을 확인해 주세요.');
  for (const nodeId of nodeIds) {
    const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
    assert(fonts.some((font) => font.isCustomFont && /Pretendard/i.test(font.familyName)), '머리말에 본문 한글 글꼴이 적용되지 않았습니다.');
  }
  await session.detach();

  const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  const body = pdf.toString('latin1');
  // Chromium이 기록한 페이지 객체를 세어 빈 쪽이나 쪽 나눔이 생긴 경우 배포를 중단합니다.
  assert.equal(body.match(/\/Type\s*\/Page\b/g)?.length, sizes.length, 'PDF 쪽수가 원본과 다릅니다.');
  assert(body.includes('/ToUnicode'), 'PDF에 검색 가능한 텍스트가 없습니다.');
  assert(!body.includes(origin), 'PDF에 로컬 주소가 남았습니다.');
  await writeFile(output, pdf);
  console.log(`포트폴리오 ${sizes.length}쪽을 저장했습니다. ${output}`);
}

const executablePath = chromePath();
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  await print(browser, 'http://127.0.0.1:' + server.address().port);
} finally {
  server.close();
  await browser.close();
}
