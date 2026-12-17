/**
 * 화면 아카이브의 한 칸. 실제 화면과 한 줄 설명만 담아 가볍게 훑어보도록 합니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import Screen from './Screen';
import Thumbnail from './Thumbnail';
import { artFor, type Project } from '@/lib/content';
import { vars } from '@/lib/css';
import '@/styles/tile.css';

export default function ArchiveTile({ project, index = 0 }: { project: Project; index?: number }) {
  const d = project.data;
  const href = d.caseStudy ? `/projects/${project.id}` : (d.archiveHref ?? d.links[0]?.href ?? '/projects');
  const external = /^https?:/.test(href);
  const action = d.caseStudy ? '사례 읽기' : external ? (href.includes('github.com') ? 'GitHub' : '사이트') : '글 읽기';
  const art = artFor({ seed: project.id, kind: 'project', motif: d.motif, color: d.color });
  const body = (
    <>
      <div className={clsx('stage', `stage--${d.frame}`)}>
        {d.cover ? (
          <Screen src={d.cover} alt={`${d.title} 화면`} frame={d.frame} play="hover" />
        ) : (
          <div className="doodle">
            <Thumbnail art={art} shape="card" boil="none" />
          </div>
        )}
      </div>
      <div className="meta">
        <span className="year mono">{d.period.slice(0, 4)}</span>
        <span className="kind">{d.type === 'team' ? '팀' : '개인'}</span>
      </div>
      <h3 className="name">{d.title}</h3>
      <p className="line">{d.point?.title ?? d.tagline}</p>
      <div className="foot">
        <ul className="stack">
          {d.stack.slice(0, 2).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <span className="go">
          {action} <span className="arrow">{external ? '↗' : '→'}</span>
        </span>
      </div>
    </>
  );
  const common = { className: 'tile', 'data-reveal': '', style: vars({ '--d': index % 3 }), 'data-ph': 'archive_open', 'data-ph-project': project.id } as const;
  return external ? (
    <a href={href} target="_blank" rel="noopener" {...common}>
      {body}
    </a>
  ) : (
    <Link href={href} {...common}>
      {body}
    </Link>
  );
}
