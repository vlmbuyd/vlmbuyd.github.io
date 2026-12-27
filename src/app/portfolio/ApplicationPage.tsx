/**
 * 지원할 때 건네는 포트폴리오 한 장. 회사별 페이지와 공통 포트폴리오가 함께 씁니다.
 * 무엇을 어떤 순서로 보여 줄지는 content/applications 에, 사례의 내용은 content/projects 에 있습니다.
 */
import { Fragment } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import BrandIcon from '@/components/BrandIcon';
import CompanyLogo from '@/components/CompanyLogo';
import CopyMail from '@/components/CopyMail';
import CopyMark from '@/components/CopyMark';
import LinkHub, { type HubLink } from '@/components/LinkHub';
import LinkIcon, { linkKind } from '@/components/LinkIcon';
import { lineBreaks } from '@/components/Lines';
import Thumbnail from '@/components/Thumbnail';
import CaseRail from '@/components/cases/CaseRail';
import CaseStudy, { refId } from '@/components/cases/CaseStudy';
import Shares from '@/components/cases/Shares';
import Talks from '@/components/cases/Talks';
import ProjectIntro from '@/components/cases/ProjectIntro';
import { ME, PROFILES, SITE } from '@/data/site';
import { applicationArt, phrases, resolveApplication } from '@/lib/applications';
import type { Application } from '@/lib/content';
import { photoSize } from '@/lib/markdown';
import { applicationPdf } from '@/lib/pdf';
import s from './application.module.css';

const NAMES = { post: '블로그 글', project: '프로젝트', youtube: '발표 영상', case: '아래 사례' } as const;
type IntroLink = Application['data']['intro'][number]['links'][number];
const nameOf = (l: IntroLink) => ('case' in l ? 'case' : (linkKind(l.href) as keyof typeof NAMES));

const hubLinks = (links: IntroLink[]): HubLink[] =>
  links.map((l) => {
    const name = nameOf(l);
    return { kind: name === 'case' ? 'project' : name, label: l.label, note: NAMES[name] ?? '자료', href: 'case' in l ? `#${refId(l.case)}` : l.href };
  });

/** 버튼만 보고 무엇이 나올지 알 수 있게, 든 것의 종류로 이름을 짓습니다. */
const hubLabel = (links: IntroLink[]) => {
  const short = { post: '글', project: '프로젝트', youtube: '발표 영상', case: '사례' };
  const kinds = [...new Set(links.map(nameOf))].map((k) => short[k] ?? '자료');
  return `관련 ${kinds.length === 2 && kinds[0] === '글' ? `글과 ${kinds[1]}` : kinds.join(', ')}`;
};

