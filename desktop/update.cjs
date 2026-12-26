// 새 버전을 확인하고, 받아서 검증한 뒤, 지금 앱과 바꿔 끼웁니다.
// Mac의 기본 자동 업데이트는 Apple 개발자 서명이 있어야 해서 쓰지 않습니다. 대신 릴리즈에 함께 올린 update.json 의 파일 값(SHA-256)과 앱의 서명, 이름, 버전을 모두 확인합니다.
const { execFile, spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const RELEASES = 'https://github.com/vlmbuyd/vlmbuyd.github.io/releases';
/** desktop.yml 이 릴리즈마다 올리는 { version, sha256, size }. GitHub API 와 달리 횟수 제한이 없어 토큰 없이도 읽습니다. */
const MANIFEST = `${RELEASES}/latest/download/update.json`;
const APP_ID = 'io.github.vlmbuyd.studio';
/** 앱 바로 옆에 둡니다. 같은 디스크라서 이름만 바꿔 한 번에 갈아 끼울 수 있습니다. */
const WORK = '.blog-update';
/** 앱 파일의 지금 이름과 예전 이름. 0.4.7까지는 Blog.app 이었습니다. */
const NAME = '6log.app';
const OLD = 'Blog.app';
const STALLED = 20_000;

const parts = version => version.split('.').map(Number);
function newer(a, b) {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

/** 지금 판보다 새 앱이면 받을 곳을 알려 줍니다. 받을 곳은 언제나 이 저장소입니다. */
function pick(manifest, current) {
  const { version, sha256: sha, size } = manifest;
  if (!/^\d+\.\d+\.\d+$/.test(version) || !/^[0-9a-f]{64}$/.test(sha) || !(size > 0)) throw new Error('manifest');
  if (!newer(version, current)) return null;
  const tag = `desktop-v${version}`;
  return { version, url: `${RELEASES}/tag/${tag}`, file: { url: `${RELEASES}/download/${tag}/blog-editor-${version}-arm64.zip`, sha, size } };
}

/** 앞의 방법이 끊기면 다음 방법으로 다시 해 봅니다. Electron의 net.fetch 는 GitHub 파일 서버와의 연결을 가끔 놓치고, Node의 fetch 는 회사 프록시를 모르므로 둘을 번갈아 씁니다. */
async function attempt(ways, job) {
  let last;
  for (const get of ways) {
    try { return await job(get); } catch (error) { last = error; }
  }
  throw last;
}

async function check(current, ways) {
  try {
    return await attempt(ways, async get => {
      const res = await get(MANIFEST, { cache: 'no-store', signal: AbortSignal.timeout(STALLED) });
      if (!res.ok) throw new Error(`manifest ${res.status}`);
      return pick(await res.json(), current);
    });
  } catch (cause) {
    throw new Error('새 버전을 확인하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', { cause });
  }
}

/** 실행 파일 자리에서 앱(.app) 자리를 찾습니다. */
function bundleOf(exec, platform = process.platform) {
  const bundle = platform === 'darwin' && /^(.+\.app)\/Contents\/MacOS\/[^/]+$/.exec(exec)?.[1];
  if (!bundle) throw new Error('설치한 Mac 앱에서만 업데이트할 수 있어요.');
  // 내려받은 자리에서 바로 열면 Mac이 앱을 읽기만 되는 임시 자리로 옮겨 엽니다.
  if (bundle.includes('/AppTranslocation/') || bundle.startsWith('/Volumes/')) throw new Error('6log를 응용 프로그램 폴더로 옮긴 뒤 다시 눌러 주세요.');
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

const plist = async (app, key) => (await run('/usr/bin/plutil', ['-extract', key, 'raw', '-o', '-', path.join(app, 'Contents/Info.plist')])).stdout.trim();
const inspect = async app => ({ id: await plist(app, 'CFBundleIdentifier'), version: await plist(app, 'CFBundleShortVersionString') });

/** 압축을 풀고, 서명이 온전한 그 버전의 우리 앱인지 봅니다. */
async function unpack(zip, dir, version) {
  await run('/usr/bin/ditto', ['-x', '-k', zip, dir]);
  // 0.4.7까지의 앱이 Blog.app 만 찾아서, 업데이트용 zip 안에서는 계속 그 이름을 씁니다(relay.cjs).
  const app = [NAME, OLD].map(name => path.join(dir, name)).find(file => fs.existsSync(file));
  if (!app) throw new Error('missing');
  await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);
  const info = await inspect(app);
  if (info.id !== APP_ID || info.version !== version) throw new Error('mismatch');
  return app;
}

// Electron의 fs 는 .asar 를 폴더로 여겨 앱을 지우지 못하므로 rm 에 맡깁니다.
const clear = bundle => run('/bin/rm', ['-rf', path.join(path.dirname(bundle), WORK)]);

/** 새 앱을 지금 앱 옆에 준비해 둡니다. 여기까지는 지금 앱을 건드리지 않습니다. */
async function prepare(release, bundle, ways, progress) {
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

/** 이름을 바꾸지 못해 예전 이름 그대로 다시 켤 때 붙입니다. 켜질 때마다 다시 바꾸려 들지 않게 합니다. */
const KEEP = '--keep-name';
/** 지금 앱이 완전히 꺼진 뒤 새 앱을 엽니다. from 이 있으면 그 앱의 이름을 먼저 바꿉니다. 켜져 있는 앱의 이름을 바꾸면 앱이 딸린 프로세스를 찾지 못해 멈출 수 있습니다. */
const REOPEN = `n=0; while /bin/kill -0 "$1" 2>/dev/null && [ $n -lt 150 ]; do /bin/sleep 0.2; n=$((n+1)); done
[ -z "$3" ] || { [ ! -e "$2" ] && /bin/mv "$3" "$2"; } || exec /usr/bin/open "$3" --args ${KEEP}
exec /usr/bin/open "$2"`;
function reopen(bundle, { from = '', pid = process.pid } = {}) {
  spawn('/bin/sh', ['-c', REOPEN, 'sh', String(pid), bundle, from], { detached: true, stdio: 'ignore' }).unref();
}

/**
 * 앱 파일 이름을 6log.app 하나로 맞춥니다. 다시 켜야 하면 새 자리(now)와, 이름을 바꿀 지금 앱(from)을 돌려줍니다.
 * - Blog.app 으로 켜졌으면 이름을 바꿉니다. 0.4.7이 업데이트한 새 앱은 예전 이름 자리에 놓이기 때문입니다.
 * - 6log.app 옆에 예전 Blog.app 이 남아 있으면 휴지통으로 보냅니다.
 * 예전 이름으로 독에 고정해 둔 자리도 새 이름으로 바꿉니다(dock.cjs).
 * 우리 앱(앱 ID가 같은 것)만 건드리고, 하지 못하면 쓰던 이름 그대로 계속 씁니다.
 */
async function settle(exec, { version, trash, repin, look = inspect, platform = process.platform, args = process.argv }) {
  let bundle;
  try { bundle = bundleOf(exec, platform); } catch { return null; }
  const here = path.basename(bundle);
  const [now, old] = [NAME, OLD].map(name => path.join(path.dirname(bundle), name));
  const other = here === OLD ? now : here === NAME ? old : '';
  if (!other || (here === OLD && args.includes(KEEP))) return null;
  const twin = fs.existsSync(other) ? await look(other) : null;
  if (twin && twin.id !== APP_ID) return null;
  if (here === NAME) {
    if (twin) await trash(old);
    await repin?.(old, now);
    return null;
  }
  if (twin && !newer(version, twin.version)) {
    await trash(bundle);
    return { now };
  }
  fs.accessSync(path.dirname(bundle), fs.constants.W_OK);
  if (twin) await trash(now);
  return { now, from: bundle };
}

Object.assign(exports, { REOPEN, KEEP, settle, check, pick, bundleOf, prepare, unpack, swap, reopen, clear });
