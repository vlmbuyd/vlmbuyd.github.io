/**
 * 회사별 페이지 맨 아래의 발표와 공부한 주제.
 * 발표 카드는 우아한테크코스 활동 페이지와 같은 뷰어를 써서, 페이지를 떠나지 않고 슬라이드, 영상, 코드랩을 골라 봅니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from '@/components/Doodle';
import LinkIcon, { type LinkKind } from '@/components/LinkIcon';
import Presentation from '@/components/Presentation';
import { TalkPlayer } from '@/components/TalkFeature';
import ViewTrigger from '@/components/ViewTrigger';
import { readMap } from '@/app/maps/read';
import { getSeries, makePostFinder, type Application } from '@/lib/content';
import { photoSize } from '@/lib/markdown';
import { SHARE_NOTES, SHARE_TALKS, type NoteLink, type ShareNoteId, type ShareTalk } from '@/data/shares';
import { PENCILS, type PencilName } from '@ds/tokens';
import s from './Shares.module.css';

type Chosen = Application['data']['shares'];

/** 고른 발표. PDF 에서도 씁니다. */
export const shareTalks = ({ talks }: Chosen) => talks.map((id) => ({ id, ...(SHARE_TALKS[id] as ShareTalk) }));

/** 같은 페이지의 사례로 가는 길. 사례를 고르지 않은 회사에서는 프로젝트 페이지로 보냅니다. */
export type CaseOf = (ref: string) => { label: string; href: string } | undefined;

/** 고른 주제와 바로 볼 자료. 서재에 없는 이름이나 없는 컨셉맵, 글을 적으면 멈춥니다. */
export function shareNotes({ notes }: Chosen, caseOf: CaseOf) {
  const all = getSeries();
  const find = (l: NoteLink): { label: string; href: string; kind: LinkKind } => {
    if ('map' in l) {
      readMap(l.map);
      return { label: l.label, href: `/maps/${l.map}/`, kind: 'site' };
    }
    if ('post' in l) return { label: relatedPost(l.post), href: l.post, kind: 'post' };
    const here = caseOf(l.case);
    return { label: here ? `사례 ${here.label}` : 'knot 사례', href: here?.href ?? `/projects/${l.case}/`, kind: 'project' };
  };
  return notes.map((id: ShareNoteId) => {
    const series = all.find((x) => x.id === id);
    if (!series) throw new Error(`shares.notes 의 ${id} 는 서재에 없는 노트입니다.`);
    const { name, line, links } = SHARE_NOTES.lines[id];
    return { id, name, line, motif: series.data.motif, tint: PENCILS[series.data.color as PencilName] ?? PENCILS.sage, links: (links as NoteLink[]).map(find), all: `/shelf/${id}/` };
  });
}

const relatedPost = (href: string) => {
  const post = makePostFinder()(href);
  if (!post) throw new Error(`발표나 공부한 주제에 이은 글 ${href} 이(가) 없습니다.`);
  return post.data.title;
};

export default function Shares({ shares, caseOf }: { shares: Chosen; caseOf: CaseOf }) {
  const notes = shareNotes(shares, caseOf);
  return (
    <div className={s.groups}>
      {shares.talks.length > 0 && (
        <section aria-labelledby="share-talks">
          <h2 id="share-talks" className={s.title}>
            발표
          </h2>
          <ul className={s.talks}>
            {shareTalks(shares).map((t) => (
              <li key={t.id} id={`talk-${t.id}`} className={s.talk}>
                {t.deck && (
                  <Presentation deck={t.deck} title={t.title} note={t.body} kind={t.kind} cover={{ ...t.photo, ...photoSize(t.photo.src) }}>
                    {t.lab && <ViewTrigger uid={`share-${t.id}-lab`} title={t.lab.label} label={t.lab.label} view={{ type: 'iframe' }} href={t.lab.href} wide />}
                    {t.note && (
                      <Link href={t.note.href} className={s.post} data-ph="project_read">
                        <LinkIcon kind="post" size={20} />
                        {t.note.label}
                      </Link>
                    )}
                  </Presentation>
                )}
                {t.youtube && (
                  <>
                    <div className={clsx('talk', s.media)}>
                      <TalkPlayer title={t.title} youtube={t.youtube} poster={t.photo.src} />
                    </div>
                    <span className="r-meta">{t.kind}</span>
                    <h3 className="r-title">{t.title}</h3>
                    <p className="r-note">{t.body}</p>
                    {t.post && (
                      <div className="r-actions">
                        <Link href={t.post} className={s.post} data-ph="project_read">
                          <LinkIcon href={t.post} size={20} />
                          <span>
                            {relatedPost(t.post)} <span className="arrow">→</span>
                          </span>
                        </Link>
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {notes.length > 0 && (
        <section aria-labelledby="share-notes">
          <h2 id="share-notes" className={s.title}>
            {SHARE_NOTES.title}
          </h2>
          <p className={s.lead}>{SHARE_NOTES.body}</p>
          <ul className={s.notes}>
            {notes.map((n) => (
              <li key={n.id} className={s.note}>
                <Doodle name={n.motif ?? 'pencil'} tint={n.tint} weight={5} className={s.noteArt} />
                <h3>{n.name}</h3>
                <div>
                  <p>{n.line}</p>
                  <ul className={s.noteLinks}>
                    {n.links.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className={s.post} data-ph="project_read">
                          <LinkIcon kind={l.kind} size={20} />
                          {l.label}
                        </Link>
                      </li>
                    ))}
                    <li>
                      <Link href={n.all} className={clsx(s.post, s.all)} data-ph="project_read">
                        <span className="sr-only">{n.name} </span>노트 전체 보기 <span className="arrow">→</span>
                      </Link>
                    </li>
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
