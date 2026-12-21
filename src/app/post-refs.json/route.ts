import fs from 'node:fs';
import path from 'node:path';
import { getPosts, postFile } from '@/lib/content';
import { mentionsPost, REF_FILE } from '@/lib/postRefs';

export const dynamic = 'force-static';

/** 저장소 안에서 글 주소나 글 제목 링크가 적힌 파일 목록. 편집기가 글 주소나 제목을 바꿀 때 같이 고칠 파일을 찾습니다. */
function files(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name);
    return d.isDirectory() ? files(full) : [full];
  });
}

export function GET() {
  const root = process.cwd();
  const texts = ['content', 'src/app', 'src/components', 'src/data', 'src/lib']
    .flatMap((dir) => files(path.join(root, dir)))
    .map((file) => path.relative(root, file).split(path.sep).join('/').normalize('NFC'))
    .filter((file) => REF_FILE.test(file))
    .map((file) => ({ file, text: fs.readFileSync(path.join(root, file), 'utf8') }));
  const index: Record<string, string[]> = {};
  for (const post of getPosts()) {
    const link = `[${post.data.title}](`;
    const own = postFile(post);
    const hits = texts
      .filter(({ file, text }) => file !== own && (mentionsPost(text, post.id, file) || text.includes(link)))
      .map(({ file }) => file);
    if (hits.length) index[post.id] = hits;
  }
  return Response.json(index);
}
