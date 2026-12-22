import copy from '@/data/page-copy.json';
import { lineBreaks } from '@/components/Lines';
import Link from 'next/link';
import HeroStory from '@/components/HeroStory';
import WritingBento, { type BentoItem } from '@/components/WritingBento';
import ProjectCard from '@/components/ProjectCard';
import Contact from '@/components/Contact';
import { AboutPath } from '@/components/AboutSections';
import { artFor, getPosts, getProjects, toSummary, type PostSummary } from '@/lib/content';
import { getBooks } from '@/lib/books';
import { PENCILS, type PencilName } from '@ds/tokens';
import '@/styles/home.css';
import { POPULAR_POSTS } from '@/data/site';

// 한 묶음에 다섯 편만 둡니다. 벨로그에서 반응이 좋았고 일하는 방식을 잘 보여 주는 글 세 편과 최근에 올린 글 두 편입니다. 홍보 성격의 글은 넣지 않습니다.
// 썸네일은 글 머리말의 낙서와 색을 그대로 써서, 글을 고치면 이 카드도 같이 바뀝니다.
// 사진만 있고 낙서가 없는 회고에만 여기서 낙서와 색을 빌려 줍니다.
// 고르는 글은 src/data/site.ts 의 POPULAR_POSTS 한 곳에 적고, 글 전체 페이지의 "많이 읽힌 글"과 함께 씁니다.
const PICK_ART: Record<string, { motif?: string; color?: PencilName }> = {
  '아무도-대신-치러줄-수-없는-시험': { motif: 'stopwatch', color: 'rose' },
};
const picks = POPULAR_POSTS.map((id) => ({ id, ...PICK_ART[id] }));
/*
 * 최근에 올린 글 두 칸은 손으로 고르지 않고, 새 글이 올라오면 빌드할 때마다 저절로 바뀝니다.
 * - 오르는 것: 개발 글(article), 회고(journal), 서재의 감상평(review) 한 편, 서재의 서평(독서 기록 한 권).
 * - 오르지 않는 것: 학습 노트(study)와 시리즈 노트. 책이나 감상평 안에서 문장을 고친 것도 새 글로 치지 않습니다.
 * - 날짜: 글은 머리말의 date, 서평은 다 읽은 날(없으면 읽기 시작한 날)로 최근 순을 정합니다.
 * - 나는 개발자라 개발 글이 중심입니다. 회고, 감상평, 서평은 인기 글까지 합쳐 이 묶음 다섯 칸에 두 편까지만 둡니다.
 *   자리가 넘치면 그다음 최근 개발 글로 채웁니다.
 */
const RECENT_COUNT = 2;
const OTHER_MAX = 2;
type Candidate = { post: PostSummary; at: number; dev: boolean; href?: string; kind?: string };

function recentCandidates(skip: string[]): Candidate[] {
  const posts = getPosts()
    .filter((p) => ['article', 'journal', 'review'].includes(p.data.category) && !skip.includes(p.id))
    .map((p) => ({
      post: toSummary(p),
      at: p.data.date.valueOf(),
      dev: p.data.category === 'article',
      kind: p.data.category === 'review' ? '감상평' : undefined,
    }));
  const books = getBooks().flatMap((b) => {
    const day = b.finished ?? b.started;
    if (!day) return [];
    const at = new Date(day + 'T21:00:00+09:00');
    const post: PostSummary = {
      id: 'book-' + b.id,
      title: b.title,
      description: b.line || b.author,
      category: 'review',
      date: at.toISOString(),
      coreTags: [],
    tags: b.categories,
      art: artFor({ seed: 'book-' + b.id, kind: 'review', motif: 'openbook', color: b.color, look: 'night' }),
    };
    return [{ post, at: at.valueOf(), dev: false, href: `/shelf/books/${b.id}`, kind: '서평' }];
  });
  return [...posts, ...books].sort((a, b) => b.at - a.at);
}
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
  const all = getPosts();
  const pickIds = picks.map((p) => p.id);
  const popular = picks.flatMap(({ id, motif, color }) =>
    all
      .filter((p) => p.id === id)
      .map((p) => {
        const post = toSummary(p);
        const own = !!p.data.motif;
        const art = { ...post.art, ...(!own && motif && { motif }), ...(!own && !p.data.color && color && { bg: PENCILS[color] }) };
        return { post: { ...post, art }, badge: '인기 글', group: 'popular' as const };
      }),
  );
  let others = popular.filter((p) => p.post.category !== 'article').length;
  const recent = recentCandidates(pickIds)
    .filter((c) => {
      if (c.dev) return true;
      if (others >= OTHER_MAX) return false;
      others++;
      return true;
    })
    .slice(0, RECENT_COUNT)
    .map(({ post, href, kind }) => ({ post, href, kind, badge: '새 글', group: 'recent' as const }));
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
