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

/** 접었을 때는 글쓴이의 말 하나만, 펼치면 그 말이 제자리에 있는 채로 앞뒤 대화가 이어집니다. 시트는 복제한 화면이라 여닫기는 <details> 와 CSS 로만 합니다. */
function Voices({ talk: { said, source } }: { talk: ProjectTalk }) {
  const more = said.length > 1;
  const post = source.href?.startsWith('/');
  return (
    <div className={s.voices}>
      <h5 className={s.small}>{more ? '논의하며 나눈 대화' : '제가 글에 남긴 생각'}</h5>
      <ol className={s.said}>
        {said.map((x, k) => (
          <li key={k} className={clsx(x.who === '나' && s.mine, x.main ? s.main : s.around)}>
            <div>
              {x.when && <p className={s.when}>{x.when}</p>}
              {/* 같은 사람이 이어서 한 말이면 펼쳤을 때 이름을 되풀이하지 않습니다. */}
              <p className={clsx(s.who, k > 0 && said[k - 1].who === x.who && !x.when && s.again)}>{x.who === '나' ? SITE.name : x.who}</p>
              <p className={s.text}>{x.text}</p>
            </div>
          </li>
        ))}
      </ol>
      {more && (
        <details className={s.more}>
          <summary>
            <span className={s.show}>앞뒤 대화 함께 보기</span>
            <span className={s.hide}>제 말만 보기</span>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 3.8 L10.2 16.2 M3.8 10.2 L16.2 9.9" />
            </svg>
          </summary>
        </details>
      )}
      <p className={s.source}>
        {!post && <span>{source.href ? '코드 리뷰' : source.label}에서 군말을 빼고 핵심만 다듬어 옮겼습니다.</span>}
        {source.href && (
          <a href={source.href} target="_blank" rel="noopener" data-ph="project_read">
            <LinkIcon href={source.href} size={18} />
            {source.label} {post ? '→' : '↗'}
          </a>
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
  /** 이어지는 사례를 제목 옆에도 적을지. 사례와 나란히 읽는 회사별 페이지에서 켭니다. */
  linked?: boolean;
  /** 이어지는 사례의 이름과 긴 글 주소 */
  caseOf: (see: string) => { label: string; href: string } | undefined;
};

export default function Talks({ talks, project, field, voices = true, linked, caseOf }: Props) {
  const groups = talkGroups(talks);
  const Kind = linked ? 'h4' : 'h3';
  return (
    <>
      <div className={clsx(s.groups, groups.length > 1 && s.two)}>
        {groups.map((g) => (
          <section key={g.kind} className={s.group} aria-label={g.kind}>
            <SketchFrame seed={`talks-${project}-${g.kind}`} radius={18} className={s.frame} />
            {groups.length > 1 && <Kind className={s.kind}>{g.kind}</Kind>}
            <ul>
              {g.items.map((t) => {
                const see = linked && t.see ? caseOf(t.see) : undefined;
                return (
                  <li key={t.id}>
                    <a
                      id={talkId(t.id)}
                      href={`#${talkId(t.id)}`}
                      className={s.row}
                      data-view-open={`${talkId(t.id)}-sheet`}
                      data-view-hash=""
                      aria-haspopup="dialog"
                      data-ph="project_talk"
                      data-ph-talk={`${project}/${t.id}`}
                    >
                      <span data-page-field={field && `${field}.${talks.indexOf(t)}.title`}>{t.title}</span>
                      {see && <small className={s.see}>{see.label}에서 이어집니다</small>}
                      <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M10 3.8 L10.2 16.2 M3.8 10.2 L16.2 9.9" />
                      </svg>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {groups.flatMap((g) =>
        g.items.map((t) => {
          const see = t.see ? caseOf(t.see) : undefined;
          return (
            <div
              key={t.id}
              id={`${talkId(t.id)}-sheet`}
              hidden
              data-sheet=""
              data-view-group={`talks-${project}`}
              data-nav-noun="결정"
              data-nav-section={g.kind}
              data-nav-title={t.title}
            >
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
