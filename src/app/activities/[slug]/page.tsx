import Lines, { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Fragment } from 'react';
import clsx from 'clsx';
import { notFound } from 'next/navigation';
import PluckLine from '@/components/PluckLine';
import Screen from '@/components/Screen';
import ProjectCard from '@/components/ProjectCard';
import ArchiveTile from '@/components/ArchiveTile';
import TalkFeature from '@/components/TalkFeature';
import QABoard from '@/components/QABoard';
import ViewTrigger from '@/components/ViewTrigger';
import ActivityMark from '@/components/ActivityMark';
import { STROKE } from '@ds/tokens';
import { docHtml, KIND_LABEL, activityAnchor as slugify } from '@/lib/activity';
import { getActivitiesWithProjects, getPosts, makeLinkResolver, toSummary } from '@/lib/content';
import PostCard from '@/components/PostCard';
import { renderMarkdown } from '@/lib/markdown';
import { vars } from '@/lib/css';
import '@/styles/activity.css';
import Presentation from '@/components/Presentation';
import LinkIcon from '@/components/LinkIcon';
import Doodle from '@/components/Doodle';
import TocRail from '@/components/TocRail';

type Params = { params: Promise<{ slug: string }> };

/**
 * 항목 제목을 편집할 자리. 블로그 글에서 빌려 온 제목은 활동 파일이 아니라 그 글의 머리말을 고쳐,
 * 글 제목이 보이는 모든 페이지가 한 번에 바뀌게 합니다.
 */
function titleEdit(it: { field?: string; post?: string }) {
  if (!it.field) return {};
  return it.post ? { 'data-page-field': 'title', 'data-page-post': it.post } : { 'data-page-field': it.field + '.title' };
}

