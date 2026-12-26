/**
 * 사진첩의 무대. 사진 한 장은 어느 보기에서든 같은 종이 한 장이고, 보기마다 놓일 자리만 다릅니다.
 *
 * - map : 멀리서는 나라마다 연필 그림(lands.ts) 하나가 서고, 다가가면 그림이 흩어지며 장소마다 사진 묶음이 꽂힙니다. 더 물러나면 지도가 말려 지구본이 됩니다.
 * - time: 흐르는 갤러리. 가만히 두면 시간이 저절로 흐르고, 앞뒤 세 층의 사진이 조금씩 다른 빠르기로 지나갑니다.
 * - flip: 한 달에 한 장씩 말려 올라가는 달력.
 * - grid: 묶음마다 한 단락씩 이어지는 벽. 시기, 나라, 지역으로 묶고, 크게 보거나 모아 봅니다.
 * 어느 보기에서든 묶음(room)을 누르면 그 묶음의 사진이 큰 판으로 펼쳐집니다.
 *
 * 빠르기를 지키는 규칙: 보이는 것만 그리고, 움직일 것이 없으면 멈추고, 느린 기기에서는 해상도를 낮춥니다.
 */
import { PHOTO } from '@ds/tokens';
import { rng } from '@ds/visuals/hash';
import { calendarFonts, dayAt, drawPage, PAGE, slotOf } from './calendar';
import { corners, createBrush, EYE, inside, pointOn, type Sheet, type Texture } from './gl';
import { channels, createInk, inkTone, readMap, type AlbumMap } from './ink';
import { calendarPages, contact, facing, flight, grouped, onBall, PACE, project, rolled, scatter, spread, wrap, type Camera, type Drift, type Rect } from './formation';
import { LANDS } from './lands';
import { bitmap, createTextures } from './textures';
import type { AlbumData, Density, GroupBy, Room, View } from './types';

