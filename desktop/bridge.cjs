/**
 * MCP 서버(mcp.cjs)와 켜져 있는 6log를 잇는 길입니다. 이 Mac의 사용자만 열 수 있는 소켓 파일로만 주고받고 네트워크는 열지 않습니다.
 * 앱 쪽(serve)은 온 부탁을 편집기 화면에 넘기고, MCP 서버 쪽(call)은 앱이 꺼져 있으면 창을 띄우지 않고 뒤에서 켭니다.
 */
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

/** 받은 자리(inbox)와 같은 폴더에 둡니다. 이미 등록해 둔 프로그램도 받은 자리의 위치는 알고 있습니다. */
const socketOf = inbox => path.join(path.dirname(inbox), '6log.sock');
/** 뒤에서 조용히 켠 앱인지 알아보는 표시 */
const QUIET = '--quiet-start';
/** 한 줄에 하나씩 오갑니다. 사진이 실려 와도 넘지 않을 만큼만 받습니다. */
const MOST = 60_000_000;
const gone = () => Object.assign(new Error('6log가 꺼졌어요.'), { code: 'GONE' });

function lines(socket, onLine) {
  let rest = '';
  socket.setEncoding('utf8').on('data', chunk => {
    rest += chunk;
    if (rest.length > MOST) return socket.destroy();
    const rows = rest.split('\n');
    rest = rows.pop();
    for (const row of rows) {
      let data;
      try { data = JSON.parse(row); } catch { continue; }
      onLine(data);
    }
  });
}

/** 앱 쪽. pass 로 화면에 넘기고, 화면이 준비되기 전에 온 부탁은 모아 둡니다. */
function serve(file, pass, { wait = 90_000 } = {}) {
  const open = new Map();
  let ready = false;
  const settle = (id, answer) => {
    const job = open.get(id);
    if (!job) return;
    open.delete(id);
    clearTimeout(job.timer);
    if (!job.socket.destroyed) job.socket.end(JSON.stringify(answer) + '\n');
  };
  const give = job => {
    job.sent = true;
    pass(job.ask);
  };
  // 지난번에 갑자기 꺼지며 남은 소켓 파일을 치웁니다. 앱은 하나만 켜지므로 다른 앱의 것일 수 없습니다.
  fs.rmSync(file, { force: true });
  const server = net.createServer(socket => {
    socket.on('error', () => {});
    lines(socket, ({ tool, args, client }) => {
      if (typeof tool !== 'string') return socket.destroy();
      const id = randomUUID();
      const job = { socket, sent: false, ask: { id, tool, args: args ?? {}, client: String(client ?? '').slice(0, 80) } };
      job.timer = setTimeout(() => settle(id, { error: '6log가 제때 답하지 못했어요. 6log 창을 확인해 주세요.' }), wait);
      open.set(id, job);
      if (ready) give(job);
    });
  });
  server.on('error', error => console.error('다른 AI와 잇는 길을 열지 못했습니다.', error));
  server.listen(file, () => { try { fs.chmodSync(file, 0o600); } catch {} });
  return {
    ready() {
      ready = true;
      for (const job of open.values()) if (!job.sent) give(job);
    },
    /** 화면을 다시 읽거나 닫으면, 넘긴 부탁의 답은 오지 않습니다. */
    lost() {
      ready = false;
      for (const [id, job] of open) if (job.sent) settle(id, { error: '6log 화면이 다시 켜져서 마치지 못했어요. 글을 다시 읽고 해 주세요.' });
    },
    answer: settle,
    close() {
      server.close();
      fs.rmSync(file, { force: true });
    },
  };
}

function once(file, ask) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(file);
    socket.on('error', reject);
    socket.on('connect', () => socket.write(JSON.stringify(ask) + '\n'));
    socket.on('close', () => reject(gone()));
    lines(socket, answer => (answer.error ? reject(new Error(answer.error)) : resolve(answer.content)));
  });
}
const asleep = error => ['ENOENT', 'ECONNREFUSED', 'EACCES', 'EINVAL', 'ENOTSOCK'].includes(error.code);

/** Mac에 설치한 앱이면 초점을 뺏지 않고 뒤에서 켭니다. */
function wake(exec = process.execPath) {
  const bundle = /^(.+\.app)\/Contents\/MacOS\//.exec(exec)?.[1];
  if (process.platform !== 'darwin' || !bundle) return false;
  const { ELECTRON_RUN_AS_NODE, ...env } = process.env;
  spawn('/usr/bin/open', ['-g', '-a', bundle, '--args', QUIET], { env, stdio: 'ignore' }).on('error', () => {});
  return true;
}

let waking;
/** MCP 서버 쪽. 앱에 닿지 못하면 code 가 ASLEEP 인 오류를 던집니다. */
async function call(file, ask, { start = wake, patience = 30_000 } = {}) {
  try { return await once(file, ask); } catch (error) {
    if (!asleep(error)) throw error;
  }
  const off = () => Object.assign(new Error('6log를 켜지 못했습니다. 6log를 켠 뒤 다시 해 주세요.'), { code: 'ASLEEP' });
  waking ??= Promise.resolve(start()).finally(() => setTimeout(() => { waking = undefined; }, 5000).unref());
  if (!(await waking)) throw off();
  for (const end = Date.now() + patience; Date.now() < end;) {
    await new Promise(done => setTimeout(done, 300));
    try { return await once(file, ask); } catch (error) {
      if (!asleep(error)) throw error;
    }
  }
  throw off();
}

module.exports = { socketOf, serve, call, wake, QUIET };
