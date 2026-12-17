import Link from 'next/link';
import HeroStory from '@/components/HeroStory';
import WritingBento, { type BentoItem } from '@/components/WritingBento';
import ProjectCard from '@/components/ProjectCard';
import Contact from '@/components/Contact';
import { AboutPath } from '@/components/AboutSections';
import { getProjects, getPublished, toSummary } from '@/lib/content';
import { PENCILS, type PencilName } from '@/lib/palette';
import '@/styles/home.css';

// 한 묶음에 다섯 편만 둡니다. 벨로그에서 좋아요를 많이 받은 글 세 편과 최근에 올린 글 두 편입니다.
// 회고는 기본 그림이 비슷해지므로 그림과 색을 글마다 따로 고릅니다.
const picks: { id: string; motif?: string; color?: PencilName }[] = [
  { id: 'knot-망한-회의-100번-하고-만든-서비스' },
  { id: '아무도-대신-치러줄-수-없는-시험', motif: 'stopwatch', color: 'rose' },
  { id: '디자이너도-기획자도-믿지-않는-아키텍처', color: 'blue' },
];
const RECENT_COUNT = 2;
// 첫 줄은 넓은 카드와 작은 카드, 둘째 줄은 같은 크기 세 장입니다.
const LAYOUT: Pick<BentoItem, 'size' | 'tone'>[] = [
  { size: 'wide', tone: 'glow' },
  { size: 'small', tone: 'tint' },
  { size: 'third', tone: 'plain' },
  { size: 'third', tone: 'tint' },
  { size: 'third', tone: 'plain' },
];

export default function Home() {
  const featured = getProjects().find((p) => p.id === 'knot');
  const published = getPublished();
  const pickIds = picks.map((p) => p.id);
  const popular = picks.flatMap(({ id, motif, color }) =>
    published
      .filter((p) => p.id === id)
      .map((p) => {
        const post = toSummary(p);
        const art = { ...post.art, ...(motif && { motif }), ...(color && { bg: PENCILS[color] }) };
        return { post: { ...post, art }, badge: '인기 글' };
      }),
  );
  const recent = published
    .filter((p) => !pickIds.includes(p.id))
    .slice(0, RECENT_COUNT)
    .map((p) => ({ post: toSummary(p), badge: '새 글' }));
  // 넓은 카드에는 가장 반응이 좋았던 글, 옆 작은 카드에는 가장 최근 글을 둡니다.
  const order = [popular[0], recent[0], popular[1], recent[1], popular[2]].filter(Boolean);
  const writing: BentoItem[] = order.map((item, i) => ({ ...item, ...LAYOUT[i] }));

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
            <span className="eyebrow">Writing</span>
            <h2>글</h2>
            <p className="selection hand">벨로그에서 반응이 좋았던 글과 최근에 올린 글입니다.</p>
          </div>
          <Link href="/posts" className="arrow-link">
            모든 글 <span className="arrow">→</span>
          </Link>
        </div>
        <WritingBento items={writing} label="반응이 좋았던 글과 최근 글" />
      </section>
      <AboutPath />
      <Contact />
    </div>
  );
}
