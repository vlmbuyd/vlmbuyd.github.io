import copy from '@/data/page-copy.json';
import { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import CosmosBackdrop from '@/components/CosmosBackdrop';
import OwnerPortfolios from '@/components/OwnerPortfolios';
import ProjectCard from '@/components/ProjectCard';
import ArchiveTile from '@/components/ArchiveTile';
import { getArchive, getProjects } from '@/lib/content';
import { vars } from '@/lib/css';
import '@/styles/projects-page.css';

export const metadata: Metadata = { title: '프로젝트', description: '팀과 함께, 그리고 혼자 만든 프로젝트를 모았습니다.' };

/** 묶음의 이름. 첫 화면에 카드의 프로젝트 이름까지 들어오도록, 서재의 묶음처럼 이름과 개수를 한 줄에 둡니다. */
function GroupHead({ title, count, children }: { title: string; count: number; children?: ReactNode }) {
  return (
    <div className="group-head" data-reveal="">
      <h2>
        {title} <small>{count}개</small>
      </h2>
      {children}
    </div>
  );
}

export default function ProjectsPage() {
  const projects = getProjects();
  const team = projects.filter((p) => p.data.type === 'team');
  const personal = projects.filter((p) => p.data.type === 'personal');
  const shown = new Set(projects.map((p) => p.id));
  const archive = getArchive().filter((p) => !shown.has(p.id) && (p.data.cover || !p.data.caseStudy));
  return (
    <div className="projects-page">
      <header className="wrap head">
        <CosmosBackdrop scene="rocket" />
        <span className="eyebrow" data-reveal="">
          Projects
        </span>
        <h1 data-reveal="" style={vars({ '--d': 1 })}>
          Things I&apos;ve built.
        </h1>
        <p className="muted lead" data-reveal="" style={vars({ '--d': 2 })} data-page-field="소개">
          {lineBreaks(copy['/projects']['소개'])}
        </p>
      </header>

      <section className="wrap group">
        <GroupHead title="팀 프로젝트" count={team.length}>
          <OwnerPortfolios />
        </GroupHead>
        <div className="grid">
          {team.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} />
          ))}
        </div>
      </section>

      <section className="wrap group">
        <GroupHead title="개인 프로젝트" count={personal.length} />
        <div className="grid">
          {personal.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} />
          ))}
        </div>
      </section>

      {archive.length > 0 && (
        <section className="wrap group archive" id="archive">
          <GroupHead title="화면으로 보는 아카이브" count={archive.length} />
          <p className="group-note" data-page-field="아카이브 소개">
            {lineBreaks(copy['/projects']['아카이브 소개'])}
          </p>
          <div className="grid grid--archive">
            {archive.map((p, i) => (
              <ArchiveTile key={p.id} project={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