export default function ApplicationPage({ app }: { app: Application }) {
  const d = app.data;
  const { cases, groups, fit, talks, more } = resolveApplication(app);
  const { email } = SITE.links;
  const art = applicationArt(app);
  return (
    <article className={clsx('wrap', s.page)}>
      <header className={clsx(s.head, art ? s.withArt : d.logo && s.withLogo)}>
        <div>
          <p className={s.who}>
            <strong>{SITE.name}</strong>
            <span>{d.company ? `${d.company} ${d.position ?? ''} 지원` : (d.position ?? SITE.role)}</span>
          </p>
          <h1 className={s.headline}>
            {/* 이름만 다음 줄로 떨어지거나 구절 가운데서 끊기지 않게 구절마다 묶습니다. */}
            {phrases(d.headline).map((phrase, i) => (
              <Fragment key={phrase}>
                {i > 0 && ' '}
                <span>{phrase}</span>
              </Fragment>
            ))}
          </h1>
          <ul className={s.links}>
            <li>
              <a href={applicationPdf(app.id)} download={`김예안_${d.company ?? '공통'}_포트폴리오.pdf`} className={s.link} data-ph="portfolio_download" data-ph-project={app.id}>
                <LinkIcon kind="pdf" size={23} />
                PDF로 받기 ↓
              </a>
            </li>
            <li>
              <LinkHub label="링크 모음" links={PROFILES} />
            </li>
            <li>
              <CopyMail className={s.link} title="메일 주소 복사">
                <BrandIcon id="email" size={26} />
                <span>{email}</span>
                <CopyMark />
              </CopyMail>
            </li>
          </ul>
        </div>
        {art ? (
          <div className={clsx(s.art, 'dance-on-hover')} aria-hidden="true">
            <Thumbnail art={art} bare shape="square" boil="hover" />
          </div>
        ) : (
          d.logo && <CompanyLogo src={d.logo} name={d.company ?? ''} className={s.logo} />
        )}
      </header>

      <section className={s.me} aria-label="저는 이런 사람입니다">
        <figure className={s.photo}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...ME} decoding="async" />
        </figure>
        <ul className={s.intro}>
          {d.intro.map((x) => (
            <li key={x.title} data-hub-area="">
              <h2>{x.title}</h2>
              <p>{lineBreaks(x.body)}</p>
              {x.links.length > 0 && <LinkHub quiet label={hubLabel(x.links)} links={hubLinks(x.links)} className={s.hub} />}
            </li>
          ))}
        </ul>
      </section>

      {fit.length > 0 && (
        <section className={s.section} aria-labelledby="fit-title">
          <h2 id="fit-title" className={s.title}>
            저는 이렇게 일해 왔습니다
          </h2>
          <dl className={s.fit}>
            {fit.map((f) => (
              <div key={f.title}>
                <dt>{f.title}</dt>
                <dd>
                  <p>{lineBreaks(f.answer)}</p>
                  <p className={s.fitCases}>
                    {f.cases.map((c) => (
                      <a key={c.ref} href={`#${refId(c.ref)}`}>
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
        <CaseRail label="사례 목차" items={cases.map((c) => ({ id: refId(c.ref), no: c.no, label: c.part.short })).concat(talks.length > 0 ? [{ id: 'talks', no: '', label: '고민과 결정' }] : [])} />
        {groups.map((g) => (
          <div key={g.cases[0].ref}>
            <ProjectIntro project={g.project} />
            {g.cases.map((c) => (
              <CaseStudy key={c.ref} project={c.project.id} part={c.part} no={c.no} id={refId(c.ref)} angle={c.angle} questions={c.questions} group={`apply-${app.id}`} />
            ))}
          </div>
        ))}
      </div>

      {talks.length > 0 && (
        <section id="talks" className={s.section} aria-labelledby="talks-title">
          <h2 id="talks-title" className={s.title}>
            팀에서 고민하고 이렇게 결정했습니다
          </h2>
          <p className={s.hint}>궁금한 결정을 눌러 보세요. 비교한 방법과 이유를 볼 수 있습니다.</p>
          <Talks
            talks={talks}
            project={app.id}
            voices={false}
            caseOf={(see) => {
              const c = cases.find((x) => x.part.slug === see);
              return c && { label: c.part.short, href: `/projects/${c.project.id}/${c.part.slug}/` };
            }}
          />
        </section>
      )}

      {more.length > 0 && (
        <section className={s.section} aria-labelledby="more-title">
          <h2 id="more-title" className={s.title}>
            {d.moreTitle}
          </h2>
          <ul className={s.more}>
            {more.map((m) => (
              <li key={m.ref}>
                {m.photo ? (
                  <figure>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.photo.src} alt={m.photo.alt} {...photoSize(m.photo.src)} loading="lazy" decoding="async" />
                    {m.photo.caption && <figcaption>{m.photo.caption}</figcaption>}
                  </figure>
                ) : (
                  m.project.data.cover &&
                  !m.project.data.cover.endsWith('.mp4') && (
                    <Link href={`/projects/${m.ref}`} tabIndex={-1} aria-hidden="true" data-ph="portfolio_project">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.project.data.cover} alt="" {...photoSize(m.project.data.cover)} loading="lazy" decoding="async" />
                    </Link>
                  )
                )}
                <div>
                  <h3>
                    <Link href={`/projects/${m.ref}`} data-ph="portfolio_project">
                      {m.project.data.title}
                    </Link>
                  </h3>
                  <div className={s.moreBody}>
                    {m.project.data.summary.split('\n').map((x) => (
                      <p key={x}>{x}</p>
                    ))}
                  </div>
                  {m.project.data.numbers.length > 0 && (
                    <dl className={s.numbers}>
                      {m.project.data.numbers.map((n) => (
                        <div key={n.label}>
                          <dt>{n.label}</dt>
                          <dd>{n.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <Link href={`/projects/${m.ref}`} className="arrow-link" data-ph="portfolio_project">
                    화면과 고민한 내용 보기 <span className="arrow">→</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {d.shares.talks.length + d.shares.notes.length > 0 && (
        <div className={s.section}>
          <Shares shares={d.shares} />
        </div>
      )}
    </article>
  );
}
