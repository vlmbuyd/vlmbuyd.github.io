/**
 * 사진을 놓는 자리를 셈하는 곳. 화면이나 WebGL 을 모르는 순수한 셈만 둡니다. (tests/album.test.mjs)
 */
export type Rect = { x: number; y: number; w: number; h: number };

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** v 를 n 으로 나눈 나머지를 -n/2 ~ n/2 로 */
export const wrap = (v: number, n: number) => ((((v + n / 2) % n) + n) % n) - n / 2;

export type Drift = { x: number; y: number; w: number; h: number; /** 0 이 가장 먼 뒤, 2 가 맨 앞 */ layer: number };
/** 층마다 흐르는 빠르기. 앞에 있는 사진이 조금 더 빨리 지나갑니다. */
export const PACE = [0.78, 0.92, 1.1] as const;
/**
 * 흐르는 갤러리. 크기가 다른 사진을 오래된 것부터 오른쪽으로 흩어 놓습니다.
 * 가까운 사진끼리 조금 겹칠 수는 있어도 서로 가리지는 않게 자리를 고릅니다.
 */
export function scatter(items: readonly { ratio: number; layer: number; gap?: boolean; luck: readonly number[] }[], room: { w: number; h: number }): { spots: Drift[]; length: number } {
  const spots: Drift[] = [];
  const small = room.w < 640;
  const share = small ? [0.24, 0.32, 0.5] : [0.24, 0.34, 0.56];
  let x = 0;
  items.forEach(({ ratio, layer, luck, gap }, i) => {
    const area = (share[layer] * (0.9 + luck[0] * 0.2) * room.h) ** 2;
    // 넓이를 비슷하게 맞춰, 세로 사진만 커 보이지 않게 합니다.
    let h = Math.min(Math.sqrt(area / ratio) * 1.06, room.h * 0.84);
    let w = h * ratio;
    const most = room.w * (small ? [0.4, 0.5, 0.74][layer] : [0.2, 0.26, 0.4][layer]);
    if (w > most) [w, h] = [most, most / ratio];
    const span = Math.max(0, (room.h - h) / 2);
    // 위와 아래를 번갈아 쓰고, 앞에 크게 놓는 사진은 가운데에 가깝게 둡니다.
    const lean = (i % 2 ? 1 : -1) * mix(0.35, 1, luck[1]) * (layer === 2 ? 0.45 : 1);
    if (gap && i) x += room.w * 0.16;
    let at = x + (i ? room.w * (small ? 0.2 : 0.07) : 0);
    const cover = (cx: number, cy: number) => Math.max(0, ...spots.slice(-9).map((o) => {
      const ox = Math.min(cx + w / 2, o.x + o.w / 2) - Math.max(cx - w / 2, o.x - o.w / 2);
      const oy = Math.min(cy + h / 2, o.y + o.h / 2) - Math.max(cy - h / 2, o.y - o.h / 2);
      return ox > 0 && oy > 0 ? (ox * oy) / Math.min(w * h, o.w * o.h) : 0;
    }));
    let best = { x: at, y: lean * span };
    for (let k = 0; k < 90; k++, at += room.w * 0.012) {
      const found = [lean, -lean, lean * 0.3, -lean * 0.6].map((y) => ({ x: at, y: y * span })).find((c) => cover(c.x, c.y) < 0.05);
      if (found) { best = found; break; }
    }
    spots.push({ ...best, w, h, layer });
    x = best.x;
  });
  return { spots, length: x };
}

