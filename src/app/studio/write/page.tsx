import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import matter from 'gray-matter';
import Writer, { type PostIndex } from './Writer';

export const metadata: Metadata = { title: '글쓰기', robots: { index: false, follow: false } };

/** 고칠 글을 고를 수 있도록 빌드할 때 글 목록을 만들어 둡니다. 본문은 열 때 저장소에서 새로 읽습니다. */
function postIndex(folder = 'posts'): PostIndex[] {
  const root = path.join(process.cwd(), 'content', folder);
  const walk = (dir: string): string[] =>
    fs.existsSync(dir)
      ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : /\.md$/.test(d.name) && !/\.log\.md$/.test(d.name) && !d.name.startsWith('_') ? [path.join(dir, d.name)] : []))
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

/** AI 에게 줄 공부 노트 지침. 스킬 폴더의 파일 하나만 고치면 편집기에도 그대로 들어옵니다. */
function notePrompt() {
  const file = path.join(process.cwd(), 'skills', 'study-notes', 'prompts', 'chat-prompt.md');
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

export default function WritePage() {
  // content/drafts 는 빌드에 들어가지 않는 초안 자리입니다. AI 가 저장소에 써 둔 노트를 여기서 이어 다듬습니다.
  return <Writer posts={postIndex()} repoDrafts={postIndex('drafts')} notePrompt={notePrompt()} />;
}
