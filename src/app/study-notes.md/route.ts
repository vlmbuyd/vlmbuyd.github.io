import fs from 'node:fs';
import path from 'node:path';

// 어떤 AI에게든 "https://vlmbuyd.github.io/study-notes.md 를 읽고 따라 줘" 라고 하면 되도록, 공부 짝 지침을 주소 하나로 내놓습니다.
// 내용은 skills/study-notes/prompts/chat-prompt.md 한 곳에만 있습니다.
export const dynamic = 'force-static';

export function GET() {
  const text = fs.readFileSync(path.join(process.cwd(), 'skills/study-notes/prompts/chat-prompt.md'), 'utf8');
  return new Response(text, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
