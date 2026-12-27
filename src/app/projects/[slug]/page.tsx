import Lines, { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { preload } from 'react-dom';
import clsx from 'clsx';
import Thumbnail from '@/components/Thumbnail';
import TeamManagerArt from '@/components/TeamManagerArt';
import PluckLine from '@/components/PluckLine';
import ShotDeck from '@/components/ShotDeck';
import PhoneScreens from '@/components/PhoneScreens';
import ScreenTour, { ProseWithScreens } from '@/components/ScreenTour';
import SectionHead from '@/components/SectionHead';
import CaseRail from '@/components/cases/CaseRail';
import CaseStudy, { CaseIndex, caseId } from '@/components/cases/CaseStudy';
import FeatureScreens from '@/components/cases/FeatureScreens';
import ProjectLinks from '@/components/cases/ProjectLinks';
import Talks from '@/components/cases/Talks';
import { SECTIONS } from '@/data/shares';
import { activityOf, artFor, getProjects, projectParts } from '@/lib/content';
import { photoSize, renderMarkdown } from '@/lib/markdown';
import { projectPdf } from '@/lib/pdf';
import { vars } from '@/lib/css';
import s from '../project.module.css';
import LinkIcon, { linkKind } from '@/components/LinkIcon';

type Params = { params: Promise<{ slug: string }> };

/** 사례 수를 제목에 적는 말 */
const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];

