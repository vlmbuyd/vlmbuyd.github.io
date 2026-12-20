import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import matter from 'gray-matter';
import { pageDocument } from '../src/lib/pageDocument.ts';
import { isPageEditable, pageSource } from '../src/lib/pageEdit.ts';
import { activitySchema, notebookSchema, projectSchema, seriesSchema } from '../src/lib/schema.ts';

test('주소는 정해진 폴더에만 연결하고 기존 글 편집기와 작업실은 제외한다', () => {
  const slug = encodeURIComponent('velog-우아한테크코스'.normalize('NFD'));
  assert.equal(pageSource('/shelf/' + slug + '/').path, 'content/series/velog-우아한테크코스.md');
  assert.equal(pageSource('/shelf/books/status-anxiety/').path, 'content/books/status-anxiety.md');
  assert.equal(pageSource('/projects/knot/02/').part, 2);
  for (const url of [
    '/posts/글/', '/studio/write/', '/maps/execution-steps/', '/projects/_moa/', '/projects/../',
    '/projects/%2e%2e%2fpackage.json', '/projects/knot.md', '/activities/%ZZ', '/projects/knot%00',
    '/projects/knot/00', '/projects/knot/1', '/activities/woowacourse/02/', '/shelf/books/habitus/03/',
  ]) {
    assert.equal(isPageEditable(url), false, url);
    assert.equal(pageSource(url), undefined, url);
  }
});

test('일기에서 같은 날의 두 번째 글을 따로 열고 다른 해의 파일을 거부한다', () => {
  const route = '/diary/2021/';
  assert.equal(pageSource(route).path, '');
  assert.equal(pageSource(route, '2021-05-15-2').path, 'content/notebook/2021-05-15-2.md');
  for (const id of ['2022-05-15', '../2021-05-15', '2021-05-15.md', '2021-05-15-2/../other', '2021-05-15-']) {
    assert.equal(pageSource(route, id), undefined, id);
  }
});

test('공유 문구 파일은 선택한 페이지의 선택한 문장만 바꾼다', () => {
  const text = fs.readFileSync('src/data/page-copy.json', 'utf8');
  const all = JSON.parse(text);
  for (const [url, section] of Object.entries(all)) {
    const source = pageSource(url);
    assert.equal(source.copy, url);
    assert.equal(source.path, 'src/data/page-copy.json');
    const doc = pageDocument(text, source);
    assert.equal(doc.serialize(new Map()), text);
    assert.deepEqual(doc.fields.map((f) => f.key), Object.keys(section));
    const key = doc.fields[0].key;
    const value = '첫 줄\n둘째 줄에 "인용"을 넣었다.';
    const saved = doc.serialize(new Map([[key, value], ['미등록 문구', '무시']]));
    assert.deepEqual(JSON.parse(saved), { ...all, [url]: { ...section, [key]: value } });
  }
});

// 실제 발행 파일을 메모리에서만 고친 뒤 블로그 빌드에 쓰는 파서와 편집기 양쪽에서 다시 읽습니다.
for (const [folder, route, schema] of [
  ['projects', '/projects', projectSchema],
  ['activities', '/activities', activitySchema],
  ['books', '/shelf/books'],
  ['series', '/shelf', seriesSchema],
  ['notebook', '/diary', notebookSchema],
]) {
  test(folder + '의 모든 공개 문서는 원본을 보존하고 여러 칸을 함께 고쳐도 다시 열린다', () => {
    const files = fs.readdirSync('content/' + folder).filter((file) => file.endsWith('.md') && !file.startsWith('_'));
    assert.ok(files.length);
    for (const file of files) {
      const id = file.slice(0, -3).normalize('NFC');
      const source = folder === 'notebook' ? pageSource(route + '/' + id.slice(0, 4), id) : pageSource(route + '/' + encodeURIComponent(id));
      assert.equal(source?.path, 'content/' + folder + '/' + id + '.md', file);
      const text = fs.readFileSync('content/' + folder + '/' + file, 'utf8');
      const doc = pageDocument(text, source);
      const original = new Map(doc.fields.map(({ key, value }) => [key, value]));
      assert.ok(original.size, file);
      assert.equal(original.size, doc.fields.length, file);
      assert.equal(doc.serialize(original), text, file);
      const edits = doc.fields.map((f, i) => [f.key, '수정 ' + i + ': "인용" #1' + (f.single ? '' : '\n다음 줄')]);
      const saved = doc.serialize(new Map(edits));
      const { data } = matter(saved);
      if (schema) schema.parse(data);
      const reopened = pageDocument(saved, source);
      assert.deepEqual(reopened.fields.map((f) => f.value), edits.map(([, value]) => value), file);
    }
  });
}

