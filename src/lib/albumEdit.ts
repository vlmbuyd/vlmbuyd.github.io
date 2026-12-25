/**
 * 사진첩 편집 화면이 쓰는 셈. 화면도 네트워크도 없이 값만 다룹니다.
 * - readMeta : 사진 파일에 적힌 찍은 때와 찍은 곳을 읽습니다. (JPEG, HEIC, PNG, WebP)
 * - locate   : 찍은 곳에서 가장 가까운 장소를 고릅니다.
 * - applyAlbum : content/album.yaml 에 바뀐 것만 고쳐 적습니다. 주석과 다른 줄은 그대로 둡니다.
 */
import { parse, parseDocument, YAMLMap, YAMLSeq, type Pair, type Scalar } from 'yaml';
import { albumSchema, type AlbumFile } from './albumSchema';

export type Place = AlbumFile['places'][number];
export type Photo = AlbumFile['photos'][number];
export type LatLon = [lat: number, lon: number];
/** taken 은 2026-07-04 18:20:11. 사진기가 놓인 곳의 시각 그대로입니다. */
export type Meta = { taken?: string; at?: LatLon };

// ── 촬영 정보 ──

/** 촬영 정보(TIFF)가 시작하는 자리. 파일 종류마다 감싼 껍데기만 다르므로, 껍데기의 이름표를 찾아 그 뒤를 봅니다. */
function* tiffs(b: Uint8Array) {
  const is = (i: number, text: string) => [...text].every((c, k) => b[i + k] === c.charCodeAt(0));
  const head = (i: number) => is(i, 'II*\0') || is(i, 'MM\0*');
  for (let i = b.indexOf(0x45); i >= 0 && i < b.length - 14; i = b.indexOf(0x45, i + 1)) {
    if (is(i, 'Exif\0\0') && head(i + 6)) yield i + 6; // JPEG, HEIC
    else if (is(i, 'EXIF') && head(i + 8)) yield i + 8; // WebP
  }
  for (let i = b.indexOf(0x65); i >= 0 && i < b.length - 14; i = b.indexOf(0x65, i + 1)) if (is(i, 'eXIf') && head(i + 4)) yield i + 4; // PNG
}

function readTiff(b: Uint8Array, start: number): Meta {
  const v = new DataView(b.buffer, b.byteOffset + start, b.length - start);
  const le = v.getUint16(0) === 0x4949;
  const u16 = (o: number) => v.getUint16(o, le);
  const u32 = (o: number) => v.getUint32(o, le);
  const SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
  const table = (o: number) => {
    const out = new Map<number, { count: number; at: number }>();
    for (let k = 0, n = u16(o); k < n; k++) {
      const e = o + 2 + k * 12;
      const [type, count] = [u16(e + 2), u32(e + 4)];
      out.set(u16(e), { count, at: (SIZE[type] ?? 1) * count > 4 ? u32(e + 8) : e + 8 });
    }
    return out;
  };
  const text = (e?: { count: number; at: number }) => (e ? String.fromCharCode(...b.subarray(start + e.at, start + e.at + e.count)).replace(/\0.*$/s, '').trim() : '');
  const angle = (e: { at: number } | undefined, sign: string) => {
    if (!e) return NaN;
    const [d, m, s] = [0, 8, 16].map((k) => u32(e.at + k) / (u32(e.at + k + 4) || 1));
    return (d + m / 60 + s / 3600) * (/^[SW]/.test(sign) ? -1 : 1);
  };

  const meta: Meta = {};
  const main = table(u32(4));
  const [exif, gps] = [0x8769, 0x8825].map((tag) => main.get(tag)).map((e) => (e ? table(u32(e.at)) : undefined));
  const when = (text(exif?.get(0x9003)) || text(exif?.get(0x9004)) || text(main.get(0x0132))).match(/^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)/);
  if (when && when[1] > '1900' && when[2] >= '01' && when[2] <= '12' && when[3] >= '01' && when[3] <= '31') meta.taken = `${when[1]}-${when[2]}-${when[3]} ${when[4]}`;
  const at: LatLon = [angle(gps?.get(2), text(gps?.get(1))), angle(gps?.get(4), text(gps?.get(3)))];
  // 위치를 잡지 못한 사진기는 0, 0 을 적어 두기도 합니다.
  if (Math.abs(at[0]) <= 85 && Math.abs(at[1]) <= 180 && (at[0] || at[1])) meta.at = at;
  return meta;
}

export function readMeta(bytes: Uint8Array): Meta {
  const meta: Meta = {};
  for (const start of tiffs(bytes)) {
    try {
      const found = readTiff(bytes, start);
      meta.taken ??= found.taken;
      meta.at ??= found.at;
    } catch {
      /* 깨진 정보는 건너뜁니다. */
    }
    if (meta.taken && meta.at) break;
  }
  return meta;
}

// ── 장소 ──

/** public/album/cities.json. 도시 한 줄은 [이름, 나라 번호, 위도, 경도, 영문 이름] 입니다. */
export type Cities = { countries: string[]; cities: [name: string, country: number, lat: number, lon: number, id: string][] };

