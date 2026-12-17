import Link from 'next/link';
import HeroStory from '@/components/HeroStory';
import PostCard from '@/components/PostCard';
import Polaroid from '@/components/Polaroid';
import ProjectCard from '@/components/ProjectCard';
import Contact from '@/components/Contact';
import { AboutPath } from '@/components/AboutSections';
import { getProjects, getPublished, toSummary } from '@/lib/content';
import { formatDate } from '@/lib/format';
import '@/styles/home.css';

const picks = ['사용자의-84는-어디서-떠났을까', '스스로-일하고-함께-일하는-훅', '우테코-레벨3-회고-부족함을-드러내기'];

export default function Home() {
  const projects = getProjects()
    .filter((p) => p.data.featured)
    .slice(0, 4);
  const published = getPublished();
  const selected = picks.flatMap((id) => published.filter((p) => p.id === id)).map(toSummary);
  const recent = published.filter((p) => !picks.includes(p.id)).slice(0, 3);

  return (
    <div className="home">
      <HeroStory />
      <section className="wrap section" id="work">
        <div className="section-head" data-reveal="">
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
      <section className="wrap section">
        <div className="section-head" data-reveal="">
          <div>
            <span className="eyebrow">Selected writing</span>
            <h2>먼저 읽어 볼 글</h2>
          </div>
          <Link href="/posts" className="arrow-link">
            모든 글 <span className="arrow">→</span>
          </Link>
        </div>
        <div className="posts">
          {selected.map((p, i) =>
            p.category === 'journal' ? <Polaroid key={p.id} post={p} index={i} /> : <PostCard key={p.id} post={p} index={i} showDescription={false} />,
          )}
        </div>
        <div className="recent" data-reveal="">
          <h3 className="hand">최근에 쓴 다른 글</h3>
          {recent.map(({ id, data }) => (
            <Link key={id} href={`/posts/${id}`}>
              <span>{data.title}</span>
              <time dateTime={data.date.toISOString()}>{formatDate(data.date, 'short')}</time>
              <span className="arrow" aria-hidden="true">
                ↗
              </span>
            </Link>
          ))}
        </div>
      </section>
      <AboutPath />
      <Contact />
    </div>
  );
}
