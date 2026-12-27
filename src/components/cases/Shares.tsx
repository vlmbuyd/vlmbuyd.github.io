/**
 * 회사별 페이지 맨 아래의 발표와 공부 노트.
 * 발표 카드는 우아한테크코스 활동 페이지와 같은 뷰어를 써서, 페이지를 떠나지 않고 슬라이드, 영상, 코드랩을 골라 봅니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import LinkIcon from '@/components/LinkIcon';
import Presentation from '@/components/Presentation';
import { TalkPlayer } from '@/components/TalkFeature';
import ViewTrigger from '@/components/ViewTrigger';
import Volume from '@/app/shelf/Volume';
import { getSeries, makePostFinder, type Application } from '@/lib/content';
import { photoSize } from '@/lib/markdown';
import { volumeNumber } from '@/lib/shelf';
import { SHARE_NOTES, SHARE_TALKS, type ShareNoteId, type ShareTalk } from '@/data/shares';
import s from './Shares.module.css';

type Chosen = Application['data']['shares'];

/** 고른 발표. PDF 에서도 씁니다. */
export const shareTalks = ({ talks }: Chosen) => talks.map((id) => ({ id, ...(SHARE_TALKS[id] as ShareTalk) }));

/** 고른 노트와 서재의 책. 서재에 없는 이름을 적으면 멈춥니다. */
export function shareNotes({ notes }: Chosen) {
  const all = getSeries();
  return notes.map((id: ShareNoteId) => {
    const series = all.find((x) => x.id === id);
    if (!series) throw new Error(`shares.notes 의 ${id} 는 서재에 없는 노트입니다.`);
    return { id, series, number: volumeNumber(series, all), ...SHARE_NOTES.lines[id] };
  });
}

const relatedPost = (href: string) => {
  const post = makePostFinder()(href);
  if (!post) throw new Error(`발표에 이은 글 ${href} 이(가) 없습니다.`);
  return post.data.title;
};

export default function Shares({ shares }: { shares: Chosen }) {
  const notes = shareNotes(shares);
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
              <li key={n.id}>
                <Link href={`/shelf/${n.id}/`} className={s.note} data-ph="project_read">
                  <span className={s.book} aria-hidden="true">
                    <Volume series={n.series} number={n.number} />
                  </span>
                  <span className={s.text}>
                    <strong>{n.name}</strong>
                    <span>{n.line}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
