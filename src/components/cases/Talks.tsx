/**
 * 회의와 코드 리뷰에서 고민하고 결정한 기록. 목록에는 제목만 두어 훑어보게 하고, 누르면 사례의 질문과 같은 시트(Viewer)에서 읽습니다.
 * 프로젝트 페이지와 회사별 지원 페이지가 함께 씁니다. 내용은 content/projects 의 talks 에만 있습니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import LinkIcon from '@/components/LinkIcon';
import SketchFrame from '@/components/sketch/SketchFrame';
import { SITE } from '@/data/site';
import type { ProjectTalk } from '@/lib/content';
import CaseFlow from './CaseFlow';
import TalkPictures from './TalkPictures';
import s from './Talks.module.css';

export const talkId = (id: string) => `talk-${id}`;

export function talkGroups<T extends { kind: string }>(talks: T[]) {
  return [...new Set(talks.map((t) => t.kind))].map((kind) => ({ kind, items: talks.filter((t) => t.kind === kind) }));
}

type Line = ProjectTalk['said'][number];

function Said({ id, lines }: { id: string; lines: Line[] }) {
  return (
    <ol className={s.said}>
      {lines.map((x, k) => {
        const mine = 'quote' in x;
        // 한 댓글에서 이어진 말이면 이름을 되풀이하지 않습니다.
        const again = mine && !x.at && k > 0 && 'quote' in lines[k - 1];
        return (
          <li key={k} className={mine ? s.mine : s.other}>
            {mine && <SketchFrame seed={`${id}-${k}`} kind="vline" className={s.line} />}
            {!again && (
              <p className={s.who}>
                {mine ? SITE.name : `${x.who}의 말 요약`}
                {x.at && <time>{x.at}</time>}
              </p>
            )}
            {mine ? <blockquote>{x.quote}</blockquote> : <p>{x.gist}</p>}
          </li>
        );
      })}
    </ol>
  );
}

/** 대표로 고른 말 하나를 먼저 보여 주고, 앞뒤로 나눈 말은 눌러서 봅니다. */
function Voices({ talk }: { talk: ProjectTalk }) {
  const isMain = (x: Line) => 'quote' in x && x.print;
  const main = talk.said.filter(isMain);
  const others = talk.said.filter((x) => !isMain(x));
  return (
    <div className={s.voices}>
      <h5 className={s.small}>그때 남긴 말</h5>
      <Said id={talk.id} lines={main} />
      {others.length > 0 && (
        <details className={s.more}>
          <summary>앞뒤로 나눈 말 더 보기</summary>
          <Said id={`${talk.id}-more`} lines={others} />
          <p className={s.note}>따옴표 안의 말은 회의 전사본, 코드 리뷰, 블로그 글에 남은 제 말입니다. 줄인 곳은 …로, 잘못 받아 적힌 말과 팀원 이름은 [ ]로 표시했습니다.</p>
        </details>
      )}
      <p className={s.source}>
        {talk.source.href ? (
          <a href={talk.source.href} target="_blank" rel="noopener" data-ph="project_read">
            <LinkIcon href={talk.source.href} size={18} />
            {talk.source.label} {talk.source.href.startsWith('/') ? '→' : '↗'}
          </a>
        ) : (
          <span>{talk.source.label}에서 옮겼습니다.</span>
        )}
      </p>
    </div>
  );
}

type Props = {
  talks: ProjectTalk[];
  project: string;
  /** 편집 모드에서 고칠 수 있는 자리의 앞부분(talks). 원본이 다른 페이지에서는 비워 둡니다. */
  field?: string;
  /** 나눈 말까지 보여 줄지. 회사별 페이지는 비교한 방법과 결정만 보여 줍니다. */
  voices?: boolean;
  /** 이어지는 사례의 이름과 긴 글 주소 */
  caseOf: (see: string) => { label: string; href: string } | undefined;
};

export default function Talks({ talks, project, field, voices = true, caseOf }: Props) {
  const groups = talkGroups(talks);
  return (
    <>
      <div className={clsx(s.groups, groups.length > 1 && s.two)}>
        {groups.map((g) => (
          <section key={g.kind} className={s.group} aria-label={g.kind}>
            <SketchFrame seed={`talks-${project}-${g.kind}`} radius={18} className={s.frame} />
            {groups.length > 1 && <h3 className={s.kind}>{g.kind}</h3>}
            <ul>
              {g.items.map((t) => (
                <li key={t.id}>
                  <a id={talkId(t.id)} href={`#${talkId(t.id)}`} className={s.row} data-view-open={`${talkId(t.id)}-sheet`} data-view-hash="" aria-haspopup="dialog" data-ph="project_talk" data-ph-talk={`${project}/${t.id}`}>
                    <span data-page-field={field && `${field}.${talks.indexOf(t)}.title`}>{t.title}</span>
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
      {groups.flatMap((g) =>
        g.items.map((t) => {
          const see = t.see ? caseOf(t.see) : undefined;
          return (
            <div key={t.id} id={`${talkId(t.id)}-sheet`} hidden data-sheet="" data-view-group={`talks-${project}`} data-nav-noun="결정" data-nav-section={g.kind} data-nav-title={t.title}>
              <div className="v-main">
                <p className="v-sheet-title">{t.title}</p>
                <p className={s.lead}>{t.lead}</p>
                <TalkPictures pictures={t.pictures} />
                <CaseFlow steps={t.flow} field={field && `${field}.${talks.indexOf(t)}`} />
                {voices && <Voices talk={t} />}
              </div>
              <aside className="v-side">
                <span className="v-eyebrow">{g.kind}</span>
                {see && (
                  <ul className="v-links">
                    <li>
                      <Link className="arrow-link" href={see.href}>
                        이어지는 사례, {see.label} <span className="arrow">→</span>
                      </Link>
                    </li>
                  </ul>
                )}
              </aside>
            </div>
          );
        }),
      )}
    </>
  );
}
