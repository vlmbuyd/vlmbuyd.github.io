import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { DIARY_BOOKS, inDiaryBook } from '../src/data/diaryBooks.ts';
import { pageSource } from '../src/lib/pageEdit.ts';

const [military, woowa, jobhunt] = DIARY_BOOKS;
const booksOf = (id) => DIARY_BOOKS.filter((b) => inDiaryBook(b, id)).map((b) => b.id);

test('일기는 날짜에 맞는 책 한 권에만 들어간다', () => {
  assert.deepEqual(booksOf('2021-03-09'), ['military']);
  assert.deepEqual(booksOf('2022-07-13'), ['military']);
  assert.deepEqual(booksOf('2022-08-01'), []);
  assert.deepEqual(booksOf('2026-11-13-2'), ['woowacourse']);
  assert.deepEqual(booksOf('2026-11-16'), ['jobhunt']);
  for (const file of readdirSync('content/notebook')) assert.ok(booksOf(file.replace('.md', '')).length < 2, file);
});

test('취준 기간에 새로 쓴 일기는 따로 적지 않아도 취준 일기에 들어간다', () => {
  assert.equal(jobhunt.until, undefined);
  assert.ok(inDiaryBook(jobhunt, '2027-03-02-2'));
});

test('except 에 적은 일기는 책에서 빠진다', () => {
  assert.equal(inDiaryBook({ ...woowa, except: ['2026-10-19'] }, '2026-10-19'), false);
  assert.ok(inDiaryBook(woowa, '2026-10-19'));
});

test('책에서 고친 일기는 연도 페이지와 같은 파일에 저장된다', () => {
  const route = '/diary/books/' + military.id + '/';
  assert.equal(pageSource(route, '2021-06-12').path, pageSource('/diary/2021/', '2021-06-12').path);
  assert.equal(pageSource(route, '2026-06-08'), undefined);
  assert.equal(pageSource('/diary/books/none/'), undefined);
});

test('표지 이름표에는 이름이 있고, 글자 칸에 filter 를 걸지 않는다', () => {
  for (const book of DIARY_BOOKS) assert.ok(book.name.trim(), book.id);
  const css = readFileSync('src/app/diary/books.module.css', 'utf8');
  assert.doesNotMatch(css.match(/^\.tag \{[^}]*\}/m)[0], /filter:/);
});
