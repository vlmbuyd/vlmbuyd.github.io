/**
 * PDF 의 원본. 웹과 같은 파일(content/projects, content/applications)을 읽어 A4 종이에 맞게만 놓습니다.
 * 배포할 때 scripts/portfolio-pdf.mjs 가 이 페이지를 PDF 로 인쇄한 뒤 지우므로 사이트에는 PDF 만 남습니다.
 * 쪽 번호와 여백은 paper.module.css 의 @page 가, 쪽을 나누는 일은 브라우저가 맡습니다. 글이 길어지면 쪽이 저절로 늘어납니다.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Fragment } from 'react';
import { SITE } from '@/data/site';
import { applicationPath, applicationTitle, getApplication, pickQuestions, resolveApplication } from '@/lib/applications';
import { getApplications, getProjects, projectParts } from '@/lib/content';
import { applicationPdf, projectPdf } from '@/lib/pdf';
import { ApplicationCover, CaseList, Demos, Facts, More, PaperCase, PaperTalks, Shares, WebLink } from '../../Paper';
import Resume from '../../Resume';
import s from '../../paper.module.css';

export const dynamicParams = false;
export const metadata: Metadata = { title: 'PDF 원본', robots: { index: false, follow: false } };

const withCases = () => getProjects().filter((p) => projectParts(p).parts.some((x) => x.flow.length > 0));

export function generateStaticParams() {
  return [...withCases().map((p) => ({ kind: 'projects', id: p.id })), ...getApplications().map((a) => ({ kind: 'applications', id: a.id })), { kind: 'resumes', id: 'story' }];
}

function ProjectPaper({ id }: { id: string }) {
  const project = withCases().find((p) => p.id === id);
  if (!project) notFound();
  const d = project.data;
  const cases = projectParts(project).parts.filter((p) => p.flow.length > 0);
  return (
    <article className={s.paper} data-paper={projectPdf(id)} data-title={`${d.title} 포트폴리오, ${SITE.name}`}>
      <header className={s.cover}>
        <p className={s.who}>
          <strong>{SITE.name}</strong> {SITE.role}
        </p>
        <h1 className={s.projectName}>{d.title}</h1>
        <p className={s.tagline}>{d.tagline}</p>
        <Facts project={project} />
        <WebLink path={`/projects/${id}/`}>웹에서 보면 화면이 움직이고, 질문을 눌러 자세한 답을 읽을 수 있습니다.</WebLink>
        <Demos project={project} />
        <section className={s.keep}>
          <h2 className={s.h2}>이런 문제를 풀었습니다</h2>
          <CaseList items={cases.map((p) => ({ key: p.no, no: p.no, title: p.title, number: p.numbers[0] }))} />
        </section>
      </header>
      {cases.map((p) => (
        <PaperCase key={p.slug} project={id} part={p} no={p.no} deep={pickQuestions(p, p.deep)} />
      ))}
      <PaperTalks talks={d.talks} cases={cases.map((p) => ({ no: p.no, part: p }))} />
      {d.extras.length > 0 && (
        <section className={s.keep}>
          <h2 className={s.h2}>그 밖에 다듬은 일</h2>
          <ul className={s.plainList}>
            {d.extras.map((x) => (
              <li key={x.text}>
                {x.text}{' '}
                {x.links.map((l) => (
                  <a key={l.href} href={l.href} className={s.inlineLink}>
                    {l.label}
                  </a>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

function ApplicationPaper({ id }: { id: string }) {
  const app = getApplication(id);
  if (!app) notFound();
  const { cases, groups, fit, talks, more, contents } = resolveApplication(app);
  const { moreAfter } = app.data;
  const moreCards = <More items={more} title={app.data.moreTitle} lead={app.data.moreLead} />;
  return (
    <article className={s.paper} data-paper={applicationPdf(id)} data-title={`${applicationTitle(app)}, ${SITE.name}`}>
      <ApplicationCover app={app} fit={fit} cases={cases} contents={contents} path={applicationPath(id)} />
      {groups.map((g) => (
        <div key={g.cases[0].ref}>
          <section className={s.sheet}>
            <h2 className={s.projectName}>{g.project.data.title}</h2>
            <p className={s.tagline}>{g.project.data.tagline}</p>
            <Facts project={g.project} />
            <Demos project={g.project} />
          </section>
          {g.cases.map((c, i) => (
            <Fragment key={c.ref}>
              <PaperCase
                from={i > 0 && g.cases[i - 1].ref === moreAfter ? g.project.data.title : undefined}
                project={c.project.id}
                part={c.part}
                no={c.no}
                angle={c.angle}
                deep={c.deep}
              />
              {c.ref === moreAfter && moreCards}
            </Fragment>
          ))}
        </div>
      ))}
      {!moreAfter && moreCards}
      <div id="paper-records">
        <PaperTalks talks={talks} cases={cases} records />
        <Shares app={app} path={applicationPath(id)} />
      </div>
    </article>
  );
}

type Props = { params: Promise<{ kind: string; id: string }> };

export default async function PaperPage({ params }: Props) {
  const { kind, id } = await params;
  if (kind === 'resumes') return <Resume />;
  return kind === 'projects' ? <ProjectPaper id={id} /> : <ApplicationPaper id={id} />;
}
