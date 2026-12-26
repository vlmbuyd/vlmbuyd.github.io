// 업데이트용 zip 을 만듭니다.
// 0.4.7까지 설치된 앱은 압축을 푼 폴더에서 Blog.app 만 찾습니다. 그래서 새 앱을 zip 안에서만 예전 폴더 이름으로 담습니다.
// 담긴 앱은 6log 그대로이고(폴더 이름은 서명에 들어가지 않습니다), 처음 켜질 때 6log.app 으로 이름을 바꿉니다(update.cjs 의 settle).
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { version } = require('./package.json');

const work = fs.mkdtempSync(path.join(os.tmpdir(), '6log-'));
const app = path.join(work, 'Blog.app');
const zip = path.join(__dirname, `dist/blog-editor-${version}-arm64.zip`);
execFileSync('/usr/bin/ditto', [path.join(__dirname, 'dist/mac-arm64/6log.app'), app]);
fs.rmSync(zip, { force: true });
execFileSync('/usr/bin/ditto', ['-c', '-k', '--keepParent', app, zip]);
execFileSync('/bin/rm', ['-rf', work]);
