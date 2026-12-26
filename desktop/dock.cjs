// 독에 고정해 둔 예전 Blog 아이콘을 6log로 바꿉니다. 앱 파일의 이름이 바뀌어도 독의 고정 자리는 예전 경로를 그대로 가리키기 때문입니다.
// 우리 앱의 예전 자리를 가리키는 칸만 고치고, 다른 아이콘은 건드리지 않습니다.
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const tileUrl = (app) => `file://${encodeURI(app)}/`;

async function repin(old, now, exec = run) {
  const { stdout } = await exec('/usr/bin/defaults', ['read', 'com.apple.dock', 'persistent-apps']);
  if (!stdout.includes(tileUrl(old))) return false;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), '6log-dock-'));
  const file = path.join(dir, 'dock.plist');
  const buddy = (command) => exec('/usr/libexec/PlistBuddy', ['-c', command, file]);
  try {
    await exec('/usr/bin/defaults', ['export', 'com.apple.dock', file]);
    const urls = [];
    for (let i = 0; i < 200; i++) {
      // 묶음이나 빈칸에는 주소가 없으므로, 칸이 있는지부터 봅니다.
      if (!(await buddy(`Print :persistent-apps:${i}:tile-type`).catch(() => null))) break;
      urls.push(await buddy(`Print :persistent-apps:${i}:tile-data:file-data:_CFURLString`).then((r) => r.stdout.trim(), () => ''));
    }
    let pinned = urls.includes(tileUrl(now));
    let changed = false;
    // 지우면 뒤 칸의 번호가 당겨지므로 뒤에서부터 봅니다.
    for (let i = urls.length - 1; i >= 0; i--) {
      if (urls[i] !== tileUrl(old)) continue;
      const tile = `:persistent-apps:${i}`;
      if (pinned) await buddy(`Delete ${tile}`);
      else {
        await buddy(`Set ${tile}:tile-data:file-data:_CFURLString ${tileUrl(now)}`);
        await buddy(`Set ${tile}:tile-data:file-label ${path.basename(now, '.app')}`).catch(() => {});
        // 예전 파일을 기억하는 책갈피와, 예전 아이콘을 기억하는 번호와 날짜입니다. 남겨 두면 독이 예전 자리로 돌아가거나 예전 그림을 보여 줍니다.
        for (const key of ['tile-data:book', 'GUID', 'tile-data:file-mod-date', 'tile-data:parent-mod-date']) await buddy(`Delete ${tile}:${key}`).catch(() => {});
        pinned = true;
      }
      changed = true;
    }
    if (!changed) return false;
    await exec('/usr/bin/defaults', ['import', 'com.apple.dock', file]);
    // 그냥 끄면 독이 기억하던 예전 자리를 다시 적고 꺼지므로, 적을 틈 없이 끕니다. Mac이 곧바로 다시 켭니다.
    await exec('/usr/bin/killall', ['-KILL', 'Dock']);
    return true;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = { repin };
