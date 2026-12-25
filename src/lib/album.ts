/**
 * 사진첩(/album)의 사진과 장소. content/album.yaml 하나를 읽고, 크기와 작은 사진은 scripts/album-photos.mjs 가 만든 표에서 가져옵니다.
 * 날짜를 모르는 사진은 시간과 달력에 넣지 않고, 장소를 모르는 사진은 지도에 넣지 않습니다.
 */
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import made from '@/data/album-photos.json';
import type { AlbumData, AlbumPhoto } from '@/app/album/types';
import { albumSchema } from './albumSchema';

let cache: AlbumData | undefined;
export function getAlbum(): AlbumData {
  if (cache) return cache;
  const parsed = albumSchema.safeParse(parse(fs.readFileSync(path.join(process.cwd(), 'content/album.yaml'), 'utf8')));
  if (!parsed.success) throw new Error(`content/album.yaml 의 형식이 맞지 않습니다.\n${parsed.error.message}`);
  const { places, photos } = parsed.data;
  const ids = new Set(places.map((p) => p.id));
  const seen = new Set<string>();
  const list = photos.map((p): AlbumPhoto => {
    if (p.place && !ids.has(p.place)) throw new Error(`content/album.yaml: ${p.src} 의 장소 "${p.place}" 가 places 에 없습니다.`);
    if (seen.has(p.src)) throw new Error(`content/album.yaml: ${p.src} 를 두 번 적었습니다.`);
    seen.add(p.src);
    const m = (made as unknown as Record<string, { w: number; h: number; color: [number, number, number]; thumb: string; mini: AlbumPhoto['mini'] }>)[p.src];
    if (!m) throw new Error(`${p.src} 의 작은 사진이 없습니다. node scripts/album-photos.mjs 를 돌려 주세요.`);
    return { ...p, ...m };
  });
  // 오래된 것부터 놓습니다. 날짜를 모르는 사진은 적은 차례 그대로 맨 뒤에 둡니다.
  const order = (p: AlbumPhoto) => p.date ?? '9999';
  cache = { places, photos: list.map((p, i) => ({ p, i })).sort((a, b) => (order(a.p) < order(b.p) ? -1 : order(a.p) > order(b.p) ? 1 : a.i - b.i)).map(({ p }) => p) };
  return cache;
}
