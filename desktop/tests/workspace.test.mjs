import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vault from '../vault.cjs';
import update from '../update.cjs';
import { EMPTY_TREE, grow, inside, move, toggleFavorite } from '../../src/app/studio/write/desktop/tree.ts';
import { planImport } from '../../src/app/studio/write/desktop/importPages.ts';
import { search } from '../../src/app/studio/write/desktop/search.ts';
import { assistPrompt, parseAssist } from '../../src/app/studio/write/lib/assist.ts';
import { liveAfterEdit } from '../../src/lib/waitForLive.ts';

test('페이지를 다른 페이지 안에 넣고, 자기 안으로는 옮기지 않는다', () => {
  const pages = ['a', 'b', 'c'].map((id, createdAt) => ({ id, createdAt }));
  let tree = move(move(EMPTY_TREE, 'b', 'a'), 'c', 'b');
  assert(inside(tree, 'c', 'a'));
  assert.equal(move(tree, 'a', 'c'), tree);
  const [a, ...rest] = grow(pages, tree);
  assert.deepEqual([a.id, a.children[0].id, a.children[0].children[0].id, rest.length], ['a', 'b', 'c', 0]);
  // 품고 있던 페이지를 지워도 안에 있던 페이지는 보입니다.
  assert.deepEqual(grow(pages.slice(1), tree).map((p) => p.id), ['b']);
  // 저장된 나무가 고리로 꼬여 있어도 아무 페이지도 사라지지 않습니다.
  const loop = { ...EMPTY_TREE, parent: { a: 'b', b: 'a' } };
  assert.deepEqual(grow(pages.slice(0, 2), loop).map((p) => p.id).sort(), ['a', 'b']);
  tree = toggleFavorite(tree, 'c');
  assert.deepEqual(toggleFavorite(tree, 'c').favorites, []);
});

test('노션에서 내보낸 폴더의 제목, 하위 페이지, 그림을 옮긴다', () => {
  const id = 'a'.repeat(32);
  const root = `회고 ${id}.md`;
  const child = `회고 ${id}/12월 ${id}.md`;
  const plan = planImport(
    [
      { path: root, text: '# 회고\n\n<aside>\n💡 메모\n</aside>\n\n[12월](%ED%9A%8C%EA%B3%A0/x.md)\n' },
      { path: child, text: `# 12월\n\n![](${encodeURIComponent('사진.png')})\n![](https://example.com/a.png)\n` },
      { path: 'post.md', text: '---\ntitle: 글\ncategory: study\n---\n본문\n' },
    ],
    [root, child, `회고 ${id}/사진.png`, 'post.md'],
  );
  const of = (p) => plan.find((x) => x.path === p.normalize('NFC'));
  assert.equal(of(root).title, '회고');
  assert.equal(of(root).body, '> 💡 메모\n\n12월\n');
  assert.equal(of(child).parent, root.normalize('NFC'));
  assert.deepEqual(of(child).images.map((i) => i.path), [`회고 ${id}/사진.png`.normalize('NFC')]);
  assert.equal(of('post.md').placed, true);
  assert.equal(of(root).placed, false);
});

test('찾기는 제목이 맞는 것을 먼저 보여 준다', () => {
  const list = [
    { id: '1', title: '다른 글', text: '리액트 이야기' },
    { id: '2', title: '나의 리액트' },
    { id: '3', title: '리액트 노트' },
  ];
  assert.deepEqual(search(list, '리 액트').map((e) => e.id), ['3', '2', '1']);
  assert.deepEqual(search(list, '없음'), []);
});

