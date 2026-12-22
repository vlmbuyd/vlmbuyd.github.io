// 쓰는 글을 평범한 마크다운 파일로도 남깁니다. 앱을 지우거나 저장소가 망가져도 글은 남습니다.
const fs = require('node:fs');
const path = require('node:path');

const ID = /^[a-z0-9-]{6,40}$/i;
const IMAGE = /^[a-z0-9-]{6,40}\.(webp|jpg|png|gif|svg|bin)$/i;
const IMAGES = '그림';

const safe = title => title.normalize('NFC').replace(/[\\/:*?"<>|#%\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+/, '').slice(0, 60).trim() || '제목 없음';

function previous(root, id) {
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).filter(name => name.endsWith(` ${id}.md`));
}

/** 글 하나를 `제목 글번호.md` 로 씁니다. 제목이 바뀌면 파일 이름도 따라 바뀝니다. 아직 없는 그림 이름을 돌려줍니다. */
function save(root, note) {
  const { id, title, text, images = [] } = note ?? {};
  if (!ID.test(id ?? '') || typeof title !== 'string' || typeof text !== 'string' || !Array.isArray(images) || !images.every(name => IMAGE.test(name))) throw new Error('보관할 글의 모양이 달라요.');
  fs.mkdirSync(root, { recursive: true });
  const name = `${safe(title)} ${id}.md`;
  const file = path.join(root, name);
  fs.writeFileSync(file + '.tmp', text);
  fs.renameSync(file + '.tmp', file);
  for (const old of previous(root, id)) if (old.normalize('NFC') !== name.normalize('NFC')) fs.rmSync(path.join(root, old));
  return images.filter(image => !fs.existsSync(path.join(root, IMAGES, image)));
}

function image(root, name, bytes) {
  if (!IMAGE.test(name) || !(bytes instanceof Uint8Array)) throw new Error('보관할 그림의 모양이 달라요.');
  fs.mkdirSync(path.join(root, IMAGES), { recursive: true });
  fs.writeFileSync(path.join(root, IMAGES, name), bytes);
}

/** 지운 글은 바로 없애지 않고 휴지통으로 보냅니다. */
async function remove(root, id, trash) {
  if (!ID.test(id ?? '')) return;
  for (const name of previous(root, id)) await trash(path.join(root, name));
}

module.exports = { save, image, remove, IMAGES };
