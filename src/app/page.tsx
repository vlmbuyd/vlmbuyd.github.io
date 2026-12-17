import Link from 'next/link';
import HeroStory from '@/components/HeroStory';
import PostCard from '@/components/PostCard';
import ProjectCard from '@/components/ProjectCard';
import Contact from '@/components/Contact';
import Doodle from '@/components/Doodle';
import { AboutNumbers, AboutPath, AboutStory } from '@/components/AboutSections';
import { PRINCIPLES } from '@/data/resume';
import { getProjects, getPublished, toSummary } from '@/lib/content';
import { vars } from '@/lib/css';
import '@/styles/home.css';

export default function Home() {
  const projects = getProjects().filter((p) => p.data.featured).slice(0, 4);
  const latest = getPublished().slice(0, 4).map(toSummary);

  return (
    <div className="home">
      {/* 첫 화면: 공책 한 장 */}
      <section className="hero">
        <HeroStory />
      </section>

      <AboutStory />

      {/* 프로젝트 */}
      <section className="wrap section" id="work">
        <div className="section-head row" data-reveal="">
          <div>
            <span className="eyebrow">Selected work</span>
            <h2>만든 것들</h2>
          </div>
          <Link href="/projects" className="arrow-link">
            모든 프로젝트 <span className="arrow">→</span>
          </Link>
        </div>
        <div className="projects">
          {projects.map((p, i) => (
            <ProjectCard key={p.id} project={p} index={i} size={i === 0 ? 'large' : 'normal'} />
          ))}
        </div>
      </section>

      {/* 일하는 방식 */}
      <section className="wrap section">
        <div className="section-head" data-reveal="">
          <span className="eyebrow">How I work</span>
          <h2>이렇게 만듭니다</h2>
        </div>
        <div className="principles">
          {PRINCIPLES.map((p, i) => (
            <article key={p.title} className="principle dance-on-hover" data-reveal="" data-draw="" style={vars({ '--d': i })}>
              <Doodle name={p.motif} ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" weight={5} draw boil="always" className="principle-doodle dancer" />
              <h3>{p.title}</h3>
              <p className="muted">{p.body}</p>
            </article>
          ))}
        </div>
      </section>

      <AboutNumbers />
      <AboutPath />

      {/* 최근 글 */}
      <section className="wrap section">
        <div className="section-head row" data-reveal="">
          <div>
            <span className="eyebrow">Writing</span>
            <h2>최근에 쓴 글</h2>
          </div>
          <Link href="/posts" className="arrow-link">
            모든 글 <span className="arrow">→</span>
          </Link>
        </div>
        <div className="posts">
          {latest.map((p, i) => (
            <PostCard key={p.id} post={p} index={i} showDescription={false} />
          ))}
        </div>
      </section>

      <div className="section">
        <Contact id="contact" />
      </div>
    </div>
  );
}
