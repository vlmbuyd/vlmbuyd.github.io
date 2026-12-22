import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { renderMarkdown } from '@/lib/markdown';
import { parseConcepts } from '@/lib/concepts';

/** 지도 카드를 펼쳤을 때 보이는 설명. note 는 이 내용을 정리한 노트의 자리입니다. */
export type Concept = { title: string; html: string; note?: { href: string; label: string } };

/** 시리즈의 개념 설명(content/maps/concepts/시리즈.md)을 카드 id 로 찾게 읽습니다. 없는 시리즈는 빈 목록입니다. */
export async function readConcepts(series: string): Promise<Record<string, Concept>> {
  const file = `content/maps/concepts/${series}.md`;
  if (!/^[\w-]+$/.test(series) || !existsSync(file)) return {};
  const list = await Promise.all(
    parseConcepts(readFileSync(file, 'utf8')).map(async ({ id, title, body, note }) => {
      const { html } = await renderMarkdown(body, { headingIds: false });
      return [id, { title, html, note }] as const;
    }),
  );
  return Object.fromEntries(list);
}
