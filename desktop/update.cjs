// 새 버전을 확인하고, 받아서 검증한 뒤, 지금 앱과 바꿔 끼웁니다.
// Mac의 기본 자동 업데이트는 Apple 개발자 서명이 있어야 해서 쓰지 않습니다. 대신 GitHub가 알려 주는 파일 값(SHA-256)과 앱의 서명, 이름, 버전을 모두 확인합니다.
const { execFile, spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const LIST = 'https://api.github.com/repos/vlmbuyd/vlmbuyd.github.io/releases?per_page=20';
const RELEASES = 'https://github.com/vlmbuyd/vlmbuyd.github.io/releases';
const TAG = /^desktop-v(\d+)\.(\d+)\.(\d+)$/;
const APP_ID = 'io.github.vlmbuyd.studio';
/** 앱 바로 옆에 둡니다. 같은 디스크라서 이름만 바꿔 한 번에 갈아 끼울 수 있습니다. */
const WORK = '.blog-update';
const STALLED = 20_000;

const parts = version => version.split('.').map(Number);
function newer(a, b) {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

/** 릴리즈 목록에서 지금 판보다 새 앱을 찾습니다. 받을 파일은 이 저장소의 것이고 값이 적혀 있을 때만 씁니다. */
function latest(releases, current) {
  let found = null;
  for (const release of Array.isArray(releases) ? releases : []) {
    if (release.draft || release.prerelease || !TAG.test(release.tag_name ?? '')) continue;
    const version = release.tag_name.slice('desktop-v'.length);
    if (!newer(version, found?.version ?? current)) continue;
    const url = `${RELEASES}/download/${release.tag_name}/blog-editor-${version}-arm64.zip`;
    const asset = release.assets?.find(a => a.browser_download_url === url);
    const sha = /^sha256:([0-9a-f]{64})$/.exec(asset?.digest ?? '')?.[1];
    found = { version, url: `${RELEASES}/tag/${release.tag_name}`, file: sha && asset.size > 0 ? { url, sha, size: asset.size } : null };
  }
  return found;
}

/** 앞의 방법이 끊기면 다음 방법으로 다시 해 봅니다. Electron의 net.fetch 는 GitHub 파일 서버와의 연결을 가끔 놓치고, Node의 fetch 는 회사 프록시를 모르므로 둘을 번갈아 씁니다. */
async function attempt(ways, job) {
  let last;
  for (const get of ways) {
    try { return await job(get); } catch (error) { last = error; }
  }
  throw last;
}

/** 토큰이 있으면 붙입니다. 토큰 없이 물으면 같은 인터넷을 쓰는 사람들과 한 시간에 60번을 나눠 씁니다. */
async function check(current, ways, token) {
  try {
    return await attempt(ways, async get => {
      const ask = auth => get(LIST, { headers: { Accept: 'application/vnd.github+json', ...auth }, cache: 'no-store', signal: AbortSignal.timeout(STALLED) });
      let res = await ask(token && { Authorization: `Bearer ${token}` });
      if (token && !res.ok) res = await ask();
      if (!res.ok) throw new Error(`list ${res.status}`);
      return latest(await res.json(), current);
    });
  } catch (cause) {
    throw new Error('GitHub에서 새 버전을 확인하지 못했어요. 잠시 뒤에 다시 눌러 주세요.', { cause });
  }
}

/** 실행 파일 자리에서 앱(.app) 자리를 찾습니다. */
function bundleOf(exec, platform = process.platform) {
  const bundle = platform === 'darwin' && /^(.+\.app)\/Contents\/MacOS\/[^/]+$/.exec(exec)?.[1];
  if (!bundle) throw new Error('설치한 Mac 앱에서만 업데이트할 수 있어요.');
  // 내려받은 자리에서 바로 열면 Mac이 앱을 읽기만 되는 임시 자리로 옮겨 엽니다.
  if (bundle.includes('/AppTranslocation/') || bundle.startsWith('/Volumes/')) throw new Error('Blog를 응용 프로그램 폴더로 옮긴 뒤 다시 눌러 주세요.');
  return bundle;
}

async function download(file, to, get, progress) {
  const ctl = new AbortController();
  let timer;
  const alive = () => {
    clearTimeout(timer);
    timer = setTimeout(() => ctl.abort(), STALLED);
  };
  const out = await fs.promises.open(to, 'w');
  try {
    alive();
    const res = await get(file.url, { signal: ctl.signal, cache: 'no-store' });
    if (!res.ok || !res.body) throw new Error(`download ${res.status}`);
    const hash = createHash('sha256');
    let size = 0;
    let shown = -1;
    for await (const chunk of res.body) {
      alive();
      size += chunk.length;
      if (size > file.size) break;
      hash.update(chunk);
      await out.writeFile(chunk);
      const percent = Math.floor((size / file.size) * 100);
      if (percent !== shown) progress((shown = percent));
    }
    if (size !== file.size || hash.digest('hex') !== file.sha) throw new Error('mismatch');
  } catch (error) {
    throw new Error(error.message === 'mismatch' ? '받은 파일이 릴리즈와 달라서 설치하지 않았어요. 다시 눌러 주세요.' : '새 버전을 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', { cause: error });
  } finally {
    clearTimeout(timer);
    await out.close();
  }
}

/** 압축을 풀고, 서명이 온전한 그 버전의 우리 앱인지 봅니다. */
async function unpack(zip, dir, version) {
  await run('/usr/bin/ditto', ['-x', '-k', zip, dir]);
  const app = path.join(dir, 'Blog.app');
  const plist = async key => (await run('/usr/bin/plutil', ['-extract', key, 'raw', '-o', '-', path.join(app, 'Contents/Info.plist')])).stdout.trim();
  await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);
  if ((await plist('CFBundleIdentifier')) !== APP_ID || (await plist('CFBundleShortVersionString')) !== version) throw new Error('mismatch');
  return app;
}

// Electron의 fs 는 .asar 를 폴더로 여겨 앱을 지우지 못하므로 rm 에 맡깁니다.
const clear = bundle => run('/bin/rm', ['-rf', path.join(path.dirname(bundle), WORK)]);

/** 새 앱을 지금 앱 옆에 준비해 둡니다. 여기까지는 지금 앱을 건드리지 않습니다. */
async function prepare(release, bundle, ways, progress) {
  if (!release.file) throw new Error('이 버전은 앱에서 바로 받을 수 없어요. 릴리즈 페이지에서 받아 주세요.');
  const work = path.join(path.dirname(bundle), WORK);
  try {
    await clear(bundle);
    await fs.promises.mkdir(work);
  } catch {
    throw new Error('앱이 있는 폴더에 쓸 수 없어요. 릴리즈 페이지에서 받아 설치해 주세요.');
  }
  try {
    const zip = path.join(work, 'next.zip');
    await attempt(ways, get => download(release.file, zip, get, progress));
    let next;
    try { next = await exports.unpack(zip, work, release.version); }
    catch (cause) { throw new Error('받은 앱이 온전하지 않아서 설치하지 않았어요. 다시 눌러 주세요.', { cause }); }
    return { bundle, next, previous: path.join(work, 'previous.app') };
  } catch (error) {
    await clear(bundle).catch(() => {});
    throw error;
  }
}

/** 지금 앱을 옆으로 치우고 새 앱을 그 자리에 놓습니다. 못 놓으면 되돌립니다. */
function swap({ bundle, next, previous }) {
  fs.renameSync(bundle, previous);
  try { fs.renameSync(next, bundle); }
  catch (error) {
    fs.renameSync(previous, bundle);
    throw error;
  }
}

/** 지금 앱이 완전히 꺼진 뒤 새 앱을 엽니다. */
function reopen(bundle, pid = process.pid) {
  spawn('/bin/sh', ['-c', 'n=0; while /bin/kill -0 "$1" 2>/dev/null && [ $n -lt 150 ]; do /bin/sleep 0.2; n=$((n+1)); done; /usr/bin/open "$2"', 'sh', String(pid), bundle], { detached: true, stdio: 'ignore' }).unref();
}

Object.assign(exports, { check, latest, newer, bundleOf, prepare, unpack, swap, reopen, clear });
