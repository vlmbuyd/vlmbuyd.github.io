// 다른 AI 프로그램(Claude Code, Codex, Grok, Claude 앱 등)이 6log의 글을 읽고 새 페이지를 남기게 하는 MCP 서버입니다.
// 그 프로그램이 직접 켜고 표준 입출력으로만 이야기합니다. 네트워크는 열지 않습니다.
// 읽기는 문서 폴더의 보관함 사본에서만, 쓰기는 앱의 받은 자리에 새 파일로만 합니다. 있는 글을 고치거나 지우거나 발행하는 길은 없습니다.
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const FILE = /^(.*) ([a-z0-9-]{6,40})\.md$/i;
const KNOWN = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'];

/** 보관함의 글을 최근에 고친 순서로 읽습니다. */
function pages(vault) {
  if (!fs.existsSync(vault)) return [];
  return fs.readdirSync(vault).flatMap(name => {
    const found = FILE.exec(name.normalize('NFC'));
    if (!found) return [];
    const file = path.join(vault, name);
    return [{ id: found[2], title: found[1], file, at: fs.statSync(file).mtime }];
  }).sort((a, b) => b.at - a.at);
}
const textOf = file => fs.readFileSync(file, 'utf8');
const bodyOf = text => text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim();

function tools({ vault, inbox }) {
  return [
    {
      name: 'list_pages',
      description: '6log 보관함에 있는 글의 목록을 최근에 고친 순서로 봅니다. query 를 주면 제목과 본문에서 찾습니다.',
      inputSchema: { type: 'object', properties: { query: { type: 'string', description: '찾을 말' }, limit: { type: 'integer', minimum: 1, maximum: 100, description: '몇 개까지 볼지. 기본은 30개' } } },
      annotations: { title: '글 목록 보기', readOnlyHint: true, openWorldHint: false },
      run({ query, limit }) {
        const find = typeof query === 'string' ? query.normalize('NFC').toLowerCase().trim() : '';
        const found = pages(vault).filter(p => !find || (p.title + '\n' + textOf(p.file)).normalize('NFC').toLowerCase().includes(find));
        if (!found.length) return find ? '찾는 말이 든 글이 없습니다.' : '보관함에 아직 글이 없습니다. 6log에서 글을 쓰면 여기에 사본이 생깁니다.';
        const most = Number.isInteger(limit) ? Math.min(100, Math.max(1, limit)) : 30;
        return found.slice(0, most).map(p => `- ${p.title} (id: ${p.id}, 고친 때: ${p.at.toISOString()})\n  ${bodyOf(textOf(p.file)).replace(/\s+/g, ' ').slice(0, 120)}`).join('\n')
          + (found.length > most ? `\n그 밖에 ${found.length - most}개가 더 있습니다.` : '');
      },
    },
    {
      name: 'read_page',
      description: '글 하나를 머리말과 본문까지 마크다운으로 읽습니다. id 는 list_pages 에서 얻습니다.',
      inputSchema: { type: 'object', properties: { id: { type: 'string', description: '글의 id' } }, required: ['id'] },
      annotations: { title: '글 읽기', readOnlyHint: true, openWorldHint: false },
      run({ id }) {
        const page = pages(vault).find(p => p.id === id);
        if (!page) throw new Error('그 id 의 글이 없습니다. list_pages 로 다시 찾아 주세요.');
        return textOf(page.file);
      },
    },
    {
      name: 'add_page',
      description: '6log의 내 페이지에 새 초안을 하나 만듭니다. 발행되지 않고, 글쓴이가 6log에서 읽고 고친 뒤 직접 올립니다. 있는 글은 바꾸지 않습니다.',
      inputSchema: { type: 'object', properties: { title: { type: 'string', description: '제목' }, body: { type: 'string', description: '본문 마크다운. 제목은 빼고 ## 부터 씁니다.' } }, required: ['title', 'body'] },
      annotations: { title: '새 초안 만들기', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      run({ title, body }) {
        if (typeof title !== 'string' || !title.trim() || title.length > 200) throw new Error('제목은 200자 안으로 적어 주세요.');
        if (typeof body !== 'string' || !body.trim() || body.length > 300_000) throw new Error('본문은 한 글자 이상, 30만 자 안으로 적어 주세요.');
        fs.mkdirSync(inbox, { recursive: true });
        const file = path.join(inbox, `${randomUUID()}.json`);
        fs.writeFileSync(file + '.tmp', JSON.stringify({ title: title.replace(/\s+/g, ' ').trim(), body }), { mode: 0o600 });
        fs.renameSync(file + '.tmp', file);
        return `'${title.trim()}' 초안을 6log로 보냈습니다. 6log가 켜져 있으면 곧, 꺼져 있으면 다음에 켤 때 내 페이지에 나타납니다.`;
      },
    },
  ];
}

/** 요청 하나에 답합니다. 알림이면 답하지 않습니다. */
function answer(message, places, version) {
  const { id, method, params = {} } = message ?? {};
  if (typeof method !== 'string' || id === undefined || id === null) return null;
  const ok = result => ({ jsonrpc: '2.0', id, result });
  const bad = (code, text) => ({ jsonrpc: '2.0', id, error: { code, message: text } });
  if (method === 'initialize') {
    return ok({
      protocolVersion: KNOWN.includes(params.protocolVersion) ? params.protocolVersion : KNOWN.at(-1),
      capabilities: { tools: {} },
      serverInfo: { name: '6log', version },
      instructions: '글쓴이의 블로그 편집기 6log입니다. 글을 읽고 새 초안을 남길 수 있습니다. 고치거나 지우거나 발행하는 일은 글쓴이가 6log에서 직접 합니다.',
    });
  }
  if (method === 'ping') return ok({});
  if (method === 'tools/list') return ok({ tools: tools(places).map(({ run, ...tool }) => tool) });
  if (method === 'tools/call') {
    const tool = tools(places).find(t => t.name === params.name);
    if (!tool) return bad(-32602, `Unknown tool: ${params.name}`);
    try { return ok({ content: [{ type: 'text', text: tool.run(params.arguments ?? {}) }] }); } catch (error) {
      const text = ['EPERM', 'EACCES'].includes(error.code) ? '문서 폴더의 블로그 보관함을 읽지 못했습니다. Mac의 시스템 설정에서 이 AI 프로그램의 문서 폴더 접근을 허용해 주세요.' : error.message;
      return ok({ content: [{ type: 'text', text }], isError: true });
    }
  }
  return bad(-32601, `Method not found: ${method}`);
}

function serve(input, output, places, version) {
  let rest = '';
  const reply = data => data && output.write(JSON.stringify(data) + '\n');
  input.setEncoding('utf8').on('data', chunk => {
    rest += chunk;
    const rows = rest.split('\n');
    rest = rows.pop();
    for (const row of rows) {
      if (!row.trim()) continue;
      let message;
      try { message = JSON.parse(row); } catch {
        reply({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
        continue;
      }
      reply(answer(message, places, version));
    }
  });
}

const DRAFT = /^([0-9a-f]{8})-([0-9a-f]{4})-[0-9a-f-]{22}\.json$/;
/** 앱이 받은 자리에서 새 초안을 꺼내 봅니다. 읽을 수 없는 파일은 건너뜁니다. id 는 파일마다 같아서 두 번 읽어도 글이 둘로 늘지 않습니다. */
function received(inbox) {
  if (!fs.existsSync(inbox)) return [];
  return fs.readdirSync(inbox).flatMap(name => {
    const found = DRAFT.exec(name);
    if (!found) return [];
    try {
      const { title, body } = JSON.parse(textOf(path.join(inbox, name)));
      return typeof title === 'string' && typeof body === 'string' ? [{ name, id: found[1] + found[2], title, body }] : [];
    } catch { return []; }
  });
}
function taken(inbox, name) {
  if (DRAFT.test(name)) fs.rmSync(path.join(inbox, name), { force: true });
}

/** 숫자로 시작하는 이름을 받지 않는 프로그램(Grok)이 있어 앞에 글자를 붙입니다. */
const NAME = 'blog-6log';
/** 각 프로그램에 붙여 넣을 연결 방법. 앱 자신을 node 처럼 켜므로 따로 설치할 것이 없습니다. */
function setup(command, script, { vault, inbox }) {
  const quote = text => `'${text.replace(/'/g, `'\\''`)}'`;
  const args = [script, vault, inbox];
  const line = [command, ...args].map(quote).join(' ');
  return {
    claude: `claude mcp add ${NAME} --scope user -e ELECTRON_RUN_AS_NODE=1 -- ${line}`,
    codex: `codex mcp add ${NAME} --env ELECTRON_RUN_AS_NODE=1 -- ${line}`,
    grok: `grok mcp add ${NAME} -e ELECTRON_RUN_AS_NODE=1 -- ${line}`,
    json: JSON.stringify({ mcpServers: { [NAME]: { command, args, env: { ELECTRON_RUN_AS_NODE: '1' } } } }, null, 2),
  };
}

module.exports = { answer, received, taken, setup };
if (require.main === module) {
  const [vault, inbox] = process.argv.slice(2);
  if (!vault || !inbox) {
    console.error('보관함과 받은 자리의 위치를 알려 주세요.');
    process.exit(1);
  }
  serve(process.stdin, process.stdout, { vault, inbox }, require('./package.json').version);
}