test('Claude 의 답에서 원문에 없거나 지킬 문장을 건드린 제안은 뺀다', () => {
  const input = { body: '하나 둘 셋', keep: ['둘'] };
  const text = '```json\n' + JSON.stringify({ reply: '고쳤어요', edits: [{ original: '하나', replacement: '한 개', reason: '' }, { original: '둘', replacement: '두 개', reason: '' }, { original: '넷', replacement: '네 개', reason: '' }], insert: ' 새 문단 ', title: '' }) + '\n```';
  const r = parseAssist(text, input);
  assert.deepEqual(r.edits.map((e) => e.original), ['하나']);
  assert.equal(r.dropped, 2);
  assert.equal(r.insert, '새 문단');
  assert.equal(r.title, undefined);
  assert.equal(parseAssist('그냥 말로 답했어요.', input).reply, '그냥 말로 답했어요.');
  assert.throws(() => parseAssist('', input));
  const base = { title: '', description: '', tags: [], body: '', keep: [], history: [], ask: '부탁' };
  assert(assistPrompt({ ...base, category: 'review' }).includes('결말'));
  assert(assistPrompt({ ...base, category: 'study' }).includes('[!warning]'));
});

test('고친 글은 새로 쓴 구절이 보일 때 배포된 것으로 본다', () => {
  assert.equal(liveAfterEdit('처음에 쓴 문장이에요.', '처음에 쓴 문장이에요.\n\n새로 더한 긴 문장이에요.'), '새로 더한 긴 문장이에요.');
  const since = Date.parse('2030-01-01T00:00:00Z');
  const removed = liveAfterEdit('남길 문장. 지울 문장.', '남길 문장.', since);
  const res = (at) => new Response('', { headers: { 'last-modified': new Date(at).toUTCString() } });
  assert.equal(removed('', res(since - 3_600_000)), false);
  assert.equal(removed('', res(since + 60_000)), true);
});

test('보관함은 제목이 바뀌어도 글마다 파일 하나만 두고, 지운 글은 휴지통으로 보낸다', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const note = { id: 'abcdef-1', title: '../첫/제목', text: '본문', images: ['abcdef12.webp'] };
  assert.deepEqual(vault.save(root, note), ['abcdef12.webp']);
  vault.image(root, 'abcdef12.webp', new Uint8Array([1]));
  assert.deepEqual(vault.save(root, { ...note, title: '새 제목', text: '고친 본문' }), []);
  assert.deepEqual(fs.readdirSync(root).filter((n) => n.endsWith('.md')), ['새 제목 abcdef-1.md']);
  assert.throws(() => vault.image(root, '../a.webp', new Uint8Array()));
  assert.throws(() => vault.save(root, { ...note, id: '../../x' }));
  const trashed = [];
  await vault.remove(root, note.id, async (file) => trashed.push(path.basename(file)));
  assert.deepEqual(trashed, ['새 제목 abcdef-1.md']);
});

test('릴리즈에서 지금 판보다 새 앱만 알린다', () => {
  const r = (tag_name, more) => ({ tag_name, ...more });
  assert.equal(update.latest([r('desktop-v0.9.0'), r('desktop-v0.10.0'), r('v3.0.0'), r('desktop-v1.0.0', { draft: true })], '0.9.0').version, '0.10.0');
  assert.equal(update.latest([r('desktop-v0.9.0')], '0.9.0'), null);
  assert.equal(update.latest({ message: 'rate limit' }, '0.9.0'), null);
});

test('새 앱은 이 저장소의 파일이고 값이 적혀 있을 때만 받는다', () => {
  const name = 'https://github.com/vlmbuyd/vlmbuyd.github.io/releases/download/desktop-v0.9.0/blog-editor-0.9.0-arm64.zip';
  const pick = (more) => update.latest([{ tag_name: 'desktop-v0.9.0', assets: [{ browser_download_url: name, size: 3, digest: `sha256:${'a'.repeat(64)}`, ...more }] }], '0.8.0').file;
  assert.deepEqual(pick({}), { url: name, size: 3, sha: 'a'.repeat(64) });
  assert.equal(pick({ digest: null }), null);
  assert.equal(pick({ browser_download_url: name.replace('vlmbuyd/', 'other/') }), null);
  assert.equal(update.bundleOf('/Applications/Blog.app/Contents/MacOS/Blog', 'darwin'), '/Applications/Blog.app');
  for (const exec of ['/Volumes/Blog/Blog.app/Contents/MacOS/Blog', '/private/var/folders/x/AppTranslocation/y/d/Blog.app/Contents/MacOS/Blog']) assert.throws(() => update.bundleOf(exec, 'darwin'), /응용 프로그램 폴더/);
  assert.throws(() => update.bundleOf('/usr/bin/electron', 'linux'), /설치한 Mac 앱/);
});

