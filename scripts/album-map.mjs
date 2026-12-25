#!/usr/bin/env node
// 사진첩(/album) 지도의 해안선과 경계선(public/album/map.json), 지구본에 입힐 세계 지도(public/album/world.png)를 만듭니다.
//   node scripts/album-map.mjs
// 새로운 나라를 더하면 빌드할 때 저절로 다시 그립니다(--missing). 도시를 더하는 것만으로는 그리지 않습니다.
// 원본은 누구나 자유롭게 쓸 수 있는 Natural Earth(퍼블릭 도메인)입니다.
// - 가 본 나라: 가장 자세한 해안선과 도 경계
// - 그 둘레(동아시아): 중간 자세함
// - 나머지 세계: 윤곽만
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import sharp from 'sharp';
import { ALIAS } from './album-countries.mjs';

const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const root = new URL('..', import.meta.url);
const { places } = parse(readFileSync(new URL('content/album.yaml', root), 'utf8'));
const visited = [...new Set(places.map((p) => p.country))];
// 빌드하기 전에는 지도에 없는 나라가 생겼을 때만 새로 그립니다. 편집 화면에서 새 나라를 더해도 지도가 저절로 따라오게 하려는 것입니다.
if (process.argv.includes('--missing')) {
  const drawn = new Set(JSON.parse(readFileSync(new URL('public/album/map.json', root), 'utf8')).been.map((b) => b.name));
  if (visited.every((name) => drawn.has(name))) process.exit();
  process.on('uncaughtException', (e) => { console.warn(`사진첩 지도에 새 나라를 그리지 못했습니다. 나머지는 그대로 만듭니다. ${e.message}`); process.exit(); });
}
const SIZE = 2 ** 18;

const load = async (name) => {
  const res = await fetch(NE + name);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  return (await res.json()).features;
};
const project = ([lon, lat]) => {
  const y = Math.min(85, Math.max(-85, lat)) * (Math.PI / 180);
  return [((lon + 180) / 360) * SIZE, (0.5 - Math.log(Math.tan(Math.PI / 4 + y / 2)) / (2 * Math.PI)) * SIZE];
};

/** 더글러스 포이커: 눈에 띄지 않는 점을 덜어 냅니다. */
function simplify(pts, tol) {
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [dx, dy] = [pts[b][0] - ax, pts[b][1] - ay];
    const len = dx * dx + dy * dy;
    let far = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = [pts[i][0] - ax, pts[i][1] - ay];
      const t = len ? Math.min(1, Math.max(0, (px * dx + py * dy) / len)) : 0;
      const d = (px - t * dx) ** 2 + (py - t * dy) ** 2;
      if (d > far) [far, at] = [d, i];
    }
    if (far > tol * tol) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** 한 나라의 고리들을 [x0, y0, dx, dy, ...] 정수 차이로 적습니다. minArea 보다 작은 섬은 뺍니다. */
