/** 같은 글의 태그가 카드마다 다르게 보이지 않는지 봅니다. 실제 화면의 크기는 scripts/check-cards.mjs 가 잽니다. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import matter from 'gray-matter';
import { CARD_TAG_WIDTH, cardTags, mainTags, tagWidth } from '../src/lib/cardTags.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const posts = readdirSync(join(root, 'content/posts'), { recursive: true })
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ f, data: matter(readFileSync(join(root, 'content/posts', f), 'utf8')).data }));

test('글의 태그는 머리말의 tags 한 곳에만 적는다', () => {
  const extra = posts.filter(({ data }) => Object.keys(data).some((k) => /tags$/i.test(k) && k !== 'tags')).map(({ f }) => f);
  assert.deepEqual(extra, [], '태그를 tags 한 곳으로 모아 주세요.\n' + extra.join('\n'));
});

test('큰 카드에 늘 두 개를 달 수 있게 블로그 글에는 태그가 두 개 이상 있다', () => {
  const few = posts.filter(({ data }) => data.category !== 'study' && !data.draft && mainTags(data.tags ?? []).length !== 2).map(({ f }) => f);
  assert.deepEqual(few, [], '태그를 두 개 이상 적어 주세요.\n' + few.join('\n'));
});

test('작은 카드의 태그는 그 글의 큰 카드에 달린 태그에서만 고르고, 그림 옆에 들어갈 만큼 짧다', () => {
  for (const { f, data } of posts) {
    for (const t of cardTags(data.tags ?? [], data.title)) {
      assert.ok(mainTags(data.tags).includes(t), `${f}: ${t}`);
      assert.ok(tagWidth(t) <= CARD_TAG_WIDTH, `${f}: ${t}`);
    }
  }
});

test('작은 카드는 제목에 있는 말, 시리즈 이름, 너무 넓은 말을 뺀다', () => {
  assert.deepEqual(cardTags(['네트워크', 'DNS', 'TCP'], 'www.google.com을 주소창에 입력하면'), ['네트워크', 'DNS']);
  assert.deepEqual(cardTags(['성능 최적화', 'Debounce', '검색'], 'Debounce를 활용한 검색'), ['성능 최적화']);
  assert.deepEqual(cardTags(['knot', '의사결정', '팀 협업'], '모두의 일'), ['의사결정']);
  assert.deepEqual(cardTags(['회고', '아주아주아주 길어서 잘리는 태그', '상태'], '글'), []);
});

test('처음 화면과 목록은 글의 그림이나 색을 따로 정하지 않는다', () => {
  const home = readFileSync(join(root, 'src/app/page.tsx'), 'utf8');
  assert.doesNotMatch(home, /PICK_ART|art: \{ \.\.\./);
});
