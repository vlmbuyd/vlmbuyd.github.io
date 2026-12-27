/** 회사별 페이지에서 사례 묶음 앞에 두는 짧은 프로젝트 소개. 처음 보는 사람이 무슨 서비스인지 먼저 알게 합니다. */
import { isLogo } from '@/components/ProjectLogo';
import Thumbnail from '@/components/Thumbnail';
import { artFor, type Project } from '@/lib/content';
import FeatureScreens from './FeatureScreens';
import ProjectLinks from './ProjectLinks';
import s from './ProjectIntro.module.css';

/** 좁은 자리에 맞춰 나눈 줄을 풀고 문장마다 한 문단으로 둡니다. */
const sentences = (text: string) =>
  text
    .replace(/\s*\n\s*/g, ' ')
    .split(/(?<=[.?!])\s+/)
    .filter(Boolean);

export default function ProjectIntro({ project }: { project: Project }) {
  const { data: d, id } = project;
  return (
    <section className={s.intro} aria-labelledby={`about-${id}`}>
      <div className={s.head}>
        <h2 id={`about-${id}`} className={s.name}>
          {d.title}
        </h2>
        <p className={s.tagline}>{d.tagline}</p>
        <div className={s.links}>
          <ProjectLinks project={project} last={{ kind: 'page' }} />
        </div>
        {isLogo(d.logo) && (
          <div className={s.mark} aria-hidden="true">
            <Thumbnail art={artFor({ seed: id, kind: 'project', motif: d.motif, color: d.color })} logo={d.logo} bare shape="square" boil="none" />
          </div>
        )}
      </div>
      <div className={s.about}>
        <div className={s.summary}>
          {sentences(d.summary).map((x) => (
            <p key={x}>{x}</p>
          ))}
        </div>
        <dl className={s.facts}>
          {d.period && (
            <div>
              <dt>기간</dt>
              <dd>{d.period}</dd>
            </div>
          )}
          {d.team && (
            <div>
              <dt>팀 구성</dt>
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
      </div>
      <FeatureScreens features={d.features} />
    </section>
  );
}
