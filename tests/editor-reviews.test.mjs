import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkFrontMatter, joinPost, readMeta, reviewForPost, reviewLabel, reviewPreset, splitPost, writeMeta,
} from '../src/app/studio/write/lib/frontmatter.ts';
import { baseOf, differs, isEmptyDraft } from '../src/app/studio/write/lib/drafts.ts';

const blank = (tab) => ({
  ...readMeta(''), category: 'review', review: reviewPreset('review', tab),
});

test('서재에서 고른 탭만 글 형식을 정하고 본문과 별점은 비워 둔다', () => {
  for (const [tab, kind, label] of [['book', 'book', '서평'], ['screen', 'etc', '감상평']]) {
    const m = blank(tab);
    assert.deepEqual(m.review, { title: '', kind });
    assert.equal(reviewLabel(m.review), label);
    const { frontMatter, body } = splitPost(joinPost(writeMeta(m), ''));
    assert.equal(body, '');
    assert.equal(isEmptyDraft({ frontMatter, title: '', body }), true);
    assert.deepEqual(readMeta(frontMatter).review, m.review);
    const post = reviewForPost({ ...readMeta(frontMatter), title: '한 줄 감상' });
    assert.deepEqual(post, { title: '한 줄 감상', kind });
    assert.equal(m.review.title, '');
  }
  assert.equal(reviewPreset('journal', 'screen'), undefined);
  assert.equal(reviewPreset('review', 'unknown'), undefined);
  assert.equal(reviewPreset('review'), undefined);
  assert.equal(reviewForPost({ ...blank('book'), category: 'article' }), undefined);
  assert.doesNotMatch(writeMeta(readMeta('')), /review|spoiler/);
});

test('작품 정보만 있어도 임시 저장하고 0점과 미선택을 구별한다', () => {
  const meta = blank('screen');
  for (const patch of [{ title: '애니메이션' }, { rating: 0 }]) {
    const frontMatter = writeMeta({ ...meta, review: { ...meta.review, ...patch } });
    assert.equal(isEmptyDraft({ frontMatter, title: '', body: '' }), false);
  }
  for (const kind of ['movie', 'anime', 'drama', 'etc', 'book']) {
    const review = { title: '영화: "여름" #1', kind, rating: 0 };
    const fm = writeMeta({ ...meta, title: '여름을 보고', review, spoiler: true });
    assert.equal(checkFrontMatter(fm), null);
    const reopened = readMeta(fm);
    assert.deepEqual(reviewForPost(reopened), review);
    assert.equal(reopened.spoiler, true);
    const cleared = writeMeta({ ...reopened, review: { ...review, rating: undefined }, spoiler: undefined }, fm);
    assert.doesNotMatch(cleared, /rating:|spoiler:/);
    assert.equal(readMeta(cleared).review.kind, kind);
  }
});

test('기존 글의 작품 정보와 앞머리 형식을 유지하고 별점 변경은 감지한다', () => {
  const fm = [
    'title: 책을 읽고', 'category: review', 'tags: [독서]', 'date: 2026-12-20',
    'photo: /images/book.jpg', 'review:', '  kind: book', '  title: 책 한 권',
    '  rating: 4.5', 'spoiler: true', 'keywords: [소설]',
    'alsoIn:', '  category: journal', '  photo: /photos/mongolia-camels.webp',
  ].join('\n');
  const m = readMeta(fm);
  assert.deepEqual(m.review, { title: '책 한 권', kind: 'book', rating: 4.5 });
  assert.equal(writeMeta(m, fm), fm);
  const base = baseOf({ body: '내용', frontMatter: fm });
  assert.equal(differs(base, '내용', fm), false);
  const changed = writeMeta({ ...m, review: { ...m.review, rating: 5 } }, fm);
  assert.equal(differs(base, '내용', changed), true);
  assert.ok(changed.includes('alsoIn:\n  category: journal\n  photo: /photos/mongolia-camels.webp'));
  assert.equal(checkFrontMatter(changed), null);
  assert.deepEqual(readMeta(changed), { ...m, review: { ...m.review, rating: 5 } });
  assert.ok(checkFrontMatter(changed.replace('rating: 5', 'rating: 6')));
});
