/** 회사별 페이지에서 사례 묶음 앞에 두는 짧은 프로젝트 소개. 처음 보는 사람이 무슨 서비스인지 먼저 알게 합니다. */
import Link from 'next/link';
import { lineBreaks } from '@/components/Lines';
import Screen from '@/components/Screen';
import type { Project } from '@/lib/content';
import s from './ProjectIntro.module.css';

export default function ProjectIntro({ project }: { project: Project }) {
  const { data: d, id } = project;
  const demos = d.features.filter((f) => f.src);
  return (
    <section className={s.intro} aria-labelledby={`about-${id}`}>
      <div className={s.head}>
        <div>
          <h2 id={`about-${id}`} className={s.name}>
            {d.title}
          </h2>
          <p className={s.tagline}>{d.tagline}</p>
        </div>
        <div>
          <p className={s.summary}>{lineBreaks(d.summary)}</p>
          <dl className={s.facts}>
            {d.period && (
              <div>
                <dt>기간</dt>
                <dd>{d.period}</dd>
              </div>
            )}
            {d.team && (
              <div>
                <dt>함께한 사람</dt>
                <dd>{d.team}</dd>
              </div>
            )}
            {d.stack.length > 0 && (
              <div>
                <dt>기술</dt>
                <dd>{d.stack.join(', ')}</dd>
              </div>
            )}
          </dl>
          <p className={s.links}>
            {d.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noopener">
                {l.label} ↗
              </a>
            ))}
            <Link href={`/projects/${id}`}>프로젝트 전체 보기 →</Link>
          </p>
        </div>
      </div>
      {demos.length > 0 && (
        <ul className={s.demos}>
          {demos.map((f) => (
            <li key={f.title}>
              <Screen src={f.src!} alt={f.alt ?? f.title} className={s.screen} />
              <h3>{f.title}</h3>
              <p>{lineBreaks(f.body)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
