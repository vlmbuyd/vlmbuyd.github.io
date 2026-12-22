/**
 * 소개 페이지와 첫 화면의 멈춘 그림을 뽑습니다. 움직임 줄이기 설정, WebGL 이 없는 기기, 스크립트가 없을 때, 그리고 첫 화면이 뜨는 순간에 보이는 그림입니다.
 * 인형(src/app/about/puppet), 첫 화면의 방(src/components/room)이나 장면을 고친 뒤 사이트를 띄워 두고 다시 뽑습니다.
 * 쓰는 법: node scripts/ink/stills.mjs [주소, 기본 http://localhost:3000]     첫 화면의 그림책만 뽑으려면 두 번째에 book 을, 작업실만 뽑으려면 room 을 적습니다.
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://localhost:3000';
/** 이야기의 몇 칸만 확인할 때. 예: OUT=/tmp node scripts/ink/stills.mjs http://localhost:3000 subway@0.7@9,bus */
const only = process.argv[3]?.split(',');
const out = new URL('../../public/about/', import.meta.url);
/** 첫 화면의 그림책(StoryTaster)에 실리는 칸. 차례는 src/data/about.ts 의 CHAPTERS 와 같습니다. */
const BOOK = ['classroom', 'laundry', 'watch', 'festival', 'leading', 'script', 'puzzle', 'bridge'];
/** 그림책에서는 독자를 기다리지 않고 저절로 흐르므로 더 이른 순간을 씁니다. */
const QUICK = { puzzle: [0.5, 10], bridge: [0.6, 10.6] };
/** 좋아하는 일 다섯 칸의 순간(초) */
const LIKES = [1.6, 3.5, 8, 5.5, 4.8];

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
// 소개 페이지의 이야기. 칸마다 [장면이 흘러간 정도, 흘려보낼 초]이고, 세로로 긴 화면의 그림은 -s 로 한 장 더 뽑습니다.
const TOON = {
  classroom: [0.5, 5], pad: [0.98, 5], game: [0.5, 9], faces: [0.7, 7], dorm: [0.62, 6], laundry: [0.5, 5], clock: [0.45, 2.2], nights: [0.5, 2], watch: [0.5, 1.2],
  festival: [0.3, 4], phone: [0.8, 4], lights: [0.58, 4], learning: [0.5, 9.5], leading: [0.5, 2.6], script: [1, 12], share: [0.5, 3.6],
  subway: [0.24, 3.9], route: [0.97, 21], bus: [0.9, 4.7], screen: [0.4, 4.9], puzzle: [0.5, 17], talk: [0.5, 1.7], bridge: [0.6, 13.4], twice: [0.6, 6],
};
/** 칸 하나를 정한 만큼 흘려보낸 뒤 webp 로 돌려받습니다. */
const drawn = (p, name, u, seconds) =>
  p.locator(`[data-panel="${name}"] canvas`).evaluate(
    (canvas, detail) =>
      new Promise((ok) => {
        const done = (url) => {
          const im = new Image();
          im.onload = () => {
            const to = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height });
            to.getContext('2d').drawImage(im, 0, 0);
            ok(to.toDataURL('image/webp', 0.76).split(',')[1]);
          };
          im.src = url;
        };
        canvas.dispatchEvent(new CustomEvent('ink-still', { detail: { ...detail, done } }));
      }),
    { u, seconds },
  );