/** 사진을 펼치는 판. 넓은 화면은 열두 칸으로 나누어 크기와 높이를 엇갈리고, 사진이 많으면 뒤로 갈수록 촘촘하게 놓습니다. rise 는 첫 줄의 오른쪽 사진이 올라앉는 높이, under 는 사진 아래 글이 차지하는 높이입니다. */
export function spread(ratios: readonly number[], width: number, tall: number, rise = 0, under: (i: number, w: number) => number = () => 0): { rects: Rect[]; height: number } {
  const small = width < 640;
  const gap = small ? 12 : Math.min(28, width * 0.02);
  const unit = (width + gap) / 12;
  const rects: Rect[] = [];
  let y = 0;
  /** 왼쪽 칸, 칸 수, 내려앉은 정도. 자리에 맞춰 줄이고, 줄 안에서는 넓은 사진이 넓은 자리로 갑니다. */
  const row = (slots: readonly [number, number, number][], list: number[]) => {
    const wide = [...list].sort((a, b) => ratios[b] - ratios[a]);
    const big = [...slots.keys()].sort((a, b) => slots[b][1] - slots[a][1]);
    const seat = new Map(big.map((k, n) => [k, wide[n]]));
    let foot = 0;
    slots.forEach(([col, span, down], k) => {
      const i = seat.get(k)!;
      const room = span * unit - gap;
      const w = Math.min(room, tall * ratios[i]);
      const h = w / ratios[i];
      const x = col * unit + (col > 0 && col + span > 11 ? room - w : 0);
      rects[i] = { x, y: y + down * unit, w, h };
      foot = Math.max(foot, down * unit + h + under(i, w));
    });
    y += foot + gap * (small ? 2 : 2.2);
  };
  /** 높이를 맞춰 한 줄을 가득 채웁니다. */
  const line = (list: number[], goal: number) => {
    const sum = list.reduce((s, i) => s + ratios[i], 0);
    const h = Math.min(goal * 1.35, (width - gap * (list.length - 1)) / sum);
    let x = 0;
    for (const i of list) { rects[i] = { x, y, w: h * ratios[i], h }; x += h * ratios[i] + gap; }
    y += h + gap;
  };
  const wide: [number, number, number][][] = [
    [[0, 7, 0], [8, 4, 1.5]],
    [[0, 3.6, 0.9], [4.2, 3.4, 0], [8.2, 3.8, 1.7]],
    [[0.6, 4, 1.8], [5.4, 6.6, 0]],
    [[0, 4.4, 0], [5, 3, 1.4], [8.6, 3.4, 0.4]],
  ];
  const narrow: [number, number, number][][] = [[[0, 12, 0]], [[0, 6.6, 0], [6.6, 5.4, 2.2]], [[2.4, 9.6, 0]], [[0, 5.4, 1.6], [5.4, 6.6, 0]]];
  const n = ratios.length;
  const calm = n > 18 ? 9 : n;
  let at = 0;
  for (let k = 0; at < calm; k++) {
    const left = calm - at;
    let slots = (small ? narrow : wide)[k % 4];
    if (left === 1) slots = small ? [[0, 12, 0]] : ratios[at] > 1 ? [[k % 2 ? 4 : 0, 8, 0]] : [[k % 2 ? 6 : 1, 5, 0]];
    else if (slots.length > left || (!small && left === 4 && slots.length === 3)) slots = small ? narrow[1] : wide[k % 2 ? 2 : 0];
    // 첫 줄의 오른쪽 사진은 이름 옆까지 올라와 앉습니다.
    if (!small && !k && slots.length > 1) slots = slots.map(([c, w, d], q) => [c, w, q === slots.length - 1 ? -rise / unit : d]);
    row(slots, Array.from({ length: slots.length }, (_, q) => at + q));
    at += slots.length;
  }
  const goal = small ? 116 : 190;
  let list: number[] = [];
  for (; at < n; at++) {
    list.push(at);
    if ((width - gap * (list.length - 1)) / list.reduce((s, i) => s + ratios[i], 0) <= goal) { line(list, goal); list = []; }
  }
  if (list.length) line(list, goal);
  return { rects, height: Math.max(0, ...rects.map((r) => r.y + r.h)) };
}

/**
 * 모든 사진을 한 화면에. 묶음의 이름도 사진처럼 한 칸을 차지하며 줄지어 흐르고, 다 들어가는 가장 큰 칸을 찾습니다.
 * labels 는 이름이 차지하는 너비입니다. 마지막 줄을 뺀 모든 줄은 양 끝을 맞춥니다.
 */
