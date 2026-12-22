/** 글을 다 읽은 자리의 추천(src/data/related.ts)이 있는 글만 가리키고, 공부 노트를 추천하지 않는지 봅니다. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const at = (p) => fileURLToPath(new URL('../' + p, import.meta.url));
const kind = new Map(
  readdirSync(at('content/posts'), { recursive: true })
    .filter((f) => f.endsWith('.md'))
    .map((f) => [basename(f, '.md').normalize('NFC'), f.split('/')[0]]),
);
const rows = [...readFileSync(at('src/data/related.ts'), 'utf8').matchAll(/^ {2}'([^']+)': \[(.*)\],$/gm)].map((m) => [m[1], [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1])]);

test('추천은 있는 블로그 글만 가리킨다', () => {
  assert.ok(rows.length > 0);
  for (const [from, picks] of rows) {
    assert.ok(kind.has(from), `없는 글입니다: ${from}`);
    assert.ok(picks.length >= 1 && picks.length <= 3, `추천은 한 편에서 세 편까지입니다: ${from}`);
    for (const to of picks) {
      assert.ok(kind.has(to), `없는 글을 추천합니다: ${from} → ${to}`);
      assert.notEqual(to, from, `자기 자신을 추천합니다: ${from}`);
      assert.notEqual(kind.get(to), 'study', `공부 노트는 추천하지 않습니다: ${from} → ${to}`);
    }
  }
});
