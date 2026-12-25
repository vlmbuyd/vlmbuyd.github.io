#!/usr/bin/env node
// 사진첩(/album) 지도의 해안선과 경계선을 만듭니다. 결과는 public/album/map.json 하나입니다.
//   node scripts/album-map.mjs
// 새로운 나라에 다녀왔을 때만 다시 돌리면 됩니다. 도시를 더하는 것만으로는 돌리지 않아도 됩니다.
// 원본은 누구나 자유롭게 쓸 수 있는 Natural Earth(퍼블릭 도메인)입니다.
// - 가 본 나라: 가장 자세한 해안선과 도 경계
// - 그 둘레(동아시아): 중간 자세함
// - 나머지 세계: 윤곽만
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';

const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const root = new URL('..', import.meta.url);
const { places } = parse(readFileSync(new URL('content/album.yaml', root), 'utf8'));
/** 흔히 부르는 이름과 Natural Earth 의 이름이 다른 나라 */
const ALIAS = { 대만: '중화민국', 한국: '대한민국' };
const visited = [...new Set(places.map((p) => p.country))];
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
