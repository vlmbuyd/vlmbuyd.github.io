/**
 * 포트폴리오 PDF 를 빌드한 화면에서 새로 뽑습니다. 배포할 때마다 돌아서 PDF 가 늘 웹과 같은 내용입니다.
 *   npm run build && npm run portfolio:pdf
 * out/paper 의 페이지마다 PDF 하나를 만들고, 넘치거나 글꼴이 빠진 곳이 있으면 배포를 멈춥니다. 다 만들면 out/paper 는 지웁니다.
 *   --phone 010-0000-0000 을 붙이면 직접 낼 이력서에 전화번호를 넣습니다. 내 컴퓨터에서만 쓰고, 나온 PDF 는 사이트나 저장소에 올리지 않습니다.
 *   --keep 을 붙이면 out/paper 를 남겨 두어 다시 뽑을 수 있습니다.
 */
import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { openSite, out } from './out-site.mjs';

const site = 'https://vlmbuyd.github.io';
const MM = 96 / 25.4;
/** paper.module.css 의 @page 여백을 뺀, 한 쪽에 쓸 수 있는 크기 */
const page = { width: Math.round(178 * MM), height: Math.floor(265 * MM) };
/** 읽는 사람이 끝까지 볼 수 있는 길이. 넘으면 사례나 질문(deep)을 덜어 냅니다. */
const MAX_PAGES = 22;
/** 이력서는 두 쪽입니다. 넘으면 content/profiles/story.md 의 문장을 덜어 냅니다. */
const MAX_RESUME_PAGES = 2;
/** 지원서에 붙일 수 있는 크기(당근 50MB)보다 넉넉히 작게 둡니다. */
const MAX_BYTES = 15e6;
const phone = process.argv.includes('--phone') ? process.argv[process.argv.indexOf('--phone') + 1] : '';
assert(!phone || !process.env.CI, '공개되는 PDF 에는 전화번호를 넣지 않습니다.');