export function generateStaticParams() {
  return getActivitiesWithProjects().map((r) => ({ slug: r.activity.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const row = getActivitiesWithProjects().find((r) => r.activity.id === slug);
  return row ? { title: row.activity.data.title, description: row.activity.data.summary } : {};
}

function PartHeading({ name, eyebrow = 'PART', note, noteField }: { name: string; eyebrow?: string; note?: string; noteField?: string }) {
  return (
    <header className="wrap part-head" id={slugify(name)} data-reveal="">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{name}</h2>
      {note && <p className="muted" data-page-field={noteField}><Lines text={note} /></p>}
      <hr className="pencil-divider" />
    </header>
  );
}

export default async function ActivityPage({ params }: Params) {
  const { slug } = await params;
  const rows = getActivitiesWithProjects();
  const i = rows.findIndex((r) => r.activity.id === slug);
  if (i < 0) notFound();
  const { activity, projects, light } = rows[i];
  const projectCount = projects.length + light.length;
  const next = rows[(i + 1) % rows.length].activity;
  const d = activity.data;
  const resolve = makeLinkResolver();
  const body = activity.body?.trim() ? (await renderMarkdown(activity.body, { breaks: true, resolveLink: (h) => resolve(h).href ?? h })).html : '';

  const talkRelated = (d.talk?.related ?? []).map((l) => {
    const r = resolve(l.href);
    return { label: l.label, href: r.href!, internal: r.internal };
  });

  const records = await Promise.all(
    d.records.map(async (g, index) => ({
      ...g,
      field: `records.${index}`,
      items: await Promise.all(
        g.items.map(async (it) => {
          const main = resolve(it.href);
          const extra = it.extra.map((l) => {
            const r = resolve(l.href);
            return { label: l.label, href: r.href!, internal: r.internal, embed: l.embed };
          });
          const html = it.view?.type === 'doc' ? await docHtml(it.view.file, it.view.lang) : undefined;
          return { ...it, main, extra, html, field: it.at === undefined ? undefined : `records.${index}.items.${it.at}` };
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
      ...d.threads.map((t) => 'thread:' + t.file),
      ...d.records.map((g) => 'group:' + g.group),
    ];
  // 페이지가 기록 묶음으로 끝나면 그 묶음의 끝선 바로 아래에 다음 활동 선을 또 긋지 않습니다.
  const lastKey = order.findLast((key) =>
    key === 'talk' ? !!d.talk : key === 'projects' ? !!projectCount : key.startsWith('thread:') ? d.threads.some((t) => 'thread:' + t.file === key) : key.startsWith('part:') || d.records.some((g) => 'group:' + g.group === key),
  );
  const endsWithLine = !!lastKey?.startsWith('group:');
  // 발표, 미션, 스터디, 글처럼 묶음이 나뉜 긴 페이지에는 목차를 둬서 바로 옮겨 다닐 수 있게 합니다.
  const toc = d.parts?.length
    ? order.flatMap((key) => {
        if (key === 'projects' && projectCount) return [{ depth: 2, slug: '프로젝트', text: '프로젝트' }];
        if (key.startsWith('part:')) return [{ depth: 2, slug: slugify(key.slice(5)), text: key.slice(5) }];
        if (!key.startsWith('group:')) return [];
        const g = d.records.find((x) => 'group:' + x.group === key);
        return g ? [{ depth: g.part ? 3 : 2, slug: slugify(g.group), text: g.group }] : [];
      })
    : [];
  const partNote = Object.fromEntries((d.parts ?? []).map((p, index) => [p.name, {
    eyebrow: p.eyebrow, note: p.note, noteField: `parts.${index}.note`,
  }]));

  return (
    <div className="activity">
      <header className="wrap head">
        <div className="head-text">
          <Link href="/#path" className="eyebrow back" data-reveal="">
            {KIND_LABEL[d.kind]}
          </Link>
          <h1 data-page-field="title" data-reveal="" style={vars({ '--d': 1 })}>
            {d.title}
          </h1>
          <p className="role" data-page-field="role" data-reveal="" style={vars({ '--d': 2 })}>
            {lineBreaks(d.role)}
          </p>
        </div>
        <div className="head-art dance-on-hover" data-draw="" data-reveal="" style={vars({ '--d': 2 })} aria-hidden="true">
          <ActivityMark slug={activity.id} motif={d.motif} weight={STROKE.activityDetail} draw boil="always" className="dancer" />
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
              <dd data-page-field="period">{d.period}</dd>
            </div>
            <div>
              <dt>역할</dt>
              <dd data-page-field="role">{lineBreaks(d.role)}</dd>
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
          <p className="summary" data-page-field="summary"><Lines text={d.summary} /></p>
          {body && <div className="prose" data-page-body="" dangerouslySetInnerHTML={{ __html: body }} />}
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
        if (key === 'projects') {
          if (!projectCount) return null;
          return (
            <Fragment key={key}>
              <PartHeading name="프로젝트" eyebrow="PROJECTS" />
              <section className="wrap activity-projects" aria-labelledby="프로젝트">
                {projects.map((project, index) => (
                  <ProjectCard key={project.id} project={project} index={index} size={projectCount === 1 ? 'large' : 'normal'} />
                ))}
                {light.map((project, index) => (
                  <ArchiveTile key={project.id} project={project} index={projects.length + index} />
                ))}
              </section>
            </Fragment>
          );
        }
        if (key.startsWith('part:')) {
          const name = key.slice(5);
          return <PartHeading key={key} name={name} {...partNote[name]} />;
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
        const topLevel = !g.part;
        return (
        <Fragment key={g.group}>
        {topLevel && <PartHeading name={g.group} eyebrow={g.eyebrow} note={g.note} noteField={g.field + '.note'} />}
        <section className={clsx("wrap block in-part", g.art && "has-art", topLevel && "after-part")} id={topLevel ? undefined : slugify(g.group)}>
          {g.art && (
            <div className="block-art" aria-hidden="true" data-reveal="">
              <Doodle name={g.art} ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" weight={4.4} className="dancer" />
            </div>
          )}
          <div className="block-main">
          {!topLevel && (
            <>
              {g.eyebrow && <span className="eyebrow block-eyebrow" data-reveal="">{g.eyebrow}</span>}
              <div className="block-head" data-reveal="">
                <h2>{g.group}</h2>
                <span className="mono faint">{String(g.items.length).padStart(2, '0')}</span>
              </div>
              {g.note && (
                <p className="muted group-note" data-page-field={g.field + '.note'} data-reveal="">
                  <Lines text={g.note} />
                </p>
              )}
            </>
          )}
          {g.feature === 'talk' && d.talk && <TalkFeature {...d.talk} related={talkRelated} />}
          {g.display === 'levels' ? (
            <RetroLevels field={g.field} lessons={g.lessons.map((l) => ({ ...l, links: l.links.map((x) => ({ ...x, ...resolve(x.href) })) }))} items={g.items} />
          ) : g.display === 'studies' ? (
            <ul className="study-cards">
              {g.items.map((it, k) => (
                <li key={it.title} className="study-card" data-reveal="" style={vars({ '--d': k % 4 })}>
                  <a className="study-card-main" href={it.main.href}>
                    <span className="study-card-art" aria-hidden="true">
                      <Doodle name={it.art ?? 'books'} ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" weight={4.6} className="dancer" />
                    </span>
                    <span className="mono faint study-card-num">{String(k + 1).padStart(2, '0')}</span>
                    <strong className="study-card-title" {...titleEdit(it)}>{it.title}</strong>
                    {it.note && <span className="study-card-note" data-page-field={it.field && it.field + '.note'}>{lineBreaks(it.note)}</span>}
                  </a>
                  {it.extra.length > 0 && (
                    <div className="study-card-links">
                      {it.extra.map((l) => (
                        <a key={l.href} className="r-extra" href={l.href} {...(l.internal ? {} : { target: '_blank', rel: 'noopener' })}>
                          {!l.internal && <LinkIcon href={l.href} />} {l.label} {l.internal ? '→' : '↗'}
                        </a>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : g.display === 'missions' ? (
            <ol className="missions">
              {g.items.map((it, k) => (
                <li key={it.title} className="mission" data-reveal="" style={vars({ '--d': k % 4 })}>
                  <span className="mission-num mono" aria-hidden="true">{String(k + 1).padStart(2, '0')}</span>
                  <div className="mission-body">
                    <div className="mission-head">
                      {it.main.href ? (
                        <a className="mission-title" href={it.main.href} {...(it.main.internal ? {} : { target: '_blank', rel: 'noopener' })}>
                          <span {...titleEdit(it)}>{it.title}</span> <span className="r-arrow" aria-hidden="true">{it.main.internal ? '→' : '↗'}</span>
                        </a>
                      ) : (
                        <h3 className="mission-title" {...titleEdit(it)}>{it.title}</h3>
                      )}
                      {it.meta && <span className="r-meta mono" data-page-field={it.field && it.field + '.meta'}>{it.meta}</span>}
                    </div>
                    {it.note && <p className="r-note" data-page-field={it.field && it.field + '.note'}>{lineBreaks(it.note)}</p>}
                    {(it.wrestled || it.learned) && (
                      <dl className="mission-notes">
                        {it.wrestled && (
                          <div>
                            <dt>고민한 것</dt>
                            <dd data-page-field={it.field && it.field + '.wrestled'}>{lineBreaks(it.wrestled)}</dd>
                          </div>
                        )}
                        {it.learned && (
                          <div>
                            <dt>배운 것</dt>
                            <dd data-page-field={it.field && it.field + '.learned'}>{lineBreaks(it.learned)}</dd>
                          </div>
                        )}
                      </dl>
                    )}
                    {it.extra.length > 0 && (
                      <div className="r-actions">
                        {it.extra.map((l) => (
                          <a key={l.href} className="r-extra" href={l.href} {...(l.internal ? {} : { target: '_blank', rel: 'noopener' })}>
                            {!l.internal && <LinkIcon href={l.href} />} {l.label} {l.internal ? '→' : '↗'}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : g.display === 'screens' ? (
            <ol className="screens">
              {g.items.map((it, k) => (
                <li key={it.title} data-reveal="" style={vars({ '--d': k })}>
                  {it.photo && <Screen {...it.photo} frame="phone" />}
                  <h3 {...titleEdit(it)}>{it.title}</h3>
                  {it.note && <p data-page-field={it.field && it.field + '.note'}>{lineBreaks(it.note)}</p>}
                </li>
              ))}
            </ol>
          ) : g.display === 'cards' ? (
            <div className="post-cards">
              {g.items.map((it, k) => {
                const post = it.main.internal && it.main.href?.startsWith('/posts/') ? byId.get(decodeURIComponent(it.main.href.split('/')[2])) : undefined;
                return post ? (
                  <PostCard key={it.title} post={toSummary(post)} index={k} showDescription={false} />
                ) : (
                  <a key={it.title} className="post-card-fallback" href={it.main.href} target="_blank" rel="noopener">
                    <span className="mono faint" data-page-field={it.meta && it.field ? it.field + '.meta' : undefined}>{it.meta}</span>
                    <strong><span {...titleEdit(it)}>{it.title}</span> ↗</strong>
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
                  {/* 묶음 제목 바로 아래 첫 줄은 제목의 연필 선이 이미 갈라 주므로 선을 한 번 더 긋지 않습니다. */}
                  {!(topLevel && k === 0) && <PluckLine tone="quiet" />}
                  <div className={clsx('record', it.photo && 'with-photo')}>
                    <div className="r-text">
                      {it.meta && <span className="r-meta mono" data-page-field={it.field && it.field + '.meta'}>{it.meta}</span>}
                      {it.presentation ? (
                        <Presentation field={it.field} deck={it.presentation} title={it.title} note={it.note}>
                          {links}
                        </Presentation>
                      ) : (
                        <>
                          {it.view ? (
                            <button type="button" className="r-title" {...titleEdit(it)} aria-haspopup="dialog" data-view-open={'view-' + uid}>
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
                              <span {...titleEdit(it)}>{it.title}</span>{' '}
                              <span className="r-arrow" aria-hidden="true">
                                {it.main.internal ? '→' : '↗'}
                              </span>
                            </a>
                          ) : (
                            <p className="r-title" {...titleEdit(it)}>{it.title}</p>
                          )}
                          {it.note && <p className="r-note" data-page-field={it.field && it.field + '.note'}>{lineBreaks(it.note)}</p>}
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
                    {it.photo && (
                      <ViewTrigger
                        uid={uid + '-photo'}
                        className="r-photo"
                        view={{ type: 'image', ...it.photo }}
                        eyebrow={it.meta}
                        title={it.title}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={it.photo.src} width={720} height={540} loading="lazy" decoding="async" alt={it.photo.alt} />
                      </ViewTrigger>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          )}
          </div>
          <PluckLine tone="quiet" />
        </section>
        </Fragment>
        );
      })}

      {toc.length > 1 && <TocRail headings={toc} pinned title="이 페이지의 흐름" />}

      <nav className="wrap next" aria-label="다음 활동">
        {/* 마지막 묶음이 끝선으로 닫히면 그 선이 구분을 맡습니다. */}
        {!endsWithLine && <PluckLine tone="quiet" />}
        <Link href={`/activities/${next.id}`} className="next-link">
          <span className="eyebrow">Next</span>
          <span className="next-title">{next.data.title}</span>
          <span className="muted">{next.data.role}</span>
        </Link>
      </nav>
    </div>
  );
}

type LevelItem = { field?: string; title: string; meta?: string; note?: string; level?: string; main: { href?: string; internal?: boolean } };
type Lesson = { label: string; found: string; action: string; result: string; links: { label: string; href?: string; internal?: boolean }[] };

/** 회고를 레벨마다 한 줄로 나누고, 회고에서 찾은 문제와 액션 아이템을 위에 둡니다. */
function RetroLevels({ field, lessons, items }: { field: string; lessons: Lesson[]; items: LevelItem[] }) {
  const levels = [...new Set(items.map((it) => it.level ?? '그 밖의 회고'))];
  const ext = (internal?: boolean) => (internal ? {} : { target: '_blank', rel: 'noopener' });
  return (
    <>
      {lessons.length > 0 && (
        <div className="lessons">
          {lessons.map((l, i) => (
            <article key={l.label} className="lesson" data-reveal="" style={vars({ '--d': i })}>
              <p className="lesson-label">{l.label}</p>
              <p className="lesson-found" data-page-field={`${field}.lessons.${i}.found`}>{lineBreaks(l.found)}</p>
              <p className="lesson-action">
                <span className="lesson-chip">액션 아이템</span> <span data-page-field={`${field}.lessons.${i}.action`}>{lineBreaks(l.action)}</span>
              </p>
              <span className="lesson-arrow hand" aria-hidden="true">
                ↓
              </span>
              <p className="lesson-result" data-page-field={`${field}.lessons.${i}.result`}>{lineBreaks(l.result)}</p>
              <div className="lesson-links">
                {l.links.map((x) =>
                  x.href ? (
                    <a key={x.label} className="r-extra" href={x.href} {...ext(x.internal)}>
                      {x.label} {x.internal ? '→' : '↗'}
                    </a>
                  ) : null,
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      <ol className="levels">
        {levels.map((lv) => {
          const list = items.filter((it) => (it.level ?? '그 밖의 회고') === lv);
          return (
            <li key={lv} className="level" data-reveal="">
              <div className="level-name">
                <strong>{lv}</strong>
                <span className="mono faint">{list.length}편</span>
              </div>
              <div className="level-items">
                {list.map((it) => (
                  <a key={it.title} className="level-card" href={it.main.href} {...ext(it.main.internal)}>
                    <span className="mono faint" data-page-field={it.meta && it.field ? it.field + '.meta' : undefined}>{it.meta}</span>
                    <strong>
                      <span {...titleEdit(it)}>{it.title}</span> <span aria-hidden="true">{it.main.internal ? '→' : '↗'}</span>
                    </strong>
                    {it.note && <span className="muted" data-page-field={it.field && it.field + '.note'}>{lineBreaks(it.note)}</span>}
                  </a>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
