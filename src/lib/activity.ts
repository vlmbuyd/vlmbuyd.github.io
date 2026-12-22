import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { getActivities, makeLinkResolver } from './content';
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

/** 시리즈 머리말의 talks 가 가리키는 발표 기록을 활동에서 찾아, 링크를 풀어 돌려줍니다. 찾지 못하면 빌드를 멈춥니다. */
export function seriesTalks(refs: { activity: string; title: string }[]) {
  const resolve = makeLinkResolver();
  return refs.map((ref) => {
    const activity = getActivities().find((a) => a.id === ref.activity);
    const record = activity?.data.records.find((r) => r.items.some((it) => it.title === ref.title));
    const item = record?.items.find((it) => it.title === ref.title);
    if (!activity || !record || !item) throw new Error(`발표 기록을 찾지 못했습니다: ${ref.activity} / ${ref.title}`);
    return {
      ...item,
      extra: item.extra.map((l) => {
        const r = resolve(l.href);
        return { label: l.label, href: r.href!, internal: r.internal, embed: l.embed };
      }),
      uid: `${activity.id}-${activityAnchor(ref.title)}`,
      from: { label: `${activity.data.short}에서 한 발표 모두 보기`, href: `/activities/${activity.id}/#${activityAnchor(record.group)}` },
    };
  });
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
