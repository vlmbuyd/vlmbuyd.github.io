import { getActivities, getProjects, makeLinkResolver, type Activity, type Project } from './content';
import { renderMarkdown } from './markdown';

const docs = import.meta.glob<string>('/src/data/embeds/*.{md,js,ts}', { query: '?raw', import: 'default', eager: true });

/** src/data/embeds 의 정리 글이나 코드를 HTML로 바꿉니다. */
export async function docHtml(file: string, lang?: string) {
  const raw = docs[`/src/data/embeds/${file}`];
  if (!raw) return undefined;
  return renderMarkdown(lang ? '```' + lang + '\n' + raw + '\n```' : raw);
}

export const KIND_LABEL = { program: '교육 과정', club: '동아리', project: '지원 사업' } as const;

/** 활동과 그 활동에서 만든 프로젝트를 함께 돌려줍니다. */
export async function getActivitiesWithProjects() {
  const [activities, projects] = await Promise.all([getActivities(), getProjects()]);
  return activities.map((a) => ({
    activity: a,
    projects: projects.filter((p) => p.data.activity === a.id),
  }));
}

export async function activityOf(project: Project): Promise<Activity | undefined> {
  if (!project.data.activity) return undefined;
  const all = await getActivities();
  return all.find((a) => a.id === project.data.activity);
}

export { makeLinkResolver };
