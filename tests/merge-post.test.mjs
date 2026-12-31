import test from 'node:test';
import assert from 'node:assert/strict';
import { mergePost } from '../src/app/studio/write/lib/mergePost.ts';

const base = `---
title: "실패하는 테스트부터"
description: "전체 회고"
date: 2026-12-31T13:36:22.594Z
category: journal
tags: ["우아한테크코스", "회고"]
---
첫 줄

> <!--quote:sage-->
> 인용한 문장

끝 줄
`;
const updated = (md, at) => md.replace('category:', `updated: ${at}\ncategory:`);

test('저장소에서 제목을 고친 사이 본문을 고쳐 올려도 둘 다 남는다', () => {
  const theirs = base.replace('"실패하는', '"[우테코 전체 회고] 실패하는').replace('tags:', 'series: wooteco\ntags:');
  const mine = updated(base.replace('sage', 'lavender'), '2026-12-31T13:44:46.482Z');
  const { text, clashes } = mergePost(base, mine, theirs);
  assert.deepEqual(clashes, []);
  assert.match(text, /^title: "\[우테코 전체 회고\] 실패하는 테스트부터"$/m);
  assert.match(text, /^updated: 2026-12-31T13:44:46.482Z\ncategory: journal\nseries: wooteco\ntags:/m);
  assert.match(text, /quote:lavender/);
  assert.doesNotMatch(text, /quote:sage/);
});

test('양쪽에서 발행해 고친 날짜만 다르면 겹친 것으로 보지 않는다', () => {
  const { text, clashes } = mergePost(updated(base, '2026-12-31T14:00:00Z'), updated(base, '2026-12-31T16:00:00Z').replace('끝 줄', '새 끝 줄'), updated(base, '2026-12-31T15:00:00Z').replace('첫 줄', '새 첫 줄'));
  assert.deepEqual(clashes, []);
  assert.match(text, /updated: 2026-12-31T16:00:00Z/);
  assert.match(text, /새 첫 줄[\s\S]*새 끝 줄/);
});

test('같은 자리를 다르게 고치면 그 자리만 알리고 나머지는 합친다', () => {
  const mine = base.replace('"전체 회고"', '"내 설명"').replace('끝 줄', '내 끝 줄');
  const theirs = base.replace('"전체 회고"', '"다른 설명"').replace('끝 줄', '다른 끝 줄').replace('첫 줄', '새 첫 줄');
  const { text, clashes } = mergePost(base, mine, theirs);
  assert.deepEqual(clashes, [{ where: '한 줄 설명', mine: '내 설명', theirs: '다른 설명' }, { where: '본문', mine: '내 끝 줄', theirs: '다른 끝 줄' }]);
  assert.match(text, /내 설명[\s\S]*새 첫 줄[\s\S]*내 끝 줄/);
});

test('한쪽이 지운 칸은 지우고, 모양만 다른 줄은 고친 것으로 보지 않는다', () => {
  const theirs = base.replace('description: "전체 회고"\n', '');
  const mine = base.replace('["우아한테크코스", "회고"]', "['우아한테크코스', '회고']");
  const { text, clashes } = mergePost(base, mine, theirs);
  assert.deepEqual(clashes, []);
  assert.doesNotMatch(text, /description/);
});
