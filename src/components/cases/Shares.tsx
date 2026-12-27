/**
 * 회사별 페이지 맨 아래의 발표와 공부한 주제.
 * 발표 카드는 우아한테크코스 활동 페이지와 같은 뷰어를 써서, 페이지를 떠나지 않고 슬라이드, 영상, 코드랩을 골라 봅니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import Doodle from '@/components/Doodle';
import LinkIcon from '@/components/LinkIcon';
import Presentation from '@/components/Presentation';
import { TalkPlayer } from '@/components/TalkFeature';
import ViewTrigger from '@/components/ViewTrigger';
import { mapList } from '@/app/maps/read';
import { getSeries, makePostFinder, type Application } from '@/lib/content';
import { photoSize } from '@/lib/markdown';
import { SECTIONS, SHARE_MAP, SHARE_NOTES, SHARE_TALKS, type ShareNoteId, type ShareTalk } from '@/data/shares';
import { PENCILS, type PencilName } from '@ds/tokens';
import s from './Shares.module.css';

type Chosen = Application['data']['shares'];

/** 고른 발표. PDF 에서도 씁니다. */
export const shareTalks = ({ talks }: Chosen) => talks.map((id) => ({ id, ...(SHARE_TALKS[id] as ShareTalk) }));

/** 고른 주제. 서재에 없는 이름이나 없는 글을 적으면 멈춥니다. */
export function shareNotes({ notes }: Chosen) {
  const all = getSeries();
  return notes.map((id: ShareNoteId) => {
    const series = all.find((x) => x.id === id);
    if (!series) throw new Error(`shares.notes 의 ${id} 는 서재에 없는 노트입니다.`);
    const { name, line, post }: { name: string; line: string; post?: string } = SHARE_NOTES.lines[id];
    return {
      id,
      name,
      line,
      motif: series.data.motif,
      tint: PENCILS[series.data.color as PencilName] ?? PENCILS.sage,
      post: post ? { href: post, label: relatedPost(post) } : undefined,
      all: `/shelf/${id}/`,
      map: shareMap(id),
    };
  });
}

/** 이 노트에 함께 둘 컨셉맵. 그 지도가 든 노트가 아니면 없습니다. */
export function shareMap(note: string) {
  const map = mapList().find((m) => m.id === SHARE_MAP.id);
  if (!map) throw new Error(`${SHARE_MAP.id} 컨셉맵이 서재에 없습니다.`);
  return note === map.series ? { ...SHARE_MAP, href: `/maps/${map.id}/` } : undefined;
}

const relatedPost = (href: string) => {
  const post = makePostFinder()(href);
  if (!post) throw new Error(`발표나 공부한 주제에 이은 글 ${href} 이(가) 없습니다.`);
  return post.data.title;
};

/** titleClass 는 이 구역을 묶은 페이지의 작은 제목 모양입니다. */
export default function Shares({ shares, titleClass }: { shares: Chosen; titleClass: string }) {
  const notes = shareNotes(shares);
  return (
    <div className={s.groups}>
      {shares.talks.length > 0 && (
        <section id="shares" className={s.group} aria-labelledby="share-talks">
          <h3 id="share-talks" className={titleClass}>
            {SECTIONS.shares}
          </h3>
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
                    <h4 className="r-title">{t.title}</h4>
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
        <section id="notes" className={s.group} aria-labelledby="share-notes">
          <h3 id="share-notes" className={titleClass}>
            {SECTIONS.notes}
          </h3>
          <p className={s.lead}>{SHARE_NOTES.body}</p>
          <ul className={s.notes}>
            {notes.map((n) => (
              <li key={n.id} className={clsx(s.note, n.map && s.mapped)}>
                <Doodle name={n.motif ?? 'pencil'} tint={n.tint} weight={5} className={s.noteArt} />
                <h4>{n.name}</h4>
                <div>
                  <p>{n.line}</p>
                  <ul className={s.noteLinks}>
                    {n.post && (
                      <li>
                        <Link href={n.post.href} className={s.post} data-ph="project_read">
                          <LinkIcon kind="post" size={20} />
                          {n.post.label}
                        </Link>
                      </li>
                    )}
                    <li>
                      <Link href={n.all} className={clsx(s.post, s.all)} data-ph="project_read">
                        <span className="sr-only">{n.name} </span>노트 전체 보기 <span className="arrow">→</span>
                      </Link>
                    </li>
                    {n.map && (
                      <li>
                        <Link href={n.map.href} className={s.post} data-ph="concept_open" data-ph-map={n.map.id}>
                          컨셉맵 열기 <span className="arrow">→</span>
                        </Link>
                      </li>
                    )}
                  </ul>
                  {n.map && (
                    <Link href={n.map.href} className={s.map} tabIndex={-1} aria-hidden="true" data-ph="concept_open" data-ph-map={n.map.id}>
                      {(['dark', 'navy'] as const).map((theme) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={theme} src={n.map!.photo[theme]} alt="" width={n.map!.photo.width} height={n.map!.photo.height} loading="lazy" decoding="async" data-in={theme} />
                      ))}
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
