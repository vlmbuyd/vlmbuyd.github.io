import { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import PluckLine from '@/components/PluckLine';
import CaseFlow from '@/components/cases/CaseFlow';
import ReadCards, { readCards } from '@/components/cases/ReadCards';
import { getProjects, projectParts } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import s from '../../project.module.css';

type Params = { params: Promise<{ slug: string; part: string }> };

export function generateStaticParams() {
  return getProjects().flatMap((p) => projectParts(p).parts.map((x) => ({ slug: p.id, part: x.slug })));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, part } = await params;
  const project = getProjects().find((p) => p.id === slug);
  const found = project && projectParts(project).parts.find((x) => x.slug === part);
  return found ? { title: `${found.title} | ${project.data.title}`, description: found.teaser } : {};
}

export default async function ProjectPartPage({ params }: Params) {
  const { slug, part } = await params;
  const project = getProjects().find((p) => p.id === slug);
  if (!project) notFound();
  const { parts } = projectParts(project);
  const i = parts.findIndex((x) => x.slug === part);
  if (i < 0) notFound();
  const cur = parts[i];
  const prev = parts[i - 1];
  const next = parts[i + 1];
  const { html } = await renderMarkdown(cur.body, { breaks: true, asks: true });

  return (
    <article>
      <header className={clsx('wrap', s.partHead)}>
        <Link href={`/projects/${project.id}`} className="eyebrow" data-reveal="">
          ← {project.data.title} 사례 모두 보기
        </Link>
        <span className={s.partNo} data-reveal="">
          {cur.kind ?? '이야기'}
          <small>
            {cur.slug} / {String(parts.length).padStart(2, '0')}
          </small>
        </span>
        <h1 className={s.partTitle} data-page-field={`part.${i}`} data-reveal="">
          {cur.title}
        </h1>
        {cur.kind && (
          <p className={s.partLead} data-page-field={project.data.parts[i]?.lead != null ? `parts.${i}.lead` : undefined} data-reveal="">
            {lineBreaks(cur.teaser)}
          </p>
        )}
      </header>
      <div className="wrap">
        <div className={s.partBody}>
          {cur.flow.length > 0 && (
            <section className={s.partFlow} aria-label="한눈에 보기">
              <CaseFlow steps={cur.flow} field={`parts.${i}`} />
            </section>
          )}
          <PluckLine tone="quiet" />
          <div className="prose" data-page-body="" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
        {cur.reads.length > 0 && (
          <section id="more" className={s.partMore} aria-labelledby="more-title">
            <h2 id="more-title">관련 자료</h2>
            <ReadCards cards={readCards(cur.reads)} columns={2} />
          </section>
        )}
        <nav className={s.partNav} aria-label="다른 사례">
          {prev ? (
            <Link href={`/projects/${project.id}/${prev.slug}`}>
              <small>이전 {prev.slug}</small>
              <span>{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/projects/${project.id}/${next.slug}`} className={s.partNavNext}>
              <small>다음 {next.slug}</small>
              <span>{next.title}</span>
            </Link>
          ) : (
            <Link href={`/projects/${project.id}`} className={s.partNavNext}>
              <small>마지막 사례입니다</small>
              <span>{project.data.title} 사례 모두 보기</span>
            </Link>
          )}
        </nav>
      </div>
    </article>
  );
}
