const { spawn } = require('node:child_process');
const { existsSync, readdirSync } = require('node:fs');
const { homedir } = require('node:os');
const path = require('node:path');

/** Finder 에서 켠 앱은 터미널의 PATH 를 모릅니다. 흔히 설치되는 자리를 차례로 찾습니다. */
function find(name, more = []) {
  const node = path.join(homedir(), '.nvm/versions/node');
  const nvm = existsSync(node) ? readdirSync(node).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).map(v => path.join(node, v, 'bin')) : [];
  return ['.local/bin', '.claude/local', '.npm-global/bin', '.volta/bin', '.bun/bin'].map(dir => path.join(homedir(), dir))
    .concat('/opt/homebrew/bin', '/usr/local/bin', nvm).map(dir => path.join(dir, name)).concat(more)
    .find(file => existsSync(file));
}
const executable = () => find('claude');

const MODELS = ['sonnet', 'opus', 'haiku', 'fable'];

const LIMIT = '이번에 쓸 수 있는 만큼 다 썼어요.';
/** 화면에서 무엇을 하면 되는지 알려 줄 수 있게, 까닭을 code 로 나눕니다. */
function trouble(code, message) {
  return Object.assign(new Error(message), { code, friendly: true });
}
function explain(text, name = 'Claude') {
  const why = text.replace(/\s+/g, ' ').trim().slice(0, 200);
  const tail = why && ` (${why})`;
  if (/usage limit|rate.?limit|insufficient.{0,12}(quota|credit|balance|fund)|quota exceeded|exceeded your .*quota|limit (reached|exceeded)|hit your .*limit|out of .*(usage|credit)|\b429\b/i.test(text)) return trouble('limit', LIMIT + tail);
  if (/log ?in|logged out|authenticat|unauthorized|oauth|api key|\b401\b/i.test(text)) return trouble('login', `${name}에 다시 로그인해 주세요.`);
  if (/ENOTFOUND|ECONN|ETIMEDOUT|EAI_AGAIN|network|connection|fetch failed|overloaded|\b5(00|02|03|29)\b/i.test(text)) return trouble('network', `${name}에 연결하지 못했어요.` + tail);
  return trouble('other', `${name}에서 응답을 받지 못했어요.` + tail);
}

// Finder에서 실행해도 같은 계정을 사용한다. 셸, API 키, 외부 도구를 넘기지 않는다.
// onLine 을 주면 한 줄씩 오는 JSON 을 바로 넘기고, 마지막 result 줄을 답으로 돌려준다.
// plain 은 Claude 가 아닌 프로그램에 쓴다. 답의 모양을 따지지 않고 나온 글을 그대로 돌려주고, 실패하면 까닭을 why 에 담는다.
function run(command, args, input, signal, timeout, { onLine, plain = false, name = 'Claude Code', cwd = homedir() } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd, signal, timeout,
      env: { HOME: homedir(), USER: process.env.USER, LANG: 'en_US.UTF-8', PATH: path.dirname(command) + ':/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin' },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let output = '';
    let size = 0;
    let errors = '';
    let result = null;
    const line = text => {
      let data;
      try { data = JSON.parse(text); } catch { return; }
      if (!plain && data?.type === 'result') result = data;
      else onLine(data);
    };
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      size += chunk.length;
      // 조각조각 오는 답은 한 줄마다 군더더기가 붙어 훨씬 깁니다.
      if (size > (onLine ? 60_000_000 : 2_000_000)) return void child.kill();
      output += chunk;
      if (!onLine) return;
      const lines = output.split('\n');
      output = lines.pop();
      lines.forEach(line);
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', chunk => { if (errors.length < 4000) errors += chunk; });
    child.once('error', () => reject(signal?.aborted ? trouble('stop', '요청을 멈췄어요.') : trouble('install', `${name === 'Grok' ? 'Grok을' : name + '를'} 실행할 수 없어요.`)));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
    child.once('close', (code, killed) => {
      if (killed) return reject(trouble('timeout', '답이 너무 길거나 오래 걸려서 멈췄어요.'));
      if (plain) {
        if (onLine) line(output);
        return code ? reject(Object.assign(trouble('other', name), { why: errors || output })) : resolve(output);
      }
      if (/unknown option/i.test(errors)) return reject(trouble('option', errors.slice(0, 200)));
      if (onLine) line(output);
      else try { result = JSON.parse(output); } catch {}
      if (result && !code && !result.is_error) return resolve(result);
      reject(explain(typeof result?.result === 'string' && result.result ? result.result : errors));
    });
  });
}

const CONNECTED = '연결됨';
const LOGIN = '터미널에서 claude auth login으로 Claude 계정에 로그인해 주세요.';
async function status(signal, command = executable()) {
  if (!command) return 'Claude Code를 설치해 주세요.';
  try {
    const info = await run(command, ['auth', 'status', '--json'], '', signal, 12000);
    if (info.loggedIn && info.authMethod === 'claude.ai') return CONNECTED;
  } catch {}
  return LOGIN;
}

/** onText 를 주면 답이 오는 대로 지금까지의 글을 넘깁니다. pictures 는 함께 보여 줄 그림 [{ type, bytes }] 입니다. */
async function ask(prompt, signal, model = 'sonnet', onText, command = executable(), pictures = []) {
  if (!MODELS.includes(model)) throw trouble('other', '고를 수 없는 모델이에요.');
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 500000) throw trouble('other', '보낼 글의 길이를 확인해 주세요.');
  const state = await status(signal, command);
  if (state !== CONNECTED) throw trouble(command ? 'login' : 'install', state);
  const base = ['-p', '--model', model, '--safe-mode', '--tools', '', '--strict-mcp-config', '--no-session-persistence', '--output-format'];
  const whole = () => run(command, [...base, 'json'], prompt, signal, 240000);
  let text = '';
  // 그림은 글과 함께 한 덩어리로 표준 입력에 넣습니다. 파일을 읽는 도구는 여전히 꺼 둡니다.
  const input = pictures.length ? JSON.stringify({ type: 'user', message: { role: 'user', content: [
    ...pictures.flatMap((p, i) => [{ type: 'text', text: `그림 ${p.id ?? i + 1}` }, { type: 'image', source: { type: 'base64', media_type: p.type, data: Buffer.from(p.bytes).toString('base64') } }]),
    { type: 'text', text: prompt },
  ] } }) + '\n' : prompt;
  const data = await (onText || pictures.length
    ? run(command, [...base, 'stream-json', '--include-partial-messages', '--verbose', ...(pictures.length ? ['--input-format', 'stream-json'] : [])], input, signal, 240000, { onLine: event => {
      const part = event?.type === 'stream_event' ? event.event : null;
      if (part?.type === 'message_start') text = '';
      if (part?.type !== 'content_block_delta' || part.delta?.type !== 'text_delta') return;
      text += part.delta.text;
      onText?.(text);
    } }).catch(error => {
      // 오래된 Claude Code 는 조각으로 주지 못합니다. 다 쓴 뒤 한 번에 받습니다.
      if (error.code !== 'option') throw error;
      if (pictures.length) throw trouble('old', 'Claude Code가 오래되어 그림을 보내지 못했어요.');
      return whole();
    })
    : whole());
  if (typeof data.result !== 'string' || !data.result.trim()) throw trouble('other', 'Claude Code의 답이 비어 있어요.');
  return data.result;
}

module.exports = { ask, status, MODELS, CONNECTED, find, run, trouble, explain };
