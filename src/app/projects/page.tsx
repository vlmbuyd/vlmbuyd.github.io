import copy from '@/data/page-copy.json';
import { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import CosmosBackdrop from '@/components/CosmosBackdrop';
import OwnerPortfolios from '@/components/OwnerPortfolios';
import ProjectCard from '@/components/ProjectCard';
import ArchiveTile from '@/components/ArchiveTile';
import SectionHead from '@/components/SectionHead';
import { getArchive, getProjects } from '@/lib/content';
import { vars } from '@/lib/css';
import '@/styles/projects-page.css';

export const metadata: Metadata = { title: '프로젝트', description: '팀과 함께, 그리고 혼자 만든 프로젝트를 모았습니다.' };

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
          <span className="serif-line">Things I&apos;ve built.</span>
          <span className="ko">프로젝트</span>
        </h1>
        <p className="muted lead" data-reveal="" style={vars({ '--d': 2 })} data-page-field="소개">
          {lineBreaks(copy['/projects']['소개'])}
        </p>
        <OwnerPortfolios />
      </header>

      <section className="wrap group">
        <SectionHead eyebrow="Team projects" title="팀 프로젝트" count={team.length} />
        <div className="grid">
          {team.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} />
          ))}
        </div>
      </section>

      <section className="wrap group">
        <SectionHead eyebrow="Personal projects" title="개인 프로젝트" count={personal.length} />
        <div className="grid">
          {personal.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} />
          ))}
        </div>
      </section>

      {archive.length > 0 && (
        <section className="wrap group archive" id="archive">
          <SectionHead
            eyebrow="Archive"
            title="화면으로 보는 아카이브"
            count={archive.length}
            note={<span data-page-field="아카이브 소개">{lineBreaks(copy['/projects']['아카이브 소개'])}</span>}
          />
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
