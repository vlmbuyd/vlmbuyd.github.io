/** 카드 왼쪽 아래에 적는 핵심 태그가 그림 옆 칸(약 95px)에 한 줄로 들어가는지 봅니다. 실제 화면은 scripts/check-cards.mjs 가 잽니다. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import matter from 'gray-matter';

/** 한글 한 글자를 1로 친 너비. 6.5를 넘으면 좁은 칸에서 잘립니다. "장송의 프리렌"(6.4)까지 들어갑니다. */
const LIMIT = 6.5;
const width = (text) => [...text].reduce((sum, c) => sum + (c === ' ' ? 0.4 : c.charCodeAt(0) < 128 ? 0.55 : 1), 0);

test('핵심 태그는 카드 그림 옆에 들어갈 만큼 짧다', () => {
  const dir = fileURLToPath(new URL('../content/posts/', import.meta.url));
  const long = readdirSync(dir, { recursive: true })
    .filter((f) => f.endsWith('.md'))
    .flatMap((f) => (matter(readFileSync(join(dir, f), 'utf8')).data.coreTags ?? []).filter((t) => width(t) > LIMIT).map((t) => `${f}: ${t}`));
  assert.deepEqual(long, [], '핵심 태그를 더 짧은 말로 바꿔 주세요.\n' + long.join('\n'));
});
