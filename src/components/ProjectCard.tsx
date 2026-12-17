/**
 * 프로젝트 카드. 실제 화면 위에 연필로 다시 그린 로고를 스티커처럼 붙였습니다.
 * 마우스를 올리면 화면 영상이 재생되고 로고가 들썩입니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import type { Project } from '@/lib/content';
import { vars } from '@/lib/css';
import Screen from './Screen';
import TeamManagerArt from './TeamManagerArt';
import ProjectLogo, { isLogo } from './ProjectLogo';
import Doodle from './Doodle';
import s from './ProjectCard.module.css';

export default function ProjectCard({ project, index = 0, size = 'normal' }: { project: Project; index?: number; size?: 'large' | 'normal' }) {
  const { title, tagline, summary, period, type, stack, highlights, point, cover, frame, logo, motif, status } = project.data;
  return (
    <Link
      href={`/projects/${project.id}`}
      className={clsx(s.project, size === 'large' && s.large, 'dance-on-hover')}
      data-ph="project_open"
      data-ph-project={project.id}
      data-reveal=""
      style={vars({ '--d': index % 3 })}
    >
      <div className={clsx(s.visual, frame === 'phone' && s.isPhone)}>
        {project.id === 'teammanager' ? (
          <TeamManagerArt shape="card" />
        ) : (
          <>
            <div className={s.stage}>
              {cover ? <Screen src={cover} alt={`${title} 화면`} frame={frame === 'phone' ? 'phone' : frame === 'app' ? 'app' : frame === 'bare' ? 'bare' : 'browser'} play="hover" className={s.screen} /> : <div className={s.blank} />}
            </div>
            <span className={s.sticker} aria-hidden="true">
              {isLogo(logo) ? <ProjectLogo id={logo} className="dancer" /> : <Doodle name={motif ?? 'pencil'} className="dancer" weight={4.4} />}
            </span>
          </>
        )}
      </div>
      <div className={s.info}>
        <div className={s.top}>
          <span>{type === 'team' ? '팀 프로젝트' : '개인 프로젝트'}</span>
          <span className="mono">{period}</span>
        </div>
        <h3 className={s.name}>
          {title}
          {status && <span className={clsx(s.badge, 'hand')}>{status}</span>}
        </h3>
        <p className={s.tagline}>{tagline}</p>
        {size === 'large' && <p className={s.summary}>{summary}</p>}
        {point ? (
          <p className={s.point}>
            <span className={clsx(s.pointLabel, 'hand')}>주요 경험</span>
            {point.title}
          </p>
        ) : (
          highlights.length > 0 && (
            <ul className={s.highlights}>
              {highlights.slice(0, 2).map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          )
        )}
        <ul className={s.stack}>
          {stack.slice(0, size === 'large' ? 4 : 3).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </Link>
  );
}
