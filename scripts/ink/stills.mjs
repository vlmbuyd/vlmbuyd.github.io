/**
 * 소개 페이지와 첫 화면의 멈춘 그림을 뽑습니다. 움직임 줄이기 설정, WebGL 이 없는 기기, 스크립트가 없을 때, 그리고 첫 화면이 뜨는 순간에 보이는 그림입니다.
 * 인형(src/app/about/puppet), 첫 화면(src/components/room)이나 장면을 고친 뒤 사이트를 띄워 두고 다시 뽑습니다.
 * 쓰는 법: node scripts/ink/stills.mjs [주소, 기본 http://localhost:3000]     첫 화면만 뽑으려면 두 번째에 room 을, 일기 책 한 권의 이야기만 뽑으려면 military 처럼 책 이름을 적습니다.
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://localhost:3000';
/** 이야기의 몇 칸만 확인할 때. 예: OUT=/tmp node scripts/ink/stills.mjs http://localhost:3000 subway@0.7@9,bus */
const book = ['military', 'woowacourse', 'jobhunt'].find((id) => id === process.argv[3]);
const only = book ? undefined : process.argv[3]?.split(',');
const out = new URL('../../public/about/', import.meta.url);

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
// 소개 페이지의 이야기. 칸마다 [장면이 흘러간 정도, 흘려보낼 초]이고, 세로로 긴 화면의 그림은 -s 로 한 장 더 뽑습니다.
const TOON = {
  classroom: [0.5, 5], pad: [0.98, 5], game: [0.5, 9], faces: [0.7, 7], dorm: [0.62, 6], laundry: [0.5, 5], clock: [0.45, 2.2], nights: [0.5, 2], watch: [0.5, 1.2],
  festival: [0.3, 4], phone: [0.8, 4], lights: [0.58, 4], learning: [0.5, 9.5], leading: [0.5, 2.6], script: [1, 12], share: [0.5, 3.6],
  subway: [0.24, 3.9], route: [0.97, 21], bus: [0.9, 4.7], screen: [0.4, 4.9], puzzle: [0.5, 17], talk: [0.5, 1.7], beside: [0.6, 23], reach: [0.6, 9.4], twice: [0.8, 9.8],
};
/** 시기별 일기 책의 이야기(src/app/diary/story). 책마다 그 책의 페이지를 열어 뽑습니다. */
const TALES = {
  military: { feast: [0.4, 3], blossom: [0.6, 5.4], march: [0.62, 8], choco: [0.7, 9], cctv: [0.4, 4], leave: [0.8, 8.4], snow: [0.2, 1.8], trust: [0.3, 5] },
  woowacourse: { drop: [0.5, 9.6], pairup: [0.5, 6], launch: [0.6, 9.4], techtalk: [0.6, 7], booth: [0.6, 9], cloud: [0.4, 6] },
  jobhunt: { pile: [0.5, 5], heading: [0.6, 11], coffee: [0.6, 9.2], basis: [0.6, 8], writing: [0.7, 11] },
};
const SETS = [...(book ? [] : [['/about/', TOON]]), ...Object.entries(TALES).filter(([id]) => !book || id === book).map(([id, set]) => [`/diary/books/${id}/`, set])];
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
const toons = async (width, height, tail, [path, set]) => {
  const names = only ? only.filter((q) => set[q.split('@')[0]]) : Object.keys(set);
  if (!names.length) return;
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: tail ? 2 : 1.25 });
  await p.goto(`${base}${path}#story-1`, { waitUntil: 'load' });
  await p.waitForSelector('dialog [data-live]', { timeout: 60000 });
  await p.addStyleTag({ content: 'dialog section { display: block !important; }' });
  for (const asked of names) {
    const [name, ...at] = asked.split('@');
    const [u, seconds] = at.length ? at.map(Number) : set[name];
    const data = await drawn(p, name, u, seconds);
    writeFileSync(only ? `${process.env.OUT ?? '.'}/${asked}${tail}.webp` : new URL(`toon/still-${name}${tail}.webp`, out), Buffer.from(data, 'base64'));
  }
  await p.close();
};
const room = only?.[0] === 'room';
if (!room) for (const set of SETS) await Promise.all([toons(1280, 860, '', set), toons(390, 844, '-s', set)]);
if ((only || book) && !room) process.exit(await browser.close());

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

/** 첫 화면: 뒤의 배경과 앞의 사람, 고양이를 겹쳐 뽑습니다. 캔버스는 그린 순간에만 읽을 수 있어 done 안에서 배경을 먼저 옮겨 둡니다. */
const home = async () => {
  await page.goto(`${base}/`, { waitUntil: 'load' });
  await page.waitForSelector('[data-live] canvas[data-front]', { timeout: 60000 });
  const still = await page.evaluate(
    () =>
      new Promise((ok) => {
        const [rear, front, stage] = ['rear', 'front', 'stage'].map((k) => document.querySelector(`[data-${k}]`));
        const to = Object.assign(document.createElement('canvas'), { width: 1240, height: 1096 }).getContext('2d');
        const [a, b] = [stage.getBoundingClientRect(), front.getBoundingClientRect()];
        const put = (im, width) => to.drawImage(im, ((a.left - b.left) * width) / b.width, ((a.top - b.top) * width) / b.width, (a.width * width) / b.width, (a.height * width) / b.width, 0, 0, 1240, 1096);
        const done = (url) => {
          put(rear, rear.width);
          const im = new Image();
          im.onload = () => {
            put(im, im.width);
            ok(to.canvas.toDataURL('image/webp', 0.82).split(',')[1]);
          };
          im.src = url;
        };
        front.dispatchEvent(new CustomEvent('ink-still', { detail: { seconds: 0.6, done } }));
      }),
  );
  writeFileSync(new URL('../../public/home/home-still.webp', import.meta.url), Buffer.from(still, 'base64'));
};

if (room) {
  await home();
  process.exit(await browser.close());
}
await page.waitForSelector('[data-live]');
save('cover', await shot('header > canvas', 0.2, { x: -21, y: -880 / 6, w: 195, h: 920 / 6 }, [1170, 920]));

await home();

await browser.close();
