// 앱을 진짜 GitHub와 블로그 대신 이 기기 안의 가짜 서버에 잇습니다. 실제 저장소에는 아무것도 쓰지 않습니다.
const { app, net } = require('electron');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const out = path.join(root, 'out');
const TOKEN = 'github_pat_TEST_ONLY_0000';
const REPO = '/repos/vlmbuyd/vlmbuyd.github.io/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const shaOf = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

function repository() {
  const files = new Map();
  const blobs = new Map();
  const add = (name, buf) => {
    const sha = shaOf(buf);
    blobs.set(sha, buf);
    files.set(name.normalize('NFC'), sha);
    return sha;
  };
  const walk = (dir) => {
    for (const d of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const at = `${dir}/${d.name}`;
      if (d.isDirectory()) walk(at);
      else if (/\.(md|json|canvas)$/.test(d.name)) add(at, fs.readFileSync(path.join(root, at)));
    }
  };
  walk('content');
  walk('src/data');
  return { files, blobs, commits: [], trees: new Map(), seen: [], update: { version: '0.0.1', sha256: '0'.repeat(64), size: 1 } };
}

function start() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
  app.setPath('userData', profile);
  app.setPath('documents', path.join(profile, 'documents'));
  const key = path.join(profile, 'key.pem');
  const cert = path.join(profile, 'cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost', '-keyout', key, '-out', cert], { stdio: 'ignore' });
  const repo = repository();
  const live = new Map();

  function api(req, body) {
    const url = new URL(req.url, 'https://api.github.com');
    const p = decodeURIComponent(url.pathname);
    const authed = req.headers.authorization === `Bearer ${TOKEN}`;
    repo.seen.push({ method: req.method, path: p, auth: req.headers.authorization });
    if (p === '/user') return authed ? { login: 'vlmbuyd' } : null;
    if (!p.startsWith(REPO)) return null;
    const route = p.slice(REPO.length);
    if (req.method !== 'GET' && !authed) return null;
    if (req.method === 'GET') {
      if (route === 'git/ref/heads/main') return { object: { sha: repo.commits.at(-1)?.sha ?? 'head' } };
      if (route.startsWith('git/commits/')) return { tree: { sha: 'root' } };
      if (route.startsWith('git/trees/')) return { truncated: false, tree: [...repo.files].map(([name, sha]) => ({ path: name, sha, type: 'blob' })) };
      if (route.startsWith('git/blobs/')) return { content: repo.blobs.get(route.slice(10)).toString('base64') };
      const sha = repo.files.get(route.replace(/^contents\//, '').normalize('NFC'));
      return sha ? { sha, content: repo.blobs.get(sha).toString('base64') } : null;
    }
    if (route === 'git/blobs') {
      const buf = Buffer.from(body.content, body.encoding === 'base64' ? 'base64' : 'utf8');
      const sha = shaOf(buf);
      repo.blobs.set(sha, buf);
      return { sha };
    }
    if (route === 'git/trees') {
      const sha = `tree-${repo.trees.size}`;
      repo.trees.set(sha, body.tree);
      return { sha };
    }
    if (route === 'git/commits') {
      const commit = { sha: `commit-${repo.commits.length + 1}`, ...body };
      repo.pending = commit;
      return commit;
    }
    if (route === 'git/refs/heads/main') {
      const commit = repo.pending;
      for (const row of repo.trees.get(commit.tree)) {
        if (row.sha === null) repo.files.delete(row.path);
        else {
          repo.files.set(row.path, row.sha);
          // 배포가 끝난 것처럼, 올린 본문을 그 글의 주소에서 보여 줍니다.
          if (row.path.startsWith('content/posts/')) live.set(`/posts/${path.basename(row.path, '.md')}/`, repo.blobs.get(row.sha));
        }
      }
      repo.commits.push(commit);
      return {};
    }
    return null;
  }

  const server = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (req, res) => {
    const host = req.headers.host.split(':')[0];
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, Authorization', 'Access-Control-Allow-Methods': '*' };
    if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();
    if (host === 'api.github.com') {
      let raw = '';
      req.on('data', (c) => (raw += c)).on('end', () => {
        const data = api(req, raw ? JSON.parse(raw) : undefined);
        // 모르는 토큰에는 진짜 GitHub처럼 401로 답합니다.
        res.writeHead(data ? 200 : req.url === '/user' ? 401 : 404, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify(data ?? { message: 'Not Found' }));
      });
      return;
    }
    if (host === 'github.com' && req.url.endsWith('/releases/latest/download/update.json')) return res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify(repo.update));
    if (host !== 'vlmbuyd.github.io') return res.writeHead(404, cors).end();
    const name = decodeURIComponent(new URL(req.url, 'https://vlmbuyd.github.io').pathname).normalize('NFC');
    const file = path.join(out, name.endsWith('/') ? `${name}index.html` : name);
    const body = fs.existsSync(file) && fs.statSync(file).isFile() ? fs.readFileSync(file) : null;
    const extra = live.get(name);
    if (!body && !extra) return res.writeHead(404, cors).end();
    res.writeHead(200, { ...cors, 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    res.end(extra ? Buffer.concat([body ?? Buffer.alloc(0), Buffer.from('\n<!--\n'), extra, Buffer.from('\n-->')]) : body);
  }).listen(0);

  for (const [name, value] of [['host-resolver-rules', `MAP * 127.0.0.1:${server.address().port}`], ['ignore-certificate-errors'], ['no-proxy-server'], ['password-store', 'basic']]) app.commandLine.appendSwitch(name, value);
  // Node의 fetch 는 위 설정을 따르지 않으므로, 진짜 GitHub에 묻지 않게 같은 길로 보냅니다.
  const real = globalThis.fetch;
  globalThis.fetch = (url, init) => (String(url).startsWith('http://127.0.0.1:') ? real(url, init) : net.fetch(url, init));
  app.on('quit', () => {
    server.close();
    fs.rmSync(profile, { recursive: true, force: true });
  });
  return { repo, profile, TOKEN };
}

module.exports = { start };
