import Link from 'next/link';
import HeroSketch from '@/components/HeroSketch';
import PluckLine from '@/components/PluckLine';
import PostCard from '@/components/PostCard';
import ProjectCard from '@/components/ProjectCard';
import Contact from '@/components/Contact';
import SketchDust from '@/components/SketchDust';
import Doodle from '@/components/Doodle';
import Spine, { ShelfRow } from '@/components/Spine';
import { INTRO, PRINCIPLES } from '@/data/resume';
import { BOOKS } from '@/data/books';
import { getPosts, getProjects, getSeries, toSummary } from '@/lib/content';
import { vars } from '@/lib/css';
import '@/styles/home.css';

const RULES = 9;

export default function Home() {
  const projects = getProjects().filter((p) => p.data.featured).slice(0, 4);
  const latest = getPosts().slice(0, 4).map(toSummary);
  const series = getSeries().filter((s) => s.data.kind === 'study');
  const books = BOOKS.slice(0, 5);

  return (
    <div className="home">
      {/* 첫 화면: 공책 한 장 */}
      <section className="hero">
        <div className="rules" aria-hidden="true">
          {Array.from({ length: RULES }, (_, i) => (
            <PluckLine key={i} tone="play" className="rule" style={{ top: `calc(var(--rule) * ${i + 1})` }} />
          ))}
          <span className="margin-line" />
        </div>

        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="greet hand" data-reveal="">
              {INTRO.greeting}
            </p>
            <h1 className="headline" data-reveal="" style={vars({ '--d': 1 })}>
              {INTRO.headline.map((line) => (
                <span key={line} className="hl-line">
                  {line}
                </span>
              ))}
              <span className="hl-line">
                {INTRO.lastLine.before}
                <span className="circled">
                  {INTRO.lastLine.circled}
                  <svg viewBox="0 0 120 70" preserveAspectRatio="none" aria-hidden="true" data-draw="">
                    <path className="draw" style={vars({ '--i': 6 })} pathLength={1} d="M70 6 C34 2 6 16 7 36 C8 58 46 66 76 62 C104 58 118 44 114 28 C110 12 84 4 52 9" />
                  </svg>
                </span>
                {INTRO.lastLine.after}
              </span>
            </h1>
            <p className="lead" data-reveal="" style={vars({ '--d': 2 })}>
              {INTRO.lead}
            </p>
            <div className="cta" data-reveal="" style={vars({ '--d': 3 })}>
              <Link href="/projects" className="btn btn--solid">
                프로젝트 보기
              </Link>
              <Link href="/about" className="btn">
                소개 읽기
              </Link>
            </div>
          </div>
          <div className="hero-art" data-reveal="" style={vars({ '--d': 2 })}>
            <HeroSketch />
          </div>
        </div>
      </section>

      {/* 프로젝트 */}
      <section className="wrap section">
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

      <div className="wrap">
        <PluckLine tone="quiet" />
      </div>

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

      {/* 연필 가루 스케치북 */}
      <div className="section">
        <SketchDust />
      </div>

      {/* 서재 */}
      <section className="wrap section">
        <div className="section-head row" data-reveal="">
          <div>
            <span className="eyebrow">Library</span>
            <h2>공부하며 엮고, 읽으며 밑줄 그은 책</h2>
          </div>
          <Link href="/shelf" className="arrow-link">
            서재 구경하기 <span className="arrow">→</span>
          </Link>
        </div>
        <ShelfRow label="공부 노트와 읽은 책">
          {series.map((s, i) => (
            <Spine
              key={s.id}
              href={`/shelf/${s.id}`}
              title={s.data.title}
              sub={`${s.posts.length}편`}
              note={s.data.description}
              noteHead="공부 노트"
              color={s.data.color}
              motif={s.data.motif}
              height={0.94 - (i % 3) * 0.05}
              thick="thick"
              index={i}
            />
          ))}
          {books.map((b, i) => (
            <Spine
              key={b.id}
              href={`/shelf/books/${b.id}`}
              title={b.title}
              sub={b.author}
              note={b.line}
              noteHead={`${b.when} 읽음`}
              color={b.color}
              height={b.height}
              thick={i % 2 ? 'thin' : 'normal'}
              index={series.length + i}
              ribbon={b.status === 'reading'}
            />
          ))}
        </ShelfRow>
      </section>

      <div className="section">
        <Contact id="contact" />
      </div>
    </div>
  );
}
