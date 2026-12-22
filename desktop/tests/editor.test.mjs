import test from 'node:test';
import assert from 'node:assert/strict';
import { githubRoute, isEditor, localFile, page, siteRoute, siteTarget } from '../access.cjs';
import { publish, listRemotePosts, ConflictError } from '../../src/app/studio/write/lib/publish.ts';
import { askClaude } from '../../src/lib/desktop.ts';
import { revise } from '../../src/app/studio/write/lib/revise.ts';
import { drawThumbnail } from '../../src/app/studio/write/lib/visualsAI.ts';
import { noteFromConversation } from '../../src/app/studio/write/lib/importNote.ts';

const repo = 'https://api.github.com/repos/vlmbuyd/vlmbuyd.github.io/';
const post = { title: '테스트', slug: 'example', category: 'journal', markdown: 'sample', imageIds: [] };
const target = 'content/posts/journal/example.md';

test('블로그 화면은 글과 데이터만 고치고, 편집기 주소는 앱의 편집기로 넘긴다', () => {
  assert(siteRoute(repo + 'contents/content/notebook/a.md', 'PUT'));
  assert(siteRoute(repo + 'contents/src/data/page-copy.json', 'PUT'));
  assert(siteRoute(repo + 'git/refs/heads/main', 'PATCH'));
  for (const bad of ['contents/src/app/page.tsx', 'contents/.github/workflows/deploy.yml', 'contents/content/%2e%2e/package.json', 'contents/src/data/../../package.json']) assert(!siteRoute(repo + bad, 'PUT'), bad);
  assert(!siteRoute('https://api.github.com/user/repos', 'POST'));
  assert.deepEqual(siteTarget('/studio/write/?new'), { kind: 'write', search: '?new' });
  assert.equal(siteTarget('/library/').kind, 'site');
  assert.equal(siteTarget('https://example.com/').kind, 'external');
  for (const bad of ['file:///etc/hosts', 'javascript:alert(1)', 'http://example.com/']) assert.equal(siteTarget(bad).kind, 'block');
});

test('편집기 외부의 문서와 경로 이탈을 막는다', () => {
  assert(isEditor(page + '?d=a'));
  assert(!isEditor('https://studio/studio/write/'));
  assert(!isEditor(page + 'other/'));
  assert.equal(localFile(page, '/ui'), '/ui/studio/write/index.html');
  assert.equal(localFile('yuwol://studio/_next/static/x.js', '/ui'), '/ui/_next/static/x.js');
  for (const bad of ['yuwol://studio/main.cjs', 'yuwol://studio/%2e%2e%2Fprivate.png', 'yuwol://studio/%ff.svg', 'https://studio/logo.png']) {
    assert.equal(localFile(bad, '/ui'), undefined);
  }
});

test('토큰은 지정한 GitHub API 경로에서만 사용한다', () => {
  assert(githubRoute('https://api.github.com/user', 'GET'));
  assert(githubRoute(repo + 'contents/content/drafts/a.md', 'PUT'));
  assert(!githubRoute(repo + 'contents/content/posts/a.md', 'PUT'));
  assert(!githubRoute(repo + 'git/refs/heads/other', 'PATCH'));
  assert(!githubRoute(repo.replace('github.com', 'github.com.invalid') + 'git/blobs', 'POST'));
  assert(!githubRoute(repo.replace('vlmbuyd.github.io', 'writing-skill') + 'git/blobs', 'POST'));
});

function github(t, tree = []) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    if (url === 'https://vlmbuyd.github.io/post-refs.json') return Response.json({ example: [] });
    const method = init.method ?? 'GET';
    assert(githubRoute(url, method), url);
    const route = url.slice(repo.length);
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ route, method, body });
    const data = {
      'git/ref/heads/main': { object: { sha: 'head' } },
      'git/commits/head': { tree: { sha: 'root' } },
      'git/trees/root?recursive=1': { tree: tree.map(row => ({ type: 'blob', ...row })) },
      'git/blobs': { sha: 'md' }, 'git/trees': { sha: 'new-tree' },
      'git/commits': { sha: 'new-commit' }, 'git/refs/heads/main': {},
    }[route];
    assert(data, route);
    return Response.json(data);
  });
  return calls;
}

