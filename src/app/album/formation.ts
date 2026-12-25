/**
 * 사진을 놓는 자리를 셈하는 곳. 화면이나 WebGL 을 모르는 순수한 셈만 둡니다. (tests/album.test.mjs)
 */
export type Rect = { x: number; y: number; w: number; h: number };

/** 궤도에 한 번에 서는 사진의 수. 더 많으면 돌릴 때 차례로 나타납니다. */
export const ORBIT = 12;
/**
 * 장소 이름 둘레를 도는 궤도에서 k 번째 사진이 서는 각도(0 이 맨 앞)와 앞에서 몇 번째인지.
 * 사진이 일곱 장 이상이면 끝없이 돌고, 적으면 양 끝이 있습니다.
 */
export function orbit(k: number, pos: number, n: number): { away: number; angle: number } {
  const loop = n >= 7;
  const away = loop ? ((((k - pos + n / 2) % n) + n) % n) - n / 2 : k - pos;
  return { away, angle: (away * Math.PI * 2) / (loop ? Math.min(n, ORBIT) : 7) };
}

/** 폭이 같은 기둥에 낮은 쪽부터 쌓습니다. */
export function columns(ratios: readonly number[], width: number, count: number, gap: number): { rects: Rect[]; height: number } {
  const w = (width - gap * (count - 1)) / count;
  const tops = Array.from({ length: count }, () => 0);
  const rects = ratios.map((r) => {
    const c = tops.indexOf(Math.min(...tops));
    const rect = { x: c * (w + gap), y: tops[c], w, h: w / r };
    tops[c] += rect.h + gap;
    return rect;
  });
  return { rects, height: Math.max(0, ...tops) - gap };
}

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