test('인라인 YAML과 본문을 함께 고쳐도 주석, 날짜, 링크, 식별자는 그대로 남는다', () => {
  const source = pageSource('/activities/woowacourse');
  const text = [
    '---',
    'title: 원래 제목 # 인사',
    'start: 2026-03-01',
    'records:',
    '  - group: 발표',
    '    items:',
    '      - { title: 실행 컨텍스트, note: "원래 글", href: "/link/" } # 참고',
    '---',
    '',
    '첫째\\',
    '둘째',
    '',
    '<!-- 남겨 둘 주석 -->',
    '',
    '마지막 문장',
    '',
  ].join('\n');
  const doc = pageDocument(text, source);
  const bodies = doc.fields.filter((field) => field.markdown);
  assert.deepEqual(bodies.map((f) => f.value), ['첫째\n둘째', '마지막 문장']);
  const note = '따옴표 "두 개": #태그, {괄호}\n다음 문장';
  const saved = doc.serialize(new Map([
    ['records.0.items.0.note', note],
    ['records.0.items.0.href', '/바뀌면-안-됨/'],
    ['records.0.group', '무시'],
    ['start', '무시'],
    [bodies[1].key, '한 줄\n\n새 문단'],
  ]));
  assert.equal(saved, text.replace('"원래 글"', JSON.stringify(note)).replace('마지막 문장', '한 줄\n\n새 문단'));
  assert.equal(matter(saved).data.records[0].items[0].note, note);
  assert.throws(() => doc.serialize(new Map([['title', '두\n줄']])));
  assert.throws(() => pageDocument('---\ntitle: [\n---\n본문', source));
  assert.throws(() => pageDocument('본문만 있는 문서', source));
});

test('YAML 여러 줄 표기를 고쳐도 다음 속성과 주석이 사라지지 않는다', () => {
  const source = pageSource('/projects/knot');
  for (const [style, eol] of [['|', '\n'], ['>-', '\r\n']]) {
    const text = ['---', 'summary: ' + style + ' # 설명', '  한 줄', '  다음 줄', 'title: 원래 제목', '---', '본문'].join(eol);
    const saved = pageDocument(text, source).serialize(new Map([['summary', '고친 글\n다음 줄']]));
    assert.match(saved, /# 설명/);
    assert.deepEqual(matter(saved).data, { summary: '고친 글\n다음 줄', title: '원래 제목' });
  }
});

test('프로젝트에 없는 사례 번호로 전체 본문을 열 수 없다', () => {
  for (const url of ['/projects/knot/99/', '/projects/ouch/02/']) {
    const source = pageSource(url);
    const text = fs.readFileSync(source.path, 'utf8');
    assert.throws(() => pageDocument(text, source), /사례/);
  }
});

test('프로젝트의 한 사례만 고칠 때 앞뒤 사례와 번호가 바뀌지 않는다', () => {
  const source = pageSource('/projects/knot/02/');
  const text = fs.readFileSync(source.path, 'utf8');
  const doc = pageDocument(text, source);
  assert.ok(doc.fields.some(({ key }) => key === 'parts.1.lead'));
  assert.ok(doc.fields.every((f) => f.markdown || f.key.startsWith('parts.1.') || f.key === 'part.1'));
  const body = doc.fields.find((f) => f.markdown);
  const saved = doc.serialize(new Map([
    ['part.0', '무시'], ['part.1', '수정한 사례'], ['parts.2.lead', '무시'], [body.key, '첫 줄\n다음 줄'],
  ]));
  assert.equal(saved.split('## 02. ')[0], text.split('## 02. ')[0]);
  assert.equal(saved.split('## 03. ')[1], text.split('## 03. ')[1]);
  assert.match(saved, /^## 02\. 수정한 사례$/m);
  assert.ok(saved.includes('첫 줄\n다음 줄'));
  assert.throws(() => doc.serialize(new Map([[body.key, '## 06. 추가 사례']])));
});
