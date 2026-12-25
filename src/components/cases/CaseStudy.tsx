/**
 * 사례 하나. 핵심 한 줄, 생각의 흐름, 화면, 결과 숫자를 한눈에 보여 주고,
 * 더 알고 싶은 사람은 질문을 눌러 그 자리에서 펼쳐(Viewer 의 시트) 읽거나 긴 글로 넘어갑니다.
 * 내용은 content/projects 의 머리말(parts)과 본문 한 곳에만 있습니다.
 */
import clsx from 'clsx';
import Link from 'next/link';
import LinkIcon from '@/components/LinkIcon';
import { lineBreaks } from '@/components/Lines';
import SketchFrame from '@/components/sketch/SketchFrame';
import { makePostFinder, type PartRead, type ProjectPart } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import CaseFlow from './CaseFlow';
import CaseMedia, { isWide } from './CaseMedia';
import s from './CaseStudy.module.css';

export const caseId = (no: string) => `case-${no}`;

/** 시트를 여는 질문 목록. 스크립트가 없거나 새 탭으로 열면 긴 글의 그 자리로 갑니다. */
async function Questions({ project, part, no, group }: { project: string; part: ProjectPart; no: string; group: string }) {
  if (part.questions.length === 0) return null;
  const href = `/projects/${project}/${part.slug}/`;
  const items = await Promise.all(
    part.questions.map(async (q, k) => ({
      ...q,
      id: `ask-${project}-${part.slug}-${k + 1}`,
      html: (await renderMarkdown(q.body, { breaks: true, headingIds: false })).html,
    })),
  );
  return (
    <div className={s.ask}>
      <h4 className={s.small}>더 알고 싶다면</h4>
      <ul>
        {items.map((q) => (
          <li key={q.id}>
            <a href={`${href}#${q.slug}`} className={s.question} data-view-open={q.id} aria-haspopup="dialog" data-ph="case_question" data-ph-project={project} data-ph-part={part.slug}>
              <span>{q.title}</span>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M10 3.8 L10.2 16.2 M3.8 10.2 L16.2 9.9" />
              </svg>
            </a>
          </li>
        ))}
      </ul>
      {items.map((q) => (
        <div key={q.id} id={q.id} hidden data-sheet="" data-view-group={group} data-nav-section={`${no} ${part.short}`} data-nav-title={q.title}>
          <div className="v-main">
            <p className="v-sheet-title">{q.title}</p>
            <div className="prose" dangerouslySetInnerHTML={{ __html: q.html }} />
          </div>
          <aside className="v-side">
            <span className="v-eyebrow">{part.title}</span>
            <ul className="v-links">
              <li>
                <a className="arrow-link" href={href}>
                  처음부터 읽기 <span className="arrow">→</span>
                </a>
              </li>
            </ul>
          </aside>
        </div>
      ))}
    </div>
  );
}

/** 코드, 글, 발표로 가는 링크. 아이콘과 화살표로 어디로 가는지 먼저 알려 줍니다. notes 를 켜면 무엇이 담겼는지도 적습니다. */
export function Reads({ reads, notes }: { reads: PartRead[]; notes?: boolean }) {
  if (reads.length === 0) return null;
  const postOf = makePostFinder();
  return (
    <ul className={s.reads}>
      {reads.map((r) => {
        const external = /^https?:/.test(r.href);
        const title = (r.type === 'blog' && postOf(r.href)?.data.title) || r.label;
        const inner = (
          <>
            <LinkIcon href={r.href} size={20} />
            <span>
              {title}
              {notes && r.note && <small>{r.note}</small>}
            </span>
            <i aria-hidden="true">{external ? '↗' : '→'}</i>
          </>
        );
        return (
          <li key={r.href}>
            {external ? (
              <a href={r.href} target="_blank" rel="noopener" title={notes ? undefined : r.note} data-ph="project_read">
                {inner}
              </a>
            ) : (
              <Link href={r.href} title={notes ? undefined : r.note} data-ph="project_read">
                {inner}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

type Props = {
  project: string;
  part: ProjectPart;
  /** 이 페이지에서 몇 번째 사례인지. 회사별 페이지에서는 원래 번호와 다를 수 있습니다. */
  no: string;
  /** 회사별 페이지에서 요약 대신 놓는 한 문단 */
  angle?: string;
  angleField?: string;
  /** 시트에서 이전, 다음으로 이어 볼 묶음 이름 */
  group: string;
  /** 편집 모드에서 고칠 수 있는 자리의 앞부분(예: parts.0). 원본이 다른 페이지에서는 비워 둡니다. */
  field?: string;
};

export default function CaseStudy({ project, part, no, angle, angleField, group, field }: Props) {
  const id = caseId(no);
  const wide = part.media && isWide(part.media);
  const media = part.media && <CaseMedia media={part.media} field={field} className={clsx(part.media.compare && s.plain, wide && s.wide)} />;
  return (
    <section id={id} className={s.case} aria-labelledby={`${id}-title`}>
      <header className={s.head}>
        <p className={s.meta}>
          <span className={s.no}>{no}</span>
          <span className={s.kind}>{part.kind}</span>
        </p>
        <h3 id={`${id}-title`} className={s.title} data-page-field={field && `part.${part.n - 1}`}>
          {part.title}
        </h3>
        <p className={s.lead} data-page-field={angle ? angleField : field && `${field}.lead`}>
          {lineBreaks(angle ?? part.teaser)}
        </p>
      </header>
      {wide && media}
      <div className={s.body}>
        <CaseFlow steps={part.flow} field={field} className={s.flow} />
        <div className={s.side}>
          {!wide && media}
          {part.numbers.length > 0 && (
            <dl className={s.numbers}>
              {part.numbers.map((n) => (
                <div key={n.label}>
                  <dt>{n.label}</dt>
                  <dd>{n.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
      <div className={s.more}>
        <SketchFrame seed={`case-${project}-${part.slug}`} radius={18} className={s.frame} />
        <Questions project={project} part={part} no={no} group={group} />
        <div className={s.refs}>
          <h4 className={s.small}>{part.reads.length > 0 ? '글과 기록으로 확인하기' : '자세한 이야기'}</h4>
          <Reads reads={part.reads} />
          <Link href={`/projects/${project}/${part.slug}`} className={clsx('arrow-link', s.full)} data-ph="project_dive" data-ph-project={project} data-ph-part={part.slug}>
            처음부터 끝까지 읽기 <span className="arrow">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export type IndexItem = { no: string; title: string; kind?: string; number?: { value: string; label: string } };

/** 사례를 문제 한 줄과 결과 하나로 줄인 목록. 누르면 그 사례로 내려갑니다. */
export function CaseIndex({ items }: { items: IndexItem[] }) {
  return (
    <ol className={s.index}>
      {items.map((c) => (
        <li key={c.no}>
          <a href={`#${caseId(c.no)}`} data-ph="portfolio_case" data-ph-section={c.no}>
            <span className={s.indexNo}>{c.no}</span>
            <span className={s.indexTitle}>
              <small>{c.kind}</small>
              {c.title}
            </span>
            {c.number && (
              <span className={s.indexNumber}>
                <strong>{c.number.value}</strong>
                <small>{c.number.label}</small>
              </span>
            )}
          </a>
        </li>
      ))}
    </ol>
  );
}