const book = async () => {
  const p = await browser.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1.75 });
  await p.goto(`${base}/`, { waitUntil: 'load' });
  await p.evaluate(() => document.getElementById('story').scrollIntoView());
  await p.waitForSelector('#story[data-drawn="true"]', { timeout: 60000 });
  for (const [i, name] of BOOK.entries()) writeFileSync(new URL(`still-${i + 1}.webp`, out), Buffer.from(await drawn(p, name, ...(QUICK[name] ?? TOON[name])), 'base64'));
  await p.close();
};
const toons = async (width, height, tail) => {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: tail ? 2 : 1.25 });
  await p.goto(`${base}/about/#story-1`, { waitUntil: 'load' });
  await p.waitForSelector('dialog [data-live]', { timeout: 60000 });
  await p.addStyleTag({ content: 'dialog section { display: block !important; }' });
  for (const asked of only ?? Object.keys(TOON)) {
    const [name, ...at] = asked.split('@');
    const [u, seconds] = at.length ? at.map(Number) : TOON[name];
    const data = await drawn(p, name, u, seconds);
    writeFileSync(only ? `${process.env.OUT ?? '.'}/${asked}${tail}.webp` : new URL(`toon/still-${name}${tail}.webp`, out), Buffer.from(data, 'base64'));
  }
  await p.close();
};
const room = only?.[0] === 'room';
if (only?.[0] === 'book') {
  await book();
  process.exit(await browser.close());
}
if (!room) await Promise.all([toons(1280, 860, ''), toons(390, 844, '-s'), only || book()]);
if (only && !room) process.exit(await browser.close());

const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await page.goto(`${base}/about/`, { waitUntil: 'networkidle' });

/** 흘려보낸 뒤 그림 칸(w x h, 낙서 칸 기준 왼쪽 위가 x, y)만 잘라 webp 로 돌려받습니다. */
const shot = (selector, seconds, cut, size) =>
  page.evaluate(
    ([selector, seconds, cut, size]) =>
      new Promise((ok) => {
        const canvas = document.querySelector(selector);
        const done = (url, box) => {
          const im = new Image();
          im.onload = () => {
            const r = canvas.width / canvas.clientWidth;
            const to = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1] });
            to.getContext('2d').drawImage(im, (box.x + cut.x * box.k) * r, (box.y + cut.y * box.k) * r, cut.w * box.k * r, cut.h * box.k * r, 0, 0, size[0], size[1]);
            ok(to.toDataURL('image/webp', 0.82).split(',')[1]);
          };
          im.src = url;
        };
        canvas.dispatchEvent(new CustomEvent('ink-still', { detail: { seconds, done } }));
      }),
    [selector, seconds, cut, size],
  );
const save = (name, data) => writeFileSync(new URL(`still-${name}.webp`, out), Buffer.from(data, 'base64'));

/** 첫 화면: 작업실의 사람과 화면, 고양이를 뽑습니다. */
const desk = async () => {
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-live] canvas');
  const still = await shot('[data-mood] canvas[aria-hidden]', 0.6, { x: (640 - 1320) / 2.6, y: (380 - 1262) / 2.6, w: 1370 / 2.6, h: 950 / 2.6 }, [1370, 950]);
  writeFileSync(new URL('../../public/home/night-still.webp', import.meta.url), Buffer.from(still, 'base64'));
};

if (room) {
  await desk();
  process.exit(await browser.close());
}
await page.waitForSelector('[data-live]');
save('cover', await shot('header > canvas', 0.2, { x: -21, y: -880 / 6, w: 195, h: 920 / 6 }, [1170, 920]));

await desk();

await page.goto(`${base}/about/`, { waitUntil: 'networkidle' });
const likes = page.locator('[data-cell]');
for (const [i, seconds] of LIKES.entries()) {
  await likes.nth(i).scrollIntoViewIfNeeded();
  await page.waitForSelector('[data-live] > canvas');
  await page.waitForTimeout(400);
  const cut = await likes.nth(i).evaluate(
    (cell, [i, seconds]) => {
      const canvas = cell.closest('[data-live]').querySelector(':scope > canvas');
      canvas.dispatchEvent(new CustomEvent('ink-pose', { detail: [i, seconds] }));
      const [a, b] = [cell.getBoundingClientRect(), canvas.getBoundingClientRect()];
      return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
    },
    [i, seconds],
  );
  save(`like-${i + 1}`, await shot('[data-live]:has([data-cell]) > canvas', 0, cut, [680, 540]));
}
await browser.close();
