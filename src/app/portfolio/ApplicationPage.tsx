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
import { boldText, lineBreaks } from '@/components/Lines';
import ProjectVisual from '@/components/ProjectVisual';
import Thumbnail from '@/components/Thumbnail';
import CaseRail from '@/components/cases/CaseRail';
import CaseStudy, { refId } from '@/components/cases/CaseStudy';
import Shares from '@/components/cases/Shares';
import Talks, { talkId } from '@/components/cases/Talks';
import ProjectIntro from '@/components/cases/ProjectIntro';
import { RECORDS, SECTIONS } from '@/data/shares';
import { ME, PROFILES, SITE } from '@/data/site';
import { applicationArt, phrases, resolveApplication, type AnswerPiece } from '@/lib/applications';
import type { Application } from '@/lib/content';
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

/** 누를 수 있다는 연필 화살표. 옮겨 가는 링크는 오른쪽 위로, 이 페이지 안에서 내려가는 링크는 아래로 향합니다. */
const Mark = ({ down }: { down?: boolean }) => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d={down ? 'M6.1 1.6 C5.9 4.4 6 7.4 6 10.2 M2.5 6.9 C3.8 8 5 9.1 6 10.3 C7 9.1 8.2 7.9 9.6 7' : 'M2.1 9.9 C4.5 7.4 7 4.9 9.7 2.4 M4.1 2.3 C6 2.4 7.9 2.3 9.8 2.2 C9.7 4.1 9.7 6 9.8 7.9'} />
  </svg>
);

/** 답 속의 링크. 다른 페이지는 새로 열지 않고 옮겨 가고, 이 페이지의 사례와 기록은 그 자리로 내려갑니다. */
function Answer({ pieces }: { pieces: AnswerPiece[] }) {
  return pieces.map(({ text, to }, i) => {
    if (!to) return <Fragment key={i}>{text}</Fragment>;
    // 화살표만 다음 줄로 떨어지지 않게 마지막 낱말과 한 덩어리로 묶습니다.
    const cut = text.lastIndexOf(' ') + 1;
    const label = (
      <>
        {text.slice(0, cut)}
        <span>
          {text.slice(cut)}
          <Mark down={!('href' in to)} />
        </span>
      </>
    );
    if ('href' in to) return <Link key={i} href={to.href} data-ph="portfolio_proof">{label}</Link>;
    const id = 'case' in to ? refId(to.case.ref) : 'talk' in to ? talkId(to.talk) : 'notes';
    return <a key={i} href={`#${id}`} data-ph="portfolio_proof">{label}</a>;
  });
}

export default function ApplicationPage({ app }: { app: Application }) {
  const d = app.data;
  const { cases, groups, fit, talks, more, contents } = resolveApplication(app);
  const { email } = SITE.links;
  const art = applicationArt(app);
  const moreCards = more.length > 0 && (
    <section id="services" className={s.section} aria-labelledby="more-title">
      <h2 id="more-title" className={s.title}>
        {d.moreTitle}
      </h2>
      {d.moreLead && <p className={s.hint}>{lineBreaks(d.moreLead)}</p>}
      <ul className={s.more}>
        {more.map((m) => (
          <li key={m.ref}>
            <Link href={`/projects/${m.ref}`} className={clsx(s.moreCard, 'dance-on-hover')} data-ph="portfolio_project">
              <ProjectVisual project={m.project} />
              <div className={s.moreText}>
                <h3>{m.project.data.title}</h3>
                <p className={s.what}>{m.what}</p>
                <p className={s.did}>{boldText(m.did)}</p>
                {m.number && (
                  <p className={s.number}>
                    {m.number.label} <strong>{m.number.value}</strong>
                  </p>
                )}
                <span className={s.go}>
                  프로젝트 페이지 보기 <span className="arrow">→</span>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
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
                  <p className={s.answer}><Answer pieces={f.answer} /></p>
                  <p className={s.fitCases}>
                    {f.cases.map((c) => (
                      <a key={c.key} href={`#${refId(c.key)}`}>
                        {c.no && <span>{c.no}</span>} {c.label}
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
        {/* 목차는 이 상자 안에서만 따라오므로, 목차에 적힌 구역을 모두 안에 둡니다. */}
        <CaseRail label="목차" items={contents.map((c) => ({ id: refId(c.key), no: c.no, label: c.label }))} />
        {groups.map((g) => (
          <div key={g.cases[0].ref}>
            <ProjectIntro project={g.project} />
            {g.cases.map((c, i) => (
              <Fragment key={c.ref}>
                <CaseStudy
                  from={i > 0 && g.cases[i - 1].ref === d.moreAfter ? g.project.data.title : undefined}
                  project={c.project.id}
                  part={c.part}
                  no={c.no}
                  id={refId(c.ref)}
                  angle={c.angle}
                  questions={c.questions}
                  group={`apply-${app.id}`}
                />
                {c.ref === d.moreAfter && moreCards}
              </Fragment>
            ))}
          </div>
        ))}

        {!d.moreAfter && moreCards}

        {talks.length + d.shares.talks.length + d.shares.notes.length > 0 && (
          <section id="records" className={s.section} aria-labelledby="records-title">
            <h2 id="records-title" className={s.title}>
              {RECORDS.title}
            </h2>
            <p className={s.hint}>{RECORDS.lead}</p>
            <div className={s.records}>
              {talks.length > 0 && (
                <section id="talks" aria-labelledby="talks-title">
                  <h3 id="talks-title" className={s.recordsTitle}>
                    {SECTIONS.talks}
                  </h3>
                  <Talks
                    talks={talks}
                    project={app.id}
                    voices={false}
                    linked
                    caseOf={(see) => {
                      const c = cases.find((x) => x.part.slug === see);
                      return c && { label: `${c.no} ${c.part.short}`, href: `/projects/${c.project.id}/${c.part.slug}/` };
                    }}
                  />
                </section>
              )}
              <Shares shares={d.shares} titleClass={s.recordsTitle} />
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
