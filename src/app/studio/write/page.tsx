import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import matter from 'gray-matter';
import Writer, { type PostIndex } from './Writer';

export const metadata: Metadata = { title: '글쓰기', robots: { index: false, follow: false } };

/** 고칠 글을 고를 수 있도록 빌드할 때 글 목록을 만들어 둡니다. 본문은 열 때 저장소에서 새로 읽습니다. */
function postIndex(): PostIndex[] {
  const root = path.join(process.cwd(), 'content', 'posts');
  const walk = (dir: string): string[] =>
    fs.existsSync(dir)
      ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : /\.md$/.test(d.name) && !d.name.startsWith('_') ? [path.join(dir, d.name)] : []))
      : [];
  return walk(root)
    .map((file) => {
      const { data } = matter(fs.readFileSync(file, 'utf8'));
      const date = data.date instanceof Date ? data.date.toISOString() : String(data.date ?? '');
      return {
        path: path.relative(process.cwd(), file).split(path.sep).join('/'),
        slug: path.basename(file, '.md').normalize('NFC'),
        title: String(data.title ?? ''),
        category: String(data.category ?? ''),
        date,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export default function WritePage() {
  return <Writer posts={postIndex()} />;
}
