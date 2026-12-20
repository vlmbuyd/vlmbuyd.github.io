import copy from '@/data/page-copy.json';
import { lineBreaks } from '@/components/Lines';
import Link from 'next/link';
import HeroStory from '@/components/HeroStory';
import WritingBento, { type BentoItem } from '@/components/WritingBento';
import ProjectCard from '@/components/ProjectCard';
import Contact from '@/components/Contact';
import { AboutPath } from '@/components/AboutSections';
import { getProjects, getPublished, toSummary } from '@/lib/content';
import { PENCILS, type PencilName } from '@ds/tokens';
import '@/styles/home.css';

// 한 묶음에 다섯 편만 둡니다. 벨로그에서 반응이 좋았고 일하는 방식을 잘 보여 주는 글 세 편과 최근에 올린 글 두 편입니다. 홍보 성격의 글은 넣지 않습니다.
// 회고는 기본 그림이 비슷해지므로 그림과 색을 글마다 따로 고릅니다.
const picks: { id: string; motif?: string; color?: PencilName }[] = [
  { id: '사용자의-84는-어디서-떠났을까' },
  { id: '아무도-대신-치러줄-수-없는-시험', motif: 'stopwatch', color: 'rose' },
  { id: '디자이너도-기획자도-믿지-않는-아키텍처', color: 'blue' },
];
const RECENT_COUNT = 2;
// 왼쪽 넓은 칸에는 반응이 좋았던 글 세 편, 오른쪽 좁은 칸에는 최근 글 두 편을 세로로 둡니다.
const LAYOUT: Pick<BentoItem, 'size' | 'tone'>[] = [
  { size: 'wide', tone: 'glow' },
  { size: 'small', tone: 'tint' },
  { size: 'third', tone: 'plain' },
  { size: 'third', tone: 'plain' },
  { size: 'third', tone: 'tint' },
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
        return { post: { ...post, art }, badge: '인기 글', group: 'popular' as const };
      }),
  );
  const recent = published
    .filter((p) => !pickIds.includes(p.id))
    .slice(0, RECENT_COUNT)
    .map((p) => ({ post: toSummary(p), badge: '새 글', group: 'recent' as const }));
  // 격자를 채우는 차례대로 놓으면 인기 글은 왼쪽, 새 글은 오른쪽 한 줄에 모입니다.
  const order = [popular[0], recent[0], popular[1], popular[2], recent[1]].filter(Boolean);
  const writing: BentoItem[] = order.map((item, i) => ({ ...item, ...LAYOUT[i] }));

  return (
    <div className="home">
      <HeroStory />
      {featured && (
        <section className="wrap section" id="work">
          <div className="section-head" data-reveal="">
            <div>
              <span className="eyebrow">Project</span>
              <h2 data-page-field="프로젝트 제목">{lineBreaks(copy['/']['프로젝트 제목'])}</h2>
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
            <p className="selection hand" data-page-field="글 소개">{lineBreaks(copy['/']['글 소개'])}</p>
          </div>
          <Link href="/posts" className="arrow-link">
            모든 글 <span className="arrow">→</span>
          </Link>
        </div>
        <WritingBento items={writing} label="반응이 좋았던 글과 최근 글" heads={['반응이 좋았던 글', '최근에 올린 글']} />
      </section>
      <AboutPath />
      <Contact />
    </div>
  );
}
