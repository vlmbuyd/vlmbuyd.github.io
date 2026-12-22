// 사진을 받는 동안 자리에 깔아 둘 흐린 미리보기를 만듭니다. `npm run build` 와 `npm run dev` 전에 저절로 돌아가므로 사진을 더해도 따로 할 일은 없습니다.
// - src/styles/photo-previews.css: 사진 주소마다 가로 16px 로 줄인 그림(--preview). 스크립트를 기다리지 않고 글자와 함께 보입니다.
// - src/data/photo-sizes.json    : 글 속 사진이 뜨기 전에도 제 크기만큼 자리를 비워 두기 위한 너비와 높이.
// 배경이 투명한 그림은 미리보기가 비쳐 보이므로 크기만 적습니다.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = new URL('../public/', import.meta.url).pathname;
const DIRS = ['photos', 'velog', 'archive'];
const files = DIRS.flatMap((dir) =>
  readdirSync(join(ROOT, dir), { recursive: true })
    .map((f) => `/${dir}/${String(f).replaceAll('\\', '/')}`)
    .filter((f) => /\.(webp|png|jpe?g)$/i.test(f)),
).sort();

const made = await Promise.all(
  files.map(async (src) => {
    try {
      const image = sharp(join(ROOT, src));
      const { width, height } = await image.metadata();
      const solid = (await image.stats()).isOpaque;
      const tiny = solid ? await image.resize(16).blur(0.6).webp({ quality: 42, smartSubsample: true }).toBuffer() : undefined;
      return { src, size: [width, height], tiny: tiny?.toString('base64') };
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
for (const [path, text] of [['../src/styles/photo-previews.css', css], ['../src/data/photo-sizes.json', json]]) {
  const url = new URL(path, import.meta.url);
  let old = '';
  try { old = readFileSync(url, 'utf8'); } catch {}
  if (old !== text) writeFileSync(url, text);
}
