// 붙여 넣은 글에서 토큰 꺼내기와, GitHub가 받지 않은 까닭 알려 주기. 토큰은 모두 가짜입니다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { tokenFrom, whyRefused } from '../../src/app/maps/github.ts';

const FINE = `github_pat_${'A1b2'.repeat(20)}zz`;
const CLASSIC = `ghp_${'A1b2'.repeat(9)}`;
test('줄바꿈, 따옴표, 보이지 않는 글자가 섞여도 토큰만 꺼낸다', () => {
  for (const t of [FINE, CLASSIC]) {
    for (const text of [t, ` ${t}\n`, `"${t}"`, `\u200b${t}\ufeff`, `Bearer ${t}`, `토큰: ${t} 입니다`, `${t.slice(0, 30)}\n  ${t.slice(30)}`]) assert.equal(tokenFrom(text), t, JSON.stringify(text));
  }
  assert.equal(tokenFrom('blog-writer'), 'blog-writer');
  assert.equal(tokenFrom('  '), '');
});
test('모양을 보고 까닭을 짐작한다', () => {
  assert.match(whyRefused(FINE.slice(0, 50)), /잘린.*93자인데 50자/);
  assert.match(whyRefused(CLASSIC.slice(0, 20)), /잘린/);
  assert.match(whyRefused('blog-writer'), /이름/);
  assert.match(whyRefused(FINE), /더는 쓸 수 없다/);
});
