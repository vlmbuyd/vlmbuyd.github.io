// Claude 말고 다른 AI에게도 같은 부탁을 보냅니다.
// 계정: 이 Mac에 로그인해 둔 공식 명령줄 프로그램(Codex, Grok)을 빌립니다. Claude 처럼 도구를 모두 끄고 빈 폴더에서 글만 받습니다.
// 키: OpenAI 와 같은 모양의 주소(chat/completions)를 받는 곳이면 어디든 같은 코드로 부릅니다. 키는 키체인에만 두고 화면에는 넘기지 않습니다.
const fs = require('node:fs');
const { homedir, tmpdir } = require('node:os');
const path = require('node:path');
const claude = require('./claude.cjs');
const { trouble, explain, run, find } = claude;

const LONG = 240_000;
/** 받침이 있는 이름은 Grok 뿐입니다. */
const josa = (name, [last, none]) => name + (name === 'Grok' ? last : none);
const OLD = /unknown (option|feature)|unexpected argument|unrecognized|invalid value/i;

/** 프로그램이 읽을 파일이 하나도 없는 자리 */
function nowhere() {
  const dir = path.join(tmpdir(), '6log-empty');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** 줄마다 오는 JSON 을 읽어 답을 모읍니다. read 는 한 줄을 보고 { add | whole | error } 를 돌려줍니다. */
async function lines(name, command, args, prompt, signal, onText, read) {
  let text = '';
  let failed = '';
  const see = data => {
    const got = read(data) ?? {};
    if (got.error) failed = got.error;
    if (got.whole !== undefined) text = got.whole;
    if (got.add) text += got.add;
    if (got.add || got.whole) onText?.(text);
  };
  try {
    await run(command, args, prompt, signal, LONG, { name, cwd: nowhere(), onLine: see, plain: true });
  } catch (error) {
    if (['stop', 'timeout', 'install'].includes(error.code)) throw error;
    const why = failed || error.why || '';
    if (OLD.test(why)) throw trouble('old', `${josa(name, ['이', '가'])} 오래되어 6log의 부탁을 알아듣지 못했어요.`);
    throw explain(why, name);
  }
  if (!text.trim()) throw failed ? explain(failed, name) : trouble('other', `${name}의 답이 비어 있어요.`);
  return text;
}

/** 그림을 이 앱만 읽을 수 있는 자리에 잠시 두고, 일이 끝나면 지웁니다. */
async function withFiles(pictures, use) {
  if (!pictures.length) return use([]);
  const dir = fs.mkdtempSync(path.join(tmpdir(), '6log-ask-'));
  try {
    return await use(pictures.map((p, i) => {
      const file = path.join(dir, `${p.id ?? i + 1}.${p.type.slice(6)}`);
      fs.writeFileSync(file, p.bytes, { mode: 0o600 });
      return file;
    }));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** 함께 보낼 그림의 모양을 확인합니다. */
function checkPictures(pictures) {
  const ok = Array.isArray(pictures) && pictures.length <= 8 && pictures.every(p => /^image\/(png|jpeg|webp)$/.test(p?.type) && p.bytes instanceof Uint8Array && p.bytes.length > 0 && p.bytes.length < 8_000_000 && (p.id === undefined || /^\w{1,12}$/.test(p.id)));
  if (!ok) throw trouble('other', '함께 보낼 그림을 확인해 주세요.');
}

const OFF = ['shell_tool', 'apps', 'plugins', 'hooks', 'goals', 'multi_agent', 'view_image', 'image_generation', 'browser_use', 'computer_use', 'tool_suggest', 'sleep_tool'];
const codex = {
  name: 'Codex', kind: 'account',
  command: () => find('codex', ['/Applications/Codex.app/Contents/Resources/codex', '/Applications/ChatGPT.app/Contents/Resources/codex']),
  async signed(command, signal) {
    try { await run(command, ['login', 'status'], '', signal, 12_000, { name: 'Codex', plain: true }); return true; } catch { return false; }
  },
  async models(command, signal) {
    const list = JSON.parse(await run(command, ['debug', 'models'], '', signal, 15_000, { name: 'Codex', plain: true })).models;
    return list.filter(m => m.visibility === 'list').sort((a, b) => a.priority - b.priority).slice(0, 8).map(m => ({ value: m.slug, label: m.display_name || m.slug }));
  },
  // codex exec 은 답을 조각으로 주지 않고 다 쓴 뒤 한 번에 줍니다. 그림은 파일로만 받아서 잠시 두었다가 지웁니다.
  ask: (command, prompt, signal, model, onText, pictures = []) => withFiles(pictures, files => lines('Codex', command,
    ['exec', ...files.flatMap(file => ['-i', file]), '--json', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config', '--ignore-rules', '--web-search', 'disabled', '-s', 'read-only', ...OFF.flatMap(x => ['--disable', x]), ...(model ? ['-m', model] : []), '-'],
    prompt, signal, onText, e => {
      if (e.type === 'item.completed' && e.item?.type === 'agent_message') return { whole: e.item.text };
      if (e.type === 'turn.failed') return { error: e.error?.message ?? 'failed' };
      if (e.type === 'error') return { error: e.message ?? 'error' };
    })),
};

const grok = {
  name: 'Grok', kind: 'account',
  command: () => find('grok', [path.join(homedir(), '.grok/bin/grok')]),
  about: (command, signal) => run(command, ['models'], '', signal, 15_000, { name: 'Grok', plain: true }),
  async signed(command, signal) {
    try { return !/not authenticated|not signed in/i.test(await grok.about(command, signal)); } catch { return false; }
  },
  async models(command, signal) {
    const out = await grok.about(command, signal);
    return [...out.matchAll(/^\s*[*-]\s+(\S+)/gm)].map(m => ({ value: m[1], label: m[1] }));
  },
  // 쓸 수 있는 도구를 하나로 줄인 뒤 그것마저 뺍니다. 아무 도구도 남지 않습니다.
  ask: (command, prompt, signal, model, onText) => lines('Grok', command,
    ['--output-format', 'streaming-json', '--verbatim', '--no-auto-update', '--no-memory', '--no-subagents', '--no-plan', '--disable-web-search', '--max-turns', '1', '--permission-mode', 'dontAsk',
      '--tools', 'read_file', '--disallowed-tools', 'read_file', '--deny', 'MCPTool', ...(model ? ['-m', model] : []), '-p'],
    prompt, signal, onText, e => {
      if (e.type === 'text') return { add: e.data };
      if (e.type === 'error') return { error: e.message ?? 'error' };
    }),
};

const chat = m => !/embed|image|imagen|veo|tts|audio|live|robotics|aqa|transcri|moderation|whisper|vision-only|computer-use/i.test(m);
const HOSTED = {
  gemini: { name: 'Gemini', kind: 'key', url: 'https://generativelanguage.googleapis.com/v1beta/openai', only: /gemini/i, first: [/^gemini-flash-latest$/, /flash(?!.*lite)/, /./] },
  muse: { name: 'Muse Spark', kind: 'key', url: 'https://api.meta.ai/v1', only: /muse/i, first: [/spark/, /./] },
  custom: { name: '연결한 AI', kind: 'key', url: '', first: [/./] },
};

/** 붙여 넣은 주소를 확인합니다. 키가 새지 않게 https 이거나 이 Mac 안의 주소만 받습니다. */
function address(text) {
  let url;
  try { url = new URL(String(text).trim()); } catch { throw trouble('other', '주소를 확인해 주세요. https로 시작해야 해요.'); }
  const here = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || !(url.protocol === 'https:' || (here && url.protocol === 'http:'))) throw trouble('other', '주소는 https로 시작하거나 이 Mac 안의 주소(localhost)여야 해요.');
  return (url.origin + url.pathname).replace(/\/+(chat\/completions|models)?\/*$/, '');
}

/** 요청이 닿지 못하면 다음 길로 다시 보냅니다. 답이 온 뒤의 오류는 다시 보내지 않습니다. */
async function send(ways, url, init, name) {
  let last;
  for (const get of ways) {
    try {
      const res = await get(url, { ...init, redirect: 'error', cache: 'no-store' });
      if (res.ok) return res;
      const body = await res.text().catch(() => '');
      let message = body;
      try {
        const data = JSON.parse(body);
        message = [data].flat()[0]?.error?.message ?? body;
      } catch {}
      if ([401, 403].includes(res.status) || /api key/i.test(message)) throw trouble('key', `${name}가 API 키를 받지 않았어요.`);
      if (res.status === 404) throw trouble('model', `${name}에서 고른 모델을 찾지 못했어요.`);
      throw explain(`${res.status} ${message}`, name);
    } catch (error) {
      if (error.friendly || init.signal?.aborted) throw error;
      last = error;
    }
  }
  throw Object.assign(trouble('network', `${name}에 연결하지 못했어요.`), { cause: last });
}

/** { claude, codex, … } 를 한 모양으로 다룹니다. store(id) 는 키를 두는 자리, config 는 주소를 적어 두는 파일입니다. */
function create({ store, config, ways }) {
  const saved = () => { try { return JSON.parse(fs.readFileSync(config, 'utf8')); } catch { return {}; } };
  const urlOf = id => (id === 'custom' ? saved().custom ?? '' : HOSTED[id].url);
  const keys = new Map();
  const keyOf = async id => {
    if (!keys.has(id)) keys.set(id, await store(id).read());
    return keys.get(id);
  };
  const headers = key => ({ 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) });
  const nameOf = id => (id === 'claude' ? 'Claude' : id === 'codex' ? codex.name : id === 'grok' ? grok.name : HOSTED[id].name);

  async function fetchModels(id, url, key, signal) {
    const { name, only } = HOSTED[id];
    const res = await send(ways, url + '/models', { headers: headers(key), signal: AbortSignal.any([AbortSignal.timeout(20_000), ...(signal ? [signal] : [])]) }, name);
    const data = await res.json().catch(() => null);
    if (!Array.isArray(data?.data)) throw trouble('other', `${name}의 모델 목록을 읽지 못했어요. 주소를 확인해 주세요.`);
    return data.data.map(m => String(m.id).replace(/^models\//, '')).filter(m => chat(m) && (!only || only.test(m))).slice(0, 200).map(value => ({ value, label: value }));
  }
  /** 처음 쓸 모델. 이름을 앱에 못 박지 않고 받은 목록에서 고릅니다. */
  const pick = (id, models) => {
    for (const like of HOSTED[id]?.first ?? []) {
      const found = models.filter(m => like.test(m.value));
      if (found.length) return found.map(m => m.value).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))[0];
    }
    return '';
  };

  /** 쓸 수 있는지. code 가 비어 있으면 연결된 것입니다. */
  async function state(id, signal) {
    if (id === 'claude') {
      const text = await claude.status(signal);
      return text === claude.CONNECTED ? { ok: true } : { ok: false, code: /설치/.test(text) ? 'install' : 'login' };
    }
    if (HOSTED[id]) {
      if (id === 'custom' ? urlOf(id) : await keyOf(id)) return { ok: true, url: id === 'custom' ? urlOf(id) : undefined };
      return { ok: false, code: 'key' };
    }
    const one = { codex, grok }[id];
    const command = one.command();
    if (!command) return { ok: false, code: 'install' };
    return (await one.signed(command, signal)) ? { ok: true } : { ok: false, code: 'login' };
  }

  const IDS = ['claude', 'codex', 'grok', ...Object.keys(HOSTED)];
  const check = id => { if (!IDS.includes(id)) throw trouble('other', '고를 수 없는 AI예요.'); };
  return {
    state: async (id, signal) => {
      check(id);
      try { return await state(id, signal); } catch { return { ok: false, code: 'store' }; }
    },
    async models(id, signal) {
      check(id);
      if (id === 'claude') return { models: [], first: 'sonnet' };
      if (HOSTED[id]) {
        const models = await fetchModels(id, urlOf(id), await keyOf(id), signal);
        return { models, first: pick(id, models) };
      }
      const one = { codex, grok }[id];
      const command = one.command();
      // 비워 두면 그 프로그램이 권하는 모델을 씁니다.
      return { models: command ? await one.models(command, signal).catch(() => []) : [], first: '' };
    },
    /** 키를 확인한 뒤에만 저장합니다. value 가 null 이면 지웁니다. */
    async key(id, value, url) {
      if (!HOSTED[id]) throw trouble('other', '키를 쓰지 않는 AI예요.');
      if (value === null) {
        await store(id).remove();
        keys.delete(id);
        if (id === 'custom') fs.rmSync(config, { force: true });
        return { models: [], first: '' };
      }
      const key = String(value ?? '').replace(/[\s\u200b-\u200f\u2060\ufeff"'`]/g, '').replace(/^Bearer/i, '');
      if (key && !/^[\x21-\x7e]{8,1024}$/.test(key)) throw trouble('key', '키의 모양이 달라요. 다시 복사해 주세요.');
      if (!key && id !== 'custom') throw trouble('key', '키를 붙여 넣어 주세요.');
      const to = id === 'custom' ? address(url) : urlOf(id);
      const models = await fetchModels(id, to, key);
      if (!models.length) throw trouble('model', '쓸 수 있는 모델이 없어요. 키의 권한을 확인해 주세요.');
      if (key) await store(id).write(key);
      else await store(id).remove();
      keys.set(id, key);
      if (id === 'custom') fs.writeFileSync(config, JSON.stringify({ custom: to }), { mode: 0o600 });
      return { models, first: pick(id, models) };
    },
    async ask(id, prompt, signal, model, onText, pictures = []) {
      check(id);
      checkPictures(pictures);
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 500_000) throw trouble('other', '보낼 글의 길이를 확인해 주세요.');
      if (id === 'claude') return claude.ask(prompt, signal, model || 'sonnet', onText, undefined, pictures);
      // 모델 이름이 명령의 다른 옵션으로 읽히지 않게 합니다.
      if (model && !/^[\w][\w.:/@+-]{0,120}$/.test(model)) throw trouble('model', '모델 이름을 확인해 주세요.');
      const name = nameOf(id);
      if (!HOSTED[id]) {
        const one = { codex, grok }[id];
        const now = await state(id, signal);
        if (!now.ok) throw trouble(now.code, now.code === 'install' ? `이 Mac에서 ${josa(name, ['을', '를'])} 찾지 못했어요.` : `${name}에 로그인해 주세요.`);
        return one.ask(one.command(), prompt, signal, model, onText, pictures);
      }
      const url = urlOf(id);
      const key = await keyOf(id).catch(() => { throw trouble('key', '저장해 둔 키를 읽지 못했어요.'); });
      if (!url || (!key && id !== 'custom')) throw trouble('key', `설정에서 ${name}를 연결해 주세요.`);
      const use = model || pick(id, await fetchModels(id, url, key, signal));
      const limit = AbortSignal.timeout(LONG);
      const both = AbortSignal.any([limit, signal]);
      try {
        const res = await send(ways, url + '/chat/completions', { method: 'POST', headers: headers(key), signal: both, body: JSON.stringify({ model: use, stream: true, messages: [{ role: 'user', content: !pictures.length ? prompt : [
          ...pictures.flatMap((p, i) => [{ type: 'text', text: `그림 ${p.id ?? i + 1}` }, { type: 'image_url', image_url: { url: `data:${p.type};base64,${Buffer.from(p.bytes).toString('base64')}` } }]),
          { type: 'text', text: prompt },
        ] }] }) }, name);
        const text = await collect(res, name, onText);
        if (!text.trim()) throw trouble('other', `${name}의 답이 비어 있어요.`);
        return text;
      } catch (error) {
        if (signal.aborted) throw trouble('stop', '요청을 멈췄어요.');
        if (limit.aborted) throw trouble('timeout', '답이 너무 길거나 오래 걸려서 멈췄어요.');
        if (pictures.length && error.code === 'other' && /image|vision|multimodal|modalit/i.test(error.message)) throw trouble('model', `${name}에서 고른 모델은 그림을 보지 못해요.`);
        throw error.friendly ? error : Object.assign(trouble('network', `${name}와의 연결이 끊겼어요.`), { cause: error });
      }
    },
  };
}

/** data: 줄로 오는 답을 모읍니다. 조각을 모르는 곳은 JSON 하나로 답합니다. */
async function collect(res, name, onText) {
  let rest = '';
  let text = '';
  let size = 0;
  const take = line => {
    if (!line.startsWith('data:')) return;
    let data;
    try { data = JSON.parse(line.slice(5)); } catch { return; }
    if (data.error) throw explain(String(data.error.message ?? data.error), name);
    const add = data.choices?.[0]?.delta?.content;
    if (typeof add === 'string' && add) onText?.((text += add));
  };
  const decoder = new TextDecoder();
  for await (const chunk of res.body) {
    if ((size += chunk.length) > 20_000_000) throw trouble('timeout', '답이 너무 길어서 멈췄어요.');
    rest += decoder.decode(chunk, { stream: true });
    if (/json/.test(res.headers.get('content-type') ?? '')) continue;
    const rows = rest.split(/\r?\n/);
    rest = rows.pop();
    rows.forEach(take);
  }
  if (!text && /^\s*\{/.test(rest)) {
    try { return String(JSON.parse(rest).choices?.[0]?.message?.content ?? ''); } catch {}
  }
  take(rest);
  return text;
}

module.exports = { create, codex, grok, address };
