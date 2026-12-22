const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const { homedir } = require('node:os');
const path = require('node:path');

function executable() {
  return ['.local/bin', '.claude/local', '.npm-global/bin', '.volta/bin', '.bun/bin'].map(dir => path.join(homedir(), dir, 'claude'))
    .concat('/opt/homebrew/bin/claude', '/usr/local/bin/claude')
    .find(file => existsSync(file));
}

const MODELS = ['sonnet', 'opus', 'haiku', 'fable'];

// Finder에서 실행해도 같은 계정을 사용한다. 셸, API 키, 외부 도구를 넘기지 않는다.
function run(command, args, input, signal, timeout) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: homedir(), signal, timeout,
      env: { HOME: homedir(), USER: process.env.USER, LANG: 'en_US.UTF-8', PATH: path.dirname(command) + ':/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin' },
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    let output = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      output += chunk;
      if (output.length > 2_000_000) child.kill();
    });
    child.once('error', () => reject(new Error(signal?.aborted ? '요청을 멈췄어요.' : 'Claude Code를 실행할 수 없어요.')));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
    child.once('close', (code, killed) => {
      if (killed) return reject(new Error('Claude Code 응답이 너무 길거나 시간이 초과됐어요.'));
      try {
        const data = JSON.parse(output);
        if (code || data.is_error) throw new Error(typeof data.result === 'string' ? data.result.slice(0, 200) : '');
        resolve(data);
      } catch (error) {
        const why = error instanceof SyntaxError ? '' : error.message;
        reject(new Error('Claude Code에서 응답을 받지 못했어요. 로그인과 사용 한도를 확인해 주세요.' + (why && ` (${why})`)));
      }
    });
  });
}

async function status(signal, command = executable()) {
  if (!command) return 'Claude Code를 설치해 주세요.';
  try {
    const info = await run(command, ['auth', 'status', '--json'], '', signal, 12000);
    if (info.loggedIn && info.authMethod === 'claude.ai') return '연결됨';
  } catch {}
  return '터미널에서 claude auth login으로 Claude 계정에 로그인해 주세요.';
}

async function ask(prompt, signal, model = 'sonnet', command = executable()) {
  if (!MODELS.includes(model)) throw new Error('고를 수 없는 모델이에요.');
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 500000) throw new Error('보낼 글의 길이를 확인해 주세요.');
  const state = await status(signal, command);
  if (state !== '연결됨') throw new Error(state);
  const data = await run(command, [
    '-p', '--model', model, '--safe-mode', '--tools', '', '--strict-mcp-config', '--no-session-persistence', '--output-format', 'json',
  ], prompt, signal, 240000);
  if (typeof data.result !== 'string' || !data.result.trim()) throw new Error('Claude Code의 답이 비어 있어요.');
  return data.result;
}

module.exports = { ask, status, MODELS };
