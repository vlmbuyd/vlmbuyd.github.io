import Link from 'next/link';
import HeroStory from '@/components/HeroStory';
import PostCard from '@/components/PostCard';
import ProjectCard from '@/components/ProjectCard';
import Contact from '@/components/Contact';
import { AboutPath } from '@/components/AboutSections';
import { getProjects, getPublished, toSummary } from '@/lib/content';
import { formatDate } from '@/lib/format';
import '@/styles/home.css';

const picks = ['사용자의-84는-어디서-떠났을까', '디자이너도-기획자도-믿지-않는-아키텍처', '팀-ai-워크플로우를-만들고-결정권을-나누기까지'];

export default function Home() {
  const featured = getProjects().find((p) => p.id === 'knot');
  const published = getPublished();
  const selected = picks.flatMap((id) => published.filter((p) => p.id === id)).map(toSummary);
  const recent = published.filter((p) => !picks.includes(p.id)).slice(0, 3);

  return (
    <div className="home">
      <HeroStory />
      {featured && (
        <section className="wrap section" id="work">
          <div className="section-head" data-reveal="">
            <div>
              <span className="eyebrow">Project</span>
              <h2>지금 만드는 프로젝트</h2>
            </div>
            <Link href="/projects" className="arrow-link">
              모든 프로젝트 <span className="arrow">→</span>
            </Link>
          </div>
          <ProjectCard project={featured} size="large" />
        </section>
      )}
      <section className="wrap section">
        <div className="section-head" data-reveal="">
          <div>
            <span className="eyebrow">Selected writing</span>
            <h2>대표 글</h2>
            <p className="selection hand">knot을 만들며 사용자 경험, 코드 설계, 협업 방식을 바꾼 이야기를 한 편씩 골랐습니다.</p>
          </div>
          <Link href="/posts" className="arrow-link">
            모든 글 <span className="arrow">→</span>
          </Link>
        </div>
        <div className="posts">
          {selected.map((p, i) => (
            <PostCard key={p.id} post={p} index={i} showDescription={false} />
          ))}
        </div>
        <div className="recent" data-reveal="">
          <h3 className="hand">최근 글</h3>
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
