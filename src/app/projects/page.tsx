import type { Metadata } from 'next';
import Link from 'next/link';
import CosmosBackdrop from '@/components/CosmosBackdrop';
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
  const shown = new Set(projects.map((p) => p.id));
  const archive = getArchive().filter((p) => !shown.has(p.id) && (p.data.cover || !p.data.caseStudy));
  return (
    <div className="projects-page">
      <header className="wrap head">
        <CosmosBackdrop planet="ringplanet" />
        <span className="eyebrow" data-reveal="">
          Projects
        </span>
        <h1 data-reveal="" style={vars({ '--d': 1 })}>
          <span className="serif-line">Things I&apos;ve built.</span>
          <span className="ko">프로젝트</span>
        </h1>
        <p className="muted lead" data-reveal="" style={vars({ '--d': 2 })}>
          팀 프로젝트와 개인 프로젝트를 모았습니다.<br />
          knot를 만들며 풀어 온 문제와 해결 과정은 knot&nbsp;페이지에 포트폴리오로 정리했습니다.
        </p>
        <p data-reveal="" style={vars({ '--d': 3 })}>
          <Link href="/projects/knot#portfolio" className="arrow-link">
            knot 포트폴리오 <span className="arrow">→</span>
          </Link>
        </p>
      </header>

      <section className="wrap group">
        <div className="group-head" data-reveal="">
          <h2>팀 프로젝트</h2>
          <span className="mono faint">{String(team.length).padStart(2, '0')}</span>
        </div>
        <div className="grid">
          {team.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} />
          ))}
        </div>
      </section>

      <section className="wrap group">
        <div className="group-head" data-reveal="">
          <h2>개인 프로젝트</h2>
          <span className="mono faint">{String(personal.length).padStart(2, '0')}</span>
        </div>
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
            <p className="muted sub">사례로 풀어 쓰지 않은 작업까지 실제 화면으로 짧게 모았습니다.<br />마우스를 올리면 영상이 재생됩니다.</p>
          </div>
          <span className="mono faint">{String(archive.length).padStart(2, '0')}</span>
        </div>
        <div className="grid grid--archive">
          {archive.map((p, i) => (
            <ArchiveTile key={p.id} project={p} index={i} />
          ))}
        </div>
      </section>
    </div>
  );
}
