/**
 * 글 주소(파일 이름)나 제목을 바꾸고, 그 글을 가리키는 다른 파일을 함께 고칩니다.
 * 브라우저 편집기가 발행할 때 하는 일과 같습니다(src/lib/postRefs.ts).
 *
 *   npm run post:rename -- <지금 주소> <새 주소>
 *   npm run post:rename -- <주소> --title "새 제목"
 */
import fs from 'node:fs';
import path from 'node:path';
import { REF_FILE, frontTitle, syncPostRefs } from '../src/lib/postRefs.ts';

const args = process.argv.slice(2);
const at = args.indexOf('--title');
const title = at >= 0 ? args.splice(at, 2)[1] : undefined;
const [from, to = from] = args.map((a) => a.normalize('NFC'));
if (!from || (to === from && !title)) {
  console.error('쓰는 법: npm run post:rename -- <지금 주소> <새 주소> [--title "새 제목"]');
  process.exit(1);
}

const walk = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)])) : []);
const file = walk('content/posts').find((f) => path.basename(f, '.md').normalize('NFC') === from);
if (!file) {
  console.error(`content/posts 에서 ${from}.md 를 찾지 못했어요.`);
  process.exit(1);
}
const target = path.join(path.dirname(file), `${to}.md`);
if (target !== file && fs.existsSync(target)) {
  console.error(`${target} 가 이미 있어요.`);
  process.exit(1);
}

let own = fs.readFileSync(file, 'utf8');
const fromTitle = frontTitle(own);
if (title) own = own.replace(/^(---\r?\n[\s\S]*?^)title:.*$/m, `$1title: ${JSON.stringify(title)}`);
const change = { fromSlug: from, toSlug: to, fromTitle, toTitle: title ?? fromTitle };

const changed = [];
for (const ref of ['content', 'src/app', 'src/components', 'src/data', 'src/lib'].flatMap(walk)) {
  const rel = ref.split(path.sep).join('/');
  if (ref === file || !REF_FILE.test(rel)) continue;
  const before = fs.readFileSync(ref, 'utf8');
  const after = syncPostRefs(before, change, rel);
  if (after !== before) {
    fs.writeFileSync(ref, after);
    changed.push(rel);
  }
}
fs.writeFileSync(target, own);
if (target !== file) fs.rmSync(file);
console.log(`${path.relative('.', target)} 로 옮겼어요.`);
console.log(changed.length ? `함께 고친 파일:\n  ${changed.join('\n  ')}` : '이 글을 가리키는 다른 파일은 없어요.');
