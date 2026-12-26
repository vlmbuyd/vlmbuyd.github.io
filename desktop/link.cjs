/**
 * 붙여 넣은 주소의 제목, 설명, 미리보기 그림을 읽습니다.
 * 글쓴이가 메뉴에서 고른 순간에만 받고, 쿠키나 토큰은 보내지 않습니다. 집이나 회사 안쪽 주소로는 가지 않습니다.
 */
const dns = require('node:dns');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const zlib = require('node:zlib');

const inside = new net.BlockList();
for (const [ip, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]]) inside.addSubnet(ip, bits, 'ipv4');
for (const [ip, bits] of [['::', 127], ['64:ff9b::', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]) inside.addSubnet(ip, bits, 'ipv6');
/** 밖에서 닿는 주소인지. ::ffff:127.0.0.1 처럼 감싼 주소도 안쪽 주소로 봅니다. */
function open(ip) {
  const mapped = /^::ffff:([\d.]+)$/i.exec(ip)?.[1];
  if (mapped) return open(mapped);
  if (/^::ffff:/i.test(ip)) return false;
  const kind = net.isIP(ip);
  return !!kind && !inside.check(ip, kind === 4 ? 'ipv4' : 'ipv6');
}
/** 이름을 찾은 주소로 바로 이어 붙이므로, 확인한 뒤에 주소가 바뀌는 틈이 없습니다. */
function lookup(host, options, done) {
  dns.lookup(host, { ...options, all: true }, (error, list) => {
    if (error) return done(error);
    const ok = list.filter((x) => open(x.address));
    if (!ok.length) return done(new Error('안쪽 주소예요.'));
    if (options.all) return done(null, ok);
    done(null, ok[0].address, ok[0].family);
  });
}

function once(url, { limit, accept, signal, send }) {
  return new Promise((resolve, reject) => {
    const name = url.hostname.replace(/^\[|]$/g, '');
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || (net.isIP(name) && !open(name))) return reject(new Error('열 수 없는 주소예요.'));
    const req = send(url, { lookup, signal, headers: { accept, 'accept-language': 'ko,en;q=0.8', 'accept-encoding': 'gzip, br', 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15' } }, (res) => {
      const { statusCode, headers } = res;
      if (statusCode >= 300 && statusCode < 400 && headers.location) {
        res.destroy();
        return resolve({ next: new URL(headers.location, url) });
      }
      if (statusCode !== 200) {
        res.destroy();
        return reject(new Error('페이지를 열지 못했어요.'));
      }
      const unzip = { gzip: zlib.createGunzip, br: zlib.createBrotliDecompress }[headers['content-encoding']];
      const body = unzip ? res.pipe(unzip()) : res;
      const chunks = [];
      let size = 0;
      const finish = () => resolve({ type: String(headers['content-type'] ?? ''), bytes: Buffer.concat(chunks), cut: size > limit, url });
      res.on('error', reject);
      body.on('error', reject);
      body.on('end', finish);
      body.on('data', (chunk) => {
        size += chunk.length;
        if (size <= limit) return chunks.push(chunk);
        finish();
        res.destroy();
      });
    });
    req.on('error', reject);
    req.end();
  });
}
const sendOut = (url, options, done) => (url.protocol === 'http:' ? http : https).request(url, options, done);
async function get(url, options) {
  let at = new URL(url);
  for (let i = 0; i < 6; i++) {
    const got = await once(at, options);
    if (!got.next) return got;
    at = got.next;
  }
  throw new Error('주소가 계속 다른 곳으로 넘어가요.');
}

/** 머리말에 적힌 제목과 그림 주소만 고릅니다. 글자 풀이(&amp;)는 편집기가 합니다. */
function readHead(html) {
  const metas = {};
  for (const [tag] of html.matchAll(/<meta\b(?:"[^"]*"|'[^']*'|[^>"'])*>/gi)) {
    const attr = (name) => new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(1).find((x) => x !== undefined);
    const key = (attr('property') ?? attr('name'))?.toLowerCase();
    if (key) metas[key] ??= attr('content') ?? '';
  }
  return {
    title: metas['og:title'] || metas['twitter:title'] || /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || '',
    description: metas['og:description'] || metas.description || metas['twitter:description'] || '',
    site: metas['og:site_name'] || '',
    image: metas['og:image:secure_url'] || metas['og:image'] || metas['twitter:image'] || '',
  };
}
function decode({ type, bytes }) {
  const head = bytes.subarray(0, 2048).toString('latin1');
  const charset = /charset=["']?([\w-]+)/i.exec(type)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1] ?? 'utf-8';
  try { return new TextDecoder(charset).decode(bytes); } catch { return bytes.toString('utf8'); }
}

async function info(url, withImage, { send = sendOut, wait = 9000 } = {}) {
  const signal = AbortSignal.timeout(wait);
  try {
    const page = await get(url, { limit: 1_500_000, accept: 'text/html,application/xhtml+xml', signal, send });
    if (!/html/i.test(page.type)) return { error: '웹 페이지가 아니라서 제목을 읽지 못했어요. 주소는 그대로 남겨 뒀어요.' };
    const { image, ...head } = readHead(decode(page));
    if (!withImage || !image) return head;
    try {
      const got = await get(new URL(image.replace(/&amp;/g, '&'), page.url), { limit: 8_000_000, accept: 'image/webp,image/png,image/jpeg,image/gif', signal: AbortSignal.timeout(wait), send });
      const type = /^image\/(?:webp|png|jpeg|gif)/i.exec(got.type)?.[0].toLowerCase();
      if (type && !got.cut) return { ...head, image: { type, bytes: new Uint8Array(got.bytes) } };
    } catch {}
    return head;
  } catch (error) {
    return { error: error?.name === 'TimeoutError' || error?.name === 'AbortError' ? '페이지가 늦게 열려서 제목을 읽지 못했어요. 주소는 그대로 남겨 뒀어요.' : '이 페이지의 제목을 읽지 못했어요. 주소는 그대로 남겨 뒀어요.' };
  }
}

module.exports = { info, open, readHead };
