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
sharp(path.join(root, 'apple-touch-icon.png')).resize(1024, 1024).toFile(path.join(build, 'icon.png'))
  .catch(error => { console.error(error); process.exitCode = 1; });
