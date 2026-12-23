/**
 * README 의 블로그 그림을 다시 찍습니다. (npm run build 뒤에 npm run readme:shots)
 *
 * 첫 화면의 그림이 움직이는 모습부터 맨 끝의 밤 언덕까지 차례로 담습니다. 화면을 녹화하지 않고 시계를 멈춰 가며 한 장씩 찍습니다(film.mjs).
 * 컴퓨터가 느려도 장면이 빠지지 않아 끊기지 않습니다. 대신 몇 분 걸립니다.
 * 앱 그림(docs/app*.webp)은 npm --prefix desktop run shots 로 찍습니다.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { flow, freeze, settle as wait, skip, stitch } from './film.mjs';
import { openSite } from './out-site.mjs';

const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const VIEW = { width: 1200, height: 720 };
/** 한 장이 보이는 시간(ms). 스크롤은 촘촘하게, 그림이 움직이는 동안은 손그림답게 조금 성기게 */
const [ROLL, PLAY] = [33, 50];
/** 첫 화면에서 보여 줄 장면. from 초부터 secs 초 동안 찍습니다. 이름은 src/components/room 의 몸짓입니다. */
const ACTS = [
  { act: 'code', seed: 3, from: 0.5, secs: 3 },
  { act: 'mischief', seed: 1, from: 20.4, secs: 6.8 },
  { act: 'dream', seed: 2, from: 7.6, secs: 4 },
];
/** 아래로 내려가며 멈춰 볼 곳과 머무는 시간(초). 없는 곳은 건너뜁니다. */
const STOPS = [
  ['지금 만드는 프로젝트', 1.3],
  ['글', 1.3],
  ['걸어온 길', 1.5],
];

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
const site = await openSite({ args: ['--enable-unsafe-swiftshader'] }); // 그래픽 카드가 없는 곳에서도 그림이 움직이게
const open = async (path, options) => {
  const page = await site.newPage({ viewport: VIEW, colorScheme: 'dark', ...options });
  await page.goto(site.origin + path);
  await settle(page);
  return page;
};

/** 장면 하나를 여는 카메라. 찍은 장과 그 장이 보이는 시간을 모읍니다. */
async function camera({ act, seed, from }) {
  const page = await site.newPage({ viewport: VIEW, colorScheme: 'dark' });
  await freeze(page, seed);
  await page.goto(`${site.origin}/?act=${act}`);
  await wait(page);
  await skip(page, from);
  const shots = [];
  const shoot = async (ms) => {
    await flow(page, ms);
    shots.push({ png: await page.screenshot({ type: 'png' }), ms });
  };
  return {
    page,
    shots,
    async play(secs) {
      for (let i = Math.round((secs * 1000) / PLAY); i > 0; i--) await shoot(PLAY);
    },
    async roll(to, secs = 1.15, curve = ease) {
      const at = await page.evaluate(() => scrollY);
      const steps = Math.round((secs * 1000) / ROLL);
      for (let i = 1; i <= steps; i++) {
        await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), Math.round(at + (to - at) * curve(i / steps)));
        await shoot(ROLL);
      }
    },
  };
}

/** 마지막 장면에서 그대로 아래로 내려가 이야기, 프로젝트, 글, 걸어온 길을 지나 밤 언덕에서 끝납니다. */
async function down({ page, play, roll }) {
  const top = (find, off) => page.evaluate(([q, y]) => {
    const el = q.startsWith('#') ? document.querySelector(q) : [...document.querySelectorAll('main h2')].find((h) => h.innerText.trim() === q);
    return el ? Math.round(el.getBoundingClientRect().top + scrollY + y) : null;
  }, [find, off]);
  await roll(await top('#story', -10));
  await play(1.7);
  await page.evaluate(() => document.querySelector('#story [aria-label="다음 장"]').click());
  await play(1.8);
  for (const [name, secs] of STOPS) {
    const y = await top(name, -110);
    if (y === null) continue;
    await roll(y);
    await play(secs);
  }
  const night = await top('#contact', 0);
  await roll(night, 1.3);
  await play(1.8);
  const tall = await page.evaluate(() => document.querySelector('#contact').offsetHeight);
  await roll(night + Math.max(0, tall - VIEW.height), 2.2, (x) => (1 - Math.cos(Math.PI * x)) / 2);
  await play(4);
}

/** 두 장 사이를 스르르 잇습니다. */
async function melt(a, b, count) {
  const [p, q] = await Promise.all([a, b].map((s) => sharp(s.png).removeAlpha().raw().toBuffer()));
  return Promise.all(Array.from({ length: count }, (_, i) => {
    const u = (i + 1) / (count + 1);
    const mix = Buffer.from(p.map((v, k) => Math.round(v + (q[k] - v) * u)));
    return sharp(mix, { raw: { ...VIEW, channels: 3 } }).png().toBuffer().then((png) => ({ png, ms: 40 }));
  }));
}

async function tour() {
  const reels = await Promise.all(ACTS.map(async (act, i) => {
    const cam = await camera(act);
    await cam.play(act.secs);
    if (i === ACTS.length - 1) await down(cam);
    await cam.page.close();
    return cam.shots;
  }));
  const film = [];
  for (const [i, shots] of reels.entries()) {
    const join = await melt(shots.at(-1), reels[(i + 1) % reels.length][0], 7);
    shots[0].fresh = join[0].fresh = true;
    film.push(...shots, ...join);
  }
  writeFileSync(docs + 'blog.webp', await stitch(film, { width: 1000, quality: 50 }));
  console.log(`blog.webp: ${film.length}장, ${(film.reduce((sum, s) => sum + s.ms, 0) / 1000).toFixed(1)}초`);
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
