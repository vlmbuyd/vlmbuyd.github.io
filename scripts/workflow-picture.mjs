// 워크플로우 그림(src/components/cases/WorkflowMap.tsx)을 찍어 사례 본문에 넣는 그림으로 저장합니다. 그림을 고치면 다시 찍어 두 곳을 맞춥니다.
// 사이트를 띄운 뒤: node scripts/workflow-picture.mjs http://localhost:3000
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const base = process.argv[2] ?? 'http://localhost:3000';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await browser.newPage({ viewport: { width: 1000, height: 500 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await page.goto(`${base}/portfolio/daangn/`, { waitUntil: 'networkidle' });
await page.evaluate(async () => {
  await document.fonts.ready;
  const map = document.querySelector('svg[aria-label^="기능 요청"]');
  const sheet = document.createElement('div');
  sheet.style.cssText = 'position:fixed;inset:0;z-index:99999;--bg:#191715;background:var(--bg)';
  map.style.cssText = 'position:absolute;left:27px;top:22.5px;width:945px;min-width:0;max-width:none;height:auto';
  sheet.append(map);
  document.body.append(sheet);
});
await page.waitForTimeout(400);
const shot = await page.screenshot({ clip: { x: 0, y: 0, width: 1000, height: 408.5 } });
await sharp(shot)
  .resize(2000, 817)
  .webp({ quality: 88 })
  .toFile(new URL('../public/archive/knot/workflow-flow.webp', import.meta.url).pathname);
await browser.close();
