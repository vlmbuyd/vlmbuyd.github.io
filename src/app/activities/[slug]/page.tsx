import type { Metadata } from 'next';
import Link from 'next/link';
import { Fragment } from 'react';
import clsx from 'clsx';
import { notFound } from 'next/navigation';
import PluckLine from '@/components/PluckLine';
import ProjectCard from '@/components/ProjectCard';
import TalkFeature from '@/components/TalkFeature';
import QABoard from '@/components/QABoard';
import ViewTrigger from '@/components/ViewTrigger';
import ActivityMark from '@/components/ActivityMark';
import ArchiveTile from '@/components/ArchiveTile';
import { docHtml, KIND_LABEL } from '@/lib/activity';
import { getActivitiesWithProjects, getPosts, makeLinkResolver, toSummary } from '@/lib/content';
import PostCard from '@/components/PostCard';
import { renderMarkdown } from '@/lib/markdown';
import { vars } from '@/lib/css';
import '@/styles/activity.css';
import Presentation from '@/components/Presentation';
import LinkIcon from '@/components/LinkIcon';

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getActivitiesWithProjects().map((r) => ({ slug: r.activity.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const row = getActivitiesWithProjects().find((r) => r.activity.id === slug);
  return row ? { title: row.activity.data.title, description: row.activity.data.summary } : {};
}

const slugify = (s: string) => s.replace(/[^\w가-힣]+/g, '-');

export default async function ActivityPage({ params }: Params) {
  const { slug } = await params;
  const rows = getActivitiesWithProjects();
  const i = rows.findIndex((r) => r.activity.id === slug);
  if (i < 0) notFound();
  const { activity, projects, light } = rows[i];
  const next = rows[(i + 1) % rows.length].activity;
  const d = activity.data;
  const resolve = makeLinkResolver();
  const body = activity.body?.trim() ? (await renderMarkdown(activity.body, { resolveLink: (h) => resolve(h).href ?? h })).html : '';

  const talkRelated = (d.talk?.related ?? []).map((l) => {
    const r = resolve(l.href);
    return { label: l.label, href: r.href!, internal: r.internal };
  });

  const records = await Promise.all(
    d.records.map(async (g) => ({
      ...g,
      items: await Promise.all(
        g.items.map(async (it) => {
          const main = resolve(it.href);
          const extra = it.extra.map((l) => {
            const r = resolve(l.href);
            return { label: l.label, href: r.href!, internal: r.internal, embed: l.embed };
          });
          const html = it.view?.type === 'doc' ? await docHtml(it.view.file, it.view.lang) : undefined;
          return { ...it, main, extra, html };
        }),
      ),
    })),
  );

  const byId = new Map(getPosts().map((p) => [p.id, p]));
  const featured = new Set(d.records.filter((g) => g.feature === 'talk').length ? ['talk'] : []);
  const order =
    d.sections ??
    [
      ...(featured.has('talk') ? [] : ['talk']),
      'projects',
      'light',
      ...d.threads.map((t) => 'thread:' + t.file),
      ...d.records.map((g) => 'group:' + g.group),
    ];
  const partNote: Record<string, { eyebrow: string; note?: string }> = Object.fromEntries((d.parts ?? []).map((p) => [p.name, { eyebrow: p.eyebrow, note: p.note }]));

  return (
    <div className="activity">
      <header className="wrap head">
        <div className="head-text">
          <Link href="/activities" className="eyebrow back" data-reveal="">
            {KIND_LABEL[d.kind]}
          </Link>
          <h1 data-reveal="" style={vars({ '--d': 1 })}>
            {d.title}
          </h1>
          <p className="role" data-reveal="" style={vars({ '--d': 2 })}>
            {d.role}
          </p>
        </div>
        <div className="head-art dance-on-hover" data-draw="" data-reveal="" style={vars({ '--d': 2 })} aria-hidden="true">
          <ActivityMark slug={activity.id} motif={d.motif} weight={4} draw boil="always" className="dancer" />
        </div>
      </header>

      {d.stats.length > 0 && (
        <div className="wrap stats">
          {d.stats.map((s, k) => (
            <div key={s.label} className="stat" data-reveal="" style={vars({ '--d': k })}>
              <p className="stat-value">
                <span>{s.value}</span>
                <small>{s.unit}</small>
              </p>
              <p className="stat-label">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="wrap">
        <PluckLine tone="quiet" />
      </div>

      <div className="wrap body">
        <aside className="facts" data-reveal="">
          <dl>
            <div>
              <dt>기간</dt>
              <dd>{d.period}</dd>
            </div>
            <div>
              <dt>역할</dt>
              <dd>{d.role}</dd>
            </div>
          </dl>
          {d.links.length > 0 && (
            <ul className="links">
              {d.links.map((l) => {
                const r = resolve(l.href);
                return (
                  <li key={l.href}>
                    <a href={r.href} className="arrow-link" {...(r.internal ? {} : { target: '_blank', rel: 'noopener' })}>
                      {!r.internal && <LinkIcon href={r.href} />} {l.label} <span className="arrow">{r.internal ? '→' : '↗'}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
        <div className="main-col" data-reveal="" style={vars({ '--d': 1 })}>
          <p className="summary">{d.summary}</p>
          {body && <div className="prose" dangerouslySetInnerHTML={{ __html: body }} />}
        </div>
      </div>

      {order.map((key) => {
        if (key === 'talk') return d.talk ? <Fragment key={key}>{<section className="wrap block">
          <div className="block-head" data-reveal="">
            <h2>발표 영상</h2>
            <p className="muted">썸네일을 누르면 이 자리에서 바로 재생됩니다.</p>
          </div>
          <TalkFeature {...d.talk} related={talkRelated} />
        </section>}</Fragment> : null;
        if (key === 'projects') return projects.length > 0 ? <Fragment key={key}>{<section className="wrap block">
          <div className="block-head" data-reveal="">
            <h2>이곳에서 만든 프로젝트</h2>
            <span className="mono faint">{String(projects.length).padStart(2, '0')}</span>
          </div>
          <div className="projects">
            {projects.map((p, k) => (
              <ProjectCard key={p.id} project={p} index={k} />
            ))}
          </div>
        </section>}</Fragment> : null;
        if (key === 'light') return light.length > 0 ? <Fragment key={key}>{<section className="wrap block">
          <div className="block-head" data-reveal="">
            <h2>가볍게 소개하는 작업</h2>
            <span className="mono faint">{String(light.length).padStart(2, '0')}</span>
          </div>
          <div className="projects">
            {light.map((p, k) => (
              <ArchiveTile key={p.id} project={p} index={k} />
            ))}
          </div>
        </section>}</Fragment> : null;
        if (key.startsWith('part:')) {
          const name = key.slice(5);
          return (
            <header key={key} className="wrap part-head" id={slugify(name)} data-reveal="">
              <span className="eyebrow">{partNote[name]?.eyebrow ?? 'PART'}</span>
              <h2>{name}</h2>
              {partNote[name]?.note && <p className="muted">{partNote[name].note}</p>}
            </header>
          );
        }
        if (key.startsWith('thread:')) {
          const t = d.threads.find((x) => x.file === key.slice(7));
          return t ? (
            <section key={key} className="wrap block in-part">
              <QABoard {...t} />
            </section>
          ) : null;
        }
        const g = records.find((x) => 'group:' + x.group === key);
        if (!g) return null;
        return (
        <section key={g.group} className={clsx("wrap block", g.part && "in-part")} id={slugify(g.group)}>
          <div className="block-head" data-reveal="">
            <h2>{g.group}</h2>
            <span className="mono faint">{String(g.items.length).padStart(2, '0')}</span>
          </div>
          {g.note && (
            <p className="muted group-note" data-reveal="">
              {g.note}
            </p>
          )}
          {g.feature === 'talk' && d.talk && <TalkFeature {...d.talk} related={talkRelated} />}
          {g.display === 'cards' ? (
            <div className="post-cards">
              {g.items.map((it, k) => {
                const post = it.main.internal && it.main.href?.startsWith('/posts/') ? byId.get(decodeURIComponent(it.main.href.split('/')[2])) : undefined;
                return post ? (
                  <PostCard key={it.title} post={toSummary(post)} index={k} showDescription={false} />
                ) : (
                  <a key={it.title} className="post-card-fallback" href={it.main.href} target="_blank" rel="noopener">
                    <span className="mono faint">{it.meta}</span>
                    <strong>{it.title} ↗</strong>
                  </a>
                );
              })}
            </div>
          ) : (
          <ul className="records">
            {g.items.map((it, k) => {
              const uid = `${activity.id}-${slugify(g.group)}-${k}`;
              const links = it.extra.map((l) =>
                l.embed ? (
                  <ViewTrigger key={l.href} uid={uid + '-lab'} title={l.label} label={l.label} view={{ type: 'iframe' }} href={l.href} wide />
                ) : (
                  <a
                    key={l.href}
                    className="r-extra"
                    href={l.href}
                    {...(l.internal ? {} : { target: '_blank', rel: 'noopener' })}
                    data-ph={l.href.startsWith('/maps/') ? 'concept_open' : undefined}
                    data-ph-map={l.href.startsWith('/maps/') ? l.href.split('/')[2] : undefined}
                  >
                    {!l.internal && <LinkIcon href={l.href} />} {l.label} {l.internal ? '→' : '↗'}
                  </a>
                ),
              );
              return (
                <li key={it.title} data-reveal="" style={vars({ '--d': k % 4 })}>
                  <PluckLine tone="quiet" />
                  <div className="record">
                    <span className="r-meta mono">{it.meta ?? ''}</span>
                    <div className="r-text">
                      {it.presentation ? (
                        <Presentation deck={it.presentation} title={it.title} note={it.note}>
                          {links}
                        </Presentation>
                      ) : (
                        <>
                          {it.view ? (
                            <button type="button" className="r-title" aria-haspopup="dialog" data-view-open={'view-' + uid}>
                              {it.title}
                            </button>
                          ) : it.main.href ? (
                            <a
                              className="r-title"
                              data-ph={it.main.href.startsWith('/maps/') ? 'concept_open' : undefined}
                              data-ph-map={it.main.href.startsWith('/maps/') ? it.main.href.split('/')[2] : undefined}
                              href={it.main.href}
                              {...(it.main.internal ? {} : { target: '_blank', rel: 'noopener' })}
                            >
                              {it.title}{' '}
                              <span className="r-arrow" aria-hidden="true">
                                {it.main.internal ? '→' : '↗'}
                              </span>
                            </a>
                          ) : (
                            <p className="r-title">{it.title}</p>
                          )}
                          {it.note && <p className="r-note">{it.note}</p>}
                          {(it.extra.length > 0 || it.view) && (
                            <div className="r-actions">
                              {it.view && (
                                <ViewTrigger
                                  uid={uid}
                                  view={it.view.type === 'doc' ? undefined : it.view}
                                  html={it.html}
                                  href={it.href}
                                  eyebrow={`${d.short} / ${g.group}`}
                                  title={it.title}
                                  note={it.note}
                                  links={it.extra}
                                  label={it.view.type === 'youtube' ? '여기서 영상 보기' : it.view.type === 'doc' ? '여기서 읽기' : '여기서 펼쳐 보기'}
                                />
                              )}
                              {links}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          )}
          <PluckLine tone="quiet" />
        </section>
        );
      })}

      <nav className="wrap next" aria-label="다음 활동">
        <PluckLine tone="quiet" />
        <Link href={`/activities/${next.id}`} className="next-link">
          <span className="eyebrow">Next</span>
          <span className="next-title">{next.data.title}</span>
          <span className="muted">{next.data.role}</span>
        </Link>
      </nav>
    </div>
  );
}
