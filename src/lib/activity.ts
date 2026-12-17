import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdown } from './markdown';

export const KIND_LABEL = { program: '교육 과정', club: '동아리', project: '지원 사업' } as const;

/** src/data/embeds 의 정리 글이나 코드를 HTML로 바꿉니다. */
export async function docHtml(file: string, lang?: string) {
  const full = path.join(process.cwd(), 'src/data/embeds', file);
  if (!fs.existsSync(full)) return undefined;
  const raw = fs.readFileSync(full, 'utf8');
  return (await renderMarkdown(lang ? '```' + lang + '\n' + raw + '\n```' : raw)).html;
}

export function readEmbedJson<T>(file: string): T | undefined {
  const full = path.join(process.cwd(), 'src/data/embeds', file);
  return fs.existsSync(full) ? (JSON.parse(fs.readFileSync(full, 'utf8')) as T) : undefined;
}
