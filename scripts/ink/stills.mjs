/**
 * 소개 페이지와 첫 화면의 멈춘 그림을 뽑습니다. 움직임 줄이기 설정, WebGL 이 없는 기기, 스크립트가 없을 때, 그리고 첫 화면이 뜨는 순간에 보이는 그림입니다.
 * 인형(src/app/about/puppet), 첫 화면의 방(src/components/room)이나 장면을 고친 뒤 사이트를 띄워 두고 다시 뽑습니다.
 * 쓰는 법: node scripts/ink/stills.mjs [주소, 기본 http://localhost:3000]
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://localhost:3000';
const out = new URL('../../public/about/', import.meta.url);
/** 장면마다 이야기가 가장 잘 보이는 순간(초) */
const AT = [11.6, 4, 4.4, 5, 8.6, 9.9, 10.6, 4];
/** 좋아하는 일 다섯 칸의 순간(초) */
const LIKES = [1.6, 3.5, 8, 5.5, 4.8];

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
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

await page.waitForSelector('[data-live]');
save('cover', await shot('header > canvas', 0.2, { x: -21, y: -880 / 6, w: 195, h: 920 / 6 }, [1170, 920]));

// 첫 화면: 작업실의 사람과 책상을 뽑고, 이야기 맛보기 여덟 장을 이어서 뽑습니다.
await page.goto(`${base}/`, { waitUntil: 'networkidle' });
await page.waitForSelector('[data-live] canvas');
const room = await shot('[data-mood] canvas', 0.6, { x: (640 - 1150) / 4.2, y: (30 - 1200) / 4.2, w: 1760 / 4.2, h: 1260 / 4.2 }, [1760, 1260]);
writeFileSync(new URL('../../public/home/room-still.webp', import.meta.url), Buffer.from(room, 'base64'));
await page.evaluate(() => document.querySelector('[data-awake]').scrollIntoView());
for (const [i, seconds] of AT.entries()) {
  await page.locator('[data-awake] nav span button').nth(i).click();
  await page.waitForTimeout(1700);
  save(i + 1, await shot('[data-awake] > canvas', seconds, { x: 0, y: 0, w: 520, h: 420 }, [1040, 840]));
}

// 소개 페이지의 웹툰. 칸마다 [내려 본 만큼, 흘려보낼 초]이고, 좁은 화면에서 모양이 달라지는 칸은 -s 로 한 장 더 뽑습니다.
const TOON = {
  classroom: [0.5, 5], game: [0.5, 9], faces: [0.62, 3], dorm: [0.62, 6], laundry: [0.5, 5], nights: [0.5, 2], watch: [0.5, 1.2], festival: [0.62, 5], lights: [0.58, 4],
  learning: [0.5, 1], leading: [0.5, 2.6], script: [0.5, 2], share: [0.5, 4], puzzle: [0.5, 17], talk: [0.5, 1.7], bridge: [0.5, 5], twice: [0.6, 6], yarn: [0.5, 3.6],
};
const toons = async (width, height, tail) => {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: tail ? 2 : 1.25 });
  await p.goto(`${base}/about/`, { waitUntil: 'networkidle' });
  for (const [name, [u, seconds]] of Object.entries(TOON)) {
    const cell = p.locator(`[data-panel="${name}"]`);
    if (tail && !(await cell.locator('source').count())) continue;
    await cell.evaluate((el, u) => {
      const r = el.getBoundingClientRect();
      window.scrollTo({ top: scrollY + r.top - innerHeight + u * (innerHeight + r.height), behavior: 'instant' });
    }, u);
    await p.waitForSelector(`[data-panel="${name}"][data-live]`);
    const data = await cell.locator('canvas').evaluate(
      (canvas, seconds) =>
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
          canvas.dispatchEvent(new CustomEvent('ink-still', { detail: { seconds, done } }));
        }),
      seconds,
    );
    writeFileSync(new URL(`toon/still-${name}${tail}.webp`, out), Buffer.from(data, 'base64'));
  }
  await p.close();
};
await Promise.all([toons(1280, 860, ''), toons(390, 844, '-s')]);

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
