import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { frontTitle, mentionsPost, renameSlug, retitleLinks, syncPostRefs } from '../src/lib/postRefs.ts';

const walk = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)])) : []);
const posts = new Map(
  walk('content/posts').filter((f) => f.endsWith('.md')).map((f) => [path.basename(f, '.md').normalize('NFC'), matter(fs.readFileSync(f, 'utf8')).data]),
);
const maps = new Set(fs.readdirSync('content/maps').filter((f) => f.endsWith('.canvas')).map((f) => f.slice(0, -7)));

test('글 주소를 바꾸면 글을 가리키는 자리만 바꾸고 문장 속 같은 낱말은 그대로 둔다', () => {
  const md = "---\ntitle: 묶음\nposts: ['다녀오겠습니다', \"다녀오겠습니다\"]\n---\n문을 열며 \"다녀오겠습니다\" 하고 나섰다. [다시 보기](/posts/다녀오겠습니다/)\n![](/images/다녀오겠습니다/a.png) [원문](https://velog.io/@vlmbuyd/다녀오겠습니다)\n";
  const out = renameSlug(md, '다녀오겠습니다', 'suzume', 'content/series/x.md');
  assert.match(out, /posts: \['suzume', "suzume"\]/);
  assert.match(out, /하고 나섰다/);
  assert.match(out, /"다녀오겠습니다" 하고/);
  assert.match(out, /\(\/posts\/suzume\/\)/);
  assert.match(out, /\/images\/다녀오겠습니다\/a\.png/);
  assert.match(out, /@vlmbuyd\/다녀오겠습니다/);

  const ts = "const picks = [{ id: '사용자의-84는-어디서-떠났을까' }, { id: '사용자의-84는-어디서-떠났을까-2' }];\nconst a = '/posts/" + encodeURIComponent('사용자의-84는-어디서-떠났을까') + "/';";
  const moved = renameSlug(ts, '사용자의-84는-어디서-떠났을까', 'where-84-left', 'src/app/page.tsx');
  assert.match(moved, /id: 'where-84-left' }/);
  assert.match(moved, /어디서-떠났을까-2'/);
  assert.match(moved, /\/posts\/where-84-left\//);
  assert.equal(mentionsPost(md, '다녀오겠습니다', 'content/posts/review/other.md'), true);
  assert.equal(mentionsPost('문을 열며 다녀오겠습니다', '다녀오겠습니다', 'content/notebook/a.md'), false);
});

test('글 제목을 그대로 적은 링크만 새 제목으로 바꾼다', () => {
  const body = '[타입 검사를 통과한 코드가 런타임에 터졌다](/posts/타입-검사를-통과한-코드가-런타임에-터졌다/)와 [이 글](/posts/타입-검사를-통과한-코드가-런타임에-터졌다/)';
  const out = retitleLinks(body, ['타입-검사를-통과한-코드가-런타임에-터졌다'], '타입 검사를 통과한 코드가 런타임에 터졌다', '새 제목');
  assert.equal(out, '[새 제목](/posts/타입-검사를-통과한-코드가-런타임에-터졌다/)와 [이 글](/posts/타입-검사를-통과한-코드가-런타임에-터졌다/)');
  assert.equal(syncPostRefs(body, { fromSlug: 'a', toSlug: 'a', fromTitle: '없는 제목', toTitle: '새 제목' }, 'content/posts/x.md'), body);
  assert.equal(frontTitle('---\ntitle: "사용자의 84%는 어디서 떠났을까"\n---\n'), '사용자의 84%는 어디서 떠났을까');
  assert.equal(frontTitle("---\ntitle: '하나의 ''글'''\n---\n"), "하나의 '글'");
});

test('다른 파일이 가리키는 글 주소는 모두 실제 글이다', () => {
  const files = [...walk('content'), ...walk('src/app'), ...walk('src/components'), ...walk('src/data'), ...walk('src/lib')]
    .filter((f) => /\.(md|tsx?|json)$/.test(f) && !f.includes('post-refs') && !f.endsWith('postRefs.ts'));
  const missing = [];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    // 이 블로그 안의 링크로 쓰인 자리만 봅니다: 마크다운 링크, 따옴표 속 주소, 머리말의 href.
    for (const m of text.matchAll(/(?:\]\(|['"`]|href:[ \t]*)\/posts\/([^/'"`)\s\]}#?<>,]+)/g)) {
      if (/^[$[{]/.test(m[1])) continue;
      // /posts/all 은 글이 아니라 전체 글 페이지입니다.
      if (m[1] === 'all') continue;
      let id = m[1];
      try { id = decodeURIComponent(id); } catch {}
      if (!posts.has(id.normalize('NFC'))) missing.push(`${file}: /posts/${m[1]}`);
    }
    // 글에 끼운 컨셉 맵과 지도 카드가 가리키는 지도도 실제로 있어야 합니다.
    if (file.startsWith('content')) for (const m of text.matchAll(/\]\(\/maps\/([^/)#?\s]+)/g)) if (!maps.has(m[1])) missing.push(`${file}: /maps/${m[1]}`);
  }
  assert.equal(posts.has('all'), false, "글 주소 all 은 전체 글(/posts/all) 자리라 쓸 수 없습니다.");
  for (const file of walk('content/series')) {
    const lists = [];
    const visit = (v, key) => {
      if (Array.isArray(v)) v.forEach((x) => (key === 'posts' && typeof x === 'string' ? lists.push(x) : visit(x)));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, k);
    };
    visit(matter(fs.readFileSync(file, 'utf8')).data);
    for (const id of lists) if (!posts.has(id.normalize('NFC'))) missing.push(`${file}: ${id}`);
  }
  assert.deepEqual(missing, [], '없는 글을 가리킵니다. 글 주소를 바꿨다면 이 자리도 함께 고쳐 주세요.');
});

test('활동 기록에 글 제목을 옮겨 적지 않는다', () => {
  const norm = (u) => { try { u = decodeURIComponent(u); } catch {} return u.normalize('NFC').replace(/\/+$/, '').toLowerCase(); };
  const bySource = new Map([...posts].filter(([, d]) => d.source).map(([id, d]) => [norm(d.source), id]));
  const copies = [];
  for (const file of walk('content/activities')) {
    for (const group of matter(fs.readFileSync(file, 'utf8')).data.records ?? []) {
      for (const item of group.items ?? []) {
        if (!item.title || !item.href) continue;
        const local = /^\/posts\/([^/]+)/.exec(item.href)?.[1];
        const id = bySource.get(norm(item.href)) ?? (local && norm(local));
        const post = id && posts.get(id);
        if (post && post.title === item.title) copies.push(`${file}: ${item.title}`);
      }
    }
  }
  assert.deepEqual(copies, [], '글로 이어진 항목은 title 을 비워 두면 글 제목을 그대로 씁니다. 줄여 부를 때만 적어 주세요.');
});

test('다른 페이지에 보인 글 제목은 그 글 파일의 머리말 제목으로 고친다', async () => {
  const { postSource } = await import('../src/lib/pageEdit.ts');
  const { pageDocument } = await import('../src/lib/pageDocument.ts');
  const file = 'content/posts/article/타입-검사를-통과한-코드가-런타임에-터졌다.md';
  const source = postSource(file);
  assert.deepEqual(source, { path: file, title: '글', post: true });
  for (const bad of ['content/posts/../src/x.md', 'content/activities/woowacourse.md', 'content/posts/article/a/b.md', '/etc/passwd', undefined]) {
    assert.equal(postSource(bad), undefined, String(bad));
  }
  const text = fs.readFileSync(file, 'utf8');
  const doc = pageDocument(text, source, true);
  const title = doc.fields.find((f) => f.key === 'title');
  assert.equal(title.value, posts.get('타입-검사를-통과한-코드가-런타임에-터졌다').title);
  const out = doc.serialize(new Map([['title', '새 제목']]));
  assert.equal(frontTitle(out), '새 제목');
  assert.equal(out.replace(/^title: .*$/m, ''), text.replace(/^title: .*$/m, ''));
});
