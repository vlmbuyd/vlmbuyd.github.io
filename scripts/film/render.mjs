/**
 * 우테코 영상을 한 장씩 그려 동영상으로 뽑습니다. 화면을 녹화하지 않으므로 느린 컴퓨터에서도 늘 같은 60fps 영상이 나옵니다.
 * 쓰는 법: 사이트를 띄운 뒤 node scripts/film/render.mjs [주소] [--fps 60] [--from 0] [--to 끝] [--out 파일] [--jobs 4] [--sound 파일] [--crf 25]
 * - --out 이 없으면 public/diary/woowacourse.mp4 와 poster, 자막 시각표(src/data/woowacourse-film.json)를 새로 만듭니다.
 * - 소리는 scripts/sound/film.py 가 만듭니다. 장면 길이를 바꾸면 소리도 다시 만듭니다.
 * - --marks 를 붙이면 시각표만 새로 적습니다.
 * - --keep 폴더 를 적으면 5초씩 나눠 그린 토막을 남깁니다. 몇 장면만 고쳤을 때는 그 때의 토막(번호 x 5초)만 지우고 다시 돌리면 나머지는 그대로 씁니다.
 * 필요한 것: playwright, ffmpeg. esbuild 는 npx 가 받아 옵니다.
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, or) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : or);
const site = (args.find((a) => a.startsWith('http')) ?? 'http://localhost:3000').replace(/\/$/, '');
const fps = +opt('fps', 60);
const jobs = +opt('jobs', 4);
const out = opt('out', '');
const { chromium } = createRequire(import.meta.url)('playwright');
const tmp = mkdtempSync(join(tmpdir(), 'film-'));
const code = join(tmp, 'film.js');
execFileSync(process.env.ESBUILD ?? 'npx', [...(process.env.ESBUILD ? [] : ['--yes', 'esbuild']), 'scripts/film/woowacourse/film.ts', '--bundle', '--format=iife', '--tsconfig=tsconfig.json', `--outfile=${code}`, '--log-level=error'], { stdio: 'inherit' });

/** 브라우저 하나에 영상 하나. 브라우저를 나눠야 갈래마다 다른 코어를 씁니다. */
async function open() {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto(`${site}/diary/`, { waitUntil: 'load' });
  await page.addScriptTag({ path: code });
  await page.evaluate(() => window.film.open());
  return { browser, page };
}
const ffmpeg = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' });

const first = await open();
const { length, shots } = await first.page.evaluate(() => ({ length: window.film.LENGTH, shots: window.film.marks }));
if (!out) {
  // 때가 적힌 장면에서 새 장이 시작합니다. 자막은 장마다 이어 셉니다.
  const chapters = [];
  for (const s of shots) {
    if (s.when || !chapters.length || s.name === 'land') chapters.push({ at: s.at, when: s.when ?? '', say: [] });
    chapters.at(-1).say.push(...s.say);
  }
  writeFileSync('src/data/woowacourse-film.json', `${JSON.stringify({ length: +length.toFixed(2), chapters, shots: Object.fromEntries(shots.map((s) => [s.name, s.at])) }, null, 1).replace(/\[\s+([\d.]+),\s+([\d.]+)\s+\]/g, '[$1, $2]')}\n`);
}
if (args.includes('--marks')) {
  await first.browser.close();
rmSync(tmp, { recursive: true });
  process.exit();
}

const from = Math.round(+opt('from', 0) * fps);
const to = Math.round(Math.min(length, +opt('to', length)) * fps);
// 갈래마다 짧은 토막을 하나씩 집어 가서 그립니다. 장면마다 걸리는 시간이 달라도 고르게 끝납니다.
const PART = fps * 5;
const cut = opt('keep', join(tmp, 'parts'));
mkdirSync(cut, { recursive: true });
const parts = Array.from({ length: Math.ceil((to - from) / PART) }, (_, i) => [from + i * PART, Math.min(to, from + (i + 1) * PART)]);
const crf = opt('crf', '25');
let next = 0;
let done = 0;
async function work({ browser, page }) {
  while (next < parts.length) {
    const i = next++;
    const [a, b] = parts[i];
    if (existsSync(join(cut, `${i}.mkv`))) continue;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', `${fps}`, '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '12', '-pix_fmt', 'yuv420p', join(tmp, `${i}.mkv`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    await page.evaluate((t) => window.film.seek(t), a / fps);
    for (let f = a; f < b; f++) {
      const data = await page.evaluate(async (t) => {
        const blob = await window.film.frame(t, 'image/jpeg', 0.95);
        return new Promise((ok) => {
          const r = new FileReader();
          r.onload = () => ok(r.result);
          r.readAsDataURL(blob);
        });
      }, f / fps);
      if (!ff.stdin.write(Buffer.from(data.split(',')[1], 'base64'))) await new Promise((ok) => ff.stdin.once('drain', ok));
    }
    ff.stdin.end();
    await new Promise((ok) => ff.once('close', ok));
    renameSync(join(tmp, `${i}.mkv`), join(cut, `${i}.mkv`));
    console.log(`${++done}/${parts.length}`);
  }
  await browser.close();
}
await Promise.all([first, ...(await Promise.all(Array.from({ length: Math.min(jobs, parts.length) - 1 }, open)))].map(work));

writeFileSync(join(tmp, 'list.txt'), parts.map((_, i) => `file '${resolve(cut, `${i}.mkv`)}'`).join('\n'));
const sound = opt('sound', out ? '' : 'scripts/film/woowacourse/score.m4a');
const file = out || 'public/diary/woowacourse.mp4';
mkdirSync('public/diary', { recursive: true });
ffmpeg('-f', 'concat', '-safe', '0', '-i', join(tmp, 'list.txt'), ...(sound ? ['-i', sound, '-c:a', 'copy'] : []), '-vf', 'scale=1600:-2:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-tune', 'animation', '-maxrate', '4M', '-bufsize', '8M', '-g', `${fps * 2}`, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-shortest', file);
if (!out) ffmpeg('-ss', '3.4', '-i', file, '-frames:v', '1', '-vf', 'scale=1600:-1', '-quality', '82', file.replace('.mp4', '-poster.webp'));
rmSync(tmp, { recursive: true });