test('업데이트 확인은 토큰이 거절되거나 연결이 끊겨도 다시 해 본다', async () => {
  const asked = [];
  const list = async (_url, { headers }) => (asked.push(headers.Authorization), new Response('[{"tag_name":"desktop-v0.9.0"}]', { status: headers.Authorization ? 401 : 200 }));
  const broken = async () => { throw new Error('ERR_CONNECTION_CLOSED'); };
  assert.equal((await update.check('0.8.0', [broken, list], 'old')).version, '0.9.0');
  assert.deepEqual(asked, ['Bearer old', undefined]);
  await assert.rejects(update.check('0.8.0', [broken, broken]), /확인하지 못했어요/);
});

test('받은 앱이 다르면 지금 앱을 그대로 두고, 맞으면 바꿔 끼운다', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'update-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const bundle = path.join(dir, 'Blog.app');
  const app = (at, text) => (fs.mkdirSync(at), fs.writeFileSync(path.join(at, 'v'), text));
  const now = () => fs.readFileSync(path.join(bundle, 'v'), 'utf8');
  app(bundle, 'old');
  const unpack = update.unpack;
  t.after(() => (update.unpack = unpack));
  update.unpack = async (_zip, to) => (app(path.join(to, 'Blog.app'), 'new'), path.join(to, 'Blog.app'));
  const body = Buffer.from('new app');
  const release = (sha) => ({ version: '9.0.0', file: { url: 'https://x', size: body.length, sha } });
  const get = async () => new Response(body);
  const seen = [];

  await assert.rejects(update.prepare(release('0'.repeat(64)), bundle, [get], () => {}), /릴리즈와 달라서/);
  await assert.rejects(update.prepare(release('0'.repeat(64)), bundle, [async () => new Response('', { status: 500 })], () => {}), /받지 못했어요/);
  assert.deepEqual([now(), fs.readdirSync(dir)], ['old', ['Blog.app']]);

  // 받다가 끊기면 다른 방법으로 처음부터 다시 받습니다.
  const cut = async () => new Response(new ReadableStream({ start: (c) => (c.enqueue(body.subarray(0, 3)), c.error(new Error('ERR_CONNECTION_CLOSED'))) }));
  const sha = createHash('sha256').update(body).digest('hex');
  const staged = await update.prepare(release(sha), bundle, [cut, get], (n) => seen.push(n));
  assert.deepEqual([now(), seen.at(-1)], ['old', 100]);
  assert.throws(() => update.swap({ ...staged, next: path.join(dir, 'missing') }));
  assert.equal(now(), 'old');
  update.swap(staged);
  assert.equal(now(), 'new');
  await update.clear(bundle);
  assert.deepEqual(fs.readdirSync(dir), ['Blog.app']);
});

test('앱의 버전마다 바뀐 점이 적혀 있다', () => {
  const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
  const { version } = JSON.parse(read('package.json'));
  assert.equal(JSON.parse(read('package-lock.json')).version, version);
  assert.match(read('CHANGELOG.md'), new RegExp(`^## ${version.replaceAll('.', '\\.')}$`, 'm'));
});

test('Mac 앱의 파일 이름은 영어다. 한글이면 켜지자마자 꺼진다', () => {
  const { build } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(build.productName, /^[A-Za-z ]+$/);
});
