/**
 * 지원할 때 건네는 포트폴리오 한 장. 회사별 페이지와 공통 포트폴리오가 함께 씁니다.
 * 무엇을 어떤 순서로 보여 줄지는 content/applications 에, 사례의 내용은 content/projects 에 있습니다.
 */
import { Fragment } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import CopyMail from '@/components/CopyMail';
import LinkIcon from '@/components/LinkIcon';
import { lineBreaks } from '@/components/Lines';
import CaseRail from '@/components/cases/CaseRail';
import CaseStudy, { caseId } from '@/components/cases/CaseStudy';
import Talks from '@/components/cases/Talks';
import ProjectIntro from '@/components/cases/ProjectIntro';
import { SITE } from '@/data/site';
import { resolveApplication } from '@/lib/applications';
import type { Application } from '@/lib/content';
import { photoSize } from '@/lib/markdown';
import { applicationPdf } from '@/lib/pdf';
import s from './application.module.css';

export default function ApplicationPage({ app }: { app: Application }) {
  const d = app.data;
  const { cases, groups, fit, talks, more } = resolveApplication(app);
  const { github, linkedin, email } = SITE.links;
  return (
    <article className={clsx('wrap', s.page)}>
      <header className={s.head}>
        <p className={s.who}>
          <strong>{SITE.name}</strong>
          <span>{d.company ? `${d.company} ${d.position ?? ''} 지원` : SITE.role}</span>
        </p>
        <h1 className={s.headline}>
          {d.headline.split(/(?<=,) /).map((phrase, i) => (
            <Fragment key={phrase}>
              {i > 0 && ' '}
              <span>{phrase}</span>
            </Fragment>
          ))}
        </h1>
        <ul className={s.intro}>
          {d.intro.map((x) => (
            <li key={x.title}>
              <h2>{x.title}</h2>
              <p>{x.body}</p>
            </li>
          ))}
        </ul>
        <p className={s.links}>
          <a href={applicationPdf(app.id)} download={`김예안_${d.company ?? '공통'}_포트폴리오.pdf`} className="btn" data-ph="portfolio_download" data-ph-project={app.id}>
            <LinkIcon kind="pdf" size={19} />
            PDF로 받기 ↓
          </a>
          <a href={github} target="_blank" rel="noopener" className="btn">
            <LinkIcon href={github} size={19} />
            GitHub ↗
          </a>
          <a href={linkedin} target="_blank" rel="noopener" className="btn">
            <LinkIcon href={linkedin} size={19} />
            LinkedIn ↗
          </a>
          <CopyMail className="btn">{email}</CopyMail>
        </p>
      </header>

      {fit.length > 0 && (
        <section className={s.section} aria-labelledby="fit-title">
          <h2 id="fit-title" className={s.title}>
            찾으시는 분과 제 경험
          </h2>
          <dl className={s.fit}>
            {fit.map((f) => (
              <div key={f.want}>
                <dt>{f.want}</dt>
                <dd>
                  <p>{lineBreaks(f.answer)}</p>
                  <p className={s.fitCases}>
                    {f.cases.map((c) => (
                      <a key={c.ref} href={`#${caseId(c.no)}`}>
                        <span>{c.no}</span> {c.part.short}
                      </a>
                    ))}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className={s.cases}>
        <CaseRail label="사례 목차" items={cases.map((c) => ({ id: caseId(c.no), no: c.no, label: c.part.short })).concat(talks.length > 0 ? [{ id: 'talks', no: '', label: '논의 기록' }] : [])} />
        {groups.map((g) => (
          <div key={g.cases[0].ref}>
            <ProjectIntro project={g.project} />
            {g.cases.map((c) => (
              <CaseStudy key={c.ref} project={c.project.id} part={c.part} no={c.no} angle={c.angle} group={`apply-${app.id}`} />
            ))}
          </div>
        ))}
      </div>

      {talks.length > 0 && (
        <section id="talks" className={s.section} aria-labelledby="talks-title">
          <h2 id="talks-title" className={s.title}>
            대안을 견주고 이렇게 정했습니다
          </h2>
          <Talks
            talks={talks}
            project={app.id}
            caseOf={(see) => {
              const c = cases.find((x) => x.part.slug === see);
              return c && { label: c.part.short, href: `#${caseId(c.no)}` };
            }}
          />
        </section>
      )}

      {more.length > 0 && (
        <section className={s.section} aria-labelledby="more-title">
          <h2 id="more-title" className={s.title}>
            함께 보면 좋은 프로젝트
          </h2>
          <ul className={s.more}>
            {more.map((m) => (
              <li key={m.ref}>
                {m.project.data.cover && !m.project.data.cover.endsWith('.mp4') && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.project.data.cover} alt="" {...photoSize(m.project.data.cover)} loading="lazy" decoding="async" />
                )}
                <div>
                  <p className={s.moreName}>{m.project.data.title}</p>
                  <h3>{m.title}</h3>
                  <ul className={s.points}>
                    {m.points.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                  <dl className={s.numbers}>
                    {m.numbers.map((n) => (
                      <div key={n.label}>
                        <dt>{n.label}</dt>
                        <dd>{n.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <Link href={`/projects/${m.ref}`} className="arrow-link">
                    프로젝트 보기 <span className="arrow">→</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {d.shares.length > 0 && (
        <section className={s.section} aria-labelledby="share-title">
          <h2 id="share-title" className={s.title}>
            배운 것을 나눈 기록
          </h2>
          <ul className={s.shares}>
            {d.shares.map((x) => (
              <li key={x.title}>
                <div>
                  <h3>{x.title}</h3>
                  <p>{x.body}</p>
                </div>
                <p className={s.shareLinks}>
                  {x.links.map((l) => (
                    <a key={l.href} href={l.href} {...(/^https?:/.test(l.href) ? { target: '_blank', rel: 'noopener' } : {})}>
                      <LinkIcon href={l.href} size={18} />
                      {l.label}
                    </a>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