function rings(geometry, tol, minArea) {
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return polys.flatMap((poly) =>
    poly.flatMap((ring) => {
      const full = ring.map(project);
      const area = Math.abs(full.reduce((s, p, i) => s + p[0] * full[(i + 1) % full.length][1] - full[(i + 1) % full.length][0] * p[1], 0) / 2);
      if (area < minArea) return [];
      const pts = simplify(full, tol).map((p) => p.map(Math.round));
      if (pts.length < 4) return [];
      const out = [...pts[0]];
      for (let i = 1; i < pts.length; i++) out.push(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      return [out];
    }),
  );
}

const [fine, mid, rough, provinces] = await Promise.all(['ne_10m_admin_0_countries.geojson', 'ne_50m_admin_0_countries.geojson', 'ne_110m_admin_0_countries.geojson', 'ne_10m_admin_1_states_provinces.geojson'].map(load));
const nameOf = (f) => f.properties.NAME_KO;
const find = (country) => {
  const f = fine.find((x) => nameOf(x) === (ALIAS[country] ?? country));
  if (!f) throw new Error(`지도에서 "${country}"을(를) 찾지 못했습니다. ALIAS 에 Natural Earth 의 한국어 이름을 적어 주세요.`);
  return f;
};
const been = visited.map((name) => ({ name, f: find(name) }));
const codes = new Set(been.map((b) => b.f.properties.ADM0_A3));

const near = (f) => {
  const pts = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flat(2);
  return pts.some(([x, y]) => x > 92 && x < 150 && y > 14 && y < 56);
};
const around = mid.filter((f) => near(f) && f.properties.ADM0_A3 !== 'RUS' && !codes.has(f.properties.ADM0_A3));
const aroundCodes = new Set(around.map((f) => f.properties.ADM0_A3));
const rest = rough.filter((f) => !codes.has(f.properties.ADM0_A3) && !aroundCodes.has(f.properties.ADM0_A3) && f.properties.ADM0_A3 !== 'ATA');

const map = {
  size: SIZE,
  been: been.map(({ name, f }) => ({
    name,
    rings: rings(f.geometry, 3.2, 90),
    inner: provinces.filter((p) => p.properties.adm0_a3 === f.properties.ADM0_A3).flatMap((p) => rings(p.geometry, 6, 1200)),
  })),
  land: [...around.flatMap((f) => rings(f.geometry, 14, 900)), ...rest.flatMap((f) => rings(f.geometry, 40, 4000))],
};
mkdirSync(new URL('public/album/', root), { recursive: true });
const text = JSON.stringify(map);
writeFileSync(new URL('public/album/map.json', root), text);
console.log(`지도 ${Math.round(text.length / 1024)}KB, 가 본 나라 ${visited.join(', ')}`);
for (const b of map.been) console.log(b.name, b.rings.length, JSON.stringify(b.rings).length, b.inner.length, JSON.stringify(b.inner).length);

// ── 지구본에 입힐 세계 지도 ──
// 색 대신 해안선까지의 거리를 적습니다. 작은 그림 한 장이어도 가까이 볼 때 해안선이 또렷합니다.
// 빨강은 모든 땅, 초록은 가 본 나라이고 128 이 해안선입니다. 가로는 경도, 세로는 위도입니다.
const [TW, TH, REACH] = [2048, 1024, 14];
const shape = (list) => {
  const d = list.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)).map((poly) => poly.map((r) => `M${r.map(([x, y]) => `${(((x + 180) / 360) * TW).toFixed(2)} ${(((90 - y) / 180) * TH).toFixed(2)}`).join('L')}Z`).join('')).join('');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}" viewBox="0 0 ${TW} ${TH}"><rect width="100%" height="100%" fill="#000"/><path d="${d}" fill="#fff" stroke="#fff" stroke-width=".3" fill-rule="evenodd"/></svg>`);
};
/** 한 줄씩 가장 가까운 점까지의 거리 제곱을 셈합니다(Felzenszwalb, Huttenlocher). */
function sweep(f, n) {
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  let k = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    v[++k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; }
  return d;
}
function distance(px, inside) {
  // 가장자리 점은 채워진 만큼을 거리로 보아 계단이 지지 않게 합니다.
  const g = Float64Array.from(px, (p) => { const a = inside ? p / 255 : 1 - p / 255; return a <= 0 ? 0 : a >= 1 ? 1e10 : Math.max(0, a - 0.5) ** 2; });
  for (let x = 0; x < TW; x++) { const c = new Float64Array(TH); for (let y = 0; y < TH; y++) c[y] = g[y * TW + x]; sweep(c, TH).forEach((v, y) => { g[y * TW + x] = v; }); }
  for (let y = 0; y < TH; y++) g.set(sweep(g.subarray(y * TW, (y + 1) * TW), TW), y * TW);
  return g;
}
const field = async (list) => {
  const px = await sharp(shape(list)).removeAlpha().extractChannel(0).raw().toBuffer();
  const [a, b] = [distance(px, true), distance(px, false)];
  return Uint8Array.from(px, (_, i) => Math.min(255, Math.max(0, 128 + ((Math.sqrt(a[i]) - Math.sqrt(b[i])) / REACH) * 127)));
};
const [land, visitedLand] = await Promise.all([field(mid), field(been.map((b) => b.f))]);
const rgb = Buffer.alloc(TW * TH * 3);
for (let i = 0; i < TW * TH; i++) { rgb[i * 3] = land[i]; rgb[i * 3 + 1] = visitedLand[i]; }
await sharp(rgb, { raw: { width: TW, height: TH, channels: 3 } }).png({ compressionLevel: 9 }).toFile(new URL('public/album/world.png', root).pathname);
