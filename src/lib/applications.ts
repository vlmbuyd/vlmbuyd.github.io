/**
 * 회사별 지원 포트폴리오(content/applications)를 화면과 PDF 가 함께 쓰는 모양으로 풉니다.
 * 없는 사례나 질문을 가리키면 여기서 멈춰, 빈 페이지가 배포되지 않습니다.
 */
import { artFor } from './art';
import { getApplications, getProjects, projectParts, type Application, type PartQuestion, type Project, type ProjectPart, type ProjectTalk } from './content';
import { RECORDS, SHARE_PROJECTS, type ShareProject } from '../data/shares';
import { DOODLES } from './doodles';

export type ResolvedCase = {
  no: string;
  ref: string;
  project: Project;
  part: ProjectPart;
  angle?: string;
  deep: PartQuestion[];
  /** 회사 파일에서 고른 질문. 고르지 않은 사례에는 없습니다. */ questions?: PartQuestion[];
};
/** 같은 프로젝트의 사례를 이어서 묶은 것. 처음 보는 사람을 위해 묶음 앞에 프로젝트 소개를 둡니다. */
export type CaseGroup = { project: Project; cases: ResolvedCase[] };

/** 목차 한 줄. 사례에는 번호(no)가 있고 나머지 구역에는 없습니다. label 은 짧은 이름, title 은 그 구역의 큰 제목입니다. */
export type ContentsItem = { key: string; no?: string; label: string; title: string };

/** fit 의 답 한 조각. to 가 있으면 그 말에 링크를 겁니다. */
export type AnswerPiece = { text: string; to?: { href: string } | { case: ResolvedCase } | { talk: string } | { notes: true } };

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
    return {
      no: String(k + 1).padStart(2, '0'),
      ref: c.ref,
      project,
      part,
      angle: c.angle,
      deep: pickQuestions(part, c.deep ?? part.deep),
      questions: c.questions && pickQuestions(part, c.questions),
    };
  });

  const groups: CaseGroup[] = [];
  for (const c of cases) {
    if (groups.at(-1)?.project.id === c.project.id) groups.at(-1)!.cases.push(c);
    else groups.push({ project: c.project, cases: [c] });
  }

  const caseOf = (ref: string) => cases.find((c) => c.ref === ref) ?? fail(app, `${ref} 는 이 파일의 cases 에 없습니다.`);
  const talks: ProjectTalk[] = app.data.talks.map((ref) => {
    const [id, name] = ref.split('/');
    const all = projectOf(id).data.talks;
    return all.find((t) => t.id === name) ?? fail(app, `${ref} 논의 기록이 없습니다. 있는 기록: ${all.map((t) => `${id}/${t.id}`).join(', ')}`);
  });
  // 소개의 근거가 가리키는 사례도 이 파일에 있어야 합니다.
  for (const x of app.data.intro) for (const l of x.links) if ('case' in l) caseOf(l.case);
  if (app.data.moreAfter) caseOf(app.data.moreAfter);
  const more = app.data.more.map((m) => {
    const project = projectOf(m.ref);
    const known: ShareProject = SHARE_PROJECTS[m.ref] ?? { what: project.data.tagline, did: project.data.summary.split('\n')[0], number: project.data.numbers[0] };
    return { ...known, ref: m.ref, project, what: m.what ?? known.what, did: m.did ?? known.did };
  });

  // 목차의 짧은 이름은 큰 제목에 그대로 나오는 말이어야, 눌러서 간 자리가 같은 곳인 줄 압니다.
  const { moreTitle, moreShort = moreTitle, moreAfter, shares } = app.data;
  const item = (key: string, label: string, title = label, no?: string): ContentsItem[] =>
    title.includes(label) ? [{ key, no, label, title }] : fail(app, `목차 이름 "${label}"이(가) 제목 "${title}"에 없습니다.`);
  const services = more.length > 0 ? item('services', moreShort, moreTitle) : [];
  const contents = [
    ...cases.flatMap((c) => [...item(c.ref, c.part.short, c.part.title, c.no), ...(c.ref === moreAfter ? services : [])]),
    ...(moreAfter ? [] : services),
    ...(talks.length + shares.talks.length + shares.notes.length > 0 ? item('records', RECORDS.title) : []),
  ];
  // 짧은 소개는 사례뿐 아니라 만든 서비스처럼 목차에 있는 구역으로도 이어집니다.
  const placeOf = (key: string) => contents.find((c) => c.key === key) ?? fail(app, `${key} 는 이 파일의 목차에 없습니다.`);
  const linkOf = (to: string): AnswerPiece['to'] => {
    if (!to.startsWith('#')) return { href: to };
    if (to === '#notes' && shares.notes.length > 0) return { notes: true };
    const talk = to.match(/^#talk\/(.+)$/)?.[1];
    if (talk) return talks.some((t) => t.id === talk) ? { talk } : fail(app, `${to} 는 이 파일의 talks 에 없습니다.`);
    return { case: caseOf(to.slice(1)) };
  };
  const fit = app.data.fit.map((f) => ({
    ...f,
    cases: f.cases.map(placeOf),
    answer: f.answer
      .split(/(\[[^\]]+\]\([^)\s]+\))/)
      .filter(Boolean)
      .map((x): AnswerPiece => {
        const m = x.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        return m ? { text: m[1], to: linkOf(m[2]) } : { text: x };
      }),
  }));
  return { cases, groups, fit, talks, more, contents };
}

/** 회사 로고를 연필로 다시 그린 그림. 없는 낙서를 적으면 다른 그림으로 바뀌지 않고 여기서 멈춥니다. */
export function applicationArt(app: Application) {
  const art = app.data.art;
  if (!art) return undefined;
  if (!DOODLES[art.motif]) fail(app, `${art.motif} 낙서가 없습니다. src/data/doodles.json 에 먼저 그립니다.`);
  return artFor({ seed: `apply-${app.id}`, kind: 'project', ...art });
}

/** 첫 문장을 줄이 바뀌어도 되는 구절로 나눕니다. 쉼표 뒤나 이름 앞에서만 끊깁니다. */
export const phrases = (headline: string) => headline.split(/(?<=,) | (?=김예안)/);

export const getApplication = (id: string) => getApplications().find((a) => a.id === id);

export { applicationPath } from './pdf';
export const applicationTitle = ({ data: d }: Application) => [d.company, d.position, d.company ? '지원 포트폴리오' : '포트폴리오'].filter(Boolean).join(' ');
