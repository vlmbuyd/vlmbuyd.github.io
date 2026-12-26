// GitHub 토큰을 Mac의 로그인 키체인에 맡깁니다.
// Electron의 safeStorage 는 쓰지 않습니다. 그 열쇠는 '이 앱 파일'에만 허용되는데, 6log는 Apple 개발자 서명이 없어 업데이트할 때마다
// 다른 앱이 되고 Mac이 매번 암호를 묻습니다. 대신 Mac에 든 security 가 맡고 꺼내게 합니다. 이 프로그램은 앱이 바뀌어도 그대로라 다시 묻지 않습니다.
const { spawn } = require('node:child_process');
const fs = require('node:fs');

const SERVICE = '6log GitHub';
const ACCOUNT = 'vlmbuyd.github.io';
const MISSING = 44;

/** 토큰은 명령줄에 적으면 다른 프로그램이 볼 수 있어 표준 입력으로만 넘깁니다. */
const security = (args, input = '') => new Promise((resolve, reject) => {
  const child = spawn('/usr/bin/security', args, { stdio: ['pipe', 'pipe', 'ignore'] });
  let out = '';
  child.stdout.setEncoding('utf8').on('data', text => { out += text; });
  child.stdin.on('error', () => {});
  child.on('error', reject);
  child.on('close', code => resolve({ code, out: out.trim() }));
  child.stdin.end(input);
});

const item = `-s "${SERVICE}" -a "${ACCOUNT}"`;
function keychain(run = security) {
  const read = async () => {
    const { code, out } = await run(['find-generic-password', '-s', SERVICE, '-a', ACCOUNT, '-w']);
    if (code === MISSING) return '';
    if (code !== 0 || !out) throw new Error(`keychain ${code}`);
    return out;
  };
  return {
    read,
    async write(value) {
      await run(['-i'], `add-generic-password -U ${item} -X ${Buffer.from(value).toString('hex')}\n`);
      if (await read() !== value) throw new Error('keychain write');
    },
    async remove() {
      const { code } = await run(['delete-generic-password', '-s', SERVICE, '-a', ACCOUNT]);
      if (code !== 0 && code !== MISSING) throw new Error(`keychain ${code}`);
    },
  };
}

/** 0.6.0까지 쓰던 자리. 앱을 묶지 않고 개발하거나 검사할 때는 지금도 여기에 두어 쓰는 앱의 토큰을 건드리지 않습니다. */
const file = (path, safe) => ({
  read: async () => (fs.existsSync(path) ? safe.decryptString(fs.readFileSync(path)) : ''),
  async write(value) {
    if (!safe.isEncryptionAvailable()) throw new Error('encryption');
    fs.writeFileSync(path + '.tmp', safe.encryptString(value), { mode: 0o600 });
    fs.renameSync(path + '.tmp', path);
  },
  remove: async () => fs.rmSync(path, { force: true }),
});

/** 예전 자리에 토큰이 남아 있으면 처음 읽을 때 한 번만 새 자리로 옮깁니다. 옮긴 것을 확인한 뒤에 예전 것을 지웁니다. */
const moving = (now, before) => ({
  async read() {
    let value = await now.read();
    if (!value) {
      value = await before.read();
      if (!value) return '';
      await now.write(value);
    }
    await before.remove();
    return value;
  },
  async write(value) {
    await now.write(value);
    await before.remove();
  },
  async remove() {
    await now.remove();
    await before.remove();
  },
});

module.exports = { keychain, file, moving };
