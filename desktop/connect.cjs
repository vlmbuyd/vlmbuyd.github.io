/**
 * 설정의 단추 하나로 다른 AI 프로그램에 6log를 등록합니다. 글쓴이가 단추를 누른 때에만 그 프로그램의 설정 파일을 고칩니다.
 * 6log 칸만 넣거나 바꾸고 나머지는 한 글자도 건드리지 않습니다. 읽을 수 없는 설정 파일이면 고치지 않고 알려 줍니다.
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const { homedir } = require('node:os');
const path = require('node:path');
const { find } = require('./claude.cjs');
const { NAME } = require('./mcp.cjs');

const read = file => { try { return fs.readFileSync(file, 'utf8'); } catch (error) { if (error.code === 'ENOENT') return ''; throw error; } };
/** 쓰다가 꺼져도 반만 적힌 파일이 남지 않게, 새 파일을 다 쓴 뒤에 바꿉니다. 링크로 둔 설정 파일은 원래 자리에 씁니다. */
function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let to = file;
  let mode = 0o600;
  try {
    to = fs.realpathSync(file);
    mode = fs.statSync(to).mode & 0o777;
  } catch {}
  const next = `${to}.6log-${process.pid}`;
  fs.writeFileSync(next, text, { mode });
  fs.renameSync(next, to);
}
const same = (a, b) => !!a && a.command === b.command && JSON.stringify(a.args) === JSON.stringify(b.args);
const fail = message => Object.assign(new Error(message), { friendly: true });

function json(text) {
  if (!text.trim()) return {};
  let data;
  try { data = JSON.parse(text); } catch {}
  if (!data || typeof data !== 'object' || Array.isArray(data) || (data.mcpServers !== undefined && (typeof data.mcpServers !== 'object' || Array.isArray(data.mcpServers)))) throw fail('그 프로그램의 설정 파일을 읽을 수 없어 고치지 않았어요. 아래의 다른 프로그램에서 내용을 복사해 직접 넣어 주세요.');
  return data;
}

/** TOML 에서 6log 표만 잘라 냅니다. 그 표는 다음 [머리글] 바로 앞까지입니다. */
const HEAD = /^\s*\[\s*mcp_servers\s*\.\s*(?:"blog-6log"|'blog-6log'|blog-6log)\s*(?:\.[^\]]+)?\]\s*(?:#.*)?$/;
function withoutTable(text) {
  let mine = false;
  return text.split('\n').filter(line => {
    if (/^\s*\[[^\]]+\]\]?\s*(#.*)?$/.test(line)) mine = HEAD.test(line);
    return !mine;
  }).join('\n').replace(/\n+$/, '');
}
const str = value => JSON.stringify(value).replace(/\x7f/g, '\\u007f');
const table = ({ command, args, env }) => [
  `[mcp_servers.${NAME}]`, `command = ${str(command)}`, `args = [${args.map(str).join(', ')}]`, 'startup_timeout_sec = 40', 'tool_timeout_sec = 120', '',
  `[mcp_servers.${NAME}.env]`, ...Object.entries(env).map(([key, value]) => `${key} = ${str(value)}`),
].join('\n');

function programs(server, { home = homedir(), apps = '/Applications', cli = () => find('claude'), run = add } = {}) {
  const there = (...files) => files.some(file => fs.existsSync(file));
  const desktop = path.join(home, 'Library/Application Support/Claude/claude_desktop_config.json');
  const codex = path.join(home, '.codex/config.toml');
  return {
    desktop: {
      found: () => there(path.dirname(desktop), path.join(apps, 'Claude.app')),
      linked: () => same(json(read(desktop)).mcpServers?.[NAME], server),
      link() {
        const text = read(desktop);
        const data = json(text);
        write(desktop, JSON.stringify({ ...data, mcpServers: { ...data.mcpServers, [NAME]: server } }, null, /^(\t| +)"/m.exec(text)?.[1] ?? 2) + '\n');
      },
    },
    codex: {
      found: () => there(path.dirname(codex), path.join(apps, 'ChatGPT.app'), path.join(apps, 'Codex.app')),
      linked: () => read(codex).includes(table(server)),
      link() {
        const text = read(codex).replace(/\r\n/g, '\n');
        // mcp_servers = { ... } 처럼 한 줄로 적은 설정에는 표를 덧붙이면 파일 전체를 읽지 못하게 됩니다.
        if (/^\s*mcp_servers\s*(=|\.)/m.test(text)) throw fail('ChatGPT의 설정 파일이 다른 모양이라 고치지 않았어요. 아래의 다른 프로그램에서 Codex 명령을 복사해 주세요.');
        const rest = withoutTable(text);
        write(codex, (rest ? rest + '\n\n' : '') + table(server) + '\n');
      },
    },
    claude: {
      found: () => !!cli(),
      linked: () => same(json(read(path.join(home, '.claude.json'))).mcpServers?.[NAME], server),
      link: () => run(cli(), server),
    },
  };
}

/** Claude Code는 설정 파일을 스스로 자주 고쳐 쓰므로, 파일 대신 그 프로그램의 명령으로 등록합니다. */
async function add(command, server) {
  const go = args => new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: homedir(), timeout: 30_000, stdio: ['ignore', 'ignore', 'pipe'], env: { HOME: homedir(), USER: process.env.USER, LANG: 'en_US.UTF-8', PATH: path.dirname(command) + ':/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin' } });
    let why = '';
    child.stderr.setEncoding('utf8').on('data', text => { why += text; });
    child.on('error', reject);
    child.on('close', code => (code ? reject(fail(`Claude Code에 등록하지 못했어요. (${why.replace(/\s+/g, ' ').trim().slice(0, 160)})`)) : resolve()));
  });
  await go(['mcp', 'remove', NAME, '--scope', 'user']).catch(() => {});
  await go(['mcp', 'add', NAME, '--scope', 'user', ...Object.entries(server.env).flatMap(([key, value]) => ['-e', `${key}=${value}`]), '--', server.command, ...server.args]);
}

function state(server, options) {
  return Object.fromEntries(Object.entries(programs(server, options)).map(([id, one]) => {
    let linked = false;
    try { linked = one.linked(); } catch {}
    return [id, { found: linked || one.found(), linked }];
  }));
}
async function connect(id, server, options) {
  const all = programs(server, options);
  if (!Object.hasOwn(all, id)) throw fail('모르는 프로그램이에요.');
  await all[id].link();
  if (!all[id].linked()) throw fail('등록했는데 설정에서 찾지 못했어요. 한 번 더 눌러 주세요.');
}

module.exports = { state, connect };