export type StageEvents = {
  open(index: number): void;
  room(room: Room | null): void;
  /** 시간 보기에서 가운데 온 사진의 날짜, 달력에서 펼친 장 */
  at(key: string): void;
  globe(on: boolean): void;
  /** 한 나라로 다가갔을 때 그 나라의 이름. 세계가 다 보이면 빈 글자입니다. */
  land(name: string): void;
  /** 손을 올린 묶음에 든 장소들. 안내판이 이름과 좌표를 넘겨 보여 줍니다. */
  board(places: number[]): void;
  /** 사진을 보는 동안 아래 링을 접을지 */
  fold(on: boolean): void;
  /** 모두 보기에서 지금 보고 있는 묶음 */
  group(index: number): void;
  /** 시간 막대에 눈금을 놓을 자리(0~1). 화면 크기가 바뀌면 다시 알려 줍니다. */
  ruler(at: number[]): void;
  /** 처음 볼 사진을 받은 만큼 0~1 */
  load(done: number): void;
};
type Ref = { readonly current: HTMLElement | null };
type Parts = {
  root: HTMLElement;
  sheets: HTMLCanvasElement;
  ground: HTMLCanvasElement;
  ink: HTMLCanvasElement;
  wash: HTMLElement;
  labels: readonly (HTMLElement | null)[];
  /** 모두 보기의 묶음 이름들과 그것을 담은 판 */
  heads: readonly (HTMLElement | null)[];
  wall: Ref;
  /** 묶음을 펼쳤을 때의 큰 이름과, 맨 아래의 다음 묶음 */
  title: Ref;
  tail: Ref;
  /** 시간 막대 위의 지금 자리 */
  mark: Ref;
  /** 손을 올린 묶음 아래에 뜨는 안내판 */
  board: Ref;
  cursor: HTMLElement | null;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
const out = (t: number) => 1 - (1 - clamp(t)) ** 4;
const glide = (t: number) => { const x = clamp(t); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const KEYS = ['x', 'y', 'z', 'w', 'h', 'rx', 'ry', 'rz', 'alpha', 'border', 'dim'] as const;
const sheet = (o: Partial<Sheet>): Sheet => ({ x: 0, y: 0, z: 0, w: 1, h: 1, rx: 0, ry: 0, rz: 0, alpha: 1, border: 0, curl: 0, dim: 0, ...o });
const PAGE_PAPER = rgb(PHOTO.paper);
const HOME = '대한민국';
const SIZE = 2 ** 18;
const BALL = SIZE / (Math.PI * 2);
/** 저절로 흐르는 빠르기(px/초) */
const FLOW = 34;
/** 이만큼(실제 화소)보다 크게 보이는 사진만 큰 그림을 받습니다. */
const DETAIL = 230;
/** 가까이 있는 곳을 한 묶음으로 모으는 거리(px) */
const NEAR = 92;

/** 사진의 평균 색을 글씨가 잘 읽히는 어두운 배경색으로 낮춥니다. */
const nightOf = ([r, g, b]: readonly number[]) => {
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = hi - lo;
  const hue = !d ? 40 : hi === r ? ((g - b) / d + 6) % 6 * 60 : hi === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  return `hsl(${hue.toFixed(0)} ${clamp((d / Math.max(1, hi)) * 62, 7, 40).toFixed(0)}% 15%)`;
};

type Cluster = { places: number[]; x: number; y: number; face: number; label: string; count: number; top: number[]; card: [number, number]; /** 놓인 자리와 크기, 드러난 정도 */ now: [number, number]; size: number; alpha: number; /** 이름이 드러난 정도. 그림의 이름이 먼저 지고 사진의 이름이 뒤에 떠, 바뀌는 동안 글자가 겹치지 않습니다. */ said: number; /** 나라 그림으로 서는 묶음인지 */ art: boolean };

export function createStage(parts: Parts, { photos, places }: AlbumData, on: StageEvents, still: boolean) {
  const { root, sheets, labels, heads, cursor } = parts;
  const brush = createBrush(sheets);
  if (!brush) return null;
  const ink = createInk(parts.ground, parts.ink);
  const n = photos.length;
  const ratio = photos.map((p) => p.w / p.h);
  const luck = photos.map((p) => { const r = rng(p.src); return [r(), r(), r(), r()]; });
  const tones = photos.map((p) => p.color.map((c) => c / 255));
  const placeIndex = new Map(places.map((p, i) => [p.id, i]));
  const photosOf = places.map((p) => photos.flatMap((q, k) => (q.place === p.id ? [k] : [])).sort((a, b) => Number(!!photos[b].cover) - Number(!!photos[a].cover) || a - b));
  const timed = photos.flatMap((p, i) => (p.date ? [i] : []));
  const pages = calendarPages(photos);
  const pageOf = new Map(pages.flatMap((p, k) => p.photos.map((i) => [i, k] as const)));

  let [W, H, dpr, top, bottom] = [1, 1, 1, 72, 128];
  /** 느린 기기에서 낮추는 해상도 */
  let quality = 1;
  let slow = 0;
  let view: View = 'map';
  let opened = -1;
  let room: Room | null = null;
  let quiet = 1;
  let begun = false;
  let away = false;
  let alive = true;
  let frame = 0;
  let awake = 0;
  let last = 0;
  const cur: Sheet[] = photos.map(() => sheet({ alpha: 0 }));
  let from: Sheet[] = cur.map((s) => ({ ...s }));
  let move = { at: -1e9, dur: 1, lift: 0, quick: false };
  const shown: Record<View, number> = { map: 0, time: 0, flip: 0, grid: 0 };

  // ── 두루마리: 보기마다 따로 기억하는 자리 ──
  const roll = { time: { pos: 0, to: 0, v: 0, max: 0 }, flip: { pos: pages.length - 1, to: pages.length - 1, v: 0, max: pages.length - 1 }, grid: { pos: 0, to: 0, v: 0, max: 0 }, room: { pos: 0, to: 0, v: 0, max: 0 } };
  /** 지금 굴리고 있는 두루마리 */
  const reel = () => (room ? roll.room : view === 'map' ? null : roll[view]);
  let idle = 0;
  /** 휠이나 손을 대기 시작한 장. 조금만 밀어도 다음 장으로 넘어가게 합니다. */
  let base: number | null = null;

  const wake = (ms = 700) => {
    awake = Math.max(awake, performance.now() + ms);
    if (!frame && alive) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  /** 지금 자리에서 새 자리로. lift 는 앞으로 떠오르는 높이, quick 은 누르자마자 따라오는 움직임입니다. */
  const shift = (dur: number, { lift = 0, quick = false } = {}) => {
    from = cur.map((s) => ({ ...s }));
    move = { at: performance.now(), dur: still ? 1 : dur, lift: still ? 0 : lift, quick };
    wake(dur + 500);
  };
  const since = () => clamp((performance.now() - move.at) / move.dur);

  const tex = createTextures(brush, photos, () => wake(400), on.load);

  // ── 달력 종이 ── 넘기는 순간에 그리지 않도록, 가만히 있을 때 한 장씩 미리 그려 둡니다.
  const pageTex: (Texture | undefined)[] = pages.map(() => undefined);
  const covers = new Map<number, ImageBitmap | null>();
  const coming = new Set<number>();
  let fonts: Awaited<ReturnType<typeof calendarFonts>> | undefined;
  void calendarFonts(photos).then((f) => { fonts = f; if (alive) wake(); });
  const readyPages = (k: number, calm: boolean) => {
    const near = [k, k + 1, k - 1, k + 2, k - 2, k + 3, k - 3].filter((q) => pages[q]);
    for (const q of near) {
      if (pageTex[q] || coming.has(q) || covers.has(q) || coming.size > 2) continue;
      coming.add(q);
      const p = photos[pages[q].cover];
      bitmap(p.src, { resizeWidth: Math.min(p.w, Math.round(Math.max(840, 640 * (p.w / p.h)))), resizeQuality: 'medium' }).catch(() => null).then((image) => { coming.delete(q); if (alive) { covers.set(q, image); wake(); } else image?.close(); });
    }
    if (!fonts) return false;
    const q = near.find((p) => !pageTex[p] && covers.has(p) && (calm || p === k));
    if (q !== undefined) {
      const image = covers.get(q);
      pageTex[q] = { tex: brush.texture(drawPage(pages[q], photos, image ?? undefined, fonts), undefined, true, true), ratio: PAGE.w / PAGE.h, ready: still ? 1 : 0 };
      image?.close();
      covers.delete(q);
    }
    pageTex.forEach((t, p) => { if (t && Math.abs(p - k) > 7) { brush.drop(t.tex); pageTex[p] = undefined; } });
    return near.some((p) => !pageTex[p]);
  };

  // ── 지도와 지구본 ── 카메라는 하나입니다. 멀리 물러나면(k 가 작으면) 지도가 말려 지구본이 됩니다.
  let map: AlbumMap | undefined;
  let world: WebGLTexture | undefined;
  let lit = still ? 1 : 0;
  let routeT = still ? 1 : 0;
  const spots = places.map((p) => project(p.at, SIZE));
  let cam: Camera = { x: SIZE / 2, y: SIZE / 2, k: 0.01 };
  let fly: { at: (t: number) => Camera; to: Camera; from: number; dur: number } | null = null;
  let coast: [number, number] | null = null;
  let globe = false;
  let ballT = 0;
  let moved = 0;
  /** 묶음이 땅에서 떨어진 거리. 나라 그림과 사진 묶음을 따로 기억합니다. */
  const floats = [places.map(() => [0, 0]), places.map(() => [0, 0])];
  const heat = places.map(() => 0);
  /** 지금 화면에 놓인 묶음과, 그 가운데 손으로 고를 수 있는 것 */
  let stops: Cluster[] = [];
  let clusters: Cluster[] = [];
  /** 0 이면 세계, 1 이면 한 나라. 단추로 가든 휠이나 손가락으로 가든 카메라가 다가간 만큼만 보고 정합니다. */
  let level = 0;
  /** 온 세상이 다 보일 때의 배율 */
  let farK = 1;
  /** 나라 그림과, 종이 위로 떠오른 정도 */
  const arts = new Map<string, { image?: ImageBitmap; t: number }>();
  for (const name of new Set(places.flatMap((p, i) => (photosOf[i].length && LANDS[p.country] ? [p.country] : [])))) {
    arts.set(name, { t: still ? 1 : 0 });
    void bitmap(`/album/land-${LANDS[name]}.webp`).then((image) => { if (alive) { arts.get(name)!.image = image; wake(); } else image.close(); }).catch(() => { arts.delete(name); if (alive) wake(); });
  }
  const topOf = new Map<number, [Cluster, number]>();
  let hotPlace = -1;
  let seas = { sea: [0, 0, 0], land: [0, 0, 0], line: [1, 1, 1], glow: [1, 1, 1] };
  /** 바탕색. 겹친 사진 사이를 이 색으로 한 줄 띄웁니다. */
  let night = [0, 0, 0];
  let land = '';
  const nameLand = (name: string) => { if (name !== land) { land = name; on.land(name); } };
  fetch('/album/map.json').then((r) => r.json()).then((raw) => { if (alive) { map = readMap(raw); wake(2600); } }).catch(() => {});
  const needWorld = () => {
    if (world || !alive) return;
    void bitmap('/album/world.png').then((image) => { if (alive && !world) { world = brush.texture(image, undefined, true, true); wake(); } image.close(); }).catch(() => {});
  };

  const midY = () => (top - bottom) / 2;
  const small = () => W < 640;
  const spinOf = (c: Camera) => facing(c.x / SIZE, c.y / SIZE);
  const radiusOf = (c: Camera) => (c.k * BALL) / Math.cos(spinOf(c)[1]);
  const camFrom = (lon: number, lat: number, r: number): Camera => {
    const f = clamp(lat, -1.25, 1.25);
    const [x, y] = project([(f * 180) / Math.PI, 0], SIZE);
    return { x: x + (wrap(lon, Math.PI * 2) / (Math.PI * 2)) * SIZE, y, k: (r * Math.cos(f)) / BALL };
  };
  const ballSize = () => Math.min(W * 0.42, (H - top - bottom) * 0.54);
  const ballAt = () => [W >= 1200 ? W * 0.04 : 0, midY() + (small() ? -14 : 10)] as const;
  const ballHome = () => {
    const [lon, lat] = [places.reduce((s, p) => s + p.at[1], 0) / places.length, places.reduce((s, p) => s + p.at[0], 0) / places.length];
    return camFrom((lon * Math.PI) / 180, ((lat - 8) * Math.PI) / 180, ballSize());
  };
  const setGlobe = (v: boolean) => {
    if (v === globe) return;
    globe = v;
    needWorld();
    on.globe(v);
    wake(1600);
  };
  const fit = (list: number[], pad = 1, most = 1.25): Camera => {
    const xs = list.map((i) => spots[i][0]);
    const ys = list.map((i) => spots[i][1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const wide = W >= 900;
    const [aw, ah] = [W * (wide ? 0.54 : 0.64), (H - top - bottom) * (wide ? 0.62 : 0.5)];
    const k = Math.min(most, Math.min(aw / Math.max(1, x1 - x0), ah / Math.max(1, y1 - y0)) * pad);
    return { x: (x0 + x1) / 2 - (wide ? W * 0.1 : 0) / k, y: (y0 + y1) / 2 - (midY() + 50) / k, k };
  };
  /** 한 나라가 화면을 채울 만큼 다가갔으면 그 나라. 화면 가운데에서 가장 가까운 곳으로 정합니다. */
  const landOf = (c: Camera) => {
    if (globe || c.k < overview().k * 1.7) return '';
    let best = ['', Math.hypot(W, H) * 0.42] as [string, number];
    const [mx, my] = [W >= 900 ? W * 0.1 : 0, midY() + 50];
    places.forEach((p, i) => {
      if (!photosOf[i].length) return;
      const d = Math.hypot((spots[i][0] - c.x) * c.k - mx, (spots[i][1] - c.y) * c.k - my);
      if (d < best[1]) best = [p.country, d];
    });
    return best[0];
  };
  const inCountry = (name: string) => places.flatMap((p, i) => (p.country === name && photosOf[i].length ? [i] : []));
  const overview = () => fit(places.flatMap((_, i) => (photosOf[i].length ? [i] : [])));
  const flyTo = (to: Camera) => {
    coast = null;
    moved = performance.now();
    setGlobe(radiusOf(to) < Math.min(W, H) * 0.8);
    if (still) { cam = to; return wake(); }
    const f = flight(cam, { ...to, x: cam.x + (ballT > 0.5 ? wrap(to.x - cam.x, SIZE) : to.x - cam.x) }, W);
    fly = { at: f.at, to, from: performance.now(), dur: clamp(f.length * 420, 800, 1700) };
    wake(fly.dur + 700);
  };
  /** 장소를 열면 그 나라가 배경으로 크게 섭니다. 멀리 떨어진 작은 섬은 셈에서 뺍니다. */
  const camOf = (i: number): Camera => {
    const land = map?.been.find((b) => b.name === places[i].country);
    if (!land) return { x: spots[i][0], y: spots[i][1], k: 0.2 };
    const area = ({ box }: { box: number[] }) => (box[2] - box[0]) * (box[3] - box[1]);
    const most = Math.max(...land.rings.map(area));
    const [x0, y0, x1, y1] = land.rings.filter((r) => area(r) > most * 0.08).reduce((a, { box }) => [Math.min(a[0], box[0]), Math.min(a[1], box[1]), Math.max(a[2], box[2]), Math.max(a[3], box[3])], [1e9, 1e9, -1e9, -1e9]);
    const k = Math.min((W * 0.96) / (x1 - x0), ((H - top - bottom) * 1.2) / (y1 - y0));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - midY() / k, k };
  };
  /** 한 나라로 다가간 자리. 한 곳만 다녀온 나라도 그림이 사진 묶음으로 바뀔 만큼은 다가갑니다. */
  const landCam = (name: string) => {
    const list = inCountry(name);
    return list.length > 1 ? fit(list, 0.92) : fit(list, 1, Math.max(camOf(list[0]).k, farK * 2.7));
  };
  const pan = (dx: number, dy: number) => {
    if (globe) {
      const r = radiusOf(cam);
      const [lon, lat] = spinOf(cam);
      cam = camFrom(lon - dx / r, lat + dy / r, r);
    } else cam = { ...cam, x: cam.x - dx / cam.k, y: cam.y - dy / cam.k };
    moved = performance.now();
  };
  const zoomAt = (x: number, y: number, was: Camera, k: number) => {
    const least = (ballSize() * 0.8 * Math.cos(spinOf(was)[1])) / BALL;
    const next = clamp(k, least, 1.3);
    cam = globe ? { ...was, k: next } : { k: next, x: was.x + x / was.k - x / next, y: was.y + y / was.k - y / next };
    const r = radiusOf(cam);
    const span = Math.min(W, H);
    if (!globe && r < span * 0.95) setGlobe(true);
    else if (globe && r > span * 1.25) setGlobe(false);
    moved = performance.now();
    wake();
  };

  /** 지도 위의 한 곳이 지금 화면 어디에 있는지. 셋째 값은 보이는 쪽을 향한 정도(0~1)입니다. */
  const screenOf = (i: number): [number, number, number] => {
    const [fx, fy] = [(spots[i][0] - cam.x) * cam.k, (spots[i][1] - cam.y) * cam.k];
    const g = bend();
    if (g <= 0) return [fx, fy, 1];
    const spin = spinOf(cam);
    const [bx, by] = ballAt();
    const [x, y, z] = rolled(((spots[i][0] - cam.x) / SIZE) * Math.PI * 2, (places[i].at[0] * Math.PI) / 180, spin[1], fy, radiusOf(cam), g);
    const k = EYE / (EYE - z);
    return [(x + bx * g) * k, (y + by * g) * k, mix(1, smooth((onBall(places[i].at, spin)[2] - 0.04) / 0.2), g)];
  };
  const bend = () => smooth((ballT - 0.16) / 0.84);
  const cardSize = () => (small() ? 58 : 84);
  const artSize = () => (small() ? 76 : 108);
  /** 가까운 곳을 한 묶음으로 모읍니다. near 가 끝이 없으면 나라마다 한 묶음이 됩니다. */
  const gather = (near: number, long: number) => {
    const list: Cluster[] = [];
    places.forEach((p, i) => {
      if (!photosOf[i].length) return;
      const [x, y, face] = screenOf(i);
      const beside = list.find((c) => places[c.places[0]].country === p.country && Math.hypot(c.x / c.places.length - x, c.y / c.places.length - y) < near);
      if (beside) { beside.places.push(i); beside.x += x; beside.y += y; beside.face = Math.min(beside.face, face); beside.count += photosOf[i].length; }
      else list.push({ places: [i], x, y, face, label: '', count: photosOf[i].length, top: [], card: [0, 0], now: [0, 0], size: long, alpha: 1, said: 1, art: false });
    });
    for (const c of list) {
      c.x /= c.places.length;
      c.y /= c.places.length;
      const { country, name } = places[c.places[0]];
      const all = places.filter((p, i) => p.country === country && photosOf[i].length).length;
      c.label = near === Infinity ? country : c.places.length === 1 ? name : c.places.length === all ? country : `${name} 근처`;
      // 묶음 맨 위에는 대표 사진을 놓습니다. 곳마다 첫 사진을 번갈아 고릅니다.
      const firsts = [0, 1, 2, 3, 4].flatMap((k) => c.places.flatMap((q) => photosOf[q].slice(k, k + 1)));
      c.top = firsts.sort((a, b) => Number(!!photos[b].cover) - Number(!!photos[a].cover)).slice(0, 5);
    }
    // 지도에서는 땅 위로 띄우고, 지구본에서는 서로 가까우니 가운데에서 바깥으로 꽃다발처럼 벌립니다.
    const g = bend();
    const mid = [0, 1].map((a) => list.reduce((t, c) => t + (a ? c.y : c.x), 0) / Math.max(1, list.length));
    const reach = radiusOf(cam) * 0.62;
    for (const c of list) {
      const [ex, ey] = [c.x - mid[0], c.y - mid[1]];
      const d = Math.max(1, Math.hypot(ex, ey));
      c.card = [c.x + (g * Math.min(reach, long * 2.6) * ex) / d, c.y + mix(-(small() ? 40 : 56) - long / 2, (Math.min(reach, long * 2.6) * ey) / d, g)];
    }
    // 묶음끼리 겹치지 않게 서로 밀어냅니다. 한 나라에 여러 곳을 다녀와도 저절로 벌어집니다.
    const seen = list.filter((c) => c.face > 0.02 && Math.abs(c.x) < W * 0.7 && Math.abs(c.y) < H * 0.7);
    const [dx, dy] = [long * 1.32, long * 1.52];
    for (let step = 0; step < 14; step++) {
      for (let a = 0; a < seen.length; a++) for (let b = a + 1; b < seen.length; b++) {
        const [p, q] = [seen[a].card, seen[b].card];
        const [ex, ey] = [dx - Math.abs(p[0] - q[0]), dy - Math.abs(p[1] - q[1])];
        if (ex <= 0 || ey <= 0) continue;
        const axis = ex / dx < ey / dy ? 0 : 1;
        const by = ((axis ? ey : ex) / 2) * (p[axis] < q[axis] || (p[axis] === q[axis] && a < b) ? 1 : -1) * 0.7;
        p[axis] -= by;
        q[axis] += by;
      }
      // 밀려난 사진이 화면 옆으로 잘리지 않게 합니다. 땅이 화면 끝에 있으면 그 자리까지만 따라 나갑니다.
      for (const { x, card } of seen) card[0] = clamp(card[0], -Math.max(W / 2 - long * 0.7, Math.abs(x)), Math.max(W / 2 - long * 0.7, Math.abs(x)));
    }
    return list;
  };
  /** 세계에서는 나라 그림을, 다가가면 사진 묶음을 놓습니다. 바뀌는 동안에는 사진이 그림이 있던 자리에서 나와 제 땅으로 갑니다. */
  const settle = (dt: number) => {
    const [lands, spots_] = [level < 1 ? gather(Infinity, artSize()) : [], level > 0 ? gather(NEAR, cardSize()) : []];
    const hasArt = (c: Cluster) => arts.has(places[c.places[0]].country);
    let busy = false;
    for (const [list, float] of [[lands, floats[0]], [spots_, floats[1]]] as const) for (const c of list) {
      const f = float[c.places[0]];
      for (const [a, g] of [[0, c.card[0] - c.x], [1, c.card[1] - c.y]] as const) {
        const there = Math.abs(g - f[a]) < 0.4;
        if (!there) busy = true;
        f[a] = there || still || (!f[0] && !f[1]) ? g : mix(f[a], g, 1 - Math.exp(-dt * 9));
      }
      c.now = [c.x + f[0], c.y + f[1]];
    }
    const u = smooth((level - 0.12) / 0.72);
    for (const c of lands) {
      c.art = hasArt(c);
      c.alpha = c.art ? 1 - smooth((level - 0.16) / 0.6) : Number(level < 0.5);
      c.said = c.art ? 1 - smooth((level - 0.1) / 0.35) : 1;
      c.size *= c.art ? 1 + level * 0.16 : cardSize() / artSize();
    }
    for (const c of spots_) {
      if (!hasArt(c)) { c.alpha = Number(level >= 0.5); continue; }
      const land_ = lands.find((l) => places[l.places[0]].country === places[c.places[0]].country);
      if (!land_) continue;
      c.alpha = u;
      c.size *= mix(0.6, 1, u);
      c.said = smooth((level - 0.5) / 0.4);
      c.now = [mix(land_.now[0], c.now[0], u), mix(land_.now[1] + (land_.size - c.size) / 2, c.now[1], u)];
    }
    stops = [...lands, ...spots_].filter((c) => c.alpha > 0.004);
    clusters = stops.filter((c) => c.alpha > 0.5);
    topOf.clear();
    for (const c of stops) if (!c.art) c.top.forEach((i, rank) => topOf.set(i, [c, rank]));
    return busy;
  };

  // ── 시간의 흐름 ──
  let line = { spot: new Map<number, Drift>(), loop: 1, year: new Map<string, number>() };
  /** 사진이 흐르는 띠의 높이와 가운데. 좁은 화면에서는 큰 해가 놓일 자리를 위에 비웁니다. */
  const band = () => { const [t, b] = small() ? [178, bottom + 92] : [top + 6, bottom + 96]; return { h: Math.max(180, H - t - b), mid: (t + H - b) / 2 - H / 2 }; };
  let flow = 0;
  let rest = 0;
  /** 지금 자리에서 이 자리까지의 거리. 끝을 지나면 처음으로 이어집니다. */
  const ahead = (x: number, pos = roll.time.pos) => wrap(x - pos, line.loop);
  const nearest = (x: number) => timed.reduce((b, i) => (Math.abs(ahead(line.spot.get(i)!.x, x)) < Math.abs(ahead(line.spot.get(b)!.x, x)) ? i : b), timed[0]);

  // ── 밀착 인화지 ──
  let by: GroupBy = 'time';
  let groups = grouped(photos, places, by);
  let density: Density = 'big';
  let wallOf = contact([], [], { w: 1, goal: 1 });
  let groupOf = new Map<number, number>();
  const wallSide = () => (small() ? 20 : Math.max(44, (W - 1560) / 2));
  /** 넓은 화면에서는 이름이 왼쪽 칸에 서고, 좁은 화면에서는 사진 위에 앉습니다. */
  const wallShape = () => {
    const big = density === 'big';
    if (W >= 900) return { index: 208, head: 0, goal: big ? Math.min(250, H * 0.27) : 92, gap: big ? 10 : 4, between: big ? 88 : 44 };
    return { index: 0, head: 58, goal: big ? (small() ? 150 : 210) : small() ? 62 : 88, gap: big ? 6 : 3, between: big ? 44 : 26 };
  };
  let hotGroup = -1;

  // ── 펼친 묶음 ──
  let board = { at: new Map<number, Rect>(), height: 0, side: 0, start: 0 };
  const layRoom = () => {
    if (!room) return;
    const side = small() ? 16 : Math.max(48, (W - 1480) / 2);
    // album.module.css 의 .room 과 같은 크기로 이름이 차지하는 높이를 셈합니다.
    const letters = clamp(W * 0.092, 52, 140) * 1.12;
    const start = (small() ? 84 : clamp(H * 0.14, 104, 140)) + letters + 82;
    const { rects, height } = spread(room.photos.map((i) => ratio[i]), W - side * 2, (H - top - 90) * (small() ? 0.62 : 0.8), letters + 30, (k, w) => {
      const note = photos[room!.photos[k]].note;
      return 34 + (note ? Math.ceil((note.length * 14.5) / Math.min(340, Math.max(130, w))) * 26 + 8 : 0);
    });
    board = { at: new Map(room.photos.map((i, k) => [i, rects[k]])), height: start + height, side, start };
    roll.room.max = Math.max(0, board.height + (room.next ? 190 : 60) + bottom - H);
  };

  const arrange = () => {
    const space = { w: W, h: band().h };
    const beat = [2, 0, 1, 2, 1, 0];
    let year = '';
    const { spots: at, length } = scatter(timed.map((i, k) => {
      const y = photos[i].date!.slice(0, 4);
      const gap = y !== year;
      year = y;
      return { ratio: ratio[i], layer: photos[i].cover ? 2 : photos[i].note ? Math.max(1, beat[k % 6]) : beat[k % 6], gap, luck: luck[i] };
    }), space);
    line = { spot: new Map(timed.map((i, k) => [i, at[k]])), loop: Math.max(length + W * 0.75, W * 3.2), year: new Map() };
    timed.forEach((i, k) => { const y = photos[i].date!.slice(0, 4); if (!line.year.has(y)) line.year.set(y, at[k].x); });
    roll.time.max = Math.max(1, length);
    on.ruler(at.map((q) => q.x / roll.time.max));

    wallOf = contact(groups.map((g) => g.photos), ratio, { w: W - wallSide() * 2, ...wallShape() });
    groupOf = new Map(groups.flatMap((g, k) => g.photos.map((i) => [i, k] as const)));
    roll.grid.max = Math.max(0, wallTop() + wallOf.height + bottom + 10 - H);
    layRoom();
    placeHeads();
  };
  const wallTop = () => (W < 900 ? 178 : 138);
  /** 묶음 이름의 자리. 넓은 화면에서는 그 묶음을 지나는 동안 위에 붙어 따라옵니다. */
  const placeHeads = () => heads.forEach((el, k) => {
    const b = wallOf.bands[k];
    if (!el || !b) return;
    const y = b.y - roll.grid.pos;
    const seen = y + b.h > -40 && y < H;
    lit_(el, seen);
    if (seen) put(el, `translate3d(${wallSide().toFixed(1)}px, ${(wallTop() + (W >= 900 ? Math.min(Math.max(0, y), Math.max(y, y + b.h - 92)) : y)).toFixed(1)}px, 0)`);
  });

  const pageSize = () => {
    const h = Math.min((H - top - bottom) * 0.97, (W * 0.84 * PAGE.h) / PAGE.w);
    return { w: (h * PAGE.w) / PAGE.h, h, y: midY() + 4 };
  };

  // ── 자리 ──
  const nowhere = (i: number, z = -200) => sheet({ ...cur[i], z, alpha: 0 });
  const bob = (i: number, size: number) => (still ? 0 : Math.sin(performance.now() / 2900 + luck[i][2] * 6.28) * size);
  const tilt = [0, 0];
  const lean = [0, 0];
  const mouse = { x: 0, y: 0, in: false };
  const roomSpot = (i: number): Sheet => {
    const r = board.at.get(i);
    if (!r) return nowhere(i);
    const y = r.y + board.start - roll.room.pos - H / 2 + r.h / 2;
    const come = still ? 1 : smooth((H / 2 + 20 - (y - r.h / 2)) / (H * 0.2));
    return sheet({ x: r.x + board.side - W / 2 + r.w / 2, y: y + (1 - come) * 36, w: r.w, h: r.h, z: 4, alpha: 0.15 + come * 0.85 });
  };
  const spot: Record<View, (i: number) => Sheet> = {
    map(i) {
      const hit = topOf.get(i);
      if (!hit) {
        // 다른 보기에서 세계 지도로 돌아올 때, 사진은 그 나라의 그림 속으로 작아지며 들어갑니다.
        const home = stops.find((c) => c.art && c.top.includes(i));
        return home ? sheet({ x: home.now[0], y: home.now[1], z: -30, w: 44 * Math.min(1, ratio[i]), h: 44 / Math.max(1, ratio[i]), alpha: 0 }) : nowhere(i);
      }
      const [c, rank] = hit;
      const p = placeIndex.get(photos[i].place!)!;
      const lead = c.places[0];
      const hot = heat[lead];
      const long = c.size * (1 + hot * 0.24);
      const shape = mix(ratio[c.top[0]], ratio[i], rank ? hot : 1);
      const [w, h] = shape > 1 ? [long, long / shape] : [long * shape, long];
      // 뒤에 겹친 사진은 모서리만 보이다가, 손을 올리면 아래를 축으로 부채처럼 벌어집니다.
      const side = [0, -1, 1, -2, 2][rank] - (c.top.length === 2 ? -0.5 : 0);
      const turn_ = side * 0.15 * hot;
      const tuck = Math.min(rank, 2) * 5 * (1 - hot);
      const reach = long * (c.top.length > 3 ? 2.5 : 3.1);
      const [ax, ay] = c.now;
      return sheet({
        x: ax + tuck + Math.sin(turn_) * reach,
        y: ay - tuck + (1 - Math.cos(turn_)) * reach - long * 0.1 * hot,
        z: 20 - rank * 1.5 + hot * 24,
        w, h, rz: turn_, alpha: c.face * c.alpha * (rank > 2 ? hot : 1), border: small() ? 1.5 : 2, dim: Math.min(rank, 3) * 0.24 * (1 - hot * 0.8),
      });
    },
    time(i) {
      const s = line.spot.get(i);
      if (!s) return nowhere(i);
      const x = ahead(s.x) * PACE[s.layer];
      const { mid } = band();
      if (Math.abs(x) - s.w > W * 0.8) return sheet({ x, y: s.y + mid, z: -90, w: s.w, h: s.h, alpha: 0 });
      // 왼쪽으로 지나간 날은 조금씩 작아지며 어둠에 잠기고, 오른쪽의 지금은 또렷합니다.
      const past = smooth((-x - W * 0.1) / (W * 0.27));
      const size = 1 - past * 0.14;
      return sheet({
        x: x - lean[0] * (s.layer + 0.4) * 9,
        y: s.y * (1 - past * 0.1) + mid + bob(i, 2 + s.layer * 1.6) - lean[1] * (s.layer + 0.4) * 6,
        z: [-60, -10, 30][s.layer], w: s.w * size, h: s.h * size, border: [2, 4, 6][s.layer], dim: 1 - (1 - [0.44, 0.2, 0][s.layer]) * (1 - past * 0.7),
      });
    },
    flip(i) {
      const k = pageOf.get(i);
      const { w, h, y } = pageSize();
      if (k === undefined) return nowhere(i);
      const d = k - roll.flip.pos;
      const page = pages[k];
      const u = w / PAGE.w;
      const s = slotOf(page);
      const slot = { x: (s.x + s.w / 2 - PAGE.w / 2) * u, y: y + (s.y + s.h / 2 - PAGE.h / 2) * u };
      // 대표 사진은 종이에 인쇄되어 있고, 보기를 옮기거나 달을 펼치는 동안에만 종이에서 떨어져 나옵니다.
      const near = Math.abs(d) < 0.5;
      if (page.cover === i) return sheet({ ...slot, z: near ? 1 : -20, w: s.w * u, h: s.h * u, rx: pageTilt[0], ry: pageTilt[1], alpha: near && since() < 1 && begun ? 1 : 0 });
      const at = page.photos.filter((q) => q !== page.cover).indexOf(i);
      const space = (W - w) / 2;
      const many = Math.min(6, page.photos.length - 1);
      if (space < 200 || at >= many) return sheet({ ...slot, z: -30, w: 90 * ratio[i], h: 90, alpha: 0 });
      // 같은 달의 다른 사진들은 종이 양옆에 같은 크기의 칸으로 줄을 맞춰 섭니다.
      const left = at % 2 === 0;
      const tier = Math.floor(at / 2);
      const tiers = Math.ceil((many - (left ? 0 : 1)) / 2);
      // 왼쪽 아래에는 달 고르기가 있으니 그만큼 위로 모읍니다.
      const foot = left && W >= 1200 ? 150 : 0;
      const gap = 14;
      const cell = Math.min(space * 0.46, (H - top - bottom - 150 - gap * 2) / 3, 190);
      const on = lift[i];
      const long = cell * 1.5;
      const [pw, ph] = [mix(cell, ratio[i] > 1 ? long : long * ratio[i], on), mix(cell, ratio[i] > 1 ? long / ratio[i] : long, on)];
      return sheet({
        x: (left ? -1 : 1) * (w / 2 + space * 0.5) - lean[0] * 10,
        y: Math.max(y - foot / 2, -H / 2 + top + 34 + (tiers * (cell + gap) - gap) / 2) + (tier - (tiers - 1) / 2) * (cell + gap) + d * (110 + tier * 26) - lean[1] * 7,
        z: 8 + at + on * 20, w: pw, h: ph, alpha: clamp(1.15 - Math.abs(d) * 2.4), border: 0,
      });
    },
    grid(i) {
      const r = wallOf.cells.get(i);
      if (!r) return nowhere(i);
      const [x, y] = [r.x + wallSide() - W / 2 + r.w / 2, r.y + wallTop() - roll.grid.pos - H / 2 + r.h / 2];
      if (Math.abs(y) > H) return sheet({ x, y, w: r.w, h: r.h, z: 2, alpha: 0 });
      const over = clamp((y + r.h / 2 - (H / 2 - foot + 24)) / 90) * 0.92;
      const on = lift[i];
      if (on < 0.004) return sheet({ x, y, w: r.w, h: r.h, z: 2, alpha: 1 - over });
      // 손을 올린 한 장만 제자리에서 커집니다. 이웃은 밀지 않고, 벽의 끝을 넘지 않게 안쪽으로 들어옵니다.
      const long = small() ? 150 : 230;
      const k = 1 + on * clamp(long / Math.max(r.w, r.h) - 1, 0.05, 3);
      const [w, h] = [r.w * k, r.h * k];
      const [x0, x1] = [-W / 2 + wallSide() + wallShape().index + w / 2, W / 2 - wallSide() - w / 2];
      return sheet({ x: mix(x, x1 > x0 ? clamp(x, x0, x1) : x, on), y, w, h, z: 2 + on * 20, alpha: 1 - over });
    },
  };
  /** 꺼낸 사진과 설명이 한 덩어리로 놓이는 자리(px, 화면 왼쪽 위에서부터). 넓으면 설명이 사진 옆에, 좁으면 아래에 섭니다. */
  const shot = (i: number) => {
    if (W >= 900) {
      const [side, air] = [W >= 1200 ? 330 : 280, W >= 1200 ? 72 : 44];
      const h = Math.min((W - 112 - side - air) / ratio[i], H - top - bottom - 26, 1100);
      const w = h * ratio[i];
      return { x: (W - w - air - side) / 2, y: top + 4 + (H - top - bottom - 26 - h) / 2, w, h, air };
    }
    const area = H - top - bottom - 188;
    const h = Math.min((W - 40) / ratio[i], area, 900);
    return { x: (W - h * ratio[i]) / 2, y: top + 14 + (area - h) * 0.42, w: h * ratio[i], h, air: 22 };
  };
  const stand = (i: number): Sheet => {
    const { x, y, w, h } = shot(i);
    const near = (EYE - 180) / EYE;
    return sheet({ x: (x + w / 2 - W / 2) * near, y: (y + h / 2 - H / 2) * near, z: 180, w: w * near, h: h * near, rx: lean[1] * -0.025, ry: lean[0] * 0.035 });
  };
  /** 설명이 사진의 위아래에 맞춰 서도록 자리를 CSS 에 알려 줍니다. */
  const placeCard = () => {
    if (opened < 0) return;
    const { x, y, w, h, air } = shot(opened);
    for (const [k, v] of [['x', W >= 900 ? x + w + air : 20], ['y', W >= 900 ? y : y + h + air], ['w', w], ['h', h]] as const) root.style.setProperty(`--shot-${k}`, `${v.toFixed(1)}px`);
  };

  // ── 손 ──
  let hover = -1;
  const lift = photos.map(() => 0);
  /** 이름이나 손이 가리켜 밝게 남은 정도 */
  const warm = photos.map(() => 0);
  let focus = 0;
  /** 잡은 사진의 가로 자리. 이웃은 여기에서 비켜납니다. */
  let eye = 0;
  let foot = 128;
  let folded = false;
  const fold = (v: boolean) => { if (v !== folded) { folded = v; on.fold(v); wake(800); } };
  let nowGroup = -1;
  /** 색인에서 고른 묶음과 그때 멈출 자리. 다시 굴리기 전까지는 고른 이름이 켜져 있습니다. */
  let aimed = { k: -1, to: 0 };
  /** 달력 맨 앞 장이 기운 정도와, 손을 올린 날 */
  const pageTilt = [0, 0];
  let front = sheet({});
  let day: ReturnType<typeof dayAt>;
  let dayT = 0;
  let dayOn = false;
  let boarded = -1;
  /** 다음 사진으로 넘길 때 밀려 나가는 사진 */
  let gone = { i: -1, dir: 0 };
  const held = { i: -1, x: 0, y: 0, dx: 0, dy: 0, on: 0, t: 0, sx: 0 };
  const touches = new Map<number, [number, number]>();
  let drag: { x: number; y: number; px: number; py: number; t: number; moved: boolean; photo: number; pull: boolean; roll: number; trail: [number, number, number][] } | null = null;
  let pinch: { d: number; cam: Camera } | null = null;

  const order: number[] = [];
  const pick = (x: number, y: number) => {
    for (let k = order.length - 1; k >= 0; k--) if (cur[order[k]].alpha > 0.4 && inside(x, y, corners(cur[order[k]]))) return order[k];
    return -1;
  };
  const local = (e: PointerEvent | WheelEvent): [number, number] => {
    const b = root.getBoundingClientRect();
    return [e.clientX - b.left - W / 2, e.clientY - b.top - H / 2];
  };
  const clusterAt = (x: number, y: number) => {
    const i = pick(x, y);
    if (i >= 0) return topOf.get(i)?.[0];
    return clusters.find((c) => {
      const half = c.size / 2;
      const [dx, dy] = [Math.abs(c.now[0] - x), y - c.now[1]];
      return c.face > 0.5 && (Math.hypot(c.x - x, c.y - y) < 14 || (dx < half + 8 && dy > (c.art ? -half : half - 2) && dy < half + 30));
    });
  };
  /** 넘기는 중이 아닐 때, 달력에서 손이 놓인 날 */
  const dayUnder = (x: number, y: number) => {
    const k = Math.round(roll.flip.pos);
    if (view !== 'flip' || room || opened >= 0 || Math.abs(roll.flip.pos - k) > 0.04) return undefined;
    const p = pageSize();
    return dayAt(pages[k], photos, ((x + p.w / 2) / p.w) * PAGE.w, ((y - p.y + p.h / 2) / p.h) * PAGE.h);
  };
  const onPage = (x: number, y: number) => { const p = pageSize(); return Math.abs(x) < p.w / 2 && Math.abs(y - p.y) < p.h / 2; };

  const tap = (x: number, y: number) => {
    const i = pick(x, y);
    if (opened >= 0) return i === opened ? undefined : api.close();
    if (room) return i >= 0 ? on.open(i) : undefined;
    if (view === 'map') {
      const c = clusterAt(x, y);
      if (!c) return;
      if (c.art) flyTo(landCam(places[c.places[0]].country));
      else if (c.places.length === 1) api.openPlace(places[c.places[0]].id);
      else flyTo(fit(c.places, 0.92));
      hotPlace = -1;
      return;
    }
    if (i >= 0) return on.open(i);
    const d = dayUnder(x, y);
    if (d) return on.open(d.photo);
    if (view === 'flip' && onPage(x, y)) api.openMonth(Math.round(roll.flip.pos));
  };

  const down = (e: PointerEvent) => {
    if (e.button || !(e.target instanceof HTMLCanvasElement)) return;
    const [x, y] = local(e);
    touches.set(e.pointerId, [x, y]);
    root.setPointerCapture(e.pointerId);
    fly = coast = null;
    if (touches.size === 2 && view === 'map' && !room) {
      const [a, b] = [...touches.values()];
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), cam: { ...cam } };
      drag = null;
      return;
    }
    base = null;
    const r = reel();
    if (r === roll.time || r === roll.grid || r === roll.room) r!.to = r!.pos;
    drag = { x, y, px: x, py: y, t: performance.now(), moved: false, photo: view === 'time' && !room ? pick(x, y) : -1, pull: false, roll: r?.to ?? 0, trail: [[x, y, performance.now()]] };
    wake();
  };
  const moveTo = (e: PointerEvent) => {
    const [x, y] = local(e);
    if (touches.has(e.pointerId)) touches.set(e.pointerId, [x, y]);
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()];
      return zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, globe ? cam : pinch.cam, (pinch.cam.k * Math.hypot(a[0] - b[0], a[1] - b[1])) / pinch.d);
    }
    Object.assign(mouse, { x, y, in: e.pointerType === 'mouse' && e.target instanceof HTMLCanvasElement });
    if (mouse.in) wake(300);
    else { hover = -1; if (!drag && !(e.target as Element).closest?.('nav')) hotPlace = -1; say(''); }
    if (e.pointerType === 'mouse') { tilt[0] = (x / W) * 2; tilt[1] = (y / H) * 2; }
    if (!drag) {
      if (e.target instanceof HTMLCanvasElement) aim();
      return;
    }
    const [dx, dy] = [x - drag.x, y - drag.y];
    if (!drag.moved && Math.hypot(dx, dy) > 7) {
      drag.moved = true;
      // 사진을 위아래로 당기거나 잠깐 쥐고 있다가 움직이면 손에 듭니다. 옆으로 밀면 시간이 흐릅니다.
      drag.pull = opened < 0 && drag.photo >= 0 && (Math.abs(dy) > Math.abs(dx) * 1.4 || performance.now() - drag.t > 260);
      if (drag.pull) { Object.assign(held, { i: drag.photo, x, y, dx: cur[drag.photo].x - x, dy: cur[drag.photo].y - y, on: 1 }); root.dataset.held = ''; }
    }
    if (!drag.moved) return;
    drag.trail = [...drag.trail.slice(-5), [x, y, performance.now()]];
    if (drag.pull) Object.assign(held, { x, y });
    else if (opened >= 0) held.sx = dx;
    else if (room) roll.room.to = roll.room.pos = clamp(drag.roll - dy, -80, roll.room.max + 80);
    else if (view === 'map') pan(x - drag.px, y - drag.py);
    else if (view === 'time') roll.time.to = roll.time.pos = drag.roll - dx;
    else if (view === 'grid') roll.grid.to = roll.grid.pos = clamp(drag.roll - dy, -80, roll.grid.max + 80);
    else roll.flip.to = clamp(drag.roll - (Math.abs(dy) > Math.abs(dx) ? dy : dx) / (pageSize().h * 0.7), -0.12, roll.flip.max + 0.02);
    [drag.px, drag.py] = [x, y];
    wake(900);
  };
  const up = (e: PointerEvent) => {
    wake(900);
    touches.delete(e.pointerId);
    if (pinch) { if (touches.size < 2) pinch = null; return; }
    if (!drag) return;
    const d = drag;
    drag = null;
    rest = performance.now() + 1400;
    const [x, y] = local(e);
    delete root.dataset.held;
    if (d.pull) {
      const i = held.i;
      held.on = 0;
      if (e.type === 'pointerup' && Math.hypot(x - d.x, y - d.y) > 110) on.open(i);
      return wake(1500);
    }
    if (e.type === 'pointercancel') return;
    if (!d.moved) return tap(x, y);
    const [px, py, pt] = d.trail[0];
    const span = Math.max(16, performance.now() - pt) / 1000;
    const [vx, vy] = [(x - px) / span, (y - py) / span];
    if (opened >= 0) { held.sx = 0; if (Math.abs(x - d.x) > 60) api.step(x < d.x ? 1 : -1); else if (y - d.y > 90) api.close(); }
    else if (room) roll.room.to = clamp(roll.room.pos - vy * 0.28, 0, roll.room.max);
    else if (view === 'map') { if (!still && Math.hypot(vx, vy) > 60) coast = [vx, vy]; }
    else if (view === 'time') roll.time.to = roll.time.pos - vx * 0.3;
    else if (view === 'grid') roll.grid.to = clamp(roll.grid.pos - vy * 0.28, 0, roll.grid.max);
    else { const m = Math.abs(vy) > Math.abs(vx) ? vy : vx; roll.flip.to = clamp(Math.round(Math.abs(m) > 240 ? d.roll - Math.sign(m) : roll.flip.to), 0, roll.flip.max); }
    wake(1800);
  };
  const wheel = (e: WheelEvent) => {
    if (e.target instanceof Element && e.target.closest('[data-scrolls]')) return;
    e.preventDefault();
    if (opened >= 0) return;
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1;
    const [dx, dy] = [e.deltaX * unit, e.deltaY * unit];
    const main = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (room) roll.room.to = clamp(roll.room.to + dy, 0, roll.room.max);
    else if (view === 'map') {
      fly = coast = null;
      const [x, y] = local(e);
      return zoomAt(x, y, cam, cam.k * Math.exp(-clamp(dy, -160, 160) * (e.ctrlKey ? 0.012 : 0.0022)));
    } else if (view === 'time') { roll.time.to += main * 1.1; rest = performance.now() + 900; }
    else if (view === 'grid') roll.grid.to = clamp(roll.grid.to + dy, 0, roll.grid.max);
    else {
      base ??= Math.round(roll.flip.to);
      roll.flip.to = clamp(roll.flip.to + clamp(main, -220, 220) / 520, 0, roll.flip.max);
      idle = performance.now() + 130;
    }
    wake(1200);
  };
  /** 커서 곁의 이름표. 여기서 무엇을 할 수 있는지 한 낱말로 알려 줍니다. */
  let word = '';
  const say = (text: string) => {
    if (!cursor || text === word) return;
    word = text;
    if (text) cursor.firstElementChild!.textContent = text;
    cursor.dataset.on = String(!!text);
  };
  const aim = () => {
    const c = view === 'map' && opened < 0 && !room ? clusterAt(mouse.x, mouse.y) : undefined;
    hotPlace = c ? c.places[0] : -1;
    const i = pick(mouse.x, mouse.y);
    if (i !== hover) wake(500);
    hover = i;
    const page = view === 'flip' && !room && i < 0 && opened < 0 && onPage(mouse.x, mouse.y);
    const d = page ? dayUnder(mouse.x, mouse.y) : undefined;
    if (d?.photo !== day?.photo) wake(500);
    if (d) day = d;
    dayOn = !!d;
    say(opened >= 0 ? (i === opened ? '' : '닫기') : c ? (c.art || c.places.length > 1 ? '가까이' : '들어가기') : d ? '그날의 사진 보기' : page ? '이 달 펼치기' : i >= 0 ? '보기' : '');
    root.style.cursor = opened >= 0 ? (i === opened ? 'default' : 'zoom-out') : i >= 0 || c || page ? 'pointer' : (view === 'map' || view === 'time') && !room ? 'grab' : '';
  };
  const leave = () => { mouse.in = false; dayOn = false; hover = hotPlace = -1; tilt.fill(0); say(''); wake(400); };

  /** 사진을 꺼내면 그 사진의 색이 물결처럼 차오릅니다. 물결은 CSS 가 움직여 화면을 다시 그리지 않습니다. */
  const pour = (color: string | null) => {
    if (color) parts.wash.style.setProperty('--wash', color);
    parts.wash.toggleAttribute('data-on', !!color);
  };

  // ── 한 장면 ──
  let told = '';
  const tell = (key: string) => { if (key !== told) { told = key; on.at(key); } };
  const put = (el: HTMLElement | null | undefined, css: string) => { if (el && el.style.transform !== css) el.style.transform = css; };
  const lit_ = (el: HTMLElement | null | undefined, v: boolean) => { if (el && (el.dataset.on === 'true') !== v) el.dataset.on = String(v); };
  const spotAt = [0, 0];
  let monthT = 0;
  let pageFade = 1;

  function tick(now: number) {
    frame = 0;
    if (!alive) return;
    const raw = now - last;
    const dt = clamp(raw / 1000, 0.001, 0.05);
    last = now;
    const follow = (rate: number) => (still ? 1 : 1 - Math.exp(-dt * rate));
    let busy = now < awake;
    /** 목표에 다다랐는지 보며 부드럽게 따라갑니다. */
    const ease = (v: number, goal: number, rate: number) => { if (Math.abs(v - goal) < 0.003) return goal; busy = true; return mix(v, goal, follow(rate)); };

    // 느린 장면이 이어지면 해상도를 조금씩 낮춥니다. 사진은 여전히 또렷하고 움직임이 부드러워집니다.
    slow = raw > 24 && raw < 400 ? slow + 1 : Math.max(0, slow - 0.6);
    if (slow > 14 && dpr * quality > 0.9) { quality = Math.max(0.9 / dpr, quality * 0.8); slow = -20; brush!.size(W, H, dpr * quality); }

    for (const v of Object.keys(shown) as View[]) { const g = Number(v === view); if (shown[v] !== g) busy = true; shown[v] = still ? g : clamp(shown[v] + (g ? dt / 0.55 : -dt / 0.3)); }
    quiet = ease(quiet, opened >= 0 ? 0 : room ? 0.3 : 1, 6);
    // 손에 들었거나, 누르고 있거나, 손을 올린 사진
    const near = opened >= 0 ? -1 : held.on ? held.i : drag && !drag.moved ? drag.photo : hover >= 0 && mouse.in && !drag ? hover : -1;
    focus = ease(focus, !room && opened < 0 && ((view !== 'map' && near >= 0) || hotGroup >= 0) ? 1 : 0, view === 'time' ? 4.5 : 7);
    if (near >= 0) eye = focus < 0.05 ? cur[near].x : mix(eye, cur[near].x, follow(8));
    foot = ease(foot, folded ? 46 : bottom, 7);
    dayT = ease(dayT, dayOn && opened < 0 && !room ? 1 : 0, 10);
    monthT = still ? Number(room?.kind === 'month') : clamp(monthT + (room?.kind === 'month' ? dt / 0.95 : -dt / 0.8));
    if (monthT > 0 && monthT < 1) busy = true;
    for (let a = 0; a < 2; a++) lean[a] = ease(lean[a], still ? 0 : tilt[a], 4);
    if (cursor && mouse.in) {
      spotAt[0] = mix(spotAt[0], mouse.x, follow(18));
      spotAt[1] = mix(spotAt[1], mouse.y, follow(18));
      if (Math.hypot(spotAt[0] - mouse.x, spotAt[1] - mouse.y) > 0.4) busy = true;
      put(cursor, `translate(${(spotAt[0] + W / 2).toFixed(1)}px, ${(spotAt[1] + H / 2).toFixed(1)}px)`);
    }

    // 두루마리
    if (view === 'flip' && !drag && now > idle) {
      const r = roll.flip;
      const gap = base === null ? 0 : r.to - base;
      r.to = clamp(base !== null && Math.abs(gap) < 1 ? base + (Math.abs(gap) > 0.1 ? Math.sign(gap) : 0) : Math.round(r.to), 0, r.max);
      base = null;
    }
    const flows = view === 'time' && begun && !still && !room && opened < 0 && !away;
    if (flows) {
      busy = true;
      // 사진을 잡으면 물살이 천천히 잦아들고, 놓으면 다시 서서히 흐릅니다.
      const stop = !!drag || now < rest || near >= 0;
      flow = mix(flow, stop ? 0 : 1, follow(stop ? 2.6 : 1.1));
      if (!drag) { roll.time.to += flow * FLOW * dt; roll.time.pos += flow * FLOW * dt; }
    }
    for (const k of ['time', 'flip', 'grid', 'room'] as const) {
      const r = roll[k];
      const unit = k === 'flip';
      const before = r.pos;
      if (!drag || unit) r.pos = mix(r.pos, r.to, follow(unit ? 5.5 : 9));
      if (Math.abs(r.pos - r.to) < (unit ? 0.0008 : 0.05)) r.pos = r.to;
      r.v = mix(r.v, (r.pos - before) / dt, 0.35);
      if (Math.abs(r.v) > (unit ? 0.004 : 1)) busy = true;
    }
    const quickRoll = Math.abs(reel()?.v ?? 0) > (view === 'flip' && !room ? 0.02 : 900);
    if (mouse.in && !drag && opened < 0 && (flows || Math.abs(reel()?.v ?? 0) > 4)) aim();

    // 펼친 판을 보거나 벽을 내려갈 때는 링이 접혀 사진에 자리를 내어 줍니다.
    if (opened >= 0) fold(false);
    else if (room) fold(true);
    else if (view !== 'grid' || roll.grid.pos < 24) fold(false);
    else if (Math.abs(roll.grid.v) > 50) fold(roll.grid.v > 0);

    // 지도
    if (view === 'map' || shown.map > 0) {
      if (fly) {
        const t = (now - fly.from) / fly.dur;
        cam = fly.at(glide(t));
        moved = now;
        if (t >= 1) { fly = null; cam.x = wrap(cam.x - SIZE / 2, SIZE) + SIZE / 2; }
        busy = true;
      } else if (coast) {
        pan(coast[0] * dt, coast[1] * dt);
        coast = coast.map((v) => v * Math.exp(-dt * 4)) as [number, number];
        if (Math.hypot(...coast) < 8) coast = null;
        busy = true;
      } else if (globe && ballT >= 1 && !still && !drag && !room && opened < 0 && hotPlace < 0 && now - moved > 1600) {
        // 가만히 두면 지구본이 아주 천천히 좌우로 돕니다.
        const [lon, lat] = spinOf(cam);
        cam = camFrom(lon + Math.cos((now - moved - 1600) / 5200) * 0.045 * dt * smooth((now - moved - 1600) / 1200), lat, radiusOf(cam));
        busy = true;
      }
      const goal = globe && world ? 1 : 0;
      if (ballT !== goal) { ballT = still ? goal : clamp(ballT + (goal ? dt / 1.25 : -dt / 0.95)); busy = true; }
      // 배율의 로그로 재어, 어느 자리에서든 같은 만큼 다가가면 같은 만큼 바뀝니다. 어중간한 자리에서 멈추면 가까운 쪽으로 마저 넘어갑니다.
      const close = smooth((Math.log2(cam.k / farK) - 0.42) / 0.86);
      const resting = !fly && !coast && !pinch && !drag && now - moved > 260;
      if (!resting && close > 0 && close < 1) busy = true;
      level = ease(level, resting ? Math.round(close) : close, 5.5);
      if (settle(dt)) busy = true;
      if (begun && lit > 0.3) for (const a of arts.values()) if (a.image && a.t < 1) { a.t = Math.min(1, a.t + dt / 0.9); busy = true; }
      for (let i = 0; i < places.length; i++) heat[i] = ease(heat[i], i === hotPlace ? 1 : 0, 11);
      if (view === 'map' && !room) nameLand(landOf(fly?.to ?? cam));
      const board = view === 'map' && !room && opened < 0 && hotPlace >= 0 ? clusters.find((c) => c.places.includes(hotPlace)) : undefined;
      if ((board?.places[0] ?? -1) !== boarded) { boarded = board?.places[0] ?? -1; on.board(board?.places ?? []); }
      if (board) {
        const edge = W / 2 - (small() ? 110 : 130);
        put(parts.board.current, `translate(${(clamp(board.now[0], -edge, edge) + W / 2).toFixed(1)}px, ${(board.now[1] + board.size * (board.art ? 0.54 : 0.62) + H / 2 + 8).toFixed(1)}px) translateX(-50%)`);
      }
      if (map && begun && lit < 1) { lit = Math.min(1, lit + dt / 1.9); busy = true; }
      if (map && lit > 0.35 && routeT < 1) { routeT = Math.min(1, routeT + dt / 1.7); busy = true; }
    }

    if (view === 'time' && !room) {
      const at = wrap(roll.time.pos - roll.time.max / 2, line.loop) + roll.time.max / 2;
      put(parts.mark.current, `translateX(${(clamp(at / roll.time.max) * (parts.mark.current?.parentElement?.offsetWidth ?? 0)).toFixed(1)}px)`);
      tell(photos[nearest(roll.time.pos)].date!);
    }
    if (view === 'flip') {
      const k = clamp(Math.round(roll.flip.pos), 0, pages.length - 1);
      if (!room) {
        tell(pages[k].key);
        // 누르면 바로 또렷하게 펼쳐지도록 이달의 앞쪽 사진을 미리 받아 둡니다.
        if (!quickRoll) pages[k].photos.slice(0, 5).forEach((i) => tex.want(i, 1e4, now));
      }
      if (readyPages(k, !quickRoll && since() >= 1)) busy = busy || coming.size === 0;
    }

    // 사진의 자리
    const t = since();
    if (t < 1) busy = true;
    if (held.i >= 0) {
      held.t = ease(held.t, held.on, held.on ? 16 : 9);
      if (!held.on && held.t < 0.004) held.i = -1;
    }
    const slide = opened >= 0 ? stand(opened) : null;
    for (let i = 0; i < n; i++) {
      const next = cur[i];
      let goal = i === opened ? slide! : opened >= 0 && i === gone.i ? { ...stand(i), x: stand(i).x - gone.dir * W * 0.5, z: -160, ry: gone.dir * 0.4, alpha: 0 } : room ? roomSpot(i) : spot[view](i);
      if (opened >= 0 && i !== opened && i !== gone.i) goal = { ...goal, alpha: 0, z: goal.z - 200 };
      if (!begun) goal.alpha = 0;
      if (away) goal = { ...goal, y: goal.y + 60, alpha: 0 };
      if (i === opened) goal.x += held.sx * 0.5;
      const mine = focus > 0 && (hotGroup >= 0 ? groupOf.get(i) === hotGroup : i === near) ? 1 : 0;
      if (warm[i] !== mine) warm[i] = ease(warm[i], mine, 8);
      if (focus > 0.004 && opened < 0 && !room) {
        const hush = focus * (1 - warm[i]);
        goal.dim = mix(Math.max(goal.dim, hush * (hotGroup >= 0 ? 0.78 : view === 'grid' ? 0.3 : view === 'flip' ? 0.4 : 0.6)), 0, focus * warm[i]);
        if (view === 'time') {
          // 잡은 사진은 커지며 다가오고, 이웃은 살짝 비켜나며 물러섭니다.
          const away_ = goal.x - eye;
          const k = 1 + warm[i] * focus * 0.12 - hush * 0.05;
          goal = { ...goal, x: goal.x + Math.sign(away_) * hush * 34 * Math.exp(-Math.abs(away_) / (W * 0.3)), w: goal.w * k, h: goal.h * k, z: goal.z + warm[i] * focus * 60 - hush * 20, border: mix(goal.border, 9, warm[i] * focus) };
        }
      }
      // 손을 올린 사진은 손 쪽으로 살짝 기울며 떠오릅니다.
      const want = i === hover && mouse.in && opened < 0 && !drag && (room || view !== 'map') ? 1 : 0;
      if (lift[i] || want) {
        lift[i] = ease(lift[i], want, 9);
        const [ux, uy] = [clamp((mouse.x - goal.x) / goal.w, -0.5, 0.5), clamp((mouse.y - goal.y) / goal.h, -0.5, 0.5)];
        goal = { ...goal, z: goal.z + 34 * lift[i], ry: goal.ry + ux * 0.14 * lift[i], rx: goal.rx - uy * 0.12 * lift[i] };
      }
      if (i === held.i) {
        const g = held.t;
        goal = { ...goal, x: mix(goal.x, held.x + held.dx, g), y: mix(goal.y, held.y + held.dy, g), z: mix(goal.z, 150, g), rz: clamp((held.x + held.dx - goal.x) * 0.0003, -0.1, 0.1) * g, dim: goal.dim * (1 - g) };
      }
      if (t >= 1) { cur[i] = goal; continue; }
      const own = move.quick ? out(i === opened || i === gone.i ? t : t * 1.3) : glide((t - luck[i][1] * 0.2) / 0.8);
      for (const k of KEYS) next[k] = mix(from[i][k], goal[k], own);
      next.z += Math.sin(own * Math.PI) * move.lift * (0.5 + luck[i][2]);
    }

    order.length = 0;
    for (let i = 0; i < n; i++) {
      const s = cur[i];
      const k = EYE / (EYE - s.z);
      if (s.alpha > 0.004 && Math.abs(s.x * k) - (s.w * k) / 2 < W / 2 && Math.abs(s.y * k) - (s.h * k) / 2 < H / 2) order.push(i);
    }
    order.sort((a, b) => cur[a].z - cur[b].z);
    for (const i of order) if (Math.max(cur[i].w, cur[i].h) * dpr * quality > DETAIL || i === hover || i === opened) tex.want(i, i === opened ? -1 : Math.hypot(cur[i].x, cur[i].y), now);
    if (tex.pump(now, dt, still, t >= 1 && !quickRoll)) busy = true;
    if (opened >= 0 && t >= 1) tex.sharpen(opened);

    // 지도와 배경
    ink.clear();
    const vis = smooth(shown.map);
    const paperT = clamp(1 - ballT / 0.16);
    if (map) ink.map(map, cam, lit, quiet * vis * paperT, map.been.map((b) => places.reduce((m, p, i) => (p.country === b.name ? Math.max(m, heat[i]) : m), 0)), !!(fly || coast || pinch || drag?.moved || now - moved < 120));
    if (now - moved < 200) busy = true;
    if (vis > 0 && begun) {
      const far = quiet * vis * (room ? 0 : 1);
      const home = clusters.find((c) => places[c.places[0]].country === HOME);
      if (home && far > 0.01) {
        const near = clamp((0.075 - cam.k) / 0.03) * smooth((quiet - 0.4) / 0.6);
        const beat = (now / 1000) % 9;
        if (near > 0 && !still && beat < 2.6) busy = true;
        for (const c of clusters) if (places[c.places[0]].country !== HOME) ink.route([home.x, home.y], [c.x, c.y], glide(routeT), near * vis * Math.min(home.face, c.face), still ? 2 : beat / 1.6);
        if (near > 0 && !still && !busy) { clearTimeout(beatWait); beatWait = window.setTimeout(() => wake(100), (9 - beat) * 1000); }
      }
      for (const c of stops) {
        const art = c.art ? arts.get(places[c.places[0]].country) : undefined;
        ink.stop({ at: [c.x, c.y], card: c.now, size: c.size, label: c.label, count: c.count, said: c.said, hot: heat[c.places[0]], alpha: smooth((quiet - 0.4) / 0.6) * vis * clamp(lit * 2) * c.face * c.alpha * Number(!room), art: art?.image, come: art ? out(art.t) : 1 });
      }
    }

    // 사진
    brush!.clear();
    if (world && ballT > 0 && vis > 0) {
      const [bx, by_] = ballAt();
      brush!.world({ plane: [cam.x / SIZE, cam.y / SIZE, SIZE * cam.k], ball: [bx, by_, radiusOf(cam)], spin: spinOf(cam), globe: bend(), alpha: smooth(ballT / 0.16) * quiet * vis, lit }, world, seas);
    }
    if (shown.flip > 0) busy = drawPages(dt) || busy;
    for (const i of order) brush!.draw(cur[i], tex.big[i], tex.cells[i], ratio[i], tones[i], night);

    if (dayT > 0 && day) {
      const [x, y] = pointOn(front, day.x / PAGE.w - 0.5, day.y / PAGE.h - 0.5);
      ink.ring(x, y, (day.r * front.w) / PAGE.w + 3.5, dayT);
    }

    // 글씨. 보이는 것만 옮깁니다.
    const talk = opened < 0 && t >= 1 && begun && (!!room || view === 'time' || (view === 'flip' && near >= 0));
    for (let i = 0; i < n; i++) {
      const el = labels[i];
      if (!el) continue;
      const s = cur[i];
      let show = talk && (i !== held.i || held.on > 0) && s.alpha > 0.5 && (i === near || s.w > (small() ? 104 : 150)) && Math.abs(s.x) - s.w / 2 < W / 2 && Math.abs(s.y) - s.h / 2 < H / 2;
      // 잡은 사진의 글은 늘 보이고, 나머지는 앞에 선 사진만, 지나간 날로 잠기기 전까지 곁에 둡니다.
      if (show && !room && i !== near) show = view === 'time' && s.dim < 0.3 && focus < 0.5;
      if (show && !room && i !== near) {
        // 흘러가다 이웃 사진과 겹치는 동안에는 글씨를 거둡니다.
        const [x0, x1, y0, y1] = [s.x - s.w / 2, s.x - s.w / 2 + Math.min(s.w, photos[i].note ? 300 : 150), s.y + s.h / 2 + 4, s.y + s.h / 2 + (photos[i].note ? 84 : 28)];
        show = !order.some((q) => q !== i && Math.abs(cur[q].x - (x0 + x1) / 2) < (cur[q].w + x1 - x0) / 2 && Math.abs(cur[q].y - (y0 + y1) / 2) < (cur[q].h + y1 - y0) / 2);
      }
      if (show) {
        const k = EYE / (EYE - s.z);
        const wide = `${Math.round(Math.max(room ? 130 : 300, Math.min(340, s.w)))}px`;
        if (el.style.maxWidth !== wide) el.style.maxWidth = wide;
        put(el, `translate3d(${((s.x - s.w / 2) * k + W / 2).toFixed(1)}px, ${((s.y + s.h / 2) * k + H / 2 + 9).toFixed(1)}px, 0)`);
      }
      lit_(el, show);
    }
    if (view === 'grid' && !room) {
      placeHeads();
      const eyeY = roll.grid.pos + (roll.grid.pos >= roll.grid.max - 2 && roll.grid.max > 0 ? H : Math.min(roll.grid.pos, H * 0.3));
      const g = aimed.k >= 0 && aimed.to === roll.grid.to ? aimed.k : Math.max(0, wallOf.bands.findLastIndex((b) => b.y <= eyeY));
      if (g !== nowGroup) { nowGroup = g; on.group(g); }
    }
    if (room) {
      put(parts.title.current, `translate3d(0, ${(-roll.room.pos * 0.8).toFixed(1)}px, 0)`);
      put(parts.tail.current, `translate3d(0, ${(board.height + 40 - roll.room.pos).toFixed(1)}px, 0)`);
    }

    if (busy) frame = requestAnimationFrame(tick);
  }
  let beatWait = 0;

  function drawPages(dt: number) {
    const { w, h, y } = pageSize();
    const vis = view === 'flip' ? smooth((shown.flip - 0.35) / 0.65) : smooth(shown.flip);
    let busy = false;
    const fade = opened >= 0 || away ? 0 : 1;
    if (pageFade !== fade) { pageFade = still ? fade : clamp(pageFade + (fade ? dt / 0.4 : -dt / 0.25)); busy = true; }
    if (vis <= 0 || pageFade <= 0) return busy;
    const at = roll.flip.pos;
    const here = Math.round(at);
    const torn = glide(monthT);
    // 손을 따라 기울고, 넘길 때는 넘기는 쪽으로 조금 들립니다.
    const push = still ? 0 : clamp(roll.flip.v * 0.035, -0.12, 0.12);
    pageTilt[0] = lean[1] * -0.07 - push;
    pageTilt[1] = lean[0] * 0.1;
    const light = [lean[0] * 0.24, lean[1] * 0.2 + push * 1.6];
    for (let k = Math.min(pages.length - 1, Math.floor(at) + 3); k >= Math.max(0, Math.ceil(at) - 1); k--) {
      const d = k - at;
      if (d <= -1 || d > 3) continue;
      const lean_ = (rng(pages[k].key)() - 0.5) * 0.008;
      const p = -d;
      const s = d >= 0 || still
        ? sheet({ y: y + Math.min(d, 3) * (5 - lean[1] * 7), x: Math.min(d, 3) * (3 - lean[0] * 9), z: -6 - d * 14, w, h, rx: pageTilt[0], ry: pageTilt[1], rz: lean_, dim: clamp(d) * (0.12 + Math.abs(lean[0]) * 0.1), alpha: still && d < 0 ? 0 : 1 })
        : sheet({ y: y - smooth((p - 0.5) / 0.5) * h * 0.85, z: -4, w, h, rx: pageTilt[0], ry: pageTilt[1], rz: lean_, curl: Math.max(0.0001, p), alpha: 1 - smooth((p - 0.86) / 0.14) });
      // 그달로 들어갈 때는 펼친 장이 말려 올라가고, 밑에 깔린 장들은 내려앉습니다.
      if (torn > 0) {
        if (k === here) Object.assign(s, { curl: still ? 0 : torn, y: y - smooth((torn - 0.5) / 0.5) * h * 0.85, z: -4, alpha: still ? 0 : 1 - smooth((torn - 0.42) / 0.4) });
        else s.alpha *= 1 - smooth(monthT / 0.4);
      }
      s.alpha *= vis * pageFade;
      const tx = pageTex[k];
      if (tx && tx.ready < 1) { tx.ready = Math.min(1, tx.ready + dt / 0.25); busy = true; }
      if (k === here) front = s;
      if (s.alpha > 0.003) brush!.page(s, tx, PAGE_PAPER, light);
    }
    return busy;
  }

  // ── 바깥과 주고받는 것 ──
  const resize = () => {
    const [ow, om] = [W, roll.time.max];
    W = root.clientWidth;
    H = root.clientHeight;
    [top, bottom] = W < 640 ? [64, 124] : [72, 128];
    // 아주 큰 화면에서는 한 번에 칠하는 점의 수를 묶어 둡니다.
    dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4.6e6 / Math.max(1, W * H)));
    brush.size(W, H, dpr * quality);
    ink.size(W, H, dpr);
    arrange();
    roll.time.to = roll.time.pos = om ? (roll.time.pos / om) * roll.time.max : W * 0.18;
    roll.grid.to = clamp(roll.grid.to, 0, roll.grid.max);
    roll.room.to = clamp(roll.room.to, 0, roll.room.max);
    farK = overview().k;
    if (ow !== W) { fly = null; cam = globe ? ballHome() : room?.kind === 'place' ? camOf(placeIndex.get(room.key)!) : overview(); }
    placeCard();
    wake(900);
  };
  const repaint = () => {
    const tone = inkTone(root);
    const css = getComputedStyle(root);
    ink.tone(tone, css.getPropertyValue('--font-sans'), css.getPropertyValue('--font-figure'));
    const [bg, soft, line_, blue] = [tone.bg, tone.faint, tone.line, tone.accent].map(channels);
    night = bg;
    seas = { sea: bg.map((v, k) => mix(v, soft[k], 0.55)), land: soft.map((v, k) => mix(v, line_[k], 0.17)), line: line_, glow: blue.map((v, k) => mix(v, line_[k], 0.35)) };
    wake(300);
  };

  /** 지금 보기에서 이 사진과 함께 넘겨 볼 사진들 */
  const row = () => (room ? room.photos : view === 'flip' || view === 'time' ? timed : groups.flatMap((g) => g.photos));
  /** 넘겨 보는 방향. 다음이면 1, 이전이면 -1 */
  let turn = 0;
  /** 장소를 펼치기 전에 보고 있던 나라 */
  let back = '';
  const enter = (next: Room | null) => {
    const old = room;
    room = next;
    hover = hotPlace = hotGroup = -1;
    say('');
    Object.assign(roll.room, { pos: 0, to: 0, v: 0 });
    layRoom();
    if (next && !still) {
      // 판에서 화면 밖에 놓일 사진까지 날아오르면 어지러우니, 처음 보일 사진만 제자리에서 날아갑니다.
      const { w: pw, y } = pageSize();
      const cover = next.kind === 'month' && !old ? pages.find((p) => p.key === next.key)?.cover : undefined;
      next.photos.forEach((i, k) => { if (i === cover) cur[i] = { ...spot.flip(i), alpha: 1 }; else if (cur[i].alpha < 0.05) Object.assign(cur[i], next.kind === 'month' && !old ? { x: 0, y: y - 60, z: -12 - k, w: Math.min(pw * 0.5, 240 * ratio[i]), h: Math.min((pw * 0.5) / ratio[i], 240), alpha: 0 } : { ...roomSpot(i), y: roomSpot(i).y + 60, alpha: 0 }); });
    }
    shift(next ? 1050 : 850, { lift: 60 });
    on.room(next);
  };
  const monthRoom = (k: number): Room => {
    const p = pages[k];
    const names = [...new Set(p.photos.flatMap((i) => places[placeIndex.get(photos[i].place ?? '') ?? -1]?.name ?? []))];
    const title = (q: number) => (pages[q] ? (pages[q].month ? `${pages[q].year}년 ${pages[q].month}월` : `${pages[q].year}년`) : undefined);
    return { kind: 'month', key: p.key, name: p.month ? `${p.month}월` : `${p.year}년`, sub: [p.month ? `${p.year}년` : '달을 적지 않은 사진', ...names.slice(0, 4)].join(', '), photos: [...p.photos].sort((a, b) => Number(b === p.cover) - Number(a === p.cover)), next: title(k + 1) };
  };
  const groupRoom = (kind: 'time' | 'country' | 'place', list = groups, k = 0): Room => {
    const g = list[k];
    return { kind, key: g.key, name: kind === 'time' && g.key ? `${g.name}년` : g.name, sub: g.sub, photos: g.photos, next: list[k + 1] && (kind === 'time' && list[k + 1].key ? `${list[k + 1].name}년` : list[k + 1].name) };
  };
  const placeGroups = grouped(photos, places, 'place').filter((g) => g.key);
  const jump = (x: number) => { roll.time.to = roll.time.pos + ahead(x); rest = performance.now() + 2200; wake(1800); };

  const api = {
    view(v: View) {
      if (v === view && !room) return;
      const was = view;
      view = v;
      hover = hotPlace = hotGroup = -1;
      told = '';
      say('');
      if (room) { room = null; on.room(null); }
      nowGroup = aimed.k = -1;
      if (was === 'map' || v === 'map') { fly = null; if (!globe) cam = overview(); }
      rest = performance.now() + 1500;
      shift(1050, { lift: 90 });
    },
    open(i: number) {
      const old = opened;
      opened = i;
      hover = hotGroup = -1;
      held.on = held.sx = 0;
      say('');
      const dir = old >= 0 ? turn : 0;
      gone = { i: old, dir };
      // 넘겨 볼 때는 다음 사진이 옆에서 돌아 들어옵니다.
      if (dir && !still) { const g = stand(i); cur[i] = { ...g, x: g.x + dir * W * 0.5, z: -160, ry: dir * -0.4, alpha: 0 }; }
      placeCard();
      pour(nightOf(photos[i].color));
      shift(dir ? 760 : 900, { quick: true });
    },
    close() {
      if (opened < 0) return;
      on.open(-1);
    },
    shut() {
      if (opened < 0) return;
      // 보던 사진이 있는 자리로 줄과 달력, 벽을 맞춰 둡니다.
      api.reveal(opened, true);
      opened = gone.i = -1;
      rest = performance.now() + 1800;
      pour(null);
      shift(820, { quick: true });
    },
    step(by: number) {
      if (opened >= 0) {
        const list = row();
        const at = list.indexOf(opened);
        turn = Math.sign(by);
        return on.open(list[(at + by + list.length) % list.length]);
      }
      if (room) roll.room.to = clamp(roll.room.to + by * H * 0.6, 0, roll.room.max);
      else if (view === 'time') { const k = timed.indexOf(nearest(roll.time.to)); jump(line.spot.get(timed[(k + by + timed.length) % timed.length])!.x); }
      else if (view === 'flip') roll.flip.to = clamp(Math.round(roll.flip.to) + by, 0, roll.flip.max);
      else if (view === 'grid') roll.grid.to = clamp(roll.grid.to + by * H * 0.6, 0, roll.grid.max);
      wake(1600);
    },
    row,
    /** 넘겨 보는 사진들 가운데 이 사진으로. 앞에 있으면 오른쪽에서, 뒤에 있으면 왼쪽에서 들어옵니다. */
    turnTo(i: number) {
      const list = row();
      const by = list.indexOf(i) - list.indexOf(opened);
      turn = Math.sign(Math.abs(by) > list.length / 2 ? -by : by);
      if (by) on.open(i);
    },
    /** 키보드로 닿은 사진이 화면에 들어오게 합니다. */
    reveal(i: number, now = false) {
      const show = (r: typeof roll.grid, rect: Rect | undefined, start: number, foot: number) => {
        if (!rect) return;
        const y = rect.y + start - r.to;
        if (y < top || y + rect.h > H - foot) r.to = clamp(rect.y + rect.h / 2 + start - H / 2, 0, r.max);
        if (now) { r.pos = r.to; r.v = 0; }
      };
      if (room) show(roll.room, board.at.get(i), board.start, 40);
      else if (view === 'time' && line.spot.has(i)) { roll.time.to = roll.time.pos + ahead(line.spot.get(i)!.x); if (now) roll.time.pos = roll.time.to; rest = performance.now() + 2200; }
      else if (view === 'flip' && pageOf.has(i)) { roll.flip.to = pageOf.get(i)!; if (now) roll.flip.pos = roll.flip.to; }
      else if (view === 'grid') show(roll.grid, wallOf.cells.get(i), wallTop(), bottom);
      wake(1200);
    },
    year(key: string) { jump(line.year.get(key) ?? 0); },
    /** 시간 막대를 끌어 옮길 때. 0 은 가장 오래된 사진, 1 은 지금입니다. */
    scrub(t: number) { jump(clamp(t) * roll.time.max); },
    /** 시간 막대에 손을 올린 자리의 사진 */
    peek: (t: number) => nearest(t * roll.time.max),
    page(k: number) { roll.flip.to = clamp(k, 0, roll.flip.max); wake(1800); },
    openMonth(k: number) {
      roll.flip.to = clamp(k, 0, roll.flip.max);
      if (room) roll.flip.pos = roll.flip.to;
      enter(monthRoom(roll.flip.to));
    },
    openPlace(id: string) {
      const k = placeGroups.findIndex((g) => g.key === id);
      if (k < 0) return;
      if (!room) back = land;
      enter(groupRoom('place', placeGroups, k));
      if (view === 'map') flyTo(camOf(placeIndex.get(id)!));
    },
    openGroup(k: number) { if (groups[k]) enter(groupRoom(by, groups, k)); },
    /** 펼친 묶음에서 다음 묶음으로 */
    nextRoom() {
      if (!room) return;
      if (room.kind === 'month') return api.openMonth(pages.findIndex((p) => p.key === room!.key) + 1);
      const k = (view === 'map' ? placeGroups : groups).findIndex((g) => g.key === room!.key) + 1;
      if (view === 'map') api.openPlace(placeGroups[k].key);
      else api.openGroup(k);
    },
    leaveRoom() {
      if (!room) return;
      const kind = room.kind;
      enter(null);
      if (view === 'map' && kind === 'place') flyTo(back ? landCam(back) : overview());
    },
    group(next: GroupBy) {
      by = next;
      groups = grouped(photos, places, by);
      hotGroup = -1;
      Object.assign(roll.grid, { pos: 0, to: 0, v: 0 });
      nowGroup = aimed.k = -1;
      arrange();
      if (begun && view === 'grid' && !room) shift(900, { lift: 40 });
      else wake();
    },
    /** 크게 보기와 모아 보기. 보고 있던 묶음은 그대로 앞에 둡니다. */
    density(next: Density) {
      if (next === density) return;
      const [k, was] = [Math.max(0, nowGroup), wallOf.bands[Math.max(0, nowGroup)]];
      const deep = was ? clamp((roll.grid.pos - was.y) / Math.max(1, was.h)) : 0;
      density = next;
      aimed.k = -1;
      arrange();
      const b = wallOf.bands[k];
      roll.grid.to = roll.grid.pos = roll.grid.pos < 30 || !b ? Math.min(roll.grid.pos, roll.grid.max) : clamp(b.y + deep * b.h, 0, roll.grid.max);
      roll.grid.v = 0;
      if (begun && view === 'grid') shift(900, { lift: 24 });
    },
    /** 모두 보기에서 이 묶음의 첫 줄로 건너뜁니다. */
    jump(k: number) {
      roll.grid.to = clamp(wallOf.bands[k]?.y ?? 0, 0, roll.grid.max);
      aimed = { k, to: roll.grid.to };
      wake(1800);
    },
    /** 묶음 이름이 새로 그려진 뒤 제자리에 놓습니다. */
    heads: placeHeads,
    /** 묶음 이름에 손을 올리면 그 묶음만 밝게 남습니다. */
    glow(k: number) { if (k !== hotGroup) { hotGroup = k; wake(500); } },
    country(name: string) {
      const list = inCountry(name);
      if (list.length) flyTo(landCam(name));
    },
    /** 나라 이름에 손을 올리면 지도 위의 그 묶음이 함께 벌어집니다. */
    point(name: string) { hotPlace = name ? (clusters.find((c) => places[c.places[0]].country === name && c.face > 0.3)?.places[0] ?? -1) : -1; wake(500); },
    /** 한 나라에서 다시 온 세상이 보이는 자리로 */
    world() { if (!room) flyTo(overview()); },
    globe(v: boolean) { if (!room) flyTo(v ? ballHome() : overview()); },
    zoom(k: number) {
      if (room) return;
      const least = (ballSize() * Math.cos(spinOf(cam)[1])) / BALL;
      flyTo({ ...cam, k: clamp(cam.k * k, least, 1.3) });
    },
    /** 밀착 인화지를 받은 뒤 시작합니다. 사진이 한가운데에서 흩어져 제자리로 갑니다. */
    begin() {
      if (begun) return;
      begun = true;
      for (const [i, s] of cur.entries()) Object.assign(s, sheet({ x: (luck[i][0] - 0.5) * W * 0.1, y: (luck[i][1] - 0.5) * H * 0.1, z: -500 + (i % 40) * 6, w: 120 * ratio[i], h: 120, alpha: 0 }));
      rest = performance.now() + 1500;
      shift(1400, { lift: 160 });
      setTimeout(needWorld, 2500);
    },
    /** 블로그로 돌아갈 때 걸리는 시간(ms)을 돌려줍니다. */
    leave() {
      away = true;
      shift(520, { quick: true });
      return still ? 0 : 460;
    },
    repaint,
    destroy() {
      alive = false;
      cancelAnimationFrame(frame);
      clearTimeout(beatWait);
      ro.disconnect();
      for (const [name, fn] of listeners) root.removeEventListener(name, fn as EventListener);
      tex.destroy();
      for (const c of covers.values()) c?.close();
      for (const a of arts.values()) a.image?.close();
      brush.destroy();
    },
  };
  const listeners: [string, (e: never) => void][] = [['pointerdown', down], ['pointermove', moveTo], ['pointerup', up], ['pointercancel', up], ['pointerleave', leave], ['wheel', wheel]];
  for (const [name, fn] of listeners) root.addEventListener(name, fn as EventListener, { passive: false });
  const ro = new ResizeObserver(resize);
  resize();
  repaint();
  ro.observe(root);
  return api;
}
export type Stage = NonNullable<ReturnType<typeof createStage>>;
