/**
 * 회사별 지원 포트폴리오(content/applications)를 화면과 PDF 가 함께 쓰는 모양으로 풉니다.
 * 없는 사례나 질문을 가리키면 여기서 멈춰, 빈 페이지가 배포되지 않습니다.
 */
import { getApplications, getProjects, projectParts, type Application, type PartQuestion, type Project, type ProjectPart, type ProjectTalk } from './content';

export type ResolvedCase = { no: string; ref: string; project: Project; part: ProjectPart; angle?: string; deep: PartQuestion[] };
/** 같은 프로젝트의 사례를 이어서 묶은 것. 처음 보는 사람을 위해 묶음 앞에 프로젝트 소개를 둡니다. */
export type CaseGroup = { project: Project; cases: ResolvedCase[] };

const fail = (app: Application, message: string): never => {
  throw new Error(`content/applications/${app.id}.md: ${message}`);
};

/** 질문 제목으로 본문의 질문을 찾습니다. */
export function pickQuestions(part: ProjectPart, titles: string[]): PartQuestion[] {
  return titles.map((title) => {
    const q = part.questions.find((x) => x.title === title);
    if (!q) throw new Error(`"${part.title}"에 "${title}" 질문이 없습니다. 있는 질문: ${part.questions.map((x) => x.title).join(', ')}`);
    return q;
  });
}

export function resolveApplication(app: Application) {
  const projects = getProjects();
  const projectOf = (id: string) => projects.find((p) => p.id === id) ?? fail(app, `${id} 프로젝트가 없습니다.`);

  const cases: ResolvedCase[] = app.data.cases.map((c, k) => {
    const [id, slug] = c.ref.split('/');
    const project = projectOf(id);
    const part = projectParts(project).parts.find((p) => p.slug === slug) ?? fail(app, `${c.ref} 사례가 없습니다.`);
    if (part.flow.length === 0) fail(app, `${c.ref} 사례에 생각의 흐름(flow)이 없습니다.`);
    return { no: String(k + 1).padStart(2, '0'), ref: c.ref, project, part, angle: c.angle, deep: pickQuestions(part, c.deep ?? part.deep) };
  });

  const groups: CaseGroup[] = [];
  for (const c of cases) {
    if (groups.at(-1)?.project.id === c.project.id) groups.at(-1)!.cases.push(c);
    else groups.push({ project: c.project, cases: [c] });
  }

  const caseOf = (ref: string) => cases.find((c) => c.ref === ref) ?? fail(app, `${ref} 는 이 파일의 cases 에 없습니다.`);
  const fit = app.data.fit.map((f) => ({ ...f, cases: f.cases.map(caseOf) }));
  const talks: ProjectTalk[] = app.data.talks.map((ref) => {
    const [id, name] = ref.split('/');
    const all = projectOf(id).data.talks;
    return all.find((t) => t.id === name) ?? fail(app, `${ref} 논의 기록이 없습니다. 있는 기록: ${all.map((t) => `${id}/${t.id}`).join(', ')}`);
  });
  const more = app.data.more.map((m) => ({ ...m, project: projectOf(m.ref) }));
  return { cases, groups, fit, talks, more };
}

export const getApplication = (id: string) => getApplications().find((a) => a.id === id);

/** 페이지 주소. 공통 포트폴리오는 /portfolio, 회사별은 /portfolio/<파일 이름> 입니다. */
export const applicationPath = (id: string) => (id === 'base' ? '/portfolio/' : `/portfolio/${id}/`);
export const applicationTitle = ({ data: d }: Application) => [d.company, d.position, d.company ? '지원 포트폴리오' : '포트폴리오'].filter(Boolean).join(' ');
