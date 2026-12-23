/** 빌드한 화면(out)을 이 기기 안에서만 열어 브라우저로 봅니다. check-cards 와 readme-shots 가 함께 씁니다. */
import { once } from 'node:events';
import { existsSync, globSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

export const out = fileURLToPath(new URL('../out/', import.meta.url));
if (!existsSync(join(out, 'index.html'))) throw new Error('out 폴더가 없습니다. npm run build를 먼저 실행해 주세요.');

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), process.platform === 'darwin' ? 'Library/Caches' : '.cache', 'ms-playwright');
  return globSync(join(cache, 'chromium_headless_shell-*/*/{chrome-headless-shell,headless_shell}')).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))[0];
}

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.json': 'application/json',
};

/** 바깥 주소로는 요청을 보내지 않는 페이지를 여는 newPage 를 함께 줍니다. */
export async function openSite({ args = [] } = {}) {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = resolve(out, '.' + path, path.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(out)) return res.writeHead(404).end();
      // 다 읽은 뒤에 응답을 시작합니다. 없는 파일이면 아래에서 404로 답합니다.
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(data);
    } catch {
      // 응답을 이미 시작했다면 다시 머리를 쓰지 않고 끊기만 합니다. 두 번 답하면 서버가 꺼집니다.
      if (res.headersSent) res.destroy();
      else res.writeHead(404).end();
    }
  });
  const executablePath = chromePath();
  const browser = await chromium.launch({ args, ...(executablePath ? { executablePath } : { channel: 'chrome' }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  return {
    origin,
    async newPage(options) {
      const page = await browser.newPage({ locale: 'ko-KR', ...options });
      await page.route('**/*', (route) => (new URL(route.request().url()).origin === origin ? route.continue() : route.abort()));
      return page;
    },
    async close() {
      server.close();
      await browser.close();
    },
  };
}
