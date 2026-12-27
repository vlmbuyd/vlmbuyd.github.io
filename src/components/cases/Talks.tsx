/**
 * 회의와 코드 리뷰에서 고민하고 결정한 기록. 접힌 줄에서는 결론과 숫자를 읽고, 펼치면 그림과 비교한 방법, 실제로 한 말이 보입니다.
 * 프로젝트 페이지와 회사별 지원 페이지가 함께 씁니다. 내용은 content/projects 의 talks 에만 있습니다.
 */
import Link from 'next/link';
import LinkIcon from '@/components/LinkIcon';
import SketchFrame from '@/components/sketch/SketchFrame';
import { SITE } from '@/data/site';
import type { ProjectTalk } from '@/lib/content';
import { vars } from '@/lib/css';
import CaseFlow from './CaseFlow';
import TalkPictures from './TalkPictures';
import Unfold from './Unfold';
import s from './Talks.module.css';

export const talkId = (id: string) => `talk-${id}`;

export function talkGroups<T extends { kind: string }>(talks: T[]) {
  return [...new Set(talks.map((t) => t.kind))].map((kind) => ({ kind, items: talks.filter((t) => t.kind === kind) }));
}

function Said({ talk }: { talk: ProjectTalk }) {
  return (
    <ol className={s.said}>
      {talk.said.map((x, k) => {
        const mine = 'quote' in x;
        // 한 댓글에서 이어진 말이면 이름을 되풀이하지 않습니다.
        const again = mine && !x.at && k > 0 && 'quote' in talk.said[k - 1];
        return (
          <li key={k} className={mine ? s.mine : s.other} style={vars({ '--k': k })}>
            {mine && <SketchFrame seed={`${talk.id}-${k}`} kind="vline" className={s.line} />}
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

type Props = {
  talks: ProjectTalk[];
  project: string;
  /** 편집 모드에서 고칠 수 있는 자리의 앞부분(talks). 원본이 다른 페이지에서는 비워 둡니다. */
  field?: string;
  /** 이어지는 사례의 이름과 자리. 이 페이지에 없는 사례면 undefined 를 돌려줍니다. */
  /** 나눈 말까지 보여 줄지. 회사별 페이지는 비교한 방법과 결정만 보여 줍니다. */
  voices?: boolean;
  caseOf: (see: string) => { label: string; href: string } | undefined;
};

export default function Talks({ talks, project, field, voices = true, caseOf }: Props) {
  return (
    <div className={s.groups}>
      {talkGroups(talks).map((g) => (
        <section key={g.kind} aria-label={g.kind}>
          <h3 className={s.kind}>{g.kind}</h3>
          {g.items.map((t) => {
            const see = t.see ? caseOf(t.see) : undefined;
            const [first] = t.numbers;
            return (
              <Unfold
                key={t.id}
                id={talkId(t.id)}
                name={`${project}/${t.id}`}
                className={s.talk}
                summaryClassName={s.row}
                summary={
                  <>
                    <span className={s.proves}>{t.proves}</span>
                    <h4 className={s.title}>{t.title}</h4>
                    <span className={s.lead}>{t.lead}</span>
                    <span className={s.number}>
                      <strong>{first.value}</strong>
                      <small>{first.label}</small>
                    </span>
                  </>
                }
              >
                <TalkPictures pictures={t.pictures} />
                <div className={voices ? s.body : s.alone}>
                  <div className={s.think}>
                    <CaseFlow steps={t.flow} field={field && `${field}.${talks.indexOf(t)}`} />
                    {t.numbers.length > 1 && (
                      <dl className={s.numbers}>
                        {t.numbers.slice(1).map((n) => (
                          <div key={n.label}>
                            <dt>{n.label}</dt>
                            <dd>{n.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                  {voices && <div className={s.voices}>
                    <h5 className={s.small}>실제로 나눈 말</h5>
                    <Said talk={t} />
                    <p className={s.source}>
                      {t.source.href ? (
                        <a href={t.source.href} target="_blank" rel="noopener" data-ph="project_read">
                          <LinkIcon href={t.source.href} size={18} />
                          {t.source.label} ↗
                        </a>
                      ) : (
                        <span>{t.source.label}에서 옮겼습니다.</span>
                      )}
                      {see && (
                        <Link href={see.href} className="arrow-link">
                          이어지는 사례, {see.label} <span className="arrow">→</span>
                        </Link>
                      )}
                    </p>
                  </div>}
                </div>
              </Unfold>
            );
          })}
        </section>
      ))}
      {voices && <p className={s.note}>따옴표 안의 말은 회의 전사본과 코드 리뷰에 남은 제 말입니다. 줄인 곳은 …로, 잘못 받아 적힌 말과 팀원 이름은 [ ]로 표시했습니다.</p>}
    </div>
  );
}
