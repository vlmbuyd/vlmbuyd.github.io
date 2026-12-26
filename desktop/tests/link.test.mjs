// 붙여 넣은 링크의 제목을 읽는 규칙. 실제 사이트에는 묻지 않습니다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { PassThrough } from 'node:stream';

const { info, open, readHead } = createRequire(import.meta.url)('../link.cjs');

/** 주소마다 정해 둔 답을 돌려주는 가짜 연결 */
const web = (pages, seen = []) => (url, options, done) => {
  seen.push({ url: url.href, headers: options.headers });
  const page = pages[url.href];
  const res = Object.assign(new PassThrough(), { statusCode: page?.status ?? (page ? 200 : 404), headers: page?.headers ?? { 'content-type': 'text/html; charset=utf-8' } });
  return { on() {}, end() { done(res); res.end(page?.body ?? ''); } };
};

test('제목, 설명, 그림을 읽고 옮겨 간 주소를 따라간다', async () => {
  const seen = [];
  const send = web({
    'https://a.com/1': { status: 301, headers: { location: '/2' } },
    'https://a.com/2': { body: `<head><title>옛 제목</title><meta content='새 "제목"' property="og:title"><meta name=description content="설명 &amp; 더"><meta property="og:image" content="/p.png"></head>` },
    'https://a.com/p.png': { headers: { 'content-type': 'image/png' }, body: 'PNG' },
  }, seen);
  const got = await info('https://a.com/1', true, { send });
  assert.deepEqual([got.title, got.description, got.site, got.image.type, Buffer.from(got.image.bytes).toString()], ['새 "제목"', '설명 &amp; 더', '', 'image/png', 'PNG']);
  assert(seen.every(({ headers }) => !Object.keys(headers).some((k) => /cookie|authorization/i.test(k))));
  assert.equal((await info('https://a.com/2', false, { send })).image, undefined);
});

test('안쪽 주소와 웹 페이지가 아닌 것은 읽지 않는다', async () => {
  for (const ip of ['127.0.0.1', '10.0.0.3', '192.168.0.1', '169.254.169.254', '100.64.1.1', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '0.0.0.0', '말']) assert.equal(open(ip), false, ip);
  for (const ip of ['1.1.1.1', '2606:4700::1111']) assert.equal(open(ip), true, ip);
  const seen = [];
  const send = web({
    'https://a.com/go': { status: 302, headers: { location: 'http://127.0.0.1/secret' } },
    'https://a.com/file': { headers: { 'content-type': 'application/pdf' }, body: '%PDF' },
  }, seen);
  for (const url of ['https://a.com/go', 'https://a.com/file', 'http://192.168.0.1/', 'file:///etc/passwd', 'https://a.com/none']) assert.match((await info(url, true, { send })).error, /주소는 그대로/);
  assert.deepEqual(seen.map((x) => x.url), ['https://a.com/go', 'https://a.com/file', 'https://a.com/none']);
});

test('머리말이 없으면 title 을 쓴다', () => {
  assert.deepEqual(readHead('<title>\n제목 </title>'), { title: '\n제목 ', description: '', site: '', image: '' });
});
