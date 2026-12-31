/**
 * 다른 AI 프로그램이 MCP 로 남긴 새 초안을 내 페이지로 옮깁니다.
 * 저장한 뒤에만 받은 자리를 치웁니다. 옮기다 꺼져도 다음에 켤 때 같은 id 로 다시 읽어서 둘로 늘지 않습니다.
 */
import { getDraft, putDraft } from '../lib/store';
import { markdownToDoc } from '../lib/markdown';
import { slugify } from '../lib/slug';
import { planImport } from './importPages';

/** 다른 AI가 써 준 글로 내 페이지에 새 초안을 만듭니다. */
export async function addPage(id: string, title: string, body: string) {
  const [page] = planImport([{ path: `${id}.md`, text: `---\ntitle: ${JSON.stringify(title)}\n---\n\n${body}` }], []);
  const now = Date.now();
  await putDraft({ id, slug: slugify(title), frontMatter: page.frontMatter, body: page.body, doc: markdownToDoc(page.body), title, unplaced: true, createdAt: now, updatedAt: now });
}

let busy = false;
export async function takeReceived(): Promise<string[]> {
  if (busy) return [];
  busy = true;
  const titles: string[] = [];
  try {
    for (const { name, id, title, body } of await window.studio.mcp.received()) {
      if (!(await getDraft(id))) {
        await addPage(id, title, body);
        titles.push(title);
      }
      await window.studio.mcp.taken(name);
    }
  } finally {
    busy = false;
  }
  return titles;
}