const RAD = Math.PI / 180;
export const distance = (a: LatLon, b: LatLon) =>
  12742 * Math.asin(Math.min(1, Math.sqrt(Math.sin(((b[0] - a[0]) * RAD) / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(((b[1] - a[1]) * RAD) / 2) ** 2)));

/** 도시 표의 한 곳을 사진첩의 장소로 바꿉니다. 이미 적어 둔 장소와 같은 곳이면 그 장소를 씁니다. */
export function cityPlace([name, c, lat, lon, slug]: Cities['cities'][number], { countries, cities }: Cities, places: Place[]): Place {
  const country = countries[c];
  const same = places.find((p) => p.country === country && (p.name === name || distance(p.at, [lat, lon]) < 12));
  if (same) return same;
  // 구마다 점이 있는 도시는 그 점들의 한가운데에 놓습니다.
  const dots = cities.filter((x) => x[4] === slug && x[1] === c && x[0] === name);
  const mid = (k: 2 | 3) => Math.round((dots.reduce((n, x) => n + x[k], 0) / dots.length) * 100) / 100;
  const taken = new Set(places.map((p) => p.id));
  let id = slug;
  for (let n = 2; taken.has(id); n++) id = `${slug}-${n}`;
  return { id, name, country, at: [mid(2), mid(3)] };
}

/** 찍은 곳에서 가장 가까운 장소. 300km 안에 아무 도시도 없으면 고르지 않습니다. far 는 그 도시까지의 거리(km)입니다. */
export function locate(at: LatLon, table: Cities, places: Place[]) {
  let best: Cities['cities'][number] | undefined;
  let far = 300;
  for (const city of table.cities) {
    if (Math.abs(city[2] - at[0]) > 3) continue;
    const d = distance(at, [city[2], city[3]]);
    if (d < far) [best, far] = [city, d];
  }
  return best && { place: cityPlace(best, table, places), far };
}

export function searchPlaces(query: string, table: Cities | undefined, places: Place[], max = 7): Place[] {
  const q = query.trim();
  if (!q) return places.slice(0, max);
  const known = places.filter((p) => p.name.includes(q) || p.country.includes(q));
  const found: Place[] = [...known];
  const cities = table?.cities.filter((c) => c[0].includes(q) || c[4].startsWith(q.toLowerCase())) ?? [];
  cities.sort((a, b) => Number(b[0] === q) - Number(a[0] === q) || Number(b[0].startsWith(q)) - Number(a[0].startsWith(q)) || a[0].length - b[0].length);
  for (const c of cities) {
    if (found.length >= max) break;
    const place = cityPlace(c, table!, places);
    if (!found.some((p) => p.id === place.id || (p.name === place.name && p.country === place.country))) found.push(place);
  }
  return found.slice(0, max);
}

// ── 글 ──

export const dayLabel = (date?: string) => {
  const [y, m, d] = (date ?? '').split('-');
  return [y && `${y}년`, m && `${Number(m)}월`, d && `${Number(d)}일`].filter(Boolean).join(' ');
};

/** 사진 설명을 비워 두면 아는 것만으로 적습니다. */
export const plainAlt = (place?: string, date?: string) => {
  const day = dayLabel(date);
  if (place && day) return `${day} ${place}에서 찍은 사진`;
  return place ? `${place}에서 찍은 사진` : day ? `${day}에 찍은 사진` : '날짜와 장소를 적지 않은 사진';
};

// ── album.yaml ──

export type AlbumChange = { places: Place[]; added: Photo[]; edits: Record<string, Partial<Photo>>; removed: string[] };

const ORDER = ['src', 'alt', 'place', 'date', 'note', 'link', 'cover', 'sketch'] as const;
type Field = (typeof ORDER)[number];
const value = (key: Field, v: unknown) => (key === 'date' && /^\d{4}$/.test(String(v)) ? Number(v) : v);
const late = (date: unknown) => (date ? String(date) : '9999');

export const readAlbum = (text: string): AlbumFile => {
  const found = albumSchema.safeParse(parse(text));
  if (!found.success) throw new Error(`사진첩에 적을 수 없는 값이 있어요. ${found.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`);
  return found.data;
};

export function applyAlbum(text: string, { places, added, edits, removed }: AlbumChange) {
  const doc = parseDocument(text);
  const seats = doc.get('places') as YAMLSeq<YAMLMap>;
  const list = doc.get('photos') as YAMLSeq<YAMLMap>;
  const src = (m: YAMLMap) => String(m.get('src'));

  list.items = list.items.filter((m) => !removed.includes(src(m)));
  for (const m of list.items) {
    const edit = edits[src(m)];
    if (!edit) continue;
    for (const key of ORDER) {
      if (key === 'src' || !(key in edit)) continue;
      const v = edit[key];
      if (v) m.set(key, value(key, v));
      else m.delete(key);
    }
    m.items.sort((a, b) => ORDER.indexOf(String((a as Pair<Scalar>).key) as Field) - ORDER.indexOf(String((b as Pair<Scalar>).key) as Field));
  }
  const have = new Set(list.items.map(src));
  for (const p of added) {
    if (have.has(p.src)) continue;
    have.add(p.src);
    const node = doc.createNode(Object.fromEntries(ORDER.filter((k) => p[k]).map((k) => [k, value(k, p[k])]))) as YAMLMap;
    // 오래된 것부터 적습니다. 같은 날이면 먼저 적은 사진 뒤에 둡니다.
    list.items.splice(list.items.findLastIndex((m) => late(m.get('date')) <= late(p.date)) + 1, 0, node);
  }

  const used = new Set(list.items.map((m) => m.get('place')));
  const known = new Set(seats.items.map((m) => m.get('id')));
  for (const { id, name, country, at } of places) if (used.has(id) && !known.has(id)) seats.items.push(doc.createNode({ id, name, country, at }, { flow: true }) as YAMLMap);

  const out = doc.toString({ lineWidth: 0 }).replace(/\bat: \[ (.+?) \]/g, 'at: [$1]');
  const { places: all, photos } = readAlbum(out);
  const lost = photos.find((p) => p.place && !all.some((q) => q.id === p.place));
  if (lost) throw new Error(`${lost.src} 의 장소를 찾지 못했어요.`);
  return out;
}