test('새 글과 원본 초안 삭제를 main의 한 커밋에 담는다', async t => {
  const path = 'content/drafts/journal/example.md';
  const calls = github(t, [{ path, sha: 'unchanged' }]);
  const result = await publish({ ...post, removePath: path, removeSha: 'unchanged' });
  assert.equal(result.url, 'https://vlmbuyd.github.io/posts/example/');
  assert.deepEqual(calls.at(-1).body, { sha: 'new-commit', force: false });
  assert.deepEqual(calls.at(-2).body.parents, ['head']);
  assert.deepEqual(calls.at(-3).body.tree.map(row => [row.path, row.sha]), [[target, 'md'], [path, null]]);
});

test('다른 곳에서 수정한 본문, 이동 대상, 변경된 초안은 덮어쓰지 않는다', async t => {
  const path = 'content/drafts/journal/example.md';
  const calls = github(t, [{ path: target, sha: 'web' }, { path, sha: 'new' }]);
  await assert.rejects(publish({ ...post, path: target, sha: 'old' }), ConflictError);
  await assert.rejects(publish({ ...post, path: 'content/posts/study/old.md', force: true }), /같은 이름/);
  await assert.rejects(publish({ ...post, slug: 'other', removePath: path, removeSha: 'old' }), /초안이 변경/);
  assert(calls.every(c => c.method === 'GET'));
});

test('저장소에서 발행 글과 초안을 분리하고 로그 파일을 제외한다', async t => {
  const draft = 'content/drafts/study/b.md';
  github(t, [target, draft, 'content/drafts/study/b.log.md', 'content/posts/_a.md', 'README.md'].map(path => ({ path, sha: 'x' })));
  assert.deepEqual((await listRemotePosts(true)).map(p => p.path), [target, draft]);
  assert.deepEqual((await listRemotePosts()).map(p => p.path), [target]);
});

test('Claude Code 퇴고에서 지킬 문장과 원문에 없는 부분을 제외한다', async t => {
  globalThis.window = { studio: { ask: async (_, text) => {
    assert(text.includes('LOCAL-RULE'));
    return { text: JSON.stringify({ edits: ['one', 'two', 'three'].map(original => ({ original, replacement: 'ONE', reason: 'test' })) }) };
  } } };
  t.after(() => delete globalThis.window);
  const r = await revise({ mode: 'polish', before: '', after: '', target: 'one two', keep: ['two'], findings: [], skill: { files: { 'SKILL.md': 'LOCAL-RULE' } } });
  assert.deepEqual(r.edits.map(e => e.original), ['one']);
  assert.equal(r.model, 'Claude Code');
});

test('잘못된 썸네일은 세 번까지 검사하고 노트는 마크다운으로 받는다', async t => {
  let n = 0;
  globalThis.window = { studio: { ask: async () => ({ text: ++n === 4 ? '---\ntitle: sample\n---\ntest' : '{}' }) } };
  t.after(() => delete globalThis.window);
  const result = await drawThumbnail({ title: 'sample', body: 'body', tags: [], description: '', category: 'journal' });
  assert.equal(result.tries, 3);
  assert(result.issues.some(i => i.level === 'error'));
  assert.equal((await noteFromConversation('example', 'test')).body, 'test\n');
});

test('취소한 요청의 답은 적용하지 않는다', async t => {
  const ctl = new AbortController();
  let cancelled;
  globalThis.window = { studio: {
    ask: async id => { ctl.abort(); return { text: id }; },
    cancel: id => { cancelled = id; },
  } };
  t.after(() => delete globalThis.window);
  await assert.rejects(askClaude('test', ctl.signal), { name: 'AbortError' });
  assert(cancelled);
});
