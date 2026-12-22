/**
 * README 의 블로그 그림을 다시 찍습니다. (npm run build 뒤에 npm run readme:shots)
 *
 * 스크롤은 화면을 녹화하지 않고 한 장씩 자리를 옮겨 가며 찍습니다. 컴퓨터가 느려도 장면이 빠지지 않아 끊기지 않습니다.
 * 앱 그림(docs/app*.webp)은 npm --prefix desktop run shots 로 찍습니다.
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { openSite } from './out-site.mjs';

const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const VIEW = { width: 1200, height: 720 };
const FRAME = 33;
/** 처음 화면에서 멈춰 볼 곳. 없는 곳은 건너뜁니다. */
const STOPS = ['지금 만드는 프로젝트', '글', '걸어온 길'];

const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const settle = async (page) => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((done) => setTimeout(done, 200));
    }
    scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(1500);
};

mkdirSync(docs, { recursive: true });
const site = await openSite();
const open = async (path, options) => {
  const page = await site.newPage({ viewport: VIEW, colorScheme: 'dark', ...options });
  await page.goto(site.origin + path);
  await settle(page);
  return page;
};

async function tour() {
  const page = await open('/', { reducedMotion: 'reduce' });
  const stops = await page.evaluate((names) => {
    const last = document.documentElement.scrollHeight - innerHeight;
    return names.flatMap((name) => {
      const h = [...document.querySelectorAll('main h2')].find((el) => el.innerText.trim() === name);
      return h ? [Math.min(last, Math.round(h.getBoundingClientRect().top + scrollY - 110))] : [];
    });
  }, STOPS);
  const frames = [];
  const delay = [];
  const shoot = async (y, ms) => {
    await page.evaluate((top) => new Promise((done) => {
      scrollTo({ top, behavior: 'instant' });
      requestAnimationFrame(() => requestAnimationFrame(done));
    }), y);
    frames.push(await page.screenshot({ type: 'png' }));
    delay.push(ms);
  };
  let at = 0;
  await shoot(0, 1800);
  for (const to of [...stops, 0]) {
    const steps = to === 0 ? 40 : 34;
    for (let i = 1; i < steps; i++) await shoot(Math.round(at + (to - at) * ease(i / steps)), FRAME);
    at = to;
    await shoot(to, to === 0 ? FRAME : 1700);
  }
  await sharp(frames, { join: { animated: true } }).webp({ quality: 64, effort: 4, loop: 0, delay, minSize: true }).toFile(docs + 'blog.webp');
  await page.close();
}

async function still(path, name) {
  const page = await open(path, { deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await sharp(await page.screenshot({ type: 'png' })).resize({ width: 1400 }).webp({ quality: 84, effort: 6 }).toFile(docs + name);
  await page.close();
}

try {
  await Promise.all([tour(), still('/posts/', 'posts.webp'), still('/shelf/', 'shelf.webp')]);
} finally {
  await site.close();
}
console.log('docs 에 블로그 그림을 다시 찍었습니다.');