export function contact(groups: readonly (readonly number[])[], ratios: readonly number[], labels: readonly number[], room: { w: number; h: number }): { cells: Map<number, Rect>; heads: { x: number; y: number }[]; size: number; height: number } {
  const small = room.w < 640;
  const lay = (size: number) => {
    const gap = Math.max(3, Math.min(8, size * 0.06));
    type Item = { head?: number; photo?: number; w: number };
    const items: Item[] = groups.flatMap((list, g) => [{ head: g, w: labels[g] }, ...list.map((i) => ({ photo: i, w: size * Math.min(1.5, Math.max(0.7, ratios[i])) }))]);
    const rows: Item[][] = [[]];
    let x = 0;
    items.forEach((it, k) => {
      // 이름만 줄 끝에 남지 않게, 첫 사진과 함께 다음 줄로 보냅니다.
      const need = it.w + (it.head !== undefined && items[k + 1] ? gap + items[k + 1].w : 0);
      if (x + need > room.w && rows.at(-1)!.length) { rows.push([]); x = 0; }
      rows.at(-1)!.push(it);
      x += it.w + gap;
    });
    const cells = new Map<number, Rect>();
    const heads: { x: number; y: number }[] = [];
    rows.forEach((row, r) => {
      const y = r * (size + gap);
      const free = row.filter((it) => it.photo !== undefined).reduce((s, it) => s + it.w, 0);
      const rest = room.w - row.reduce((s, it) => s + it.w, 0) - gap * (row.length - 1);
      const k = r < rows.length - 1 && free ? 1 + Math.min(rest / free, 0.6) : 1;
      let x = 0;
      for (const it of row) {
        if (it.head !== undefined) { heads[it.head] = { x, y }; x += it.w + gap; continue; }
        cells.set(it.photo!, { x, y, w: it.w * k, h: size });
        x += it.w * k + gap;
      }
    });
    return { cells, heads, size, height: rows.length * (size + gap) - gap };
  };
  let [lo, hi] = [small ? 46 : 44, 190];
  if (lay(lo).height > room.h) return lay(lo);
  for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (lay(mid).height <= room.h) lo = mid; else hi = mid; }
  return lay(lo);
}

export type Group = { key: string; name: string; sub: string; photos: number[] };
/** 시기, 나라, 지역으로 사진을 나눕니다. 최근 것부터 놓고, 날짜나 장소를 적지 않은 사진은 맨 뒤에 모읍니다. */
export function grouped(photos: readonly { date?: string; place?: string; cover?: boolean }[], places: readonly { id: string; name: string; country: string }[], by: 'time' | 'country' | 'place'): Group[] {
  const spots = new Map(places.map((p) => [p.id, p]));
  const out = new Map<string, Group>();
  for (let i = photos.length - 1; i >= 0; i--) {
    const { date, place } = photos[i];
    const spot = spots.get(place ?? '');
    const key = by === 'time' ? date?.slice(0, 4) : by === 'country' ? spot?.country : spot?.id;
    const name = by === 'place' ? spot?.name : key;
    const g = out.get(key ?? '') ?? { key: key ?? '', name: name ?? (by === 'time' ? '날짜 없이' : '장소 없이'), sub: '', photos: [] };
    g.photos.push(i);
    out.set(key ?? '', g);
  }
  const rank = (g: Group) => (g.key ? (g.photos.some((i) => photos[i].date) ? 0 : 1) : 2);
  // 대표 사진을 맨 앞에 두어, 펼쳤을 때 가장 크게 보이게 합니다.
  for (const g of out.values()) g.photos.sort((a, b) => Number(!!photos[b].cover) - Number(!!photos[a].cover));
  const list = [...out.values()].sort((a, b) => rank(a) - rank(b) || (by === 'time' ? b.key.localeCompare(a.key) : Math.max(...b.photos) - Math.max(...a.photos)));
  for (const g of list) {
    const years = [...new Set(g.photos.flatMap((i) => photos[i].date?.slice(0, 4) ?? []))].sort();
    const names = [...new Set(g.photos.flatMap((i) => spots.get(photos[i].place ?? '')?.name ?? []))];
    g.sub = by === 'time' ? names.slice(0, 4).join(', ') : years.length > 1 ? `${years[0]}년부터 ${years.at(-1)}년까지` : years.length ? `${years[0]}년` : '';
    if (by === 'place' && g.key) g.sub = [spots.get(g.key)!.country, g.sub].filter(Boolean).join(', ');
  }
  return list;
}

