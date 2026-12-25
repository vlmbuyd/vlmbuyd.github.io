/**
 * 사진첩의 무대. 사진 한 장은 어느 보기에서든 같은 종이 한 장입니다.
 * 보기마다 그 종이가 놓일 자리(formation)만 다르고, 보기를 바꾸면 지금 자리에서 새 자리로 날아갑니다.
 *
 * - map : 지도에 꽂힌 묶음. 가까이 가면 나라가 도시로 갈라지고, 도시를 누르면 그 나라만 남고 사진이 이름 둘레를 돕니다.
 * - time: 옆으로 흐르는 시간. 왼쪽이 옛날, 오른쪽이 지금입니다. 사진을 잡아당기면 손에 들립니다.
 * - flip: 한 달에 한 장씩 말려 올라가는 달력.
 * - grid: 모두 펼쳐 놓은 벽.
 * 움직일 것이 없으면 그리기를 멈춥니다.
 */
import { PHOTO } from '@ds/tokens';
import { rng } from '@ds/visuals/hash';
import { calendarFonts, drawPage, PAGE, slotOf } from './calendar';
import { corners, createBrush, EYE, inside, type Sheet, type Texture } from './gl';
import { createInk, inkTone, readMap, type AlbumMap, type Stop } from './ink';
import { calendarPages, columns, flight, monthShape, orbit, ORBIT, project, type Camera, type Rect } from './formation';
import type { AlbumData, View } from './types';

