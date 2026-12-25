// 사진첩(/album)에 놓을 작은 사진을 만듭니다. `npm run build` 와 `npm run dev` 전에 저절로 돌아가므로 사진을 더해도 따로 할 일은 없습니다.
// - public/album/thumb/이름.webp : 벽에 여러 장 걸 때 쓰는 작은 사진. 저장소에는 올리지 않고 빌드할 때마다 만듭니다.
// - src/data/album-photos.json   : 사진마다 원본 크기와 평균 색. 사진이 뜨기 전에 그 색 종이를 먼저 놓습니다.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import sharp from 'sharp';

const root = new URL('..', import.meta.url);
const { photos } = parse(readFileSync(new URL('content/album.yaml', root), 'utf8'));
const dir = new URL('public/album/thumb/', root);
mkdirSync(dir, { recursive: true });

const made = await Promise.all(
  photos.map(async ({ src }) => {
    const file = new URL(`public${src}`, root);
    if (!existsSync(file)) throw new Error(`content/album.yaml 에 적은 사진이 없습니다: public${src}`);
    // 같은 이름으로 사진을 바꿔 넣어도 예전 작은 사진이 남지 않도록 내용으로 이름을 정합니다.
    const name = `${src.replace(/^\/photos\//, '').replace(/\.\w+$/, '').replaceAll('/', '-')}-${createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 8)}.webp`;
    const out = new URL(name, dir);
    const image = sharp(readFileSync(file)).rotate();
    const { width, height, orientation = 1 } = await image.metadata();
    const { data } = await image.clone().resize(1, 1).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    if (!existsSync(out) || !statSync(out).size) await image.resize(640, 640, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(out.pathname);
    return { src, w: orientation > 4 ? height : width, h: orientation > 4 ? width : height, color: [...data.subarray(0, 3)], thumb: `/album/thumb/${name}` };
  }),
);
const names = new Set(made.map((m) => m.thumb.split('/').pop()));
for (const f of readdirSync(dir)) if (!names.has(f)) unlinkSync(new URL(f, dir));

const text = `{\n${made.map(({ src, ...m }) => `  ${JSON.stringify(src)}: ${JSON.stringify(m)}`).join(',\n')}\n}\n`;
const json = new URL('src/data/album-photos.json', root);
if (!existsSync(json) || readFileSync(json, 'utf8') !== text) writeFileSync(json, text);
