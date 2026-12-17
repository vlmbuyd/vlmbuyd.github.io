import type { Metadata } from 'next';
import PluckLine from '@/components/PluckLine';
import ProjectCard from '@/components/ProjectCard';
import ArchiveTile from '@/components/ArchiveTile';
import { getArchive, getProjects } from '@/lib/content';
import { vars } from '@/lib/css';
import '@/styles/projects-page.css';

export const metadata: Metadata = { title: '프로젝트', description: '팀과 함께, 그리고 혼자 만든 프로젝트를 모았습니다.' };

export default function ProjectsPage() {
  const projects = getProjects();
  const team = projects.filter((p) => p.data.type === 'team');
  const personal = projects.filter((p) => p.data.type === 'personal');
  const [lead, ...restTeam] = team;
  const archive = getArchive().filter((p) => p.data.cover || !p.data.caseStudy);
  return (
    <div className="projects-page">
      <header className="wrap head">
        <span className="eyebrow" data-reveal="">
          Projects
        </span>
        <h1 data-reveal="" style={vars({ '--d': 1 })}>
          <span className="serif-line">Things I&apos;ve built,</span>
          <span className="ko">그리고 그 과정에서 고민한 것들</span>
        </h1>
        <p className="muted lead" data-reveal="" style={vars({ '--d': 2 })}>
          사용자가 실제로 쓰는 서비스를 팀과 함께 만들었고, 매일 쓰는 도구는 직접 만들어 쓰고 있습니다. 각 프로젝트에서 맡은 일과 풀어 낸 문제를 정리했습니다.
        </p>
      </header>

      <section className="wrap group">
        <div className="group-head" data-reveal="">
          <h2>팀 프로젝트</h2>
          <span className="mono faint">{String(team.length).padStart(2, '0')}</span>
        </div>
        <PluckLine tone="quiet" />
        {lead && (
          <div className="lead-project">
            <ProjectCard project={lead} size="large" />
          </div>
        )}
        <div className="grid">
          {restTeam.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} />
          ))}
        </div>
      </section>

      <section className="wrap group">
        <div className="group-head" data-reveal="">
          <h2>개인 프로젝트</h2>
          <span className="mono faint">{String(personal.length).padStart(2, '0')}</span>
        </div>
        <PluckLine tone="quiet" />
        <div className="grid">
          {personal.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} />
          ))}
        </div>
      </section>

      <section className="wrap group archive" id="archive">
        <div className="group-head" data-reveal="">
          <div>
            <h2>화면으로 보는 아카이브</h2>
            <p className="muted sub">사례로 풀어 쓰지 않은 작업까지 실제 화면으로 짧게 모았습니다. 마우스를 올리면 영상이 재생됩니다.</p>
          </div>
          <span className="mono faint">{String(archive.length).padStart(2, '0')}</span>
        </div>
        <PluckLine tone="quiet" />
        <div className="grid grid--archive">
          {archive.map((p, i) => (
            <ArchiveTile key={p.id} project={p} index={i} />
          ))}
        </div>
      </section>
    </div>
  );
}
