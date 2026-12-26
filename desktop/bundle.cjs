const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const root = path.join(__dirname, '../out');
const ui = path.join(__dirname, 'ui');
const build = path.join(__dirname, 'build');
fs.rmSync(ui, { recursive: true, force: true });
for (const file of ['_next/static', 'studio/write/index.html', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'textures', 'photos', 'velog', 'brand', 'img-fallback.svg']) {
  fs.cpSync(path.join(root, file), path.join(ui, file), { recursive: true });
}
fs.mkdirSync(build, { recursive: true });
// 앱 아이콘은 블로그 사이트의 아이콘과 따로 둡니다. icon.svg 를 고치면 icon.png 도 다시 만들어집니다.
sharp(path.join(__dirname, 'icon/icon.svg')).resize(1024, 1024).png().toFile(path.join(build, 'icon.png'))
  .catch(error => { console.error(error); process.exitCode = 1; });
