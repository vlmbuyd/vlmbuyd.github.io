import { test } from 'node:test';
import assert from 'node:assert/strict';
import matter from 'gray-matter';
import { diaryRenderer } from '../src/lib/diaryMarkdown.ts';
import { publishDiary } from '../src/lib/diaryWrite.ts';
import { notebookSchema } from '../src/lib/schema.ts';
import { pageDocument } from '../src/lib/pageDocument.ts';
import { pageTexts, patchPage } from '../src/lib/pagePatches.ts';
import { pageSource } from '../src/lib/pageEdit.ts';
import { renderMarkdown } from '../src/lib/markdown-shared.ts';

const draft = { date: '2024-02-29', title: '', body: '첫 줄\r\n둘째 줄\r\n\r\nP.S. 덧붙인 말' };
const path = 'content/notebook/2024-02-29';

function memoryFiles() {
  const saved = new Map();
  const writes = [];
  return {
    saved, writes,
    async readFile(file) { return saved.get(file); },
    async writeFile(file, text, message, sha) {
      writes.push(file);
      assert.equal(sha, undefined);
      assert.match(message, /^[A-Za-z0-9 -]+$/);
      if (saved.has(file)) throw Object.assign(new Error('Conflict'), { status: 422 });
      const next = String(saved.size + 1);
      saved.set(file, { text, sha: next });
      return next;
    },
  };
}

test('제목 없이 날짜와 본문만 발행하고 줄바꿈과 문단을 그대로 읽는다', async () => {
  const files = memoryFiles();
  const record = await publishDiary(draft, files);
  assert.deepEqual(record, { id: draft.date, url: '/diary/2024/#2024-02-29', sha: '1' });
  const source = pageSource('/diary/2024/', record.id);
  assert.equal(source.path, path + '.md');
  const { text } = files.saved.get(source.path);
  const { data, content } = matter(text);
  const entry = notebookSchema.parse(data);
  assert.equal(entry.date.toISOString(), '2024-02-29T00:00:00.000Z');
  assert.equal(entry.from, 'memo');
  assert.equal(entry.title, undefined);
  assert.equal(content, '\n첫 줄\n둘째 줄\n\nP.S. 덧붙인 말\n');
  const { html } = await renderMarkdown(content, { breaks: true, renderer: diaryRenderer });
  assert.match(html, /<span data-line>첫 줄<\/span>\s*<span data-line>둘째 줄<\/span>/);
  assert.match(html, /<p data-postscript>P\.S\. 덧붙인 말<\/p>/);
  assert.equal(pageDocument(text, source).serialize(new Map()), text);
});

test('일기 사진만 별도 문단으로 표시하고 앞뒤 글을 고쳐도 사진과 개행을 보존한다', async () => {
  const photo = '![밤거리](/photos/diary/2024-02-29.webp)';
  const body = `첫 줄\n둘째 줄\n\n${photo}\n\n마지막 줄\n`;
  const { html } = await renderMarkdown(body, { breaks: true, renderer: diaryRenderer });
  assert.match(html, /<p data-diary-photo><span><img [^>]*alt="밤거리"[^>]*loading="lazy"[^>]*><\/span><\/p>/);
  assert.match(html, /<span data-line>첫 줄<\/span>\s*<span data-line>둘째 줄<\/span>/);
  const header = '---\ndate: 2024-02-29\n---\n\n';
  const doc = pageDocument(header + body, { path: path + '.md' }, true);
  const { runs } = pageTexts(doc);
  assert.equal(runs.has('밤거리'), false);
  const [last] = runs.get('마지막 줄');
  last.text = '끝 줄';
  assert.equal(patchPage(doc, [last]), header + body.replace('마지막 줄', '끝 줄'));
});

test('같은 날의 다른 글은 이어 쓰고 이미 올린 내용은 다시 발행하지 않는다', async () => {
  const files = memoryFiles();
  await publishDiary(draft, files);
  const second = { ...draft, title: '비 오는 날: "산책" #일기', body: '==강조==\n\n다음 문단' };
  const result = await publishDiary(second, files);
  assert.equal(result.id, '2024-02-29-2');
  assert.equal(result.url, '/diary/2024/#2024-02-29-2');
  const { data } = matter(files.saved.get(path + '-2.md').text);
  assert.equal(notebookSchema.parse(data).title, second.title);
  await publishDiary({ ...draft, body: '셋째 기록' }, files);
  assert.deepEqual(await publishDiary(second, files), result);
  assert.deepEqual(files.writes, [path + '.md', path + '-2.md', path + '-3.md']);
});

test('잘못된 날짜, 빈 본문, 여러 줄 제목은 파일을 읽거나 쓰기 전에 거부한다', async () => {
  const files = { readFile: assert.fail, writeFile: assert.fail };
  for (const date of ['2025-02-29', '2024-04-31', '2024-13-01', '2024-01-00', '../2024-01-01', '']) {
    await assert.rejects(publishDiary({ ...draft, date }, files), /날짜/);
  }
  await assert.rejects(publishDiary({ ...draft, body: '\n \t' }, files), /내용/);
  await assert.rejects(publishDiary({ ...draft, title: '제목\nfrom: team' }, files), /제목/);
});

test('두 곳에서 동시에 쓰면 먼저 저장한 일기를 보존하고 임의로 다음 파일을 만들지 않는다', async () => {
  const files = memoryFiles();
  const results = await Promise.allSettled([publishDiary(draft, files), publishDiary({ ...draft, body: '다른 글' }, files)]);
  assert.equal(results[0].status, 'fulfilled');
  assert.equal(results[1].status, 'rejected');
  assert.match(results[1].reason.message, /먼저 올라왔어요/);
  assert.equal(files.saved.size, 1);
  assert.match(files.saved.get(path + '.md').text, /첫 줄/);
  assert.deepEqual(files.writes, [path + '.md', path + '.md']);
});

test('발행 응답이 끊겨도 성공을 가정하거나 자동 재시도하지 않는다', async () => {
  const files = memoryFiles();
  const lost = { ...files, async writeFile(...args) {
    await files.writeFile(...args);
    throw new Error('연결 끊김');
  } };
  await assert.rejects(publishDiary(draft, lost), /연결 끊김/);
  assert.deepEqual(files.writes, [path + '.md']);
  assert.equal((await publishDiary(draft, files)).id, draft.date);
  assert.deepEqual(files.writes, [path + '.md']);
});