async function print(browser, path) {
  // 정적 HTML만 인쇄합니다. 방문 통계나 화면 효과를 실행하지 않습니다.
  const tab = await browser.newPage({ javaScriptEnabled: false, viewport: { width: page.width, height: page.height } });
  await tab.emulateMedia({ media: 'print', colorScheme: 'light', reducedMotion: 'reduce' });
  await tab.goto(browser.origin + path);

  const { target, title: name, problems } = await tab.evaluate(async ({ site, page, phone }) => {
    for (const li of phone ? document.querySelectorAll('[data-phone]') : []) {
      li.textContent = phone;
      li.hidden = false;
    }
    const paper = document.querySelector('[data-paper]');
    const problems = [];
    const say = (el) => `<${el.tagName.toLowerCase()}> ${(el.textContent || el.getAttribute('src') || '').trim().slice(0, 40)}`;
    for (const link of document.querySelectorAll('a[href]')) {
      // 같은 문서 안의 이동(#)은 그대로 두고, 사이트 주소만 배포한 주소로 바꿉니다.
      if (link.getAttribute('href').startsWith('#')) {
        if (!document.getElementById(decodeURIComponent(link.hash.slice(1)))) problems.push(`갈 곳이 없는 링크: ${say(link)}`);
      } else if (link.origin === location.origin) link.href = site + link.pathname + link.search + link.hash;
    }
    await Promise.all(
      [...paper.querySelectorAll('img')].map(async (img) => {
        img.loading = 'eager';
        try {
          await img.decode();
          // webp 는 PDF 에 압축이 풀린 채 담겨 파일이 커집니다. 인쇄할 크기(약 260dpi)의 JPEG 로 바꿔 담습니다.
          const { width, height } = img.getBoundingClientRect();
          const scale = Math.min(1, (width * 2.7) / img.naturalWidth);
          const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(img.naturalWidth * scale), height: Math.round(img.naturalHeight * scale) });
          const paint = canvas.getContext('2d');
          paint.fillStyle = 'white';
          paint.fillRect(0, 0, canvas.width, canvas.height);
          paint.drawImage(img, 0, 0, canvas.width, canvas.height);
          img.style.aspectRatio = `${width} / ${height}`;
          img.src = canvas.toDataURL('image/jpeg', 0.9);
          await img.decode();
        } catch {
          problems.push(`읽지 못한 그림: ${img.src.slice(0, 120)}`);
        }
      }),
    );
    const fonts = await document.fonts.load('16px "Pretendard Variable"', '김예안 포트폴리오 0123456789 /');
    await document.fonts.ready;
    if (!fonts.length || [...document.fonts].some((f) => f.status === 'error')) problems.push('인쇄용 글꼴을 읽지 못했습니다.');

    const box = paper.getBoundingClientRect();
    if (Math.abs(box.width - page.width) > 2) problems.push(`종이 폭이 ${Math.round(box.width)}px 입니다. ${page.width}px 이어야 합니다.`);
    for (const el of paper.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (!r.width || el.closest('.sr-only') || el.ownerSVGElement) continue;
      if (r.right > box.right + 1.5 || r.left < box.left - 1.5) problems.push(`옆으로 넘칩니다: ${say(el)}`);
      if (style.overflow === 'hidden' && el.scrollWidth > el.clientWidth + 2) problems.push(`글자가 잘립니다: ${say(el)}`);
      if (style.breakInside === 'avoid' && r.height > page.height) problems.push(`한 쪽보다 큽니다(${Math.round(r.height)}px): ${say(el)}`);
    }
    if (paper.querySelector('video')) problems.push('영상이 그림으로 바뀌지 않았습니다.');
    document.title = paper.dataset.title;
    return { target: paper.dataset.paper, title: paper.dataset.title, problems };
  }, { site, page, phone });
  assert(!problems.length, `${path}\n${problems.join('\n')}`);

  const pdf = await tab.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  await tab.close();
  const body = pdf.toString('latin1');
  const pages = body.match(/\/Type\s*\/Page\b/g)?.length ?? 0;
  const limit = path.startsWith('/paper/resumes/') ? MAX_RESUME_PAGES : MAX_PAGES;
  assert(pages > 0 && pages <= limit, `${path}: ${pages}쪽입니다. ${limit}쪽까지로 덜어 냅니다.`);
  // 한글이 시스템 글꼴로 바뀌면 배포 서버에서는 빈 사각형으로 남습니다. PDF 에 담긴 글꼴 이름으로 확인합니다.
  const embedded = [...new Set([...body.matchAll(/\/FontName\s*\/(?:[A-Z]{6}\+)?([\w-]+)/g)].map((m) => m[1]))];
  const strange = embedded.filter((f) => !/pretendard|jetbrains|nanum|gaegu|instrument|gowun/i.test(f));
  assert(embedded.some((f) => /pretendard/i.test(f)) && !strange.length, `${path}: 사이트 글꼴이 아닌 글자가 있습니다. ${strange.join(', ')}`);
  assert(body.includes('/ToUnicode'), `${path}: PDF 에 검색할 수 있는 글자가 없습니다.`);
  assert(!body.includes(browser.origin), `${path}: PDF 에 로컬 주소가 남았습니다.`);
  assert(pdf.length < MAX_BYTES, `${path}: ${(pdf.length / 1e6).toFixed(1)}MB 로 너무 큽니다.`);
  const file = join(out, target);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, pdf);
  console.log(`${name}: ${pages}쪽, ${(pdf.length / 1e6).toFixed(1)}MB, ${target}`);
}

const papers = globSync('paper/*/*/index.html', { cwd: out }).map((f) => '/' + f.replace(/index\.html$/, ''));
assert(papers.length, 'out/paper 가 없습니다. npm run build 를 먼저 실행해 주세요.');
const browser = await openSite();
try {
  const results = await Promise.allSettled(papers.map((p) => print(browser, p)));
  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length) throw new Error(failed.map((r) => r.reason.message).join('\n\n'));
} finally {
  await browser.close();
}
if (!process.argv.includes('--keep')) await rm(join(out, 'paper'), { recursive: true, force: true });
