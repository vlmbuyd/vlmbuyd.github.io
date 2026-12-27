/**
 * 사례 하나. 핵심 한 줄, 생각의 흐름, 화면, 결과 숫자를 한눈에 보여 주고,
 * 더 궁금한 사람은 질문을 눌러 그 자리에서 펼쳐(Viewer 의 시트) 읽거나 긴 글로 넘어갑니다.
 * 내용은 content/projects 의 머리말(parts)과 본문 한 곳에만 있습니다.
 */
import clsx from 'clsx';
import Link from 'next/link';
import { lineBreaks } from '@/components/Lines';
import SketchFrame from '@/components/sketch/SketchFrame';
import type { PartQuestion, ProjectPart } from '@/lib/content';
import { vars } from '@/lib/css';
import { renderMarkdown } from '@/lib/markdown';
import CaseFlow from './CaseFlow';
import CaseMedia, { isWide } from './CaseMedia';
import ReadCards, { readCards } from './ReadCards';
import Unfold from './Unfold';
import s from './CaseStudy.module.css';

export const caseId = (no: string) => `case-${no}`;
/** knot/01 을 knot-01 로. 순서가 바뀌어도 이력서에서 건 링크가 같은 사례로 갑니다. */
export const refId = (ref: string) => ref.replace('/', '-');

/** 첫 화면에는 문제, 해결, 결과 세 줄(배운 점을 적은 사례는 레슨런까지)만 두고, 원인과 비교한 방법처럼 설명이 필요한 과정은 펼쳐서 보게 나눕니다. */
function glance({ flow, solved }: ProjectPart) {
  const steps = flow.map((f, k) => ({ ...f, at: `flow.${k}` }));
  if (!solved) return { core: steps, rest: [] };
  const isCore = (step: string) => ['문제', '결과', '레슨런'].includes(step);
  const [problem, result] = ['문제', '결과'].map((x) => steps.find((f) => f.step === x)!);
  return { core: [problem, { step: '해결', text: solved, options: [], at: 'solved' }, result, ...steps.filter((f) => f.step === '레슨런')], rest: steps.filter((f) => !isCore(f.step)) };
}

const firstSentence = (text: string) => text.split(/(?<=[.?!])\s+/)[0];

/** 이어진 질문들을 묶음 이름으로 나눕니다. 묶음을 적지 않은 사례는 이름 없는 한 묶음이 됩니다. */
function byGroup<T extends PartQuestion>(items: T[]) {
  const groups: { name?: string; items: T[] }[] = [];
  for (const q of items) {
    const last = groups.at(-1);
    if (last && last.name === q.group) last.items.push(q);
    else groups.push({ name: q.group, items: [q] });
  }
  return groups;
}