export type StageEvents = {
  open(index: number): void;
  place(id: string | null): void;
  /** 시간 보기에서 가운데 온 사진의 날짜, 달력에서 펼친 장 */
  at(key: string): void;
  /** 처음 볼 사진을 받은 만큼 0~1 */
  load(done: number): void;
};
type Parts = { root: HTMLElement; sheets: HTMLCanvasElement; ink: HTMLCanvasElement; labels: (HTMLElement | null)[]; years: (HTMLElement | null)[]; ticks: (HTMLElement | null)[]; cursor: HTMLElement | null };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
const out = (t: number) => 1 - (1 - clamp(t)) ** 4;
const glide = (t: number) => { const x = clamp(t); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const KEYS = ['x', 'y', 'z', 'w', 'h', 'rx', 'ry', 'rz', 'alpha', 'border', 'bend', 'curl', 'dim', 'blur'] as const;
const sheet = (o: Partial<Sheet>): Sheet => ({ x: 0, y: 0, z: 0, w: 1, h: 1, rx: 0, ry: 0, rz: 0, alpha: 1, border: 0, bend: 0, curl: 0, dim: 0, blur: 0, ...o });
const PAPER = rgb(PHOTO.white);
const PAGE_PAPER = rgb(PHOTO.paper);
const HOME = '대한민국';
/** 사진의 평균 색을 글씨가 잘 읽히는 어두운 배경색으로 낮춥니다. */
const nightOf = ([r, g, b]: readonly number[]) => {
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = hi - lo;
  const hue = !d ? 40 : hi === r ? ((g - b) / d + 6) % 6 * 60 : hi === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  return `hsl(${hue.toFixed(0)} ${clamp((d / Math.max(1, hi)) * 62, 7, 40).toFixed(0)}% 15%)`;
};
/** 가까이 있는 곳을 한 묶음으로 모으는 거리(px) */
const NEAR = 92;

type Cluster = { places: number[]; x: number; y: number; label: string; photos: number[] };

export function createStage({ root, sheets, ink: inkCanvas, labels, years, ticks, cursor }: Parts, { photos, places }: AlbumData, on: StageEvents, still: boolean) {
  const brush = createBrush(sheets);
  if (!brush) return null;
  const ink = createInk(inkCanvas);
  const n = photos.length;
  const ratio = photos.map((p) => p.w / p.h);
  const luck = photos.map((p) => { const r = rng(p.src); return [r(), r(), r(), r()]; });
  const placeIndex = new Map(places.map((p, i) => [p.id, i]));
  const timed = photos.flatMap((p, i) => (p.date ? [i] : []));
  // 벽에는 최근 사진부터 겁니다. 날짜를 모르는 사진과 자리를 맡아 둔 그림은 뒤로 보냅니다.
  const wall = [...timed].reverse().concat(photos.flatMap((p, i) => (p.date ? [] : [i])));
  const pages = calendarPages(photos);
  const pageOf = new Map(pages.flatMap((p, k) => p.photos.map((i) => [i, k] as const)));
  const yearKeys = [...new Set(timed.map((i) => photos[i].date!.slice(0, 4)))];

  let [W, H, dpr, top, bottom] = [1, 1, 1, 72, 104];
  let view: View = 'map';
  let opened = -1;
  let place = -1;
  let quiet = 1;
  /** 장소를 열었을 때 그 나라만 남은 정도 */
  let solo = 0;
  let begun = false;
  let alive = true;
  let frame = 0;
  let awake = 0;
  let last = 0;
  const cur: Sheet[] = photos.map(() => sheet({ alpha: 0 }));
  let from: Sheet[] = cur.map((s) => ({ ...s }));
  let move = { at: -1e9, dur: 1, lift: 0, twist: 0, quick: false };
  const shown: Record<View, number> = { map: 0, time: 0, flip: 0, grid: 0 };

  // ── 두루마리: 보기마다 따로 기억하는 자리 ──
  const roll = { orbit: { pos: 0, to: 0, v: 0, max: 0 }, time: { pos: 0, to: 0, v: 0, max: 0 }, flip: { pos: 0, to: 0, v: 0, max: pages.length - 1 }, grid: { pos: 0, to: 0, v: 0, max: 0 } };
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
  /** 지금 자리에서 새 자리로. lift 는 앞으로 떠오르는 높이, twist 는 날아가며 도는 정도, quick 은 누르자마자 따라오는 움직임입니다. */
  const shift = (dur: number, { lift = 0, twist = 0, quick = false } = {}) => {
    from = cur.map((s) => ({ ...s }));
    move = { at: performance.now(), dur: still ? 1 : dur, lift: still ? 0 : lift, twist: still ? 0 : twist, quick };
    wake(dur + 700);
  };

  // ── 사진 받기 ──
  const tex: (Texture | undefined)[] = photos.map(() => undefined);
  const pageTex: (Texture | undefined)[] = pages.map(() => undefined);
  const bitmap = async (src: string) => createImageBitmap(await (await fetch(encodeURI(src))).blob());
  const sharpOf = new Set<number>();
  (async () => {
    const first = places.map((_, k) => photos.findIndex((p) => p.place === places[k].id));
    const need = Math.min(photos.length, 14);
    let done = 0;
    const queue = [...new Set([...first.filter((i) => i >= 0), ...[...timed].reverse(), ...photos.keys()])];
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let i = queue.shift(); i !== undefined && alive; i = queue.shift()) {
        try {
          const image = await bitmap(photos[i].thumb);
          if (!alive) return;
          if (!tex[i]) tex[i] = { tex: brush.texture(image), ratio: ratio[i], ready: 0 };
          image.close();
          wake();
        } catch { /* 받지 못한 사진은 평균 색 종이로 남습니다 */ }
        done += 1;
        if (alive && done <= need) on.load(done / need);
      }
    }));
  })();
  /** 가까이 보는 사진만 원본으로 바꿉니다. */
  const sharpen = async (i: number) => {
    if (sharpOf.has(i)) return;
    sharpOf.add(i);
    try {
      const image = await bitmap(photos[i].src);
      if (!alive) return;
      const now = { tex: brush.texture(image, tex[i]?.tex), ratio: ratio[i], ready: tex[i]?.ready ?? 0 };
      tex[i] = now;
      image.close();
      wake();
    } catch { sharpOf.delete(i); }
  };
  let fonts: Awaited<ReturnType<typeof calendarFonts>> | undefined;
  const fontsReady = calendarFonts(photos).then((f) => { fonts = f; wake(); });
  const drawing = new Set<number>();
  const preparePage = async (k: number) => {
    if (!pages[k] || pageTex[k] || drawing.has(k)) return;
    drawing.add(k);
    await fontsReady;
    const paint = (image?: ImageBitmap) => {
      if (!alive) return;
      pageTex[k] = { tex: brush.texture(drawPage(pages[k], photos, image, fonts!), pageTex[k]?.tex), ratio: PAGE.w / PAGE.h, ready: 1 };
      wake();
    };
    paint();
    try { paint(await bitmap(photos[pages[k].cover].src)); } catch { /* 사진 없이 색만 남깁니다 */ }
    drawing.delete(k);
  };

  // ── 지도 ──
  let map: AlbumMap | undefined;
  let lit = still ? 1 : 0;
  let routeT = still ? 1 : 0;
  const SIZE = 2 ** 18;
  const spots = places.map((p) => project(p.at, SIZE));
  let cam: Camera = { x: SIZE / 2, y: SIZE / 2, k: 0.01 };
  let fly: { at: (t: number) => Camera; from: number; dur: number } | null = null;
  const drift = places.map(() => [0, 0]);
  let clusters: Cluster[] = [];
  let hotPlace = -1;
  let heat: number[] = [];
  const pulses: { x: number; y: number; at: number }[] = [];
  fetch('/album/map.json').then((r) => r.json()).then((raw) => { map = readMap(raw); wake(2600); }).catch(() => {});

  const fit = (list: number[], pad = 1): Camera => {
    const xs = list.map((i) => spots[i][0]);
    const ys = list.map((i) => spots[i][1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const wide = W >= 900;
    const [aw, ah] = [W * (wide ? 0.54 : 0.64), (H - top - bottom) * (wide ? 0.62 : 0.5)];
    const k = Math.min(1.25, Math.min(aw / Math.max(1, x1 - x0), ah / Math.max(1, y1 - y0)) * pad);
    return { x: (x0 + x1) / 2 - (wide ? W * 0.125 : 0) / k, y: (y0 + y1) / 2 - ((top - bottom) / 2 + (wide ? 30 : 0)) / k, k };
  };
  const overview = () => fit(places.map((_, i) => i));
  const flyTo = (to: Camera) => {
    if (still) { cam = to; return wake(); }
    const f = flight(cam, to, W);
    fly = { at: f.at, from: performance.now(), dur: clamp(f.length * 420, 650, 1700) };
    wake(fly.dur + 700);
  };
  /** 장소를 열면 그 나라가 화면 가운데에 꽉 차게 섭니다. 멀리 떨어진 작은 섬은 셈에서 뺍니다. */
  const camOf = (i: number): Camera => {
    const land = map?.been.find((b) => b.name === places[i].country);
    if (!land) return { x: spots[i][0], y: spots[i][1], k: 0.2 };
    const area = ({ box }: { box: number[] }) => (box[2] - box[0]) * (box[3] - box[1]);
    const most = Math.max(...land.rings.map(area));
    const [x0, y0, x1, y1] = land.rings.filter((r) => area(r) > most * 0.08).reduce((a, { box }) => [Math.min(a[0], box[0]), Math.min(a[1], box[1]), Math.max(a[2], box[2]), Math.max(a[3], box[3])], [1e9, 1e9, -1e9, -1e9]);
    const k = Math.min((W * (W < 640 ? 0.96 : 0.74)) / (x1 - x0), ((H - top - bottom) * 1.02) / (y1 - y0));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - midY() / k, k };
  };
  const midY = () => (top - bottom) / 2;

  const screenOf = (i: number): [number, number] => [(spots[i][0] - cam.x) * cam.k, (spots[i][1] - cam.y) * cam.k];
  const gather = () => {
    const out: Cluster[] = [];
    places.forEach((p, i) => {
      const has = photos.flatMap((q, k) => (q.place === p.id ? [k] : []));
      if (!has.length) return;
      const [x, y] = screenOf(i);
      const near = place === i ? undefined : out.find((c) => places[c.places[0]].country === p.country && c.places[0] !== place && Math.hypot(c.x / c.places.length - x, c.y / c.places.length - y) < NEAR);
      if (near) { near.places.push(i); near.x += x; near.y += y; near.photos.push(...has); }
      else out.push({ places: [i], x, y, label: '', photos: has });
    });
    for (const c of out) {
      c.x /= c.places.length;
      c.y /= c.places.length;
      const { country, name } = places[c.places[0]];
      const all = places.filter((p) => p.country === country).length;
      c.label = c.places.length === 1 ? name : c.places.length === all ? country : c.places.map((i) => places[i].name).join(', ');
      // 묶음 맨 위에는 대표 사진을 놓습니다.
      c.photos.sort((a, b) => Number(!!photos[b].cover) - Number(!!photos[a].cover) || a - b);
    }
    return out;
  };

  // ── 시간의 흐름 ──
  const line = { x: photos.map(() => 0), h: photos.map(() => 0), year: new Map<string, number>() };
  /** 물결처럼 느리게 오르내리는 길. 사진이 흘러가면 길도 함께 흘러갑니다. */
  const wave = (x: number) => Math.sin((x + roll.time.pos) / 620) * H * 0.022 + (top - bottom) / 2 + (W < 640 ? -14 : -16);
  let grid = { rects: new Map<number, Rect>(), side: 0, start: 0 };
  /** 연 장소의 사진이 궤도에서 몇 번째인지 */
  let ring = new Map<number, number>();

  const arrange = () => {
    const base = clamp((H - top - bottom) * 0.64, 190, 640);
    let x = 0;
    let year = '';
    line.year.clear();
    timed.forEach((i, k) => {
      const h = Math.min(base * (0.76 + luck[i][0] * 0.24) * (ratio[i] > 1.25 ? 0.8 : 1), (W * 0.76) / ratio[i]);
      const w = h * ratio[i];
      const y = photos[i].date!.slice(0, 4);
      if (y !== year) {
        x += k ? Math.max(150, W * 0.14) : 0;
        line.year.set(y, x);
        year = y;
      } else x += 44 + luck[i][1] * W * 0.05;
      line.h[i] = h;
      line.x[i] = x + w / 2;
      x += w;
    });
    const [a, b] = [line.x[timed[0]] ?? 0, line.x[timed.at(-1) ?? 0] ?? 0];
    // 넓은 화면에서는 첫 사진과 마지막 사진이 가운데보다 조금 바깥에 서서, 양 끝이 허전하게 비지 않습니다.
    const inset = W >= 900 ? Math.min(W * 0.2, (b - a) / 3) : 0;
    for (const i of timed) line.x[i] -= a + inset;
    for (const [k, v] of line.year) line.year.set(k, v - a - inset);
    roll.time.max = Math.max(1, b - a - inset * 2);

    const side = W < 640 ? 16 : Math.max(48, (W - 1560) / 2);
    const count = W < 640 ? 2 : W < 1000 ? 3 : W < 1500 ? 4 : 5;
    const start = top + (W < 640 ? 44 : 36);
    const c = columns(wall.map((i) => ratio[i]), W - side * 2, count, W < 640 ? 12 : 20);
    grid = { rects: new Map(wall.map((i, k) => [i, c.rects[k]])), side, start };
    roll.grid.max = Math.max(0, c.height + start + bottom + 20 - H);
    ticks.forEach((el, k) => { if (el) el.style.left = `${(clamp(line.x[timed[k]] / roll.time.max) * 100).toFixed(2)}%`; });
  };
  const openRing = () => {
    ring = new Map();
    if (place < 0) return;
    photos.flatMap((p, i) => (p.place === places[place].id ? [i] : [])).forEach((i, k) => ring.set(i, k));
    roll.orbit.max = ring.size >= 7 ? Infinity : ring.size - 1;
  };
  /** 궤도 위의 한 점. angle 0 이 맨 앞이고, 뒤로 갈수록 멀고 높습니다. */
  const orbitAt = (angle: number) => {
    const far = (1 - Math.cos(angle)) / 2;
    const [rx, front, behind] = W < 640 ? [W * 0.56, H * 0.17, -H * 0.4] : [Math.min(W * 0.42, 700), H * 0.2, -H * 0.46];
    return { x: Math.sin(angle) * rx, y: midY() + mix(front, behind, far), z: 90 - far * 780, far };
  };
  const pageSize = () => {
    const h = Math.min((H - top - bottom) * 0.97, (W * 0.86 * PAGE.h) / PAGE.w);
    return { w: (h * PAGE.w) / PAGE.h, h, y: (top - bottom) / 2 + 4 };
  };

  // ── 자리 ──
  const stem = () => (W < 640 ? 14 : 24);
  const heatOf = (c: Cluster) => heatAt[c.places[0]];
  const heatAt = places.map(() => 0);
  const clusterOf = new Map<number, [Cluster, number]>();
  const spot: Record<View, (i: number) => Sheet> = {
    map(i) {
      const hit = clusterOf.get(i);
      if (!hit) return sheet({ x: cur[i].x, y: cur[i].y, z: -300, w: 60 * ratio[i], h: 60, alpha: 0 });
      const p = placeIndex.get(photos[i].place!)!;
      const k = ring.get(i);
      if (p === place && k !== undefined) {
        const { away, angle } = orbit(k, roll.orbit.pos, ring.size);
        const { x, y, z, far } = orbitAt(angle);
        const h = Math.min((H - top - bottom) * (W < 640 ? 0.32 : 0.38), (W * (W < 640 ? 0.56 : 0.25)) / ratio[i]);
        const edge = ring.size > ORBIT ? clamp((ORBIT / 2 - Math.abs(away)) / 0.8) : 1;
        return sheet({
          x, y: y + (still ? 0 : Math.sin(performance.now() / 2400 + luck[i][2] * 6.28) * 5), z,
          w: h * ratio[i], h, ry: Math.sin(angle) * 0.5, alpha: edge, dim: far * 0.62,
          blur: clamp(Math.abs(roll.orbit.v) * 7 - 5, 0, 42),
        });
      }
      const [c, rank] = hit;
      const [ox, oy] = screenOf(p);
      const hot = heatOf(c);
      const long = (W < 640 ? 62 : 88) * (1 + hot * 0.16);
      // 뒤에 겹친 사진은 맨 앞 사진과 같은 크기로 잘라 한 묶음으로 보이게 하고, 벌어지면 제 비율로 돌아옵니다.
      const shape = mix(ratio[c.photos[0]], ratio[i], rank ? hot : 1);
      const [w, h] = shape > 1 ? [long, long / shape] : [long * shape, long];
      // 뒤에 겹친 사진은 모서리만 보이다가, 손을 올리면 부채처럼 벌어집니다.
      const back = Math.min(2, rank);
      const side = [0, 1, -1][back];
      return sheet({
        x: ox + drift[p][0] + back * 5 * (1 - hot) + side * long * 0.62 * hot,
        y: oy + drift[p][1] - stem() - long / 2 - back * 5 * (1 - hot) - back * 2 * hot - hot * 6,
        z: 20 - rank * 1.5 + hot * 20,
        w, h, rz: side * 0.13 * hot,
        alpha: rank < 3 ? (place >= 0 ? 0 : 1) : 0,
        dim: back * 0.26 * (1 - hot * 0.7),
      });
    },
    time(i) {
      if (!photos[i].date) return sheet({ x: cur[i].x, y: H * 0.9, z: -300, w: 120 * ratio[i], h: 120, alpha: 0 });
      const x = line.x[i] - roll.time.pos;
      const h = line.h[i];
      const u = clamp(x / W, -1.2, 1.2);
      // 양옆으로 갈수록 멀어지며 돌아서고, 빠르게 넘기면 바람을 받은 것처럼 휩니다.
      const float = still ? 0 : Math.sin(performance.now() / 2600 + luck[i][2] * 6.28) * 4;
      return sheet({
        x: x * (1 - Math.abs(u) * 0.06),
        y: wave(x) + (luck[i][3] - 0.5) * H * 0.045 + float,
        z: Math.abs(u) ** 1.7 * -420 + luck[i][2] * 24,
        w: h * ratio[i], h, ry: u * -0.42,
        bend: clamp(Math.abs(roll.time.v) * 0.05, 0, 110) + Math.abs(u) * 26,
        dim: clamp(Math.abs(u) * 0.42 - 0.08, 0, 0.5),
        blur: clamp(Math.abs(roll.time.v) * 0.016 - 5, 0, 40),
      });
    },
    flip(i) {
      const k = pageOf.get(i);
      const { w, h, y } = pageSize();
      if (k === undefined) return sheet({ y, z: -300, w: 100 * ratio[i], h: 100, alpha: 0 });
      const d = k - roll.flip.pos;
      const page = pages[k];
      if (page.cover === i) {
        const s = slotOf(page);
        const u = w / PAGE.w;
        return sheet({ x: (s.x + s.w / 2 - PAGE.w / 2) * u, y: y + (s.y + s.h / 2 - PAGE.h / 2) * u, z: Math.abs(d) < 0.5 ? 1 : -20, w: s.w * u, h: s.h * u, alpha: Math.abs(d) < 0.5 && since() < 1 ? 1 : 0 });
      }
      const others = page.photos.filter((q) => q !== page.cover);
      const at = others.indexOf(i);
      const room = (W - w) / 2;
      if (room < 200 || at > 5) return sheet({ y, z: -30, w: 90 * ratio[i], h: 90, alpha: 0 });
      const left = at % 2 === 0;
      const tier = Math.floor(at / 2);
      const tiers = Math.ceil(Math.min(6, others.length) / 2);
      const long = Math.min(room * 0.62, (H - top - bottom) / Math.max(2.2, tiers) * 0.82, 250);
      const [pw, ph] = ratio[i] > 1 ? [long, long / ratio[i]] : [long * ratio[i], long];
      return sheet({
        x: (left ? -1 : 1) * (w / 2 + room * (0.5 + (luck[i][0] - 0.5) * 0.16)),
        y: y + (tier - (tiers - 1) / 2) * ((H - top - bottom) / Math.max(1.6, tiers)) * 0.94 + (left ? -18 : 18) + d * 160,
        z: 8 + at, w: pw, h: ph, rz: d * 0.16, alpha: clamp(1.15 - Math.abs(d) * 2.4),
      });
    },
    grid(i) {
      const r = grid.rects.get(i)!;
      // 기둥마다 조금씩 늦게 따라와서, 넘기는 동안 벽이 물결처럼 어긋났다가 맞춰집니다.
      const lag = clamp(roll.grid.v, -3200, 3200) * 0.011 * (1 + Math.round(r.x / (r.w + 20)) % 3);
      const y = r.y + grid.start - roll.grid.pos - H / 2 + r.h / 2 + (still ? 0 : lag);
      // 아래에서 막 들어오는 사진은 작게 시작해 제 크기가 됩니다.
      const come = still ? 1 : smooth((H / 2 + 30 - (y - r.h / 2)) / (H * 0.24));
      const size = 0.88 + come * 0.12;
      return sheet({ x: r.x + grid.side - W / 2 + r.w / 2, y, w: r.w * size, h: r.h * size, rx: clamp(roll.grid.v * -0.00009, -0.24, 0.24), z: -Math.abs(clamp(roll.grid.v, -4000, 4000)) * 0.012, alpha: 0.25 + come * 0.75 });
    },
  };
  const stand = (i: number): Sheet => {
    const wide = W >= 900;
    const area = wide ? { x: -W / 2 + 56, y: -H / 2 + top + 8, w: W - 56 - 420, h: H - top - 146 } : { x: -W / 2 + 16, y: -H / 2 + top + 14, w: W - 32, h: H - top - 312 };
    const k = Math.min(area.w / ratio[i], area.h, wide ? 1200 : 900);
    return sheet({ x: area.x + area.w / 2, y: area.y + area.h / 2, z: 180, w: ((k * ratio[i]) * (EYE - 180)) / EYE, h: (k * (EYE - 180)) / EYE, rx: tilt[1] * -0.05, ry: tilt[0] * 0.07 });
  };
  const since = () => clamp((performance.now() - move.at) / move.dur);

  // ── 손 ──
  const tilt = [0, 0];
  const mouse = { x: 0, y: 0, in: false };
  let hover = -1;
  const lift = photos.map(() => 0);
  /** 누르는 동안 살짝 들어갔다가 튕겨 나오는 사진 */
  const press = { i: -1, s: 0, v: 0, on: 0 };
  /** 모두 보기에서 한 장에 손을 올렸을 때 나머지가 물러난 정도 */
  let focus = 0;
  /** 다음 사진으로 넘길 때 밀려 나가는 사진 */
  let gone = { i: -1, dir: 0 };
  let away = false;
  let peeked: number | null = null;
  const held = { i: -1, x: 0, y: 0, dx: 0, dy: 0, on: 0, sx: 0, sy: 0 };
  const touches = new Map<number, [number, number]>();
  let drag: { x: number; y: number; t: number; moved: boolean; photo: number; pull: boolean; roll: number; cam: Camera; trail: [number, number][] } | null = null;
  let pinch: { d: number; cam: Camera; x: number; y: number } | null = null;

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
    if (i >= 0) return clusterOf.get(i)?.[0];
    return clusters.find((c) => Math.abs(c.x - x) < 60 && y > c.y - 10 && y < c.y + 36);
  };
  const enter = (c: Cluster) => {
    if (!still) pulses.push({ x: c.x, y: c.y, at: performance.now() });
    if (c.places.length === 1) api.openPlace(c.places[0]);
    else flyTo(fit(c.places, 0.92));
  };

  const tap = (x: number, y: number) => {
    if (opened >= 0) return pick(x, y) === opened ? undefined : api.close();
    if (view === 'map') {
      if (place >= 0) {
        const i = pick(x, y);
        if (i < 0 || !ring.has(i)) return api.openPlace(-1);
        const { away } = orbit(ring.get(i)!, roll.orbit.pos, ring.size);
        if (Math.abs(away) < 0.6) return on.open(i);
        roll.orbit.to = clamp(Math.round(roll.orbit.pos + away), roll.orbit.max === Infinity ? -Infinity : 0, roll.orbit.max);
        return wake(1600);
      }
      const c = clusterAt(x, y);
      return c && enter(c);
    }
    const i = pick(x, y);
    if (view !== 'flip' || (i >= 0 && pages[pageOf.get(i)!]?.cover !== i)) return i >= 0 ? on.open(i) : undefined;
    const k = Math.round(roll.flip.pos);
    const { w, h, y: py } = pageSize();
    const [u, v] = [(x / w + 0.5) * PAGE.w, ((y - py) / h + 0.5) * PAGE.h];
    if (u < 0 || v < 0 || u > PAGE.w || v > PAGE.h) return;
    const page = pages[k];
    const s = slotOf(page);
    if (v < s.y + s.h) return on.open(page.cover);
    if (page.month && v > 890) {
      const { first, days } = monthShape(page.year, page.month);
      const rh = Math.min(52, 268 / Math.ceil((first + days) / 7));
      const day = Math.floor((v - 912) / rh) * 7 + Math.round((u - 72) / 126) - first + 1;
      const found = page.photos.find((q) => Number(photos[q].date!.split('-')[2]) === day);
      if (found !== undefined) return on.open(found);
    }
    roll.flip.to = clamp(k + 1, 0, roll.flip.max);
    wake(1200);
  };

  const down = (e: PointerEvent) => {
    if (e.button || !(e.target instanceof HTMLCanvasElement)) return;
    const [x, y] = local(e);
    touches.set(e.pointerId, [x, y]);
    root.setPointerCapture(e.pointerId);
    fly = null;
    if (touches.size === 2 && view === 'map' && place < 0) {
      const [a, b] = [...touches.values()];
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), cam: { ...cam }, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
      drag = null;
      return;
    }
    const at = view === 'map' ? roll.orbit.to : roll[view].to;
    Object.assign(press, { i: opened < 0 && !(view === 'flip') ? pick(x, y) : -1, on: 1 });
    base = null;
    wake();
    drag = { x, y, t: performance.now(), moved: false, photo: view === 'time' ? pick(x, y) : -1, pull: false, roll: at, cam: { ...cam }, trail: [[x, y]] };
    if (view === 'time') roll.time.to = roll.time.pos;
  };
  const zoomAt = (x: number, y: number, base: Camera, k: number) => {
    const next = clamp(k, overview().k * 0.45, 1.3);
    cam = { k: next, x: base.x + x / base.k - x / next, y: base.y + y / base.k - y / next };
    wake();
  };
  const moveTo = (e: PointerEvent) => {
    const [x, y] = local(e);
    if (touches.has(e.pointerId)) touches.set(e.pointerId, [x, y]);
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()];
      const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      zoomAt(mx, my, { ...pinch.cam, x: pinch.cam.x - (mx - pinch.x) / pinch.cam.k, y: pinch.cam.y - (my - pinch.y) / pinch.cam.k }, (pinch.cam.k * Math.hypot(a[0] - b[0], a[1] - b[1])) / pinch.d);
      return;
    }
    Object.assign(mouse, { x, y, in: e.pointerType === 'mouse' && e.target instanceof HTMLCanvasElement });
    if (mouse.in) wake(300);
    else { hover = -1; if (!drag) hotPlace = -1; say(''); }
    tilt[0] = (x / W) * 2;
    tilt[1] = (y / H) * 2;
    if (!drag) {
      if (e.target instanceof HTMLCanvasElement) aim();
      return;
    }
    const [dx, dy] = [x - drag.x, y - drag.y];
    if (!drag.moved && Math.hypot(dx, dy) > 7) {
      drag.moved = true;
      press.on = 0;
      // 사진을 위아래로 당기거나 잠깐 쥐고 있다가 움직이면 손에 듭니다. 옆으로 밀면 시간이 흐릅니다.
      drag.pull = opened < 0 && drag.photo >= 0 && (Math.abs(dy) > Math.abs(dx) || performance.now() - drag.t > 260);
      if (drag.pull) grab(drag.photo, x, y);
    }
    if (!drag.moved) return;
    drag.trail = [...drag.trail.slice(-5), [x, y]];
    if (drag.pull) {
      held.x = x;
      held.y = y;
    } else if (opened >= 0) held.sx = dx;
    else if (view === 'map') { if (place >= 0) roll.orbit.to = drag.roll - dx / Math.max(150, W * 0.22); else cam = { ...drag.cam, x: drag.cam.x - dx / drag.cam.k, y: drag.cam.y - dy / drag.cam.k }; }
    else if (view === 'time') roll.time.to = roll.time.pos = clamp(drag.roll - dx, -120, roll.time.max + 120);
    else if (view === 'grid') roll.grid.to = clamp(drag.roll - dy, -80, roll.grid.max + 80);
    else roll.flip.to = clamp(drag.roll - (Math.abs(dy) > Math.abs(dx) ? dy : dx) / (pageSize().h * 0.7), -0.12, roll.flip.max + 0.02);
    wake(1200);
  };
  const grab = (i: number, x: number, y: number) => {
    Object.assign(held, { i, x, y, dx: cur[i].x - x, dy: cur[i].y - y, on: 1 });
    root.dataset.held = '';
  };
  const up = (e: PointerEvent) => {
    press.on = 0;
    wake(900);
    touches.delete(e.pointerId);
    if (pinch) { if (touches.size < 2) pinch = null; return; }
    if (!drag) return;
    const d = drag;
    drag = null;
    const [x, y] = local(e);
    delete root.dataset.held;
    if (d.pull) {
      const i = held.i;
      held.on = 0;
      const far = Math.hypot(x - d.x, y - d.y);
      if (e.type === 'pointerup' && far > 110) on.open(i);
      return wake(3000);
    }
    if (e.type === 'pointercancel') return;
    if (!d.moved) return tap(x, y);
    const [px, py] = d.trail[0];
    const [vx, vy] = [(x - px) / Math.max(1, d.trail.length - 1), (y - py) / Math.max(1, d.trail.length - 1)];
    if (opened >= 0) { held.sx = 0; if (Math.abs(x - d.x) > 60) api.step(x < d.x ? 1 : -1); else if (y - d.y > 90) api.close(); }
    else if (view === 'map' && place >= 0) roll.orbit.to = settle(Math.round(roll.orbit.to - (vx * 9) / Math.max(150, W * 0.22) - (Math.abs(x - d.x) > 34 && Math.abs(roll.orbit.to - d.roll) < 0.5 ? Math.sign(x - d.x) * 0.5 : 0)));
    else if (view === 'time') roll.time.to = clamp(roll.time.pos - vx * 16, 0, roll.time.max);
    else if (view === 'grid') roll.grid.to = clamp(roll.grid.to - vy * 18, 0, roll.grid.max);
    else if (view === 'flip') { const m = Math.abs(vy) > Math.abs(vx) ? vy : vx; roll.flip.to = clamp(Math.round(Math.abs(m) > 4 ? d.roll - Math.sign(m) : roll.flip.to), 0, roll.flip.max); }
    wake(1800);
  };
  const settle = (v: number) => (roll.orbit.max === Infinity ? v : clamp(v, 0, roll.orbit.max));
  const wheel = (e: WheelEvent) => {
    if (e.target instanceof Element && e.target.closest('[data-scrolls]')) return;
    e.preventDefault();
    if (opened >= 0) return;
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1;
    const [dx, dy] = [e.deltaX * unit, e.deltaY * unit];
    const main = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (view === 'map') {
      if (place >= 0) {
        base ??= Math.round(roll.orbit.to);
        roll.orbit.to = settle(roll.orbit.to + clamp(main, -260, 260) / 480);
        idle = performance.now() + 130;
        return wake(1200);
      }
      fly = null;
      const [x, y] = local(e);
      return zoomAt(x, y, cam, cam.k * Math.exp(-clamp(dy, -160, 160) * (e.ctrlKey ? 0.012 : 0.0022)));
    }
    if (view === 'time') roll.time.to = clamp(roll.time.to + main * 1.25, 0, roll.time.max);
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
    const c = view === 'map' && opened < 0 && place < 0 ? clusterAt(mouse.x, mouse.y) : undefined;
    hotPlace = c ? c.places[0] : -1;
    const i = pick(mouse.x, mouse.y);
    if (i !== hover) wake(500);
    hover = i;
    const front = i >= 0 && ring.has(i) && Math.abs(orbit(ring.get(i)!, roll.orbit.pos, ring.size).away) < 0.6;
    const page = view === 'flip' && pageOf.get(i) !== undefined && pages[pageOf.get(i)!].cover === i;
    say(opened >= 0 ? (i === opened ? '' : '닫기')
      : c ? (c.places.length > 1 ? '가까이' : '들어가기')
      : i < 0 ? (view === 'map' && place >= 0 ? '지도로' : '')
      : view === 'time' ? '당기기' : view === 'map' ? (front ? '보기' : '돌리기') : page ? '' : '보기');
    root.style.cursor = opened >= 0 ? (i === opened ? 'default' : 'zoom-out') : i >= 0 || c ? (view === 'time' ? 'grab' : 'pointer') : view === 'map' && place < 0 ? 'grab' : '';
  };
  const leave = () => { mouse.in = false; hover = hotPlace = -1; tilt.fill(0); say(''); wake(400); };

  // ── 물결 ──
  let wash: { under: string | null; color: string; at: number; dir: number; down: boolean } | null = null;
  const pour = (color: string | null, dir = 0) => {
    const under = wash && !wash.down ? wash.color : null;
    if (color) wash = { under, color, at: performance.now(), dir, down: false };
    else if (wash) wash = { under: null, color: wash.color, at: performance.now(), dir: 0, down: true };
    wake(1500);
  };

  // ── 한 장면 ──
  let told = '';
  const tell = (key: string) => { if (key !== told) { told = key; on.at(key); } };
  function tick(now: number) {
    frame = 0;
    if (!alive) return;
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    const follow = (rate: number) => (still ? 1 : 1 - Math.exp(-dt * rate));
    let busy = now < awake;

    for (const v of Object.keys(shown) as View[]) shown[v] = still ? Number(v === view) : clamp(shown[v] + (v === view ? dt / 0.55 : -dt / 0.3));
    quiet = mix(quiet, opened >= 0 ? 0 : 1, follow(6));
    const alone = place >= 0 ? 1 : 0;
    if (Math.abs(solo - alone) > 0.003) busy = true;
    solo = mix(solo, alone, follow(4.4));
    for (let i = 0; i < places.length; i++) {
      const want = i === hotPlace ? 1 : 0;
      if (Math.abs(heatAt[i] - want) > 0.004) busy = true;
      heatAt[i] = mix(heatAt[i], want, follow(11));
    }
    if (map) heat = map.been.map((b) => places.reduce((m, p, i) => (p.country === b.name ? Math.max(m, heatAt[i]) : m), 0));
    const dimming = view === 'grid' && hover >= 0 && mouse.in && opened < 0 ? 1 : 0;
    if (Math.abs(focus - dimming) > 0.004) busy = true;
    focus = mix(focus, dimming, follow(8));
    if (press.i >= 0) {
      // 용수철처럼 눌렸다가 튕겨 돌아옵니다.
      press.v += ((press.on - press.s) * 420 - press.v * 24) * dt;
      press.s += press.v * dt;
      if (Math.abs(press.v) > 0.01 || Math.abs(press.s - press.on) > 0.002) busy = true;
      else if (!press.on) press.i = -1;
    }
    if (cursor && mouse.in) {
      spotAt[0] = mix(spotAt[0], mouse.x, follow(16));
      spotAt[1] = mix(spotAt[1], mouse.y, follow(16));
      if (Math.hypot(spotAt[0] - mouse.x, spotAt[1] - mouse.y) > 0.4) busy = true;
      cursor.style.transform = `translate(${(spotAt[0] + W / 2).toFixed(1)}px, ${(spotAt[1] + H / 2).toFixed(1)}px)`;
    }
    if (mouse.in && !drag && opened < 0 && (view === 'map' ? place >= 0 : Math.abs(roll.time.v) + Math.abs(roll.grid.v) > 4)) aim();

    const paged = view === 'flip' ? roll.flip : view === 'map' && place >= 0 ? roll.orbit : null;
    if (paged && !drag && now > idle) {
      const gap = base === null ? 0 : paged.to - base;
      const goal = base !== null && Math.abs(gap) < 1 ? base + (Math.abs(gap) > 0.1 ? Math.sign(gap) : 0) : Math.round(paged.to);
      paged.to = clamp(goal, paged.max === Infinity ? -Infinity : 0, paged.max);
      base = null;
    }
    for (const k of ['orbit', 'time', 'flip', 'grid'] as const) {
      const unit = k === 'flip' || k === 'orbit';
      const r = roll[k];
      const before = r.pos;
      if (!drag || k !== 'time') r.pos = mix(r.pos, r.to, follow(unit ? 5 : 7));
      if (Math.abs(r.pos - r.to) < (unit ? 0.0008 : 0.05)) r.pos = r.to;
      r.v = mix(r.v, (r.pos - before) / dt, 0.35);
      if (Math.abs(r.v) > (unit ? 0.004 : 1)) busy = true;
    }
    if (view === 'grid') root.style.setProperty('--roll', `${-roll.grid.pos.toFixed(1)}px`);

    if (view === 'map' || shown.map > 0) {
      if (fly) {
        const t = (now - fly.from) / fly.dur;
        cam = fly.at(glide(t));
        if (t >= 1) fly = null;
        busy = true;
      }
      clusters = gather();
      clusterOf.clear();
      for (const c of clusters) {
        c.photos.forEach((i, rank) => clusterOf.set(i, [c, rank]));
        for (const p of c.places) {
          const [x, y] = screenOf(p);
          for (const [a, goal] of [[0, c.x - x], [1, c.y - y]] as const) {
            if (Math.abs(goal - drift[p][a]) > 0.4) busy = true;
            drift[p][a] = mix(drift[p][a], goal, follow(9));
          }
        }
      }
      if (map && begun && place < 0 && opened < 0 && !still) busy = true;
      if (place >= 0 && !still && opened < 0) busy = true;
      if (map && begun && lit < 1) { lit = Math.min(1, lit + dt / 1.9); busy = true; }
      if (map && lit > 0.35 && routeT < 1) { routeT = Math.min(1, routeT + dt / 1.7); busy = true; }
    }

    if (view === 'time') {
      // 사진이 물에 뜬 듯 아주 조금씩 움직입니다. 탭이 가려지면 브라우저가 알아서 쉽니다.
      if (!still && opened < 0) busy = true;
      root.style.setProperty('--now', (roll.time.max ? clamp(roll.time.pos / roll.time.max) : 0).toFixed(4));
      tell(photos[nearest(roll.time.pos)].date!);
      const wide = ticks[0]?.parentElement?.clientWidth ?? 0;
      const here = clamp(roll.time.pos / roll.time.max);
      ticks.forEach((el, k) => {
        if (!el || !wide) return;
        const f = clamp(line.x[timed[k]] / roll.time.max);
        const swell = Math.exp(-((((f - here) * wide) / 26) ** 2)) + (peeked === null ? 0 : 0.8 * Math.exp(-((((f - peeked) * wide) / 20) ** 2)));
        el.style.transform = `scaleY(${(0.28 + Math.min(1, swell) * 0.72).toFixed(3)})`;
        el.style.opacity = (0.36 + Math.min(1, swell) * 0.64).toFixed(3);
      });
    }
    if (view === 'flip') {
      const k = clamp(Math.round(roll.flip.pos), 0, pages.length - 1);
      tell(pages[k].key);
      for (const q of [k, k + 1, k - 1, k + 2]) void preparePage(q);
      pageTex.forEach((t, q) => { if (t && Math.abs(q - k) > 5 && !drawing.has(q)) { brush!.drop(t.tex); pageTex[q] = undefined; } });
    }

    const t = since();
    if (t < 1) busy = true;
    for (let i = 0; i < n; i++) {
      let goal = i === opened ? stand(i) : spot[view](i);
      if (opened >= 0 && i !== opened) goal = i === gone.i
        ? { ...stand(i), x: stand(i).x - gone.dir * W * 0.62, z: -260, ry: gone.dir * 0.9, alpha: 0 }
        : { ...goal, alpha: 0, z: goal.z - 320 };
      if (!begun) goal = { ...goal, alpha: 0 };
      if (away) goal = { ...goal, x: goal.x * 1.5, y: goal.y * 1.5, z: goal.z + 420, alpha: 0 };
      if (focus > 0.004 && i !== hover) goal.dim = Math.max(goal.dim, focus * 0.55);
      if (i === opened) goal.x += held.sx * 0.5;
      // 손을 올린 사진은 손 쪽으로 살짝 기울며 떠오릅니다.
      const want = i === hover && mouse.in && opened < 0 && !drag && (view !== 'map' || place >= 0) ? 1 : 0;
      if (Math.abs(lift[i] - want) > 0.004) busy = true;
      lift[i] = mix(lift[i], want, follow(9));
      if (lift[i] > 0.004) {
        const [ux, uy] = [clamp((mouse.x - goal.x) / goal.w, -0.5, 0.5), clamp((mouse.y - goal.y) / goal.h, -0.5, 0.5)];
        goal = { ...goal, z: goal.z + 46 * lift[i], ry: goal.ry + ux * 0.26 * lift[i], rx: goal.rx - uy * 0.22 * lift[i], rz: mix(goal.rz, 0, lift[i] * 0.7) };
        busy = busy || want > 0;
      }
      if (i === press.i) {
        const k = 1 - press.s * 0.055;
        goal = { ...goal, w: goal.w * k, h: goal.h * k };
      }
      if (i === held.i) {
        held.dx = held.on ? mix(held.dx, 0, follow(3)) : held.dx;
        const g = (heldT = mix(heldT, held.on, follow(held.on ? 16 : 9)));
        if (Math.abs(g - held.on) > 0.004) busy = true;
        if (g > 0.004) goal = { ...goal, x: mix(goal.x, held.x + held.dx, g), y: mix(goal.y, held.y + held.dy, g), z: mix(goal.z, 170, g), rz: clamp((held.x + held.dx - goal.x) * 0.0004, -0.14, 0.14) * g, ry: mix(goal.ry, tilt[0] * 0.16, g), rx: tilt[1] * -0.1 * g, dim: goal.dim * (1 - g), bend: goal.bend * (1 - g) };
        else if (!held.on) held.i = -1;
      }
      if (t >= 1) { cur[i] = goal; continue; }
      const own = move.quick ? out(i === opened || i === gone.i ? t : t * 1.3) : glide((t - luck[i][1] * 0.24) / 0.76);
      const next = cur[i];
      for (const k of KEYS) next[k] = mix(from[i][k], goal[k], own);
      const arc = Math.sin(own * Math.PI);
      next.z += arc * move.lift * (0.5 + luck[i][2]);
      next.ry += arc * move.twist * (luck[i][3] - 0.5) * 2;
      next.rz += arc * move.twist * (luck[i][0] - 0.5) * 0.7;
    }

    // 지도와 배경
    ink.clear();
    if (shown.map > 0 && map) {
      const vis = smooth(shown.map);
      if (quiet > 0.01) ink.map(map, cam, lit, quiet * vis, heat, place >= 0 ? places[place].country : lastCountry, solo);
      if (place >= 0) lastCountry = places[place].country;
      if (solo < 0.99) {
        const home = clusters.find((c) => places[c.places[0]].country === HOME);
        const near = clamp((0.075 - cam.k) / 0.03) * (1 - solo);
        let n = 0;
        if (home) for (const c of clusters) if (places[c.places[0]].country !== HOME) ink.route([home.x, home.y], [c.x, c.y], glide(routeT), near * quiet * vis, still ? 2 : ((now / 1000 + n++ * 1.7) % 6.4) / 1.5);
      }
      ink.orbit((angle) => { const o = orbitAt(angle); const k = EYE / (EYE - o.z); return [o.x * k, o.y * k]; }, smooth((solo - 0.25) / 0.75), solo * quiet * vis * 0.6);
      for (const c of clusters) {
        const here = c.places.includes(place);
        ink.stop({ x: c.x, y: c.y, label: here ? '' : c.label, count: c.photos.length, hot: here ? 0.6 + Math.sin(now / 420) * 0.4 : heatOf(c), stem: here ? 0 : stem(), alpha: vis * clamp(lit * 2) * quiet * (here ? 1 : 1 - solo) } satisfies Stop);
      }
      for (const q of [...pulses]) {
        const t = (now - q.at) / 800;
        if (t >= 1) pulses.splice(pulses.indexOf(q), 1);
        else { ink.pulse(q.x, q.y, t); busy = true; }
      }
    }
    if (wash) {
      const t = still ? 1 : clamp((now - wash.at) / (wash.down ? 720 : wash.dir ? 820 : 1050));
      const e = wash.down ? 1 - glide(t) : glide(t);
      ink.wash({ under: t < 1 ? wash.under : null, color: wash.color, level: e, dir: wash.dir, swell: Math.sin(Math.PI * clamp(t * 0.92 + 0.04)), time: now / 1000 });
      if (t < 1) busy = true;
      else if (wash.down) wash = null;
    }

    // 사진
    order.length = 0;
    for (let i = 0; i < n; i++) if (cur[i].alpha > 0.004 && Math.abs(cur[i].x) - cur[i].w < W * 0.75 && Math.abs(cur[i].y) - cur[i].h < H * 0.75) order.push(i);
    order.sort((a, b) => cur[a].z - cur[b].z);
    brush!.clear();
    if (shown.flip > 0) drawPages();
    for (const i of order) {
      const x = tex[i];
      if (x && x.ready < 1) { x.ready = still ? 1 : Math.min(1, x.ready + dt / 0.35); busy = true; }
      brush!.draw(cur[i], x, photos[i].color.map((c) => c / 255), PAPER);
    }

    // 글씨
    const talk = view === 'time' && opened < 0 && t >= 1 && !held.on && Math.abs(roll.time.v) < 420;
    for (const i of timed) {
      const el = labels[i];
      if (!el) continue;
      const s = cur[i];
      const show = talk && Math.abs(s.x) < Math.max(W * 0.36, s.w * 0.6);
      if (show) {
        const q = corners(s);
        el.style.transform = `translate(${(q[3][0] + W / 2).toFixed(1)}px, ${(q[3][1] + H / 2 + 14).toFixed(1)}px) `;
        el.style.width = `${Math.max(150, s.w).toFixed(0)}px`;
      }
      if (el.dataset.on !== String(show)) el.dataset.on = String(show);
    }
    years.forEach((el, k) => {
      if (!el) return;
      const x = (line.year.get(yearKeys[k]) ?? 0) - roll.time.pos;
      const show = view === 'time' && opened < 0 && x > -W * 1.3 && x < W;
      if (show) el.style.transform = `translate(${(x * 0.86 + W / 2 - W * 0.06).toFixed(1)}px, 0)`;
      if (el.dataset.on !== String(show)) el.dataset.on = String(show);
    });

    if (busy) frame = requestAnimationFrame(tick);
  }
  let heldT = 0;
  const spotAt = [0, 0];
  let lastCountry: string | undefined;
  /** 시간의 줄에서 이 자리에 가장 가까운 사진 */
  const nearest = (x: number) => timed.reduce((b, i) => (Math.abs(line.x[i] - x) < Math.abs(line.x[b] - x) ? i : b), timed[0]);

  let pageFade = 1;
  function drawPages() {
    const { w, h, y } = pageSize();
    const vis = view === 'flip' ? smooth((since() - 0.62) / 0.3) || Number(since() >= 1) : smooth(shown.flip);
    if (vis <= 0) return;
    const at = roll.flip.pos;
    pageFade = opened >= 0 || away ? Math.max(0, pageFade - 0.09) : Math.min(1, pageFade + 0.05);
    const fade = pageFade;
    for (let k = Math.min(pages.length - 1, Math.floor(at) + 3); k >= Math.max(0, Math.ceil(at) - 1); k--) {
      const d = k - at;
      if (d <= -1 || d > 3) continue;
      const lean = (rng(pages[k].key)() - 0.5) * 0.008;
      const p = -d;
      const s = d >= 0 || still
        ? sheet({ y: y + Math.min(d, 3) * 5, x: Math.min(d, 3) * 3, z: -6 - d * 6, w, h, rz: lean, dim: clamp(d) * 0.1, alpha: still && d < 0 ? 0 : 1 })
        : sheet({ y: y - smooth((p - 0.5) / 0.5) * h * 0.85, z: -4, w, h, rz: lean, curl: Math.max(0.0001, p), alpha: 1 - smooth((p - 0.86) / 0.14) });
      s.alpha *= vis * fade;
      if (s.alpha > 0.003) brush!.draw(s, pageTex[k], [...PAGE_PAPER], PAGE_PAPER);
    }
  }

  // ── 바깥과 주고받는 것 ──
  const resize = () => {
    const [ow, om] = [W, roll.time.max];
    W = root.clientWidth;
    H = root.clientHeight;
    [top, bottom] = W < 640 ? [64, 124] : [72, 128];
    dpr = Math.min(2, window.devicePixelRatio || 1);
    brush.size(W, H, dpr);
    ink.size(W, H, dpr);
    arrange();
    // 처음에는 지금(오른쪽 끝)에 서 있습니다.
    const k = om ? roll.time.to / om : 1;
    roll.time.to = roll.time.pos = k * roll.time.max;
    roll.grid.to = clamp(roll.grid.to, 0, roll.grid.max);
    if (place >= 0) cam = camOf(place);
    else if (ow !== W) cam = overview();
    wake(900);
  };
  const repaint = () => { ink.tone(inkTone(root), getComputedStyle(root).getPropertyValue('--font-sans')); wake(300); };

  /** 지금 보기에서 이 사진과 함께 넘겨 볼 사진들 */
  const row = () => {
    if (view === 'map' && place >= 0) return [...ring.keys()];
    if (view === 'grid') return wall;
    if (view === 'flip') return pages.flatMap((p) => p.photos);
    return view === 'time' ? timed : wall;
  };
  /** 넘겨 보는 방향. 다음이면 1, 이전이면 -1 */
  let turn = 0;
  const api = {
    view(v: View) {
      if (v === view) return;
      view = v;
      hover = hotPlace = -1;
      told = '';
      if (v !== 'map' && place >= 0) { place = -1; openRing(); on.place(null); cam = overview(); }
      shift(v === 'flip' ? 1250 : 1200, { lift: 260, twist: 0.7 });
    },
    open(i: number) {
      const old = opened;
      opened = i;
      hover = -1;
      held.on = held.sx = 0;
      say('');
      const dir = old >= 0 ? turn : 0;
      gone = { i: old, dir };
      // 넘겨 볼 때는 다음 사진이 옆에서 돌아 들어옵니다.
      if (dir && !still) { const g = stand(i); cur[i] = { ...g, x: g.x + dir * W * 0.62, z: -260, ry: dir * -0.9, alpha: 0 }; }
      pour(nightOf(photos[i].color), dir);
      shift(dir ? 860 : 900, { quick: true });
      void sharpen(i);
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
      if (view === 'time') {
        const now = timed.reduce((b, i, k) => (Math.abs(line.x[i] - roll.time.to) < Math.abs(line.x[timed[b]] - roll.time.to) ? k : b), 0);
        roll.time.to = clamp(line.x[timed[clamp(now + by, 0, timed.length - 1)]], 0, roll.time.max);
      } else if (view === 'flip') roll.flip.to = clamp(Math.round(roll.flip.to) + by, 0, roll.flip.max);
      else if (view === 'grid') roll.grid.to = clamp(roll.grid.to + by * H * 0.6, 0, roll.grid.max);
      else if (place >= 0) roll.orbit.to = settle(Math.round(roll.orbit.to) + by);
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
      if (view === 'map' && ring.has(i)) roll.orbit.to = settle(Math.round(roll.orbit.pos + orbit(ring.get(i)!, roll.orbit.pos, ring.size).away));
      else if (view === 'time' && photos[i].date) roll.time.to = clamp(line.x[i], 0, roll.time.max);
      else if (view === 'flip' && pageOf.has(i)) roll.flip.to = pageOf.get(i)!;
      else if (view === 'grid') { const r = grid.rects.get(i)!; const y = r.y + grid.start - roll.grid.to; if (y < top || y + r.h > H - bottom) roll.grid.to = clamp(r.y + r.h / 2 + grid.start - H / 2, 0, roll.grid.max); }
      if (now) for (const k of ['orbit', 'time', 'flip', 'grid'] as const) { roll[k].pos = roll[k].to; roll[k].v = 0; }
      wake(1200);
    },
    year(key: string) { roll.time.to = clamp((line.year.get(key) ?? 0) + W * 0.2, 0, roll.time.max); wake(1800); },
    /** 시간 막대를 끌어 옮길 때. 0 은 가장 오래된 사진, 1 은 지금입니다. */
    scrub(t: number) { roll.time.to = clamp(t) * roll.time.max; wake(1800); },
    /** 시간 막대에 손을 올린 자리의 사진. 막대의 눈금도 그 자리에서 솟습니다. */
    peek(t: number | null) {
      peeked = t;
      wake(400);
      return t === null ? -1 : nearest(t * roll.time.max);
    },
    page(k: number) { roll.flip.to = clamp(k, 0, roll.flip.max); wake(1800); },
    openPlace(i: number) {
      place = i;
      hotPlace = hover = -1;
      openRing();
      // 멀리서 반 바퀴쯤 돌며 자리를 잡습니다.
      Object.assign(roll.orbit, { pos: still || i < 0 ? 0 : -Math.min(3, ring.size / 2), to: 0, v: 0 });
      shift(i >= 0 ? 1300 : 900, { lift: i >= 0 ? 160 : 0, twist: i >= 0 ? 0.4 : 0 });
      flyTo(i >= 0 ? camOf(i) : overview());
      on.place(i >= 0 ? places[i].id : null);
    },
    country(name: string) {
      const list = places.flatMap((p, i) => (p.country === name && photos.some((q) => q.place === p.id) ? [i] : []));
      if (list.length === 1) return api.openPlace(list[0]);
      if (place >= 0) api.openPlace(-1);
      flyTo(fit(list, 0.92));
    },
    home() { if (place >= 0) api.openPlace(-1); else flyTo(overview()); },
    zoom(by: number) { if (place < 0) { const to = clamp(cam.k * by, overview().k * 0.45, 1.3); flyTo({ ...cam, k: to }); } },
    /** 첫 사진들을 받은 뒤 시작합니다. 사진이 한가운데에서 흩어져 제자리로 갑니다. */
    begin() {
      if (begun) return;
      begun = true;
      for (const [i, s] of cur.entries()) Object.assign(s, sheet({ x: (luck[i][0] - 0.5) * W * 0.16, y: (luck[i][1] - 0.5) * H * 0.16, z: -900 + i * 8, w: 150 * ratio[i], h: 150, alpha: 0, rz: (luck[i][2] - 0.5) * 1.2 }));
      shift(1700, { lift: 420, twist: 1.1 });
    },
    /** 블로그로 돌아갈 때 사진이 앞으로 쏟아지며 사라집니다. 걸리는 시간(ms)을 돌려줍니다. */
    leave() {
      away = true;
      shift(620, { quick: true });
      return still ? 0 : 480;
    },
    repaint,
    destroy() {
      alive = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
      for (const [name, fn] of listeners) root.removeEventListener(name, fn as EventListener);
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
