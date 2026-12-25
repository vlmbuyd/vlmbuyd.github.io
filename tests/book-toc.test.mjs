import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const page = fs.readFileSync('src/app/shelf/books/[id]/page.tsx', 'utf8');

test('서평의 차례에는 글쓴이가 적은 소제목만 올라간다', () => {
  const toc = page.slice(page.indexOf('const titled'), page.indexOf('const mineCount'));
  assert.match(toc, /titled\.length > 1/);
  assert.doesNotMatch(toc, /entries|note|quotes/, '구절이나 메모를 차례에 올리지 않습니다');
  assert.equal(page.match(/<TocRail/g).length, 1, '소제목이 없는 서평에 목차를 따로 두지 않습니다');
});
