// npm run build 뒤 node tests/diary-layout.mjs 로 실행합니다. 설치된 Chromium은 CHROME_PATH로 지정할 수 있습니다.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const day = '2026-11-24';
const file = 'content/notebook/' + day + '.md';
const origin = 'http://localhost:4377';

// 같은 높이에서도 마지막 낱말만 다음 줄로 이동할 수 있어서 줄마다 실제로 놓인 글자를 비교합니다.
function layout(paragraphs) {
  const range = document.createRange();
  return paragraphs.map(p => {
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    const lines = [];
    let top;
    while (walker.nextNode()) {
      const text = walker.currentNode;
      if (text.parentElement.closest('svg,[aria-hidden]')) continue;
      for (let i = 0; i < text.length; i++) {
        if (/\s/.test(text.data[i])) continue;
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const y = range.getBoundingClientRect().y;
        if (top === undefined || Math.abs(y - top) > 8) {
          lines.push('');
          top = y;
        }
        lines[lines.length - 1] += text.data[i];
      }
    }
    return { lines, height: p.offsetHeight, top: p.offsetTop };
  });
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  for (const width of [1280, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 860 }, reducedMotion: 'reduce' });
    // 정적 빌드와 로컬 원문만 읽습니다. 외부 요청과 쓰기는 모두 막습니다.
    await page.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() !== 'GET') return route.abort();
      if (url.origin === 'https://api.github.com') {
        const headers = { 'access-control-allow-origin': '*' };
        if (url.pathname === '/user') return route.fulfill({ headers, json: { login: 'vlmbuyd' } });
        if (url.pathname.endsWith('/contents/' + file)) {
          return route.fulfill({ headers, json: { content: readFileSync(file).toString('base64'), encoding: 'base64', sha: 'local' } });
        }
      }
      if (url.origin !== origin) return route.abort();
      const path = join('out', decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
      return existsSync(path) ? route.fulfill({ path }) : route.abort();
    });
    await page.addInitScript(() => localStorage.setItem('site-editor:github-token', 'local-test'));
    await page.goto(origin + '/diary/2026/#' + day, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const paragraphs = page.locator('[data-page-body] :is(p,li)');
    const last = page.locator('[data-page-entry="' + day + '"] [data-page-body] p').last();
    const before = await paragraphs.evaluateAll(layout);
    const target = await last.evaluateAll(layout);
    await page.locator('#owner-menu-toggle').click();
    await page.getByRole('button', { name: '이 페이지 고치기', exact: true }).click();
    await page.getByText('고칠 문구를 누르세요', { exact: true }).waitFor();
    const editing = await paragraphs.evaluateAll(layout);
    assert.equal(editing.length, before.length);
    editing.forEach((p, i) => assert.deepEqual(p, before[i], width + 'px, 문단 ' + i));
    await last.locator('[data-page-run]').first().click();
    await page.locator('main [role=textbox]').waitFor();
    assert.deepEqual(await last.evaluateAll(layout), target);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '취소', exact: true }).click();
    await page.locator('#owner-menu-toggle').waitFor();
    assert.deepEqual(await last.evaluateAll(layout), target);
    await page.close();
    console.log(width + 'px에서 ' + before.length + '개 문단을 확인했습니다.');
  }
} finally {
  await browser.close();
}
