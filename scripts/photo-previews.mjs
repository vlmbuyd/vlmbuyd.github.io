// 사진을 받는 동안 자리에 깔아 둘 흐린 미리보기를 만듭니다. `npm run build` 와 `npm run dev` 전에 저절로 돌아가므로 사진을 더해도 따로 할 일은 없습니다.
// - src/styles/photo-previews.css: 사진 주소마다 가로 16px 로 줄인 그림(--preview). 스크립트를 기다리지 않고 글자와 함께 보입니다.
// - src/data/photo-sizes.json    : 글 속 사진이 뜨기 전에도 제 크기만큼 자리를 비워 두기 위한 너비와 높이.
// - src/data/remote-photos.json  : 글이 벨로그 주소로 불러오는 사진의 크기와 미리보기. 한 번 만든 것은 다시 받지 않고, 새로 생긴 주소만 받습니다.
//   사진 수가 많아 공용 CSS 에 싣지 않고, 그 사진이 있는 글에만 적습니다(src/lib/markdown.ts).
// 배경이 투명한 그림은 미리보기가 비쳐 보이므로 크기만 적습니다.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = new URL('../public/', import.meta.url).pathname;
const DIRS = ['photos', 'velog', 'archive', 'images'];
const files = DIRS.flatMap((dir) =>
  readdirSync(join(ROOT, dir), { recursive: true })
    .map((f) => `/${dir}/${String(f).replaceAll('\\', '/')}`)
    .filter((f) => /\.(webp|png|jpe?g)$/i.test(f)),
).sort();

/** 사진 한 장의 크기와 미리보기 */
async function preview(input) {
  const image = sharp(input);
  const { width, height } = await image.metadata();
  const solid = (await image.stats()).isOpaque;
  const tiny = solid ? await image.resize(16).blur(0.6).webp({ quality: 42, smartSubsample: true }).toBuffer() : undefined;
  return { size: [width, height], tiny: tiny?.toString('base64') };
}

const made = await Promise.all(
  files.map(async (src) => {
    try {
      return { src, ...(await preview(join(ROOT, src))) };
    } catch (e) {
      console.warn(`미리보기를 만들지 못했습니다: ${src} (${e.message})`);
      return null;
    }
  }),
);
const ok = made.filter(Boolean);

const css = `/* scripts/photo-previews.mjs 가 만드는 파일입니다. 직접 고치지 않습니다. */
${ok.filter((p) => p.tiny).map((p) => `img[src=${JSON.stringify(encodeURI(p.src))}]{--preview:url(data:image/webp;base64,${p.tiny})}`).join('\n')}
`;
const json = `{\n${ok.map((p) => `  ${JSON.stringify(p.src)}: [${p.size}]`).join(',\n')}\n}\n`;

// 벨로그에 있는 사진. 받지 못해도 빌드는 멈추지 않고, 그 사진만 미리보기 없이 뜹니다.
const CONTENT = new URL('../content/', import.meta.url).pathname;
const urls = [...new Set(
  readdirSync(CONTENT, { recursive: true })
    .filter((f) => String(f).endsWith('.md'))
    .flatMap((f) => readFileSync(join(CONTENT, String(f)), 'utf8').match(/https:\/\/velog\.velcdn\.com\/[^\s)"'<>]+/g) ?? []),
)].sort();
let known = {};
try { known = JSON.parse(readFileSync(new URL('../src/data/remote-photos.json', import.meta.url), 'utf8')); } catch {}
const missing = urls.filter((u) => !known[u]);
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let u = missing.shift(); u; u = missing.shift()) {
    try {
      const res = await fetch(u, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { size, tiny } = await preview(Buffer.from(await res.arrayBuffer()));
      known[u] = tiny ? [...size, tiny] : size;
    } catch (e) {
      console.warn(`미리보기를 만들지 못했습니다: ${u} (${e.message})`);
    }
  }
}));
const remote = `{\n${urls.filter((u) => known[u]).map((u) => `  ${JSON.stringify(u)}: ${JSON.stringify(known[u])}`).join(',\n')}\n}\n`;

for (const [path, text] of [['../src/data/remote-photos.json', remote], ['../src/styles/photo-previews.css', css], ['../src/data/photo-sizes.json', json]]) {
  const url = new URL(path, import.meta.url);
  let old = '';
  try { old = readFileSync(url, 'utf8'); } catch {}
  if (old !== text) writeFileSync(url, text);
}
