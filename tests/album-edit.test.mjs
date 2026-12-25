import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import sharp from 'sharp';
import { applyAlbum, locate, plainAlt, readAlbum, readMeta, searchPlaces } from '../src/lib/albumEdit.ts';

const text = fs.readFileSync('content/album.yaml', 'utf8');
const table = JSON.parse(fs.readFileSync('public/album/cities.json', 'utf8'));
const { places } = readAlbum(text);
const nothing = { places: [], added: [], edits: {}, removed: [] };
const lines = (a, b) => b.split('\n').filter((l) => !a.split('\n').includes(l));

test('사진 파일에서 찍은 때와 찍은 곳을 읽는다', async () => {
  const photo = () => sharp({ create: { width: 8, height: 8, channels: 3, background: '#888' } });
  const exif = { IFD2: { DateTimeOriginal: '2025:11:02 17:40:09' }, IFD3: { GPSLatitudeRef: 'S', GPSLatitude: '34/1 41/1 1500/100', GPSLongitudeRef: 'E', GPSLongitude: '135/1 30/1 0/1' } };
  for (const type of ['jpeg', 'webp', 'png']) {
    const meta = readMeta(new Uint8Array(await photo().withExif(exif)[type]().toBuffer()));
    assert.equal(meta.taken, '2025-11-02 17:40:09', type);
    assert.ok(Math.abs(meta.at[0] + 34.6875) < 1e-6 && Math.abs(meta.at[1] - 135.5) < 1e-6, type);
  }
  assert.deepEqual(readMeta(new Uint8Array(await photo().jpeg().toBuffer())), {});
  assert.deepEqual(readMeta(new Uint8Array([0x45, 0x78, 0x69, 0x66, 0, 0, 0x49, 0x49, 0x2a, 0, 255, 255, 255, 255, 0, 0, 0, 0, 0, 0])), {}, '깨진 정보에 멈추지 않습니다');
});

test('찍은 곳으로 장소를 고르고, 이미 적어 둔 장소는 그대로 쓴다', () => {
  const at = (lat, lon) => locate([lat, lon], table, places)?.place;
  assert.equal(at(34.6873, 135.5262).id, 'osaka'); // 오사카성
  assert.equal(at(34.9949, 135.785).id, 'kyoto'); // 기요미즈데라
  assert.equal(at(25.0339, 121.5645).id, 'taipei'); // 타이베이 101
  assert.equal(at(43.5, 104.1).id, 'gobi');
  assert.equal(at(37.5133, 127.1002).id, 'seoul'); // 잠실은 하남이 아니라 서울입니다
  assert.equal(at(37.2972, 126.8372).id, 'ansan');
  assert.deepEqual([at(48.8584, 2.2945).name, at(48.8584, 2.2945).country], ['파리', '프랑스']);
  assert.equal(at(35.1587, 129.1604).name, '부산');
  assert.equal(at(-40, -140), undefined); // 바다 한가운데
  assert.equal(searchPlaces('후쿠오카', table, places)[0].country, '일본');
  assert.equal(searchPlaces('교토', table, places)[0].id, 'kyoto');
});

test('바뀐 것만 고쳐 적고 나머지 줄과 주석은 그대로 둔다', () => {
  assert.equal(applyAlbum(text, nothing), text);

  const first = readAlbum(text).photos[1];
  const paris = locate([48.8584, 2.2945], table, places).place;
  const photo = { src: '/photos/album/2024-05-01-0a1b2c3d.webp', alt: plainAlt('파리', '2024-05-01'), place: paris.id, date: '2024-05-01', note: '바람: 좋았다 # 정말' };
  const out = applyAlbum(text, { ...nothing, places: [paris], added: [photo, photo], edits: { [first.src]: { note: undefined, cover: true } } });
  const now = readAlbum(out);
  assert.deepEqual(now.photos.find((p) => p.src === photo.src), photo);
  assert.equal(now.photos.filter((p) => p.src === photo.src).length, 1);
  assert.deepEqual(now.places.at(-1), paris);
  const { note, ...left } = first;
  assert.ok(note);
  assert.deepEqual(now.photos.find((p) => p.src === first.src), { ...left, cover: true });
  assert.ok(lines(text, out).length <= 7, lines(text, out).join('\n'));
  const seat = now.photos.findIndex((p) => p.src === photo.src);
  assert.deepEqual([now.photos[seat - 1].date, now.photos[seat + 1].date], ['2024', '2025'], '날짜 차례에 맞는 자리에 적습니다');

  const cut = applyAlbum(out, { ...nothing, removed: [photo.src] });
  assert.ok(!cut.includes(photo.src));
});

test('사진첩에 적을 수 없는 값은 올리기 전에 막는다', () => {
  const src = '/photos/album/00000000.webp';
  assert.throws(() => applyAlbum(text, { ...nothing, added: [{ src, alt: '' }] }));
  assert.throws(() => applyAlbum(text, { ...nothing, added: [{ src, alt: '사진', date: '2024-13' }] }), /날짜/);
  assert.throws(() => applyAlbum(text, { ...nothing, added: [{ src, alt: '사진', place: 'nowhere' }] }), /장소/);
});
