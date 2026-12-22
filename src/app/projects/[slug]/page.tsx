import Lines, { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import Thumbnail from '@/components/Thumbnail';
import TeamManagerArt from '@/components/TeamManagerArt';
import PluckLine from '@/components/PluckLine';
import ShotDeck from '@/components/ShotDeck';
import { activityOf, artFor, decodeSlug, getProjects, getPublished, projectParts, toSummary, type PartRead } from '@/lib/content';
import { BentoCard, kindOf, titleOf, type BentoArt, type BentoSize, type BentoTone } from '@/components/WritingBento';
import SectionHead from '@/components/SectionHead';
import { PENCILS } from '@ds/tokens';
import { renderMarkdown } from '@/lib/markdown';
import { vars } from '@/lib/css';
import s from '../project.module.css';
import LinkIcon, { linkKind } from '@/components/LinkIcon';
import KnotPortfolio from '../../portfolio/KnotPortfolio';
import PortfolioSoon from '../../portfolio/PortfolioSoon';
import { PORTFOLIO_OPEN } from '@/data/site';

type Params = { params: Promise<{ slug: string }> };

const READ_LABEL = { blog: '블로그 글', talk: '발표 영상', code: '코드' } as const;

type ReadCard = { key: string; href: string; external: boolean; title: string; desc?: string; kind: string; badge: string; date?: string; meta?: string; art: BentoArt };

// 발표 카드에는 이젤 위 발표판 낙서를 둡니다.
const TALK_ART: BentoArt = { motif: 'pitch', bg: PENCILS.ochre, tint: PENCILS.sage };

/** 사례마다 붙은 글과 발표를 카드로 바꿉니다. PR 같은 코드 링크는 카드로 두지 않습니다. */
function readCards(reads: PartRead[]): ReadCard[] {
  const posts = new Map(getPublished().map((p) => [p.id, p]));
  return reads.flatMap((r): ReadCard[] => {
    if (r.type === 'talk') {
      return [{ key: r.href, href: r.href, external: true, title: r.label, desc: r.note, kind: '테코톡', badge: '발표', meta: 'YouTube ↗', art: TALK_ART }];
    }
    if (r.type !== 'blog') return [];
    const id = r.href.match(/^\/posts\/([^/]+)\/?$/)?.[1];
    const post = id ? posts.get(decodeSlug(id)) : undefined;
    if (!post) return [{ key: r.href, href: r.href, external: !r.href.startsWith('/'), title: r.label, desc: r.note, kind: '블로그 글', badge: '블로그 글', art: TALK_ART }];
    const sum = toSummary(post);
    return [{ key: r.href, href: `/posts/${sum.id}`, external: false, title: titleOf(sum), desc: sum.description ?? r.note, kind: kindOf(sum), badge: '블로그 글', date: sum.date, art: sum.art }];
  });
}

// 카드가 한 장이면 옆으로 길게, 두 장이면 나란히 둡니다. 바탕은 사례마다 돌려 가며 고릅니다.
const TONES: BentoTone[][] = [
  ['glow', 'plain'],
  ['tint', 'plain'],
  ['plain', 'tint'],
];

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
  const body = parts.length === 0 && intro.trim() ? (await renderMarkdown(intro, { breaks: true })).html : '';
  const introHtml = parts.length > 0 && intro.trim() ? (await renderMarkdown(intro, { breaks: true })).html : '';

  return (
    <article>
      <header className={clsx('wrap', s.head, team && s.teamHead)}>
        <div>
          <Link href="/projects" className={clsx('eyebrow', s.back)} data-reveal="">
            {team ? 'Team project' : 'Personal project'}
            {d.status && <span className={clsx(s.status, 'hand')}>{d.status}</span>}
          </Link>
          <h1 data-page-field="title" className={s.title} data-reveal="" style={vars({ '--d': 1 })}>
            {d.title}
          </h1>
          <p data-page-field="tagline" className={s.tagline} data-reveal="" style={vars({ '--d': 2 })}>
            {lineBreaks(d.tagline)}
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
        <div className={clsx(s.art, !team && s.bareArt, 'dance-on-hover')} data-reveal="" style={vars({ '--d': 1 })}>
          {project.id === 'teammanager' ? (
            <TeamManagerArt />
          ) : (
            <Thumbnail
              art={art}
              logo={d.logo}
              bare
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
          <p data-page-field="summary" className={s.summary}><Lines text={d.summary} /></p>
        </div>
        <aside className={s.facts} data-reveal="" style={vars({ '--d': 1 })}>
          <dl>
            {d.role && (
              <div>
                <dt>맡은 일</dt>
                <dd data-page-field="role">{lineBreaks(d.role)}</dd>
              </div>
            )}
            <div>
              <dt>기간</dt>
              <dd data-page-field="period">{d.period}</dd>
            </div>
            {d.team && (
              <div>
                <dt>함께한 사람</dt>
                <dd data-page-field="team">{lineBreaks(d.team)}</dd>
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
              <h3 data-page-field={`features.${k}.title`}>{f.title}</h3>
              <p data-page-field={`features.${k}.body`}>{lineBreaks(f.body)}</p>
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
                <h2 data-page-field="point.title" className={s.pointTitle}>{d.point.title}</h2>
                <p data-page-field="point.body" className={s.pointBody}>{lineBreaks(d.point.body)}</p>
              </div>
            )}
            {d.point?.photo && (
              <figure className={s.pointPhoto}>
                <img src={d.point.photo.src} alt={d.point.photo.alt} loading="lazy" decoding="async" />
                {d.point.photo.caption && <figcaption data-page-field="point.photo.caption">{lineBreaks(d.point.photo.caption)}</figcaption>}
              </figure>
            )}
            {d.highlights.length > 0 && (
              <ul className={s.highlights}>
                {d.highlights.map((h, k) => (
                  <li key={h} data-page-field={`highlights.${k}`}>{lineBreaks(h)}</li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}


      {shots.length > 0 && (
        <section className={clsx('wrap', s.section)} aria-label="실제 화면">
          <SectionHead eyebrow="Screens" title="실제 화면" note="넘겨 보거나 목록에서 골라 볼 수 있습니다." className={s.blockHead} />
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
          <SectionHead id="reads-title" eyebrow="Further reading" title="글과 발표로 더 읽기" note="사례마다 블로그에 쓴 글과 발표를 함께 모았습니다." className={s.blockHead} />
          <ol className={s.reads}>
            {parts.map((p, k) => {
              const cards = readCards(p.reads);
              const size: BentoSize = cards.length === 1 ? 'wide' : 'third';
              return (
                <li key={p.slug} className={clsx(s.readCase, cards.length === 0 && s.readSolo)}>
                  <div className={s.caseInfo} data-reveal="">
                    <p className={s.caseMeta}>
                      <span className={s.caseNo}>{p.slug}</span>
                      {p.kind && <span className={s.caseKind}>{p.kind}</span>}
                    </p>
                    <Link href={`/projects/${project.id}/${p.slug}`} className={s.caseTitle} data-ph="project_dive" data-ph-project={project.id} data-ph-part={p.slug}>
                      <span data-page-field={`part.${k}`}>{p.title}</span> <span aria-hidden="true">→</span>
                    </Link>
                    {p.teaser && <p className={s.caseLead} data-page-field={d.parts[k]?.lead != null ? `parts.${k}.lead` : undefined}>{lineBreaks(p.teaser)}</p>}
                  </div>
                  {cards.length > 0 && (
                    <ul className={s.readCards} aria-label={`${p.title}: 글과 발표`}>
                      {cards.map((c, j) => (
                        <li key={c.key} className={clsx(s.readCell, size === 'wide' && s.readWide)} data-reveal="" style={vars({ '--d': j + 1 })}>
                          <BentoCard
                            href={c.href}
                            external={c.external}
                            title={c.title}
                            desc={c.desc}
                            kind={c.kind}
                            badge={c.badge}
                            date={c.date}
                            meta={c.meta}
                            art={c.art}
                            size={size}
                            tone={TONES[k % TONES.length][j % 2]}
                            ph={{ event: 'project_read', project: project.id }}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {project.id !== 'knot' && parts.length > 0 && (
        <section className={clsx('wrap', s.section)} aria-labelledby="dives-title">
          <SectionHead id="dives-title" eyebrow="What I did" title="이 프로젝트에서 한 일" note="기획과 설계, 문제 해결, 팀 운영까지 한 편씩 따로 읽을 수 있습니다." className={s.blockHead} />
          {introHtml && <div className="prose" data-page-body="" dangerouslySetInnerHTML={{ __html: introHtml }} />}
          <ol className={s.dives}>
            {parts.map((p, k) => (
              <li key={p.slug} data-reveal="" style={vars({ '--d': k % 4 })}>
                <Link href={`/projects/${project.id}/${p.slug}`} className={s.dive} data-ph="project_dive" data-ph-project={project.id} data-ph-part={p.slug}>
                  <span className={s.diveNo}>{p.slug}</span>
                  <span>
                    {p.kind && <span className={s.diveKind}>{p.kind}</span>}
                    <span className={s.diveTitle} data-page-field={`part.${k}`}>{p.title}</span>
                    <p className={s.diveTeaser} data-page-field={d.parts[k]?.lead != null ? `parts.${k}.lead` : undefined}>{lineBreaks(p.teaser)}</p>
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
          <SectionHead eyebrow="Details" title="더 자세히" className={s.blockHead} />
          <div className="prose" data-page-body="" dangerouslySetInnerHTML={{ __html: body }} />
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
