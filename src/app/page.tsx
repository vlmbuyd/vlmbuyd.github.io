import Link from 'next/link';
import HeroStory from '@/components/HeroStory';
import WritingBento, { type BentoItem } from '@/components/WritingBento';
import ProjectCard from '@/components/ProjectCard';
import Contact from '@/components/Contact';
import { AboutPath } from '@/components/AboutSections';
import { getProjects, getPublished, toSummary } from '@/lib/content';
import { PENCILS, type PencilName } from '@/lib/palette';
import '@/styles/home.css';

// 벨로그에서 좋아요를 많이 받은 순서. 개발 글과 회고를 함께 둡니다.
// 회고는 기본 그림이 비슷해지므로 그림과 색을 글마다 따로 고릅니다.
const picks: { id: string; size: BentoItem['size']; tone: BentoItem['tone']; motif?: string; color?: PencilName }[] = [
  { id: 'knot-망한-회의-100번-하고-만든-서비스', size: 'hero', tone: 'glow' },
  { id: '아무도-대신-치러줄-수-없는-시험', size: 'small', tone: 'tint', motif: 'stopwatch', color: 'rose' },
  { id: '이-정도는-다-하는-거지', size: 'small', tone: 'plain', motif: 'sprout', color: 'sage' },
  { id: '디자이너도-기획자도-믿지-않는-아키텍처', size: 'small', tone: 'plain', color: 'blue' },
  { id: '우리의-미래는-불확실하기에-더-아름답다', size: 'wide', tone: 'tint', motif: 'letter', color: 'lavender' },
];
const RECENT_LAYOUT: Pick<BentoItem, 'size' | 'tone'>[] = [
  { size: 'third', tone: 'tint' },
  { size: 'third', tone: 'plain' },
  { size: 'third', tone: 'glow' },
  { size: 'half', tone: 'plain' },
  { size: 'half', tone: 'tint' },
];

export default function Home() {
  const featured = getProjects().find((p) => p.id === 'knot');
  const published = getPublished();
  const pickIds = picks.map((p) => p.id);
  const selected: BentoItem[] = picks.flatMap(({ id, size, tone, motif, color }) =>
    published
      .filter((p) => p.id === id)
      .map((p) => {
        const post = toSummary(p);
        const art = { ...post.art, ...(motif && { motif }), ...(color && { bg: PENCILS[color] }) };
        return { post: { ...post, art }, size, tone };
      }),
  );
  const recent: BentoItem[] = published
    .filter((p) => !pickIds.includes(p.id))
    .slice(0, RECENT_LAYOUT.length)
    .map((p, i) => ({ post: toSummary(p), ...RECENT_LAYOUT[i] }));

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
            <span className="eyebrow">Popular writing</span>
            <h2>반응이 좋았던 글</h2>
            <p className="selection hand">벨로그에서 좋아요를 많이 받은 개발 글과 회고를 골랐습니다.</p>
          </div>
          <Link href="/posts" className="arrow-link">
            모든 글 <span className="arrow">→</span>
          </Link>
        </div>
        <WritingBento items={selected} label="반응이 좋았던 글" />
        <div className="section-head recent-head" data-reveal="">
          <div>
            <span className="eyebrow">Latest</span>
            <h2>최근에 올린 글</h2>
          </div>
        </div>
        <WritingBento items={recent} label="최근에 올린 글" />
      </section>
      <AboutPath />
      <Contact />
    </div>
  );
}
