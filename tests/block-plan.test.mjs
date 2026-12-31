// AI가 블록과 그림에 한 일을 글로 옮기고 되돌리는 계산
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { blocksOf, carry, picturesOf, planBlocks, readable, stored, swapPictures, wantedPictures } from '../src/app/studio/write/lib/blockPlan.ts';
import { splitPost } from '../src/app/studio/write/lib/frontmatter.ts';
import { docToMarkdown, markdownToDoc } from '../src/app/studio/write/lib/markdown.ts';
import { photoComment } from '../src/lib/photoLayout.ts';

const cut = (md) => blocksOf(markdownToDoc(md));
/** carry 가 정한 대로 지금 글에 넣어 봅니다. */
const put = (before, after, now) => {
  const { changes, missed } = carry(before, after, now);
  const out = [...now];
  for (const c of [...changes].reverse()) out.splice(c.from, c.to - c.from, ...c.blocks);
  return { out, missed };
};

test('블록 번호는 바뀌기 전의 글을 가리키고, 여러 일을 한 번에 한다', () => {
  const asked = cut('# 제목\n\n하나\n\n- 가\n- 나\n\n둘\n\n셋');
  assert.equal(asked.length, 5);
  const { blocks, dropped } = planBlocks(asked, [
    { do: 'replace', from: 3, to: 3, markdown: '| 표 |\n| --- |\n| 가 |' },
    { do: 'move', from: 5, to: 5, after: 0 },
    { do: 'delete', from: 4, to: 4 },
    { do: 'insert', after: 2, markdown: '새 글\n\n또 새 글' },
  ]);
  assert.equal(dropped, 0);
  assert.deepEqual(blocks.map((b) => b.split('\n')[0]), ['셋', '# 제목', '하나', '새 글', '또 새 글', '| 표 |']);
});

test('없는 블록, 지어낸 그림, 겹치는 일, 지키기로 한 문장을 건드리는 일은 하지 않는다', () => {
  const asked = ['하나', '지킬 문장입니다.', '![x](draft-image:abc)'];
  const { blocks, dropped } = planBlocks(asked, [
    { do: 'delete', from: 9, to: 9 },
    { do: 'delete', from: 2, to: 2 },
    { do: 'replace', from: 3, to: 3, markdown: '![x](draft-image:zzz)' },
    { do: 'replace', from: 1, to: 1, markdown: '한 번' },
    { do: 'delete', from: 1, to: 1 },
  ], ['지킬 문장입니다.']);
  assert.deepEqual(blocks, ['한 번', ...asked.slice(1)]);
  assert.equal(dropped, 4);
});

test('그 사이에 고친 블록은 그대로 두고 나머지만 바꾸며, 거꾸로 넣으면 되돌아온다', () => {
  const before = ['a', 'b', 'c', 'd'];
  const after = ['a', 'B', 'C', 'new', 'd'];
  assert.deepEqual(put(before, after, before), { out: after, missed: 0 });
  assert.deepEqual(put(after, before, after), { out: before, missed: 0 });
  // 앞에 새 글을 쓰고 끝을 고쳤어도 바꿀 자리는 그대로 찾습니다.
  assert.deepEqual(put(before, after, ['x', 'a', 'b', 'c', 'd!']).out, ['x', 'a', 'B', 'C', 'new', 'd!']);
  const swap = put(before, ['a', 'B', 'C', 'd'], ['a', 'b?', 'c', 'd']);
  assert.deepEqual(swap, { out: ['a', 'b?', 'C', 'd'], missed: 1 });
  assert.deepEqual(put(['a'], ['a', 'z'], ['a?']), { out: ['a?', 'z'], missed: 0 });
  assert.deepEqual(put(['<br/>'], ['새 글'], ['<br/>']).out, ['새 글']);
});

test('그림은 번호를 붙여 세고, 새 그림으로 바꿔도 크기와 한마디는 남는다', () => {
  const photo = photoComment({ width: 60, caption: '한마디', crop: { x: 1, y: 1, width: 50, height: 50 } });
  const blocks = cut(`글\n\n![하나](draft-image:abc)${photo}\n![둘](/images/b.webp)\n\n![하나](draft-image:abc)`);
  assert.deepEqual(picturesOf(blocks).map((p) => [p.id, p.src, p.block]), [['g1', 'draft-image:abc', 2], ['g2', '/images/b.webp', 2]]);
  const next = swapPictures(blocks, [{ from: 'draft-image:abc', to: 'draft-image:new', reshaped: false }]);
  assert(!next.join().includes('draft-image:abc') && next.join().includes('/images/b.webp'));
  assert.equal(next[1], blocks[1].replace('draft-image:abc', 'draft-image:new'));
  const cropped = swapPictures(blocks, [{ from: 'draft-image:abc', to: 'draft-image:new', reshaped: true }])[1];
  assert(readable(cropped).includes('한마디') && !readable(cropped).includes('crop'));
  assert.equal(stored(readable(blocks[1])), blocks[1]);
  assert.deepEqual(wantedPictures(picturesOf(blocks), '회사 이름 가려 줘'), ['g1', 'g2']);
  assert.deepEqual(wantedPictures(picturesOf(blocks), '어떤 뜻이야?', '![둘](/images/b.webp)'), ['g2']);
  assert.deepEqual(wantedPictures(picturesOf(blocks), '첫 문장 줄여 줘'), []);
});

test('올라간 글을 모두 블록으로 나눴다 합쳐도 그대로다', () => {
  const root = new URL('../content/posts/', import.meta.url);
  for (const file of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.md'))) {
    const blocks = cut(splitPost(readFileSync(new URL(file, root), 'utf8')).body);
    for (const md of blocks) assert.equal(docToMarkdown(markdownToDoc(md)).trim(), md, file);
    assert.deepEqual(planBlocks(blocks, []).blocks, blocks);
    assert.deepEqual(carry(blocks, blocks, blocks), { changes: [], missed: 0 });
  }
});
