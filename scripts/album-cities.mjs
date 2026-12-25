#!/usr/bin/env node
// 사진첩 편집 화면이 사진의 위치로 도시 이름을 찾을 때 쓰는 표(public/album/cities.json)를 만듭니다. 한 번 만들어 두면 다시 돌릴 일은 거의 없습니다.
//   node scripts/album-cities.mjs
// 사진을 찍은 위치를 다른 서비스에 보내지 않으려고, 도시 이름과 위치를 미리 적어 둡니다.
// - 한국: 시, 군, 구의 한가운데 (통계청 행정구역, 자유롭게 쓸 수 있습니다)
// - 다른 나라: Natural Earth 의 도시 (퍼블릭 도메인)
import { writeFileSync } from 'node:fs';
import { ALIAS } from './album-countries.mjs';

const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return (await res.json()).features;
};
const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const [towns, lands, korea] = await Promise.all([
  get(`${NE}ne_10m_populated_places.geojson`),
  get(`${NE}ne_10m_admin_0_countries.geojson`),
  get('https://raw.githubusercontent.com/southkorea/southkorea-maps/master/kostat/2018/json/skorea-municipalities-2018-geo.json'),
]);

const slug = (s) => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const round = (n) => Math.round(n * 100) / 100;
const familiar = Object.fromEntries(Object.entries(ALIAS).map(([a, b]) => [b, a]));
familiar['대한민국'] = '대한민국';
const countryOf = Object.fromEntries(lands.map(({ properties: p }) => [p.ADM0_A3, familiar[p.NAME_KO] ?? p.NAME_KO]));

/** 가장 큰 조각의 무게중심 */
const middle = ({ type, coordinates }) =>
  (type === 'Polygon' ? [coordinates] : coordinates)
    .map(([ring]) => {
      let [a, x, y] = [0, 0, 0];
      ring.forEach(([x0, y0], i) => {
        const [x1, y1] = ring[(i + 1) % ring.length];
        const c = x0 * y1 - x1 * y0;
        a += c;
        x += (x0 + x1) * c;
        y += (y0 + y1) * c;
      });
      return { a: Math.abs(a), at: [round(y / (3 * a)), round(x / (3 * a))] };
    })
    .sort((p, q) => q.a - p.a)[0].at;

// 특별시와 광역시의 구는 도시 이름으로 묶습니다. 점은 구마다 두어야 옆 도시와 헷갈리지 않습니다.
const METRO = { 11: ['서울', 'seoul'], 21: ['부산', 'busan'], 22: ['대구', 'daegu'], 23: ['인천', 'incheon'], 24: ['광주', 'gwangju'], 25: ['대전', 'daejeon'], 26: ['울산', 'ulsan'] };
const list = [];
for (const { properties: p, geometry } of korea) {
  const metro = p.name.endsWith('구') && !/시.+구$/.test(p.name) && METRO[p.code.slice(0, 2)];
  const name = metro ? metro[0] : p.name.replace(/시.+구$/, '').replace(/(시|군)$/, '');
  // 이름이 같은 곳(고성, 광주)은 도로 나눕니다.
  const twin = { 광주시: 'gwangju-gyeonggi', 고성군: p.code.startsWith('32') ? 'goseong-gangwon' : 'goseong-gyeongnam' }[p.name];
  const eng = slug(p.name_eng).replaceAll('-', '');
  const id = metro ? metro[1] : (twin ?? { 창원: 'changwon', 포항: 'pohang', 철원: 'cheorwon' }[name] ?? (/시.+구$/.test(p.name) ? eng.replace(/si.+gu$/, '') : eng.replace(/(si|gun)$/, '')));
  list.push([name, '대한민국', ...middle(geometry), id]);
}
for (const { properties: p } of towns) {
  if (p.ADM0_A3 === 'KOR' || !countryOf[p.ADM0_A3]) continue;
  let name = p.NAME_KO;
  if (['JPN', 'TWN', 'CHN', 'VNM'].includes(p.ADM0_A3)) name = name.replace(/\s?시$/, '').replace(/^도쿄도$/, '도쿄');
  list.push([name, countryOf[p.ADM0_A3], round(p.LATITUDE), round(p.LONGITUDE), slug(p.NAMEASCII)]);
}

const countries = [...new Set(list.map((c) => c[1]))];
const text = JSON.stringify({ countries, cities: list.map(([name, country, lat, lon, id]) => [name, countries.indexOf(country), lat, lon, id]) });
writeFileSync(new URL('../public/album/cities.json', import.meta.url), text);
console.log(`도시 ${list.length}곳, 나라 ${countries.length}곳, ${Math.round(text.length / 1024)}K자`);
