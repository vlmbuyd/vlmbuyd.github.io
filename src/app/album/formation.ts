/**
 * 사진을 놓는 자리를 셈하는 곳. 화면이나 WebGL 을 모르는 순수한 셈만 둡니다. (tests/album.test.mjs)
 */
export type Rect = { x: number; y: number; w: number; h: number };

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** v 를 n 으로 나눈 나머지를 -n/2 ~ n/2 로 */
export const wrap = (v: number, n: number) => ((((v + n / 2) % n) + n) % n) - n / 2;

export type Drift = { x: number; y: number; w: number; h: number; /** 0 이 가장 먼 뒤, 2 가 맨 앞 */ layer: number };
/** 층마다 흐르는 빠르기. 앞에 있는 사진이 먼저 지나가고, 먼 사진은 느리게 따라옵니다. */
export const PACE = [0.72, 0.9, 1.12] as const;
/**
 * 흐르는 갤러리. 오래된 것부터 오른쪽으로, 먼 층은 작게 위아래 끝에, 가까운 층은 크게 가운데에 놓습니다.
 * 같은 층끼리는 빠르기가 같으므로 언제나 떨어져 있고, 겹침은 가까운 사진이 먼 사진 앞을 지나갈 때만 생깁니다.
 */
export function scatter(items: readonly { ratio: number; layer: number; gap?: boolean; luck: readonly number[] }[], room: { w: number; h: number }): { spots: Drift[]; length: number } {
  const small = room.w < 640;
  const share = small ? [0.22, 0.34, 0.6] : [0.24, 0.4, 0.66];
  const most = (small ? [0.34, 0.5, 0.78] : [0.17, 0.27, 0.42]).map((v) => v * room.w);
  const air = small ? [40, 28, 34] : [120, 90, 110];
  const spots: Drift[] = [];
  /** 층마다 마지막 사진의 오른쪽 끝 */
  const edge = [-1e9, -1e9, -1e9];
  const turns = [0, 0, 0];
  let x = 0;
  items.forEach(({ ratio, layer, luck, gap }, i) => {
    // 넓이를 비슷하게 맞춰, 세로 사진만 커 보이지 않게 합니다.
    const area = (share[layer] * (0.94 + luck[0] * 0.12) * room.h) ** 2;
    let h = Math.min(Math.sqrt(area / ratio) * 1.06, room.h * 0.86);
    let w = h * ratio;
    if (w > most[layer]) [w, h] = [most[layer], most[layer] / ratio];
    const span = Math.max(0, (room.h - h) / 2);
    // 먼 사진은 위아래 끝을, 가운데 층은 그 반대쪽을 번갈아 쓰고, 앞에 선 사진은 가운데에서 조금만 비킵니다.
    const side = (turns[layer]++ % 2 ? 1 : -1) * (layer === 1 ? -1 : 1);
    const y = side * span * [mix(0.82, 1, luck[1]), mix(0.5, 0.86, luck[1]), mix(0.1, 0.5, luck[1])][layer];
    if (gap && i) x += room.w * 0.14;
    let at = Math.max(i ? x + room.w * (small ? 0.16 : 0.06) : 0, edge[layer] + air[layer] + w / 2);
    // 앞뒤 층도 시작할 때는 넉넉히 비켜 세웁니다. 조금 걸치는 것은 깊이로 읽히므로 둡니다.
    for (let k = 0; k < 60; k++, at += room.w * 0.012) {
      const cover = Math.max(0, ...spots.slice(-8).map((o) => {
        const ox = Math.min(at + w / 2, o.x + o.w / 2) - Math.max(at - w / 2, o.x - o.w / 2);
        const oy = Math.min(y + h / 2, o.y + o.h / 2) - Math.max(y - h / 2, o.y - o.h / 2);
        return ox > 0 && oy > 0 ? (ox * oy) / Math.min(w * h, o.w * o.h) : 0;
      }));
      if (cover < 0.1) break;
    }
    spots.push({ x: at, y, w, h, layer });
    edge[layer] = at + w / 2;
    x = at;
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
 * 모두 보기의 벽. 묶음마다 한 단락을 이루고, 이름은 사진과 섞이지 않게 왼쪽 칸(index)이나 사진 위(head)에 따로 둡니다.
 * 줄마다 높이를 맞춰 양 끝을 채우고, goal 이 작을수록 한 줄에 많이 모입니다. bands 는 단락의 자리와 높이입니다.
 */
export function contact(groups: readonly (readonly number[])[], ratios: readonly number[], { w, goal, index = 0, head = 0, gap = 6, between = 64 }: { w: number; goal: number; index?: number; head?: number; gap?: number; between?: number }): { cells: Map<number, Rect>; bands: { y: number; h: number }[]; height: number } {
  const cells = new Map<number, Rect>();
  const bands: { y: number; h: number }[] = [];
  const room = w - index;
  let y = 0;
  groups.forEach((list, g) => {
    if (g) y += between;
    const start = y;
    y += head;
    let row: number[] = [];
    // 아주 길쭉한 사진은 조금 잘라 줄의 높이가 튀지 않게 합니다.
    const shape = (i: number) => Math.min(2.1, Math.max(0.66, ratios[i]));
    const lay = (last: boolean) => {
      const sum = row.reduce((s, i) => s + shape(i), 0);
      const full = (room - gap * (row.length - 1)) / sum;
      const h = last ? Math.min(goal * 1.12, full) : full;
      let x = index;
      for (const i of row) { cells.set(i, { x, y, w: h * shape(i), h }); x += h * shape(i) + gap; }
      y += h + gap;
      row = [];
    };
    for (const i of list) {
      row.push(i);
      if ((room - gap * (row.length - 1)) / row.reduce((s, q) => s + shape(q), 0) <= goal) lay(false);
    }
    if (row.length) lay(true);
    y = Math.max(y - gap, start + head);
    bands.push({ y: start, h: y - start });
  });
  return { cells, bands, height: y };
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
/**
 * 평평한 지도가 지구본으로 말리는 동안의 자리. g 가 0 이면 지도, 1 이면 지구본이고, 그 사이에는 종이처럼 양옆이 뒤로 감깁니다.
 * away 는 화면 가운데에서 떨어진 경도, lat 은 그곳의 위도, mid 는 가운데의 위도, flat 은 지도에서의 세로 거리(px), r 은 반지름입니다. gl.ts 의 셈과 같아야 합니다.
 */
export function rolled(away: number, lat: number, mid: number, flat: number, r: number, g: number): [x: number, y: number, z: number] {
  const e = Math.max(g, 1e-3);
  const wide = r * mix(Math.cos(mid), Math.cos(lat), g);
  const back = ((Math.cos(away * e) - 1) / e) * wide;
  return [(Math.sin(away * e) / e) * wide, mix(flat, -r * Math.sin(lat - mid), g) + back * Math.sin(mid * g), g * r * (Math.cos(lat - mid) - 1) + back * Math.cos(mid * g)];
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