/** 지구본 위의 자리. spin 은 화면 가운데에 온 경도와 위도(라디안)이고, z 가 0 보다 크면 보이는 쪽입니다. */
export function onBall([lat, lon]: readonly [number, number], spin: readonly [number, number]): [number, number, number] {
  const [f, a] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180 - spin[0]];
  const [x, y, z] = [Math.cos(f) * Math.sin(a), Math.sin(f), Math.cos(f) * Math.cos(a)];
  const [c, s] = [Math.cos(spin[1]), Math.sin(spin[1])];
  return [x, y * c - z * s, y * s + z * c];
}
/** 메르카토르 지도의 자리(0~1)를 경도와 위도(라디안)로 */
export const facing = (x: number, y: number): [number, number] => [(x - 0.5) * TAU, Math.atan(Math.sinh((0.5 - y) * TAU))];

export type CalendarPage = { key: string; year: number; month?: number; photos: number[]; cover: number };

/** 달마다 한 장. 달을 모르고 해만 아는 사진은 그해의 첫 장에 모읍니다. */
export function calendarPages(photos: readonly { date?: string; cover?: boolean }[]): CalendarPage[] {
  const pages = new Map<string, CalendarPage>();
  photos.forEach((p, i) => {
    if (!p.date) return;
    const [year, month] = p.date.split('-').map(Number);
    const key = p.date.slice(0, 7);
    const page = pages.get(key) ?? { key, year, month: month || undefined, photos: [], cover: i };
    page.photos.push(i);
    if (p.cover) page.cover = i;
    pages.set(key, page);
  });
  return [...pages.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
}

/** 그달 1일의 요일과 날 수 */
export const monthShape = (year: number, month: number) => ({ first: new Date(Date.UTC(year, month - 1, 1)).getUTCDay(), days: new Date(Date.UTC(year, month, 0)).getUTCDate() });

/** 위도와 경도를 지도 좌표(0~size)로. scripts/album-map.mjs 의 셈과 같아야 합니다. */
export function project([lat, lon]: readonly [number, number], size: number): [number, number] {
  const y = (lat * Math.PI) / 180;
  return [((lon + 180) / 360) * size, (0.5 - Math.log(Math.tan(Math.PI / 4 + y / 2)) / (2 * Math.PI)) * size];
}

export type Camera = { x: number; y: number; /** 지도 한 칸이 화면에서 몇 px 인지 */ k: number };

/**
 * 멀리 있는 두 곳 사이를 날아가는 카메라(van Wijk, Nuij 2003). 멀면 살짝 물러났다가 다가가서 어디에서 어디로 가는지 보입니다.
 * 돌려주는 함수에 0~1 을 넣으면 그때의 카메라가 나옵니다.
 */
export function flight(a: Camera, b: Camera, span: number): { at: (t: number) => Camera; length: number } {
  const [w0, w1] = [span / a.k, span / b.k];
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const d2 = dx * dx + dy * dy;
  const rho = 1.2;
  if (d2 < 1e-6 * w0 * w0) {
    const S = Math.log(w1 / w0) / rho;
    return { length: Math.abs(S), at: (t) => ({ x: a.x + t * dx, y: a.y + t * dy, k: span / (w0 * Math.exp(rho * t * S)) }) };
  }
  const d1 = Math.sqrt(d2);
  const b0 = (w1 * w1 - w0 * w0 + rho ** 4 * d2) / (2 * w0 * rho ** 2 * d1);
  const b1 = (w1 * w1 - w0 * w0 - rho ** 4 * d2) / (2 * w1 * rho ** 2 * d1);
  const [r0, r1] = [Math.log(Math.sqrt(b0 * b0 + 1) - b0), Math.log(Math.sqrt(b1 * b1 + 1) - b1)];
  const S = (r1 - r0) / rho;
  return {
    length: Math.abs(S),
    at: (t) => {
      const s = t * S;
      const u = (w0 / (rho ** 2 * d1)) * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0));
      return { x: a.x + u * dx, y: a.y + u * dy, k: span / ((w0 * Math.cosh(r0)) / Math.cosh(rho * s + r0)) };
    },
  };
}
