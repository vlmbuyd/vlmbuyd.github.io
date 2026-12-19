import Lines from '@/components/Lines';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import Thumbnail from '@/components/Thumbnail';
import TeamManagerArt from '@/components/TeamManagerArt';
import PluckLine from '@/components/PluckLine';
import ShotDeck from '@/components/ShotDeck';
import { activityOf, artFor, getProjects, projectParts } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import { vars } from '@/lib/css';
import s from '../project.module.css';
import LinkIcon, { linkKind } from '@/components/LinkIcon';
import KnotPortfolio from '../../portfolio/KnotPortfolio';
import PortfolioSoon from '../../portfolio/PortfolioSoon';
import { PORTFOLIO_OPEN } from '@/data/site';

type Params = { params: Promise<{ slug: string }> };

const READ_LABEL = { blog: '블로그 글', talk: '발표 영상', code: '코드' } as const;

export function generateStaticParams() {
  return getProjects().map((p) => ({ slug: p.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const p = getProjects().find((x) => x.id === slug);
  return p ? { title: p.data.title, description: `${p.data.title}: ${p.data.tagline}` } : {};
}

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const all = getProjects();
  const i = all.findIndex((p) => p.id === slug);
  if (i < 0) notFound();
  const project = all[i];
  const next = all[(i + 1) % all.length];
  const d = project.data;
  const team = d.type === 'team';
  const art = artFor({ seed: project.id, kind: 'project', motif: d.motif, color: d.color });
  const activity = activityOf(project);
  const { intro, parts } = projectParts(project);
  const shots = d.shots.length > 0 ? d.shots : d.cover ? [{ src: d.cover, alt: `${d.title} 화면`, caption: undefined }] : [];
  const body = parts.length === 0 && intro.trim() ? (await renderMarkdown(intro)).html : '';
  const introHtml = parts.length > 0 && intro.trim() ? (await renderMarkdown(intro)).html : '';

  return (
    <article>
      <header className={clsx('wrap', s.head, team && s.teamHead)}>
        <div>
          <Link href="/projects" className={clsx('eyebrow', s.back)} data-reveal="">
            {team ? 'Team project' : 'Personal project'}
            {d.status && <span className={clsx(s.status, 'hand')}>{d.status}</span>}
          </Link>
          <h1 className={s.title} data-reveal="" style={vars({ '--d': 1 })}>
            {d.title}
          </h1>
          <p className={s.tagline} data-reveal="" style={vars({ '--d': 2 })}>
            {d.tagline}
          </p>
          {d.links.length > 0 && (
            <div className={s.cta} data-reveal="" style={vars({ '--d': 3 })}>
              {d.links.map((l, k) => {
                const kind = linkKind(l.href);
                const github = kind === 'github';
                return (
                  <a key={l.href} href={l.href} target="_blank" rel="noopener" className={clsx('btn', k === 0 && 'btn--solid')} data-ph="project_link" data-ph-project={project.id}>
                    <LinkIcon kind={kind} size={github ? 25 : 19} />
                    {github && !/github/i.test(l.label) && <span className="sr-only">GitHub </span>}
                    {l.label} ↗
                  </a>
                );
              })}
            </div>
          )}
        </div>
        <div className={clsx(s.art, 'dance-on-hover')} data-reveal="" style={vars({ '--d': 1 })}>
          {project.id === 'teammanager' ? (
            <TeamManagerArt />
          ) : (
            <Thumbnail
              art={art}
              logo={d.logo}
              bare={team}
              shape={team ? 'square' : 'wide'}
              className={clsx(team && d.logo === 'knot' && 'knot-mark')}
              boil="none"
            />
          )}
        </div>
      </header>

      {/* 한눈에 보기: 설명, 맡은 일, 핵심 기능을 가장 먼저 보여 줍니다. */}
      <section className={clsx('wrap', s.glance)} aria-label="한눈에 보기">
        <div data-reveal="">
          <span className={s.label}>이런 서비스입니다</span>
          <p className={s.summary}><Lines text={d.summary} /></p>
        </div>
        <aside className={s.facts} data-reveal="" style={vars({ '--d': 1 })}>
          <dl>
            {d.role && (
              <div>
                <dt>맡은 일</dt>
                <dd>{d.role}</dd>
              </div>
            )}
            <div>
              <dt>기간</dt>
              <dd>{d.period}</dd>
            </div>
            {d.team && (
              <div>
                <dt>함께한 사람</dt>
                <dd>{d.team}</dd>
              </div>
            )}
            {activity && (
              <div>
                <dt>어디서</dt>
                <dd>
                  <Link href={`/activities/${activity.id}`} className="arrow-link">
                    {activity.data.short} <span className="arrow">→</span>
                  </Link>
                </dd>
              </div>
            )}
            <div>
              <dt>사용 기술</dt>
              <dd>
                <ul className={s.chips}>
                  {d.stack.map((t) => (
                    <li key={t} className="chip">
                      {t}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </aside>
      </section>

      {d.features.length > 0 && (
        <div className="wrap">
        <ul className={s.features}>
          {d.features.map((f, k) => (
            <li key={f.title} className={s.feature} data-reveal="" style={vars({ '--d': k })}>
              <span className={s.featureNo}>{k + 1}</span>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </li>
          ))}
        </ul>
      </div>
      )}

      {project.id !== 'knot' && (d.point || d.highlights.length > 0) && (
        <div className="wrap">
          <section className={clsx(s.point, d.point?.photo && s.pointWithPhoto)} data-reveal="" aria-label="이 프로젝트의 핵심">
            {d.point && (
              <div className={s.pointText}>
                <span className={s.label}>{project.id === 'knot' ? '이 프로젝트에서 가장 보여 드리고 싶은 것' : '한눈에 보기'}</span>
                <h2 className={s.pointTitle}>{d.point.title}</h2>
                <p className={s.pointBody}>{d.point.body}</p>
              </div>
            )}
            {d.point?.photo && (
              <figure className={s.pointPhoto}>
                <img src={d.point.photo.src} alt={d.point.photo.alt} loading="lazy" decoding="async" />
                {d.point.photo.caption && <figcaption>{d.point.photo.caption}</figcaption>}
              </figure>
            )}
            {d.highlights.length > 0 && (
              <ul className={s.highlights}>
                {d.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}


      {shots.length > 0 && (
        <section className={clsx('wrap', s.section)} aria-label="실제 화면">
          <div className={s.sectionHead} data-reveal="">
            <h2>실제 화면</h2>
            <span className="muted">넘겨 보거나 목록에서 골라 볼 수 있습니다.</span>
          </div>
          <ShotDeck shots={shots} frame={d.frame} name={project.id} />
        </section>
      )}

      {/* 포트폴리오를 다시 다듬는 동안 배포한 사이트에는 안내만 두고, 개발 서버에서는 아래 본문을 그대로 봅니다. */}
      {project.id === 'knot' && !PORTFOLIO_OPEN && (
        <section id="portfolio" className={s.portfolio} aria-label="포트폴리오">
          <div className="wrap">
            <span className={s.label}>포트폴리오</span>
            <PortfolioSoon />
          </div>
        </section>
      )}

      {project.id === 'knot' && PORTFOLIO_OPEN && (
        <section id="portfolio" className={s.portfolio} aria-labelledby="portfolio-title">
          <div className={clsx('wrap', s.sectionHead, s.portfolioHead)} data-reveal="">
            <span className={s.label}>포트폴리오</span>
            <h2 id="portfolio-title">다섯 가지 문제를 이렇게 풀었습니다</h2>
            <span className="muted">
              숫자나 목차를 누르면 그 사례로 바로 이동합니다.<br />
              사례 끝에서는 이전, 다음 사례로 이어 읽을 수 있습니다.{' '}
              <a href="/portfolio/kim-yean-knot.pdf" className="arrow-link">
                PDF로 받기 <span className="arrow">↓</span>
              </a>
            </span>
          </div>
          <KnotPortfolio embedded />
        </section>
      )}

      {project.id === 'knot' && parts.length > 0 && (
        <section className={clsx('wrap', s.section)} aria-labelledby="reads-title">
          <div className={s.sectionHead} data-reveal="">
            <h2 id="reads-title">글과 발표로 더 읽기</h2>
            <span className="muted">사례마다 블로그에 쓴 글과 발표, 코드를 함께 모았습니다.</span>
          </div>
          <ol className={s.readList}>
            {parts.map((p, k) => (
              <li key={p.slug} className={s.readItem} data-reveal="" style={vars({ '--d': k % 4 })}>
                <div className={s.readHead}>
                  {p.kind && <span className={s.diveKind}>{p.kind}</span>}
                  <Link href={`/projects/${project.id}/${p.slug}`} className={s.readTitle} data-ph="project_dive" data-ph-project={project.id} data-ph-part={p.slug}>
                    {p.title} <span aria-hidden="true">→</span>
                  </Link>
                </div>
                {p.reads.length > 0 && (
                  <ul className={s.readLinks}>
                    {p.reads.map((r) => {
                      const external = !r.href.startsWith('/');
                      return (
                        <li key={r.href}>
                          <a href={r.href} {...(external ? { target: '_blank', rel: 'noopener' } : {})} data-ph="project_read" data-ph-project={project.id}>
                            <span className={s.readType}>{READ_LABEL[r.type]}</span>
                            <span className={s.readLabel}>
                              {r.label} <span aria-hidden="true">{external ? '↗' : '→'}</span>
                            </span>
                            {r.note && <span className={s.readNote}>{r.note}</span>}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {project.id !== 'knot' && parts.length > 0 && (
        <section className={clsx('wrap', s.section)} aria-labelledby="dives-title">
          <div className={s.sectionHead} data-reveal="">
            <h2 id="dives-title">이 프로젝트에서 한 일</h2>
            <span className="muted">기획과 설계, 문제 해결, 팀 운영까지 한 편씩 따로 읽을 수 있습니다.</span>
          </div>
          {introHtml && <div className="prose" dangerouslySetInnerHTML={{ __html: introHtml }} />}
          <ol className={s.dives}>
            {parts.map((p, k) => (
              <li key={p.slug} data-reveal="" style={vars({ '--d': k % 4 })}>
                <Link href={`/projects/${project.id}/${p.slug}`} className={s.dive} data-ph="project_dive" data-ph-project={project.id} data-ph-part={p.slug}>
                  <span className={s.diveNo}>{p.slug}</span>
                  <span>
                    {p.kind && <span className={s.diveKind}>{p.kind}</span>}
                    <span className={s.diveTitle}>{p.title}</span>
                    <p className={s.diveTeaser}>{p.teaser}</p>
                    {p.reads.length > 0 && (
                      <span className={s.diveReads}>
                        {Array.from(new Set(p.reads.map((r) => r.type))).map((t) => (
                          <span key={t}>{READ_LABEL[t]}</span>
                        ))}
                      </span>
                    )}
                  </span>
                  <span className={s.diveGo} aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {body && (
        <section className={clsx('wrap', s.section)}>
          <div className={s.sectionHead} data-reveal="">
            <h2>더 자세히</h2>
          </div>
          <div className="prose" dangerouslySetInnerHTML={{ __html: body }} />
        </section>
      )}

      <nav className={clsx('wrap', s.next)} aria-label="다음 프로젝트">
        <PluckLine tone="quiet" />
        <Link href={`/projects/${next.id}`} className={s.nextLink}>
          <span className="eyebrow">Next project</span>
          <span className={s.nextTitle}>{next.data.title}</span>
          <span className="muted">{next.data.tagline}</span>
        </Link>
      </nav>
    </article>
  );
}
