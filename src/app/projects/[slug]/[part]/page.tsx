import { lineBreaks } from '@/components/Lines';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import PluckLine from '@/components/PluckLine';
import { getProjects, makePostFinder, projectParts } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import s from '../../project.module.css';

type Params = { params: Promise<{ slug: string; part: string }> };

const READ_KIND = { blog: '블로그 글', talk: '발표 영상', code: '코드' } as const;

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
  const postOf = makePostFinder();
  const prev = parts[i - 1];
  const next = parts[i + 1];
  const { html } = await renderMarkdown(cur.body, { breaks: true });

  return (
    <article>
      <header className={clsx('wrap', s.partHead)}>
        <Link href={`/projects/${project.id}`} className="eyebrow" data-reveal="">
          ← {project.data.title} 한눈에 보기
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
        {cur.reads.length > 0 && (
          <a href="#more" className={s.partJump} data-reveal="">
            {cur.reads.some((r) => r.type === 'talk') ? '블로그 글과 발표로 더 길게 이야기했습니다' : '블로그 글로 더 길게 썼습니다'} ↓
          </a>
        )}
      </header>
      <div className="wrap">
        <div className={s.partBody}>
          <PluckLine tone="quiet" />
          <div className="prose" data-page-body="" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
        {cur.reads.length > 0 && (
          <section id="more" className={s.partMore} aria-labelledby="more-title">
            <h2 id="more-title">더 길게 읽고 보기</h2>
            <ul>
              {cur.reads.map((r) => {
                const external = /^https?:/.test(r.href);
                // 블로그 글이면 적어 둔 이름 대신 글의 지금 제목을 보여 줍니다.
                const post = r.type === 'blog' ? postOf(r.href) : undefined;
                const inner = (
                  <>
                    <small>{READ_KIND[r.type]}</small>
                    <strong>{post?.data.title ?? r.label}</strong>
                    {r.note && <span>{r.note}</span>}
                  </>
                );
                return (
                  <li key={r.href}>
                    {external ? (
                      <a href={r.href} target="_blank" rel="noopener" data-ph="project_read" data-ph-part={cur.slug}>
                        {inner}
                        <i aria-hidden="true">↗</i>
                      </a>
                    ) : (
                      <Link href={r.href} data-ph="project_read" data-ph-part={cur.slug}>
                        {inner}
                        <i aria-hidden="true">→</i>
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <nav className={s.partNav} aria-label="다른 이야기">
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
              <small>처음으로</small>
              <span>{project.data.title} 한눈에 보기</span>
            </Link>
          )}
        </nav>
      </div>
    </article>
  );
}
