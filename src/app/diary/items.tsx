import { PENCILS, type PencilName } from '@ds/tokens';
import Doodle from '@/components/Doodle';
import { DIARY_MARGIN } from '@/data/diary';
import type { NotebookEntry } from '@/lib/content';
import { diaryRenderer } from '@/lib/diaryMarkdown';
import { renderMarkdown } from '@/lib/markdown';

/** 목차에 보일 첫 문장에서 마크다운과 손글씨 기호를 걷어 냅니다. */
const firstLine = (md: string) =>
  (md.trim().split('\n').find((l) => l.trim()) ?? '')
    .replace(/==|\(\(|\)\)|<<|>>|\*\*|^#+\s*|^>\s*|^[-*]\s+/g, '')
    .trim();

/** 일기들을 화면의 장으로 바꿉니다. 같은 날 적은 일기는 한 장에 이어 적습니다. 연도 페이지와 시기별 책이 함께 씁니다. */
export async function diaryItems(entries: NotebookEntry[], pencil: PencilName) {
  const all = await Promise.all(entries.map(async (e) => {
    const iso = e.data.date.toISOString().slice(0, 10);
    const { html } = await renderMarkdown(e.body, { breaks: true, renderer: diaryRenderer });
    return {
      id: e.id,
      date: iso.slice(2).replaceAll('-', '.'),
      iso,
      when: e.data.when,
      title: e.data.title,
      preview: firstLine(e.body),
      html,
      margin: DIARY_MARGIN[e.id] && (
        <Doodle name={DIARY_MARGIN[e.id]} ink="var(--text-2)" paper="var(--bg)" tint={PENCILS[pencil]} />
      ),
    };
  }));
  const items: (typeof all[number] & { more: Omit<typeof all[number], 'margin' | 'date' | 'iso'>[] })[] = [];
  for (const item of all) {
    const day = items.at(-1);
    if (day?.iso === item.iso) day.more.push({ id: item.id, when: item.when, title: item.title, preview: item.preview, html: item.html });
    else items.push({ ...item, more: [] });
  }
  return items;
}
