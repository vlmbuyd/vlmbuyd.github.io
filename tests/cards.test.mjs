/** 같은 글의 태그가 카드마다 다르게 보이지 않는지 봅니다. 실제 화면의 크기는 scripts/check-cards.mjs 가 잽니다. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import matter from 'gray-matter';
import { CARD_TAG_MAX, CARD_TAG_WIDTH, cardTags, tagWidth } from '../src/lib/cardTags.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const posts = readdirSync(join(root, 'content/posts'), { recursive: true })
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ f, data: matter(readFileSync(join(root, 'content/posts', f), 'utf8')).data }));

test('글의 태그는 머리말의 tags 한 곳에만 적는다', () => {
  const extra = posts.filter(({ data }) => Object.keys(data).some((k) => /tags$/i.test(k) && k !== 'tags')).map(({ f }) => f);
  assert.deepEqual(extra, [], '태그를 tags 한 곳으로 모아 주세요.\n' + extra.join('\n'));
});

test('작은 카드의 태그는 그 글의 tags 에서만 고르고, 그림 옆에 들어갈 만큼 짧다', () => {
  for (const { f, data } of posts) {
    const picked = cardTags(data.tags ?? [], data.title);
    assert.ok(picked.length <= CARD_TAG_MAX, f);
    for (const t of picked) {
      assert.ok(data.tags.includes(t), `${f}: ${t}`);
      assert.ok(tagWidth(t) <= CARD_TAG_WIDTH, `${f}: ${t}`);
    }
  }
});

test('작은 카드는 분야, 제목에 있는 말, 시리즈 이름을 건너뛰고 핵심인 말부터 고른다', () => {
  assert.deepEqual(cardTags(['네트워크', 'DNS', 'TCP', '브라우저'], 'www.google.com을 주소창에 입력하면'), ['DNS', 'TCP']);
  assert.deepEqual(cardTags(['성능 최적화', 'Debounce', '검색'], 'Debounce를 활용한 검색 성능 개선'), []);
  assert.deepEqual(cardTags(['knot', '의사결정', '팀 협업'], '모두의 일'), ['의사결정', '팀 협업']);
  assert.deepEqual(cardTags(['React', '아주아주아주 길어서 잘리는 태그', '상태'], '글'), ['상태']);
});

test('처음 화면과 목록은 글의 그림이나 색을 따로 정하지 않는다', () => {
  const home = readFileSync(join(root, 'src/app/page.tsx'), 'utf8');
  assert.doesNotMatch(home, /PICK_ART|art: \{ \.\.\./);
});
