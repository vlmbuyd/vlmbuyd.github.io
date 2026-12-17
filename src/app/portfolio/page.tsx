import type { Metadata } from 'next';
import Link from 'next/link';
import clsx from 'clsx';
import Contact from '@/components/Contact';
import LinkIcon from '@/components/LinkIcon';
import ShotDeck from '@/components/ShotDeck';
import ProjectLogo from '@/components/ProjectLogo';
import { getProjects, projectParts } from '@/lib/content';
import { SITE } from '@/data/site';
import { vars } from '@/lib/css';
import s from '../projects/project.module.css';
import '@/styles/portfolio.css';

export const metadata: Metadata = {
  title: '포트폴리오',
  description: `${SITE.name}의 제출용 포트폴리오입니다. 지금 가장 자신 있게 보여 드릴 수 있는 프로젝트 knot를 담았습니다.`,
};

/** 기업에 제출하는 포트폴리오. 지금은 가장 보여 드리고 싶은 프로젝트 하나만 자세히 담습니다. */
export default function PortfolioPage() {
  const knot = getProjects().find((p) => p.id === 'knot');
  if (!knot) return null;
  const d = knot.data;
  const { parts } = projectParts(knot);

  return (
    <div className="portfolio">
      <header className="wrap pf-head">
        <span className="eyebrow" data-reveal="">
          Portfolio
        </span>
        <h1 data-reveal="" style={vars({ '--d': 1 })}>
          {SITE.name}
          <span className="pf-role">{SITE.role}</span>
        </h1>
        <p className="pf-lead" data-reveal="" style={vars({ '--d': 2 })}>
          무엇을 왜 만들지를 먼저 묻고, 사용 기록으로 가설을 세워 고친 뒤 데이터로 확인하는 프론트엔드 개발자입니다. 지금 가장 자신 있게 보여 드릴 수 있는 프로젝트는 knot 하나여서, 이 페이지에는 knot만 자세히 담았습니다.
        </p>
        <div className="pf-links" data-reveal="" style={vars({ '--d': 3 })}>
          {SITE.links.email && (
            <a href={`mailto:${SITE.links.email}`} className="btn btn--solid">
              {SITE.links.email}
            </a>
          )}
          <a href={SITE.links.github} target="_blank" rel="noopener" className="btn">
            <LinkIcon href={SITE.links.github} size={17} /> GitHub ↗
          </a>
          <a href={SITE.links.velog} target="_blank" rel="noopener" className="btn">
            <LinkIcon href={SITE.links.velog} size={17} /> 블로그 ↗
          </a>
        </div>
      </header>

      <section className="wrap pf-case" aria-labelledby="pf-knot">
        <div className="pf-case-head" data-reveal="">
          <ProjectLogo id="knot" className="pf-logo" />
          <div>
            <span className="eyebrow">Case 01</span>
            <h2 id="pf-knot">{d.title}</h2>
            <p className="pf-tagline">{d.tagline}</p>
          </div>
        </div>

        <div className="pf-numbers" data-reveal="" style={vars({ '--d': 1 })}>
          <div>
            <b>9% → 26%</b>
            <span>첫 문서까지 연 사용자</span>
          </div>
          <div>
            <b>7.5h → 2.4h</b>
            <span>PR 병합까지 걸린 시간 중앙값</span>
          </div>
          <div>
            <b>SSE</b>
            <span>끊긴 AI 답변을 중복 없이 이어 받는 구조</span>
          </div>
        </div>

        <div className={clsx(s.glance, 'pf-glance')}>
          <div data-reveal="">
            <span className={s.label}>이런 서비스입니다</span>
            <p className={s.summary}>{d.summary}</p>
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
        </div>

        {d.point && (
          <section className={s.point} data-reveal="" aria-label="가장 보여 드리고 싶은 것">
            <span className={s.label}>가장 보여 드리고 싶은 것</span>
            <h3 className={s.pointTitle}>{d.point.title}</h3>
            <p className={s.pointBody}>{d.point.body}</p>
          </section>
        )}

        {d.shots.length > 0 && (
          <div className="pf-shots">
            <h3 className="pf-sub" data-reveal="">
              실제 화면
            </h3>
            <ShotDeck shots={d.shots} frame={d.frame} name={knot.id} />
          </div>
        )}

        {parts.length > 0 && (
          <div className="pf-dives">
            <h3 className="pf-sub" data-reveal="">
              더 자세히 읽기
            </h3>
            <ol className={s.dives}>
              {parts.map((p, k) => (
                <li key={p.slug} data-reveal="" style={vars({ '--d': k % 4 })}>
                  <Link href={`/projects/${knot.id}/${p.slug}`} className={s.dive} data-ph="portfolio_dive" data-ph-part={p.slug}>
                    <span className={s.diveNo}>{p.slug}</span>
                    <span>
                      <span className={s.diveTitle}>{p.title}</span>
                      <p className={s.diveTeaser}>{p.teaser}</p>
                    </span>
                    <span className={s.diveGo} aria-hidden="true">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="pf-cta" data-reveal="">
          {d.links.map((l, k) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener" className={clsx('btn', k === 0 && 'btn--solid')} data-ph="portfolio_link">
              <LinkIcon href={l.href} size={17} /> {l.label} ↗
            </a>
          ))}
          <Link href="/projects/knot" className="btn">
            프로젝트 페이지로 보기
          </Link>
        </div>
      </section>

      <section className="wrap pf-more" data-reveal="">
        <p className="muted">그 밖의 작업과 활동은 가볍게 소개만 남겼습니다.</p>
        <div className="pf-more-links">
          <Link href="/projects" className="arrow-link">
            작업 모음 <span className="arrow">→</span>
          </Link>
          <Link href="/activities" className="arrow-link">
            활동 <span className="arrow">→</span>
          </Link>
        </div>
      </section>

      <div className="section">
        <Contact id="contact" />
      </div>
    </div>
  );
}
