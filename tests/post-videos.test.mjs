/** 글 맨 위에서 재생되는 영상(src/data/post-videos.ts)이 있는 글을 가리키고, 그 글에 같은 영상의 링크와 표지로 쓸 사진이 있는지 봅니다. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const at = (path) => new URL(`../${path}`, import.meta.url);
const rows = [...readFileSync(at('src/data/post-videos.ts'), 'utf8').matchAll(/^ {2}'([^']+)': \{ youtube: '([^']+)'/gm)];
const files = readdirSync(at('content/posts/'), { recursive: true }).filter((f) => f.endsWith('.md'));

test('영상을 붙인 글에는 같은 영상의 링크와 맨 위 사진이 있습니다', () => {
  assert.ok(rows.length > 0);
  for (const [, slug, youtube] of rows) {
    const file = files.find((f) => f.normalize('NFC').endsWith(`/${slug.normalize('NFC')}.md`));
    assert.ok(file, `없는 글: ${slug}`);
    const body = readFileSync(at(`content/posts/${file.split('/').map(encodeURIComponent).join('/')}`), 'utf8').replace(/^---[\s\S]*?\n---\n/, '');
    assert.ok(body.includes(youtube), `${slug}: 본문에 영상 링크가 없습니다`);
    assert.match(body.trim().split('\n')[0], /<img|!\[/, `${slug}: 맨 위에 사진이 없습니다`);
  }
});
