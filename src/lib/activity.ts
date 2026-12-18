import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { getActivities } from './content';
import { renderMarkdown } from './markdown';

export const KIND_LABEL = { program: '교육 과정', club: '동아리', project: '지원 사업' } as const;

export const activityAnchor = (s: string) => s.replace(/[^\w가-힣]+/g, '-');

/** 활동에서 학습 노트를 연결한 항목을 찾아, 노트에서도 스터디와 저장소로 갈 수 있게 합니다. */
export function studyLinks(seriesId: string) {
  const note = `/shelf/${seriesId}/`;
  for (const { id, data } of getActivities()) {
    for (const record of data.records) {
      if (record.part !== '스터디') continue;
      const item = record.items.find((entry) => entry.href === note);
      if (!item) continue;
      return {
        title: record.group,
        href: `/activities/${id}/#${activityAnchor(record.group)}`,
        art: record.art,
        repository: item.extra.find((link) => link.href.startsWith('https://github.com/')),
      };
    }
  }
}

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
