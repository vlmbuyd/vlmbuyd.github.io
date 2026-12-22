// 소개 페이지의 쪽지(src/data/about.ts 의 SAID)가 글쓴이의 글에 있는 문장 그대로인지 봅니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SAID } from '../src/data/about.ts';

const root = path.resolve(import.meta.dirname, '..');
const plain = (v) => v.replace(/==|\(\(|\)\)|\*\*|\\$/gm, '').replace(/\s+/g, ' ');

test('쪽지의 문장은 글과 일기에 그대로 있습니다', () => {
  const posts = fs.readdirSync(path.join(root, 'content/posts'), { recursive: true });
  for (const { post, diary, line } of SAID) {
    const file = diary ? `content/notebook/${diary}.md` : `content/posts/${posts.find((f) => path.basename(f) === `${post}.md`)}`;
    assert.ok(fs.existsSync(path.join(root, file)), `${post ?? diary} 글이 없습니다`);
    assert.ok(plain(fs.readFileSync(path.join(root, file), 'utf8')).includes(plain(line)), `${file} 에 "${line}" 이 없습니다`);
  }
});