export function generateStaticParams() {
  return getProjects().map((p) => ({ slug: p.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const p = getProjects().find((x) => x.id === slug);
  return p ? { title: p.data.title, description: `${p.data.title}: ${p.data.tagline}` } : {};
}

/** 본문을 큰 제목(##)과 작은 제목(###)으로 나눕니다. 첫 칸 제목이 "들은 말"로 끝나는 표는 사용자의 말과 앱에 넣은 것을 짝지어 보여 줍니다. */
async function storyOf(markdown: string) {
  const cut = (text: string, mark: string) =>
    text.split(new RegExp(`^${mark} `, 'm')).slice(1).map((chunk) => {
      const [title, ...rest] = chunk.split('\n');
      return { title: title.trim(), text: rest.join('\n').trim() };
    });
  const html = async (text: string) => (text ? (await renderMarkdown(text, { breaks: true })).html : '');
  return Promise.all(
    cut(markdown, '##').map(async ({ title, text }) => ({
      title,
      lead: await html(text.split(/^### /m)[0].trim()),
      items: await Promise.all(cut(text, '###').map(async (x) => ({ title: x.title, html: await html(x.text), voices: /^\|[^|]*들은 말 \|/.test(x.text) }))),
    })),
  );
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
  if (d.hero) preload(d.hero.src, { as: 'image', fetchPriority: 'high' });
  const point = d.point?.body ? { ...d.point, body: d.point.body } : undefined;
  const art = artFor({ seed: project.id, kind: 'project', motif: d.motif, color: d.color });
  const activity = activityOf(project);
  const { intro, parts } = projectParts(project);
  const shots = d.shots.length > 0 ? d.shots : d.cover ? [{ src: d.cover, alt: `${d.title} 화면`, caption: undefined, title: undefined, body: undefined, steps: [] }] : [];
  const introHtml = parts.length > 0 && intro.trim() ? (await renderMarkdown(intro, { breaks: true })).html : '';
  // 사례(parts 의 flow)를 정리해 둔 프로젝트는 문제 해결 과정을 가운데에 두고, 화면은 기능 설명 곁에 한 번만 보여 줍니다.
  const cases = parts.filter((p) => p.flow.length > 0);
  const demos = d.features.length > 0 && d.features.every((f) => f.src);

  // 화면마다 설명을 적어 둔 프로젝트는 더미로 겹치지 않고, 큰 영상과 설명을 차례로 놓습니다.
  const told = shots.length > 0 && shots.every((x) => x.title && x.body);
  // 휴대폰 화면은 한 줄에 나란히 놓아, 어떤 화면이 있는 서비스인지 먼저 보여 줍니다.
  const phones = told && d.frame === 'phone';
  const tour = told && !phones;

  // 화면을 먼저 보여 준 프로젝트는 본문의 큰 제목마다 묶음을 하나씩 열고, 작은 제목은 왼쪽에 세워 무엇에 관한 이야기인지 먼저 읽히게 합니다.
  const chapters = phones && parts.length === 0 ? await storyOf(intro) : [];
  const body = parts.length === 0 && !phones && intro.trim() ? (await renderMarkdown(intro, { breaks: true })).html : '';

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
          {cases.length > 0 && (
            <div className={s.caseLinks} data-reveal="" style={vars({ '--d': 3 })}>
              <ProjectLinks project={project} last={{ kind: 'pdf', href: projectPdf(project.id), file: `김예안_${project.id}_포트폴리오.pdf` }} />
            </div>
          )}
          {cases.length === 0 && d.links.length > 0 && (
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
          ) : d.hero ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img {...d.hero} {...photoSize(d.hero.src)} loading="lazy" decoding="async" className={s.hero} />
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
                <dt>팀 구성</dt>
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

      {d.background && (
        <section className={clsx('wrap', s.section)} aria-labelledby="background-title">
          <SectionHead id="background-title" eyebrow="Why" title="왜 만들었나요" note={d.background.note && <span data-page-field="background.note">{lineBreaks(d.background.note)}</span>} className={s.blockHead} />
          <dl className={s.background}>
            {d.background.items.map((x, k) => (
              <div key={x.title}>
                <dt data-page-field={`background.items.${k}.title`}>{x.title}</dt>
                <dd data-page-field={`background.items.${k}.body`}>{lineBreaks(x.body)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {phones && (
        <section className={clsx('wrap', s.section)} aria-labelledby="screens-title">
          <SectionHead id="screens-title" eyebrow="Screens" title={d.screensTitle ?? '실제 화면'} note={d.screensNote && <span data-page-field="screensNote">{lineBreaks(d.screensNote)}</span>} className={s.blockHead} />
          <PhoneScreens shots={shots} name={d.title} />
        </section>
      )}

      {d.features.length > 0 && (
        <div className="wrap">
          {demos ? <FeatureScreens features={d.features} field="features" /> : <ul className={s.features}>
          {d.features.map((f, k) => (
            <li key={f.title} className={s.feature} data-reveal="" style={vars({ '--d': k })}>
              <span className={s.featureNo}>{k + 1}</span>
              <h3 data-page-field={`features.${k}.title`}>{f.title}</h3>
              <p data-page-field={`features.${k}.body`}>{lineBreaks(f.body)}</p>
            </li>
          ))}
          </ul>}
      </div>
      )}

      {cases.length === 0 && (point || (d.highlights.length > 0 && !tour && !phones)) && (
        <div className="wrap">
          <section className={clsx(s.point, point?.photo && s.pointWithPhoto)} data-reveal="" aria-label="이 프로젝트의 핵심">
            {point && (
              <div className={s.pointText}>
                <span className={s.label}>{point.label ?? (phones ? '출시한 뒤' : '한눈에 보기')}</span>
                <h2 data-page-field="point.title" className={s.pointTitle}>{point.title}</h2>
                <p data-page-field="point.body" className={s.pointBody}>{lineBreaks(point.body)}</p>
              </div>
            )}
            {point?.photo && (
              <figure className={s.pointPhoto}>
                <img src={point.photo.src} alt={point.photo.alt} loading="lazy" decoding="async" />
                {point.photo.caption && <figcaption data-page-field="point.photo.caption">{lineBreaks(point.photo.caption)}</figcaption>}
              </figure>
            )}
            {d.highlights.length > 0 && !tour && !phones && (
              <ul className={s.highlights}>
                {d.highlights.map((h, k) => (
                  <li key={h} data-page-field={`highlights.${k}`}>{lineBreaks(h)}</li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}


      {shots.length > 0 && !demos && !phones && (
        <section className={clsx('wrap', s.section)} aria-label="실제 화면">
          <SectionHead
            eyebrow="Screens"
            title="실제 화면"
            note={tour ? '실제 앱을 움직이며 녹화했습니다. 화면에 보이는 내용은 이해를 돕기 위해 넣은 예시입니다.' : '넘겨 보거나 목록에서 골라 볼 수 있습니다.'}
            className={s.blockHead}
          />
          {tour ? <ScreenTour shots={shots} frame={d.frame} name={project.id} /> : <ShotDeck shots={shots} frame={d.frame} name={project.id} />}
        </section>
      )}

      {cases.length > 0 && (
        // 목차는 이 상자 안에서만 따라오므로, 목차에 적힌 구역을 모두 안에 둡니다.
        <div className="wrap">
          <section id="cases" className={s.cases} aria-labelledby="cases-title">
            <header className={s.casesHead}>
              <span className={s.label}>문제 해결</span>
              <h2 id="cases-title">{COUNT[cases.length] ?? cases.length} 가지 문제를 이렇게 풀었습니다</h2>
              <p>제목을 누르면 그 사례로 바로 이동합니다.</p>
            </header>
            <CaseIndex items={cases.map((p) => ({ no: p.no, title: p.title }))} />
          </section>
          <CaseRail label="목차" items={[...cases.map((p) => ({ id: caseId(p.no), no: p.no, label: p.short })), ...(d.talks.length > 0 ? [{ id: 'talks', label: SECTIONS.talks }] : [])]} />
          {cases.map((p) => (
            <CaseStudy key={p.slug} project={project.id} part={p} no={p.no} group={project.id} field={`parts.${p.n - 1}`} />
          ))}
          {d.talks.length > 0 && (
            <section id="talks" className={s.cases} aria-labelledby="talks-title">
              <header className={s.casesHead}>
                <span className={s.label}>{SECTIONS.talks}</span>
                <h2 id="talks-title">팀에서 고민하고 이렇게 결정했습니다</h2>
                {d.talksIntro && <p data-page-field="talksIntro">{lineBreaks(d.talksIntro)}</p>}
              </header>
              <Talks
                talks={d.talks}
                project={project.id}
                field="talks"
                caseOf={(see) => {
                  const part = cases.find((p) => p.slug === see);
                  return part && { label: `${part.no} ${part.short}`, href: `/projects/${project.id}/${part.slug}/` };
                }}
              />
            </section>
          )}
        </div>
      )}

      {d.extras.length > 0 && (
        <section className={clsx('wrap', s.section)} aria-labelledby="extras-title">
          <h2 id="extras-title" className={s.extrasTitle}>
            그 밖에 다듬은 일
          </h2>
          <ul className={s.extras}>
            {d.extras.map((x, k) => (
              <li key={x.text}>
                <span data-page-field={`extras.${k}.text`}>{lineBreaks(x.text)}</span>
                <span className={s.extraLinks}>
                  {x.links.map((l) => (
                    <a key={l.href} href={l.href} target="_blank" rel="noopener" data-ph="project_read">
                      {l.label} ↗
                    </a>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {cases.length === 0 && parts.length > 0 && (
        <section className={clsx('wrap', s.section)} aria-labelledby="dives-title">
          <SectionHead id="dives-title" eyebrow="What I did" title="이 프로젝트에서 한 일" note="기획과 설계, 문제 해결, 팀 운영까지 한 편씩 따로 읽을 수 있습니다." className={s.blockHead} />
          {introHtml && <div className="prose" data-page-body="" dangerouslySetInnerHTML={{ __html: introHtml }} />}
          <ol className={s.dives}>
            {parts.map((p, k) => (
              <li key={p.slug} data-reveal="" style={vars({ '--d': k % 4 })}>
                <Link href={`/projects/${project.id}/${p.slug}`} className={s.dive} data-ph="project_dive" data-ph-project={project.id} data-ph-part={p.slug}>
                  <span className={s.diveNo}>{p.no}</span>
                  <span>
                    {p.short !== p.title && <span className={s.diveKind}>{p.short}</span>}
                    <span className={s.diveTitle} data-page-field={`part.${k}`}>{p.title}</span>
                    <p className={s.diveTeaser} data-page-field={d.parts[k]?.lead != null ? `parts.${k}.lead` : undefined}>{lineBreaks(p.teaser)}</p>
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

      {chapters.map((c, k) => (
        <section key={c.title} className={clsx('wrap', s.section)} aria-labelledby={`story-${k + 1}`}>
          <SectionHead id={`story-${k + 1}`} eyebrow={c.items.length > 0 ? 'For users' : 'My role'} title={c.title} className={s.blockHead} />
          {c.lead && <div className={clsx('prose', s.storyLead)} dangerouslySetInnerHTML={{ __html: c.lead }} />}
          {c.items.map((x) => (
            <div key={x.title} className={s.storyItem}>
              <h3>{x.title}</h3>
              <div className={clsx('prose', x.voices && s.voices)} dangerouslySetInnerHTML={{ __html: x.html }} />
            </div>
          ))}
        </section>
      ))}

      {body && (
        <section className={clsx('wrap', s.section)}>
          <SectionHead eyebrow="Details" title="더 자세히" className={s.blockHead} />
          <ProseWithScreens html={body} frame={d.frame} />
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