/** 시트를 여는 질문 목록. 묶음 이름은 긴 글의 상자 이름표와 같은 말입니다. 스크립트가 없거나 새 탭으로 열면 긴 글의 그 자리로 갑니다. */
async function Questions({ project, part, picked, no, group }: { project: string; part: ProjectPart; picked: PartQuestion[]; no: string; group: string }) {
  if (picked.length === 0) return null;
  const href = `/projects/${project}/${part.slug}/`;
  const items = await Promise.all(
    picked.map(async (q, k) => ({
      ...q,
      id: `ask-${project}-${part.slug}-${k + 1}`,
      html: (await renderMarkdown(q.body, { breaks: true, headingIds: false })).html,
    })),
  );
  return (
    <div className={s.ask}>
      <h4 className={s.small}>질문과 답</h4>
      <div className={s.groups}>
        {byGroup(items).map((g) => (
          <section key={g.items[0].id} aria-label={g.name}>
            {g.name && <h5 className={clsx('hand', s.groupName)}>{g.name}</h5>}
            <ul>
              {g.items.map((q) => (
                <li key={q.id}>
                  <a
                    href={`${href}#${q.slug}`}
                    className={s.question}
                    data-view-open={q.id}
                    aria-haspopup="dialog"
                    data-ph="case_question"
                    data-ph-project={project}
                    data-ph-part={part.slug}
                  >
                    <span>{q.title}</span>
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path d="M10 3.8 L10.2 16.2 M3.8 10.2 L16.2 9.9" />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {items.map((q) => (
        <div key={q.id} id={q.id} hidden data-sheet="" data-view-group={group} data-nav-section={`${no} ${part.short}`} data-nav-title={q.title}>
          <div className="v-main">
            {q.group && <p className="v-sheet-group hand">{q.group}</p>}
            <p className="v-sheet-title">{q.title}</p>
            <div className="prose" dangerouslySetInnerHTML={{ __html: q.html }} />
          </div>
          <aside className="v-side">
            <span className="v-eyebrow">{part.title}</span>
            <ul className="v-links">
              <li>
                <a className="arrow-link" href={href}>
                  이 사례 자세히 보기 <span className="arrow">→</span>
                </a>
              </li>
            </ul>
          </aside>
        </div>
      ))}
    </div>
  );
}

type Props = {
  project: string;
  part: ProjectPart;
  /** 이 페이지에서 몇 번째 사례인지. 회사별 페이지에서는 원래 번호와 다를 수 있습니다. */
  no: string;
  /** 주소(#)로 쓸 이름. 회사별 페이지는 순서가 바뀌어도 그대로인 이름(refId)을 줍니다. 비우면 번호를 씁니다. */
  id?: string;
  /** 회사별 페이지에서 요약 대신 놓는 한 문단 */
  angle?: string;
  angleField?: string;
  /** 회사별 페이지에서 고른 질문. 비우면 본문의 질문을 모두 보여 줍니다. */
  questions?: PartQuestion[];
  /** 시트에서 이전, 다음으로 이어 볼 묶음 이름 */
  group: string;
  /** 앞에 다른 프로젝트가 끼어들었을 때, 어느 프로젝트의 사례인지 이름표 옆에 다시 적는 이름 */
  from?: string;
  /** 편집 모드에서 고칠 수 있는 자리의 앞부분(예: parts.0). 원본이 다른 페이지에서는 비워 둡니다. */
  field?: string;
};

export default function CaseStudy({ project, part, no, from, id = caseId(no), angle, angleField, questions, group, field }: Props) {
  const [first] = part.media;
  const wide = first && isWide(first);
  const { core, rest } = glance(part);
  const media = part.media.map((m, k) => (
    <CaseMedia
      key={m.caption}
      media={m}
      field={field && `${field}.${k ? `pictures.${k - 1}` : 'media'}`}
      className={clsx((m.compare || m.spec) && s.plain, wide && !k && s.wide)}
    />
  ));
  // 옆에 둘 그림이 없으면 빈 칸을 남기지 않고 글이 전체 폭을 씁니다.
  const beside = rest.length === 0 ? media.slice(wide ? 1 : 0) : wide ? [] : media.slice(0, 1);
  const aside = beside.length > 0 && beside;
  return (
    <section id={id} className={s.case} aria-labelledby={`${id}-title`}>
      <header className={s.head}>
        <p className={s.meta}>
          <span className={s.no}>{no}</span>
          <span className={s.kind}>{part.short}</span>
          {from && <span className={s.from}>{from}</span>}
        </p>
        <h3 id={`${id}-title`} className={s.title} data-page-field={field && `part.${part.n - 1}`}>
          {part.title}
        </h3>
        {/* 바로 아래에 문제와 해결, 결과가 이어지므로 요약은 첫 문장만 둡니다. 전체 요약은 긴 글에 나오고 거기서 고칩니다. */}
        <p className={s.lead} data-page-field={angle ? angleField : undefined}>
          {lineBreaks(angle ?? firstSentence(part.teaser))}
        </p>
      </header>
      {wide && media[0]}
      <div className={clsx(s.body, !aside && s.whole)}>
        <CaseFlow steps={core} field={field} row={!aside && rest.length > 0} className={s.flow} />
        <div className={s.side}>
          {aside}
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
      <div className={clsx(s.more, part.reads.length > 1 && s.stacked)}>
        <SketchFrame seed={`case-${project}-${part.slug}`} radius={18} className={s.frame} />
        {rest.length > 0 && (
          <Unfold
            id={`${id}-why`}
            name={`${project}/${part.slug}-why`}
            className={s.why}
            summaryClassName={s.whyRow}
            summary={<h4>{rest[0].step === '원인' ? '원인과 선택한 이유' : '선택한 이유와 단점'}</h4>}
          >
            <div className={clsx(s.whyBody, media.length > 1 && s.whyPair)}>
              <CaseFlow steps={rest} field={field} spread={media.length < 2} />
              {media.length > 1 && <div className={s.whyMedia}>{media.slice(1)}</div>}
            </div>
          </Unfold>
        )}
        <Questions project={project} part={part} picked={questions ?? part.questions} no={no} group={group} />
        <div className={s.refs}>
          {part.reads.length > 0 && <h4 className={s.small}>관련 자료</h4>}
          <ReadCards cards={readCards(part.reads)} columns={part.reads.length > 1 ? 2 : 1} />
          <Link href={`/projects/${project}/${part.slug}`} className={clsx('arrow-link', s.full)} data-ph="project_dive" data-ph-project={project} data-ph-part={part.slug}>
            이 사례 자세히 보기 <span className="arrow">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export type IndexItem = { no: string; title: string };

/** 사례를 제목만으로 훑어보는 목록. 누르면 그 사례로 내려갑니다. 넓은 화면에서는 두 줄로 나눠 짧게 보입니다. */
export function CaseIndex({ items }: { items: IndexItem[] }) {
  return (
    <ol className={s.index} style={vars({ '--rows': Math.ceil(items.length / 2) })}>
      {items.map((c) => (
        <li key={c.no}>
          <a href={`#${caseId(c.no)}`} data-ph="portfolio_case" data-ph-section={c.no}>
            <span className={s.indexNo}>{c.no}</span>
            <span className={s.indexTitle}>{c.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}
