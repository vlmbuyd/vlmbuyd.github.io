/**
 * 개발자가 아닌 분께 보여 주는 포트폴리오. 글은 content/profiles/story.md 한 곳에 있고, 이력서 PDF 도 같은 파일을 읽습니다.
 * 머리말과 소개는 회사별 포트폴리오(application.module.css)와 같은 모양을 쓰고, 프로젝트와 걸어온 길만 여기서 따로 놓습니다.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Fragment } from 'react';
import clsx from 'clsx';
import ActivityMark from '@/components/ActivityMark';
import BrandIcon from '@/components/BrandIcon';
import CopyMail from '@/components/CopyMail';
import CopyMark from '@/components/CopyMark';
import { lineBreaks } from '@/components/Lines';
import LinkHub from '@/components/LinkHub';
import LinkIcon from '@/components/LinkIcon';
import ProjectVisual from '@/components/ProjectVisual';
import Screen from '@/components/Screen';
import { ME, PROFILES, SITE } from '@/data/site';
import { phrases } from '@/lib/applications';
import { getStory } from '@/lib/content';
import { photoSize } from '@/lib/markdown';
import { STORY_RESUME } from '@/lib/pdf';
import a from '../application.module.css';
import s from './story.module.css';

// 링크를 받은 사람만 보는 페이지입니다. 회사별 포트폴리오처럼 검색, 메뉴, 사이트맵에 넣지 않습니다.
export const metadata: Metadata = { title: '포트폴리오', description: getStory().headline, robots: { index: false, follow: false } };

const Go = ({ children }: { children: string }) => (
  <span className={a.go}>
    {children} <span className="arrow">→</span>
  </span>
);

export default function StoryPage() {
  const d = getStory();
  return (
    <article className={clsx('wrap', a.page, s.page)}>
      <header>
        <p className={a.who}>
          <strong>{SITE.name}</strong>
          <span>{SITE.role}</span>
        </p>
        <h1 className={a.headline}>
          {phrases(d.headline).map((phrase, i) => (
            <Fragment key={phrase}>
              {i > 0 && ' '}
              <span>{phrase}</span>
            </Fragment>
          ))}
        </h1>
        <p className={s.lead}>{lineBreaks(d.lead)}</p>
        <ul className={a.links}>
          <li>
            <a href={STORY_RESUME} download="김예안_이력서.pdf" className={a.link} data-ph="portfolio_download" data-ph-project="story">
              <LinkIcon kind="pdf" size={23} />
              이력서 PDF로 받기 ↓
            </a>
          </li>
          <li>
            <LinkHub label="링크 모음" links={PROFILES} />
          </li>
          <li>
            <CopyMail className={a.link} title="메일 주소 복사">
              <BrandIcon id="email" size={26} />
              <span>{SITE.links.email}</span>
              <CopyMark />
            </CopyMail>
          </li>
        </ul>
      </header>

      <section className={a.me} aria-label="저는 이런 사람입니다">
        <figure className={a.photo}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...ME} decoding="async" />
        </figure>
        <ul className={a.intro}>
          {d.intro.map((x) => (
            <li key={x.title}>
              <h2>{x.title}</h2>
              <p>{x.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={a.section} aria-labelledby="works-title">
        <h2 id="works-title" className={a.title}>
          이런 서비스를 만들었습니다
        </h2>
        {d.works.map((w) => {
          const { data } = w.project;
          const demos = w.demo ? data.features.filter((f) => f.src) : [];
          return (
            <section key={w.ref} id={w.ref} className={s.work} aria-labelledby={`${w.ref}-title`}>
              <div className={s.top}>
                <Link href={`/projects/${w.ref}`} className="dance-on-hover" aria-label={`${data.title} 프로젝트 페이지 보기`} data-ph="portfolio_project">
                  <ProjectVisual project={w.project} />
                </Link>
                <div>
                  <h3 id={`${w.ref}-title`} className={s.name}>
                    {data.title}
                  </h3>
                  <p className={s.what}>{w.what}</p>
                  <p className={s.body}>{w.body}</p>
                  <dl className={s.facts}>
                    <div>
                      <dt>맡은 일</dt>
                      <dd>{w.role}</dd>
                    </div>
                    <div>
                      <dt>함께한 팀</dt>
                      <dd>{w.team}</dd>
                    </div>
                    <div>
                      <dt>기간</dt>
                      <dd>{data.period}</dd>
                    </div>
                  </dl>
                  {w.numbers.length > 0 && (
                    <dl className={s.numbers}>
                      {w.numbers.map((n) => (
                        <div key={n.label}>
                          <dt>{n.label}</dt>
                          <dd>{n.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </div>
              {demos.length > 0 && (
                <ol className={s.demos}>
                  {demos.map((f) => (
                    <li key={f.title}>
                      <Screen src={f.src!} alt={f.alt ?? f.title} />
                      <h4>{f.title}</h4>
                      <p>{f.body}</p>
                    </li>
                  ))}
                </ol>
              )}
              <dl className={a.fit}>
                {w.points.map((p) => (
                  <div key={p.title}>
                    <dt>{p.title}</dt>
                    <dd>
                      {p.body}
                      {p.media && (
                        <figure className={s.media}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.media.src} alt={p.media.alt} {...photoSize(p.media.src)} loading="lazy" decoding="async" />
                          <figcaption>{p.media.caption}</figcaption>
                        </figure>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </section>

      <section className={a.section} aria-labelledby="craft-title">
        <h2 id="craft-title" className={a.title}>
          팀과 제품의 문제를 이렇게 풀었습니다
        </h2>
        <ol className={s.crafts}>
          {d.craft.map((c) => (
            <li key={c.title}>
              {c.media.src.endsWith('.mp4') ? (
                <Screen {...c.media} frame="bare" />
              ) : (
                <figure className={s.shot}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img {...c.media} {...photoSize(c.media.src)} loading="lazy" decoding="async" />
                </figure>
              )}
              <div>
                <p className={s.at}>{c.at}</p>
                <h3>{c.title}</h3>
                <dl>
                  <dt>문제</dt>
                  <dd>{c.problem}</dd>
                  <dt>해결</dt>
                  <dd>{c.solve}</dd>
                  <dt>결과</dt>
                  <dd>{c.result}</dd>
                </dl>
                <p className={s.terms}>개발 용어로는 {c.terms}</p>
                <Link href={c.href} data-ph="portfolio_proof">
                  <Go>자세히 보기</Go>
                </Link>
              </div>
            </li>
          ))}
        </ol>
        <dl className={s.tools}>
          {d.tools.map((x) => (
            <div key={x.name}>
              <dt>{x.name}</dt>
              <dd>{x.items}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={a.section} aria-labelledby="startup-title">
        <h2 id="startup-title" className={a.title}>
          창업에도 도전해 봤습니다
        </h2>
        <div className={s.startup}>
          <div className={s.pitch}>
            <Link href={d.startup.href} className="dance-on-hover" aria-label="창업에 도전한 기록 보기" data-ph="portfolio_path">
              <ActivityMark motif="pitch" className="dancer" />
            </Link>
            <p>{lineBreaks(d.startup.lead)}</p>
            <Link href={d.startup.href} data-ph="portfolio_path">
              <Go>도전한 기록 보기</Go>
            </Link>
          </div>
          <ol>
            {d.startup.steps.map((x) => (
              <li key={x.title}>
                <p className={s.at}>{x.period}</p>
                <h3>{x.title}</h3>
                <p className={s.idea}>{x.what}</p>
                <p>{lineBreaks(x.body)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={a.section} aria-labelledby="more-title">
        <h2 id="more-title" className={a.title}>
          이런 것도 만들었습니다
        </h2>
        <ul className={a.more}>
          {d.more.map((m) => (
            <li key={m.ref}>
              <Link href={`/projects/${m.ref}`} className={clsx(a.moreCard, 'dance-on-hover')} data-ph="portfolio_project">
                <ProjectVisual project={m.project} />
                <div className={a.moreText}>
                  <h3>{m.project.data.title}</h3>
                  <p className={a.what}>{m.what}</p>
                  <p className={a.did}>{m.did}</p>
                  <Go>프로젝트 페이지 보기</Go>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={a.section} aria-labelledby="path-title">
        <h2 id="path-title" className={clsx(a.title, s.flush)}>
          이렇게 배우고 활동했습니다
        </h2>
        <ol className={s.path}>
          {d.path.map((p) => (
            <li key={p.title}>
              <Link href={p.href} className="dance-on-hover" data-ph="portfolio_path">
                <span className={s.mark} aria-hidden="true">
                  <ActivityMark slug={p.mark} motif={p.motif} className="dancer" />
                </span>
                <span className={s.pathHead}>
                  <strong>{p.title}</strong>
                  <span>{p.note}</span>
                  <span>{p.period}</span>
                </span>
                <span className={s.pathBody}>{p.body}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
