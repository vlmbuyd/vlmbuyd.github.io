import HashTags from '@/components/HashTags';
import OwnerEdit from '@/components/OwnerEdit';
import { seriesPreset } from '@/lib/ownerEdit';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import clsx from 'clsx';
import { STROKE } from '@ds/tokens';
import Volume from '../Volume';
import JournalRail from '../JournalRail';
import { journalEntry, newestFirst } from '../entries';
import { chapterName, chapterNumber, inChapter, personalSeries, seriesStatus, volumeNumber } from '@/lib/shelf';
import PluckLine from '@/components/PluckLine';
import MapPreview from '@/app/maps/MapPreview';
import PostCard from '@/components/PostCard';
import SketchFrame from '@/components/sketch/SketchFrame';
import ChapterArt from '@/components/ChapterArt';
import QABoard, { QACards, QACount, byBookOrder, loadThread, type QAItem } from '@/components/QABoard';
import { sharePreview } from '@/data/site';
import { decodeSlug, getSeries, isNote, readingMinutes, toSummary, type Post } from '@/lib/content';
import { formatDate } from '@/lib/format';
import { renderMarkdown } from '@/lib/markdown';
import { vars } from '@/lib/css';
import Doodle from '@/components/Doodle';
import LinkIcon from '@/components/LinkIcon';
import { seriesTalks, studyLinks } from '@/lib/activity';
import Presentation from '@/components/Presentation';
import ViewTrigger from '@/components/ViewTrigger';
import '@/styles/activity.css';
import Lines, { lineBreaks } from '@/components/Lines';
import s from '../shelf.module.css';

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getSeries().map((x) => ({ slug: x.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const x = getSeries().find((v) => v.id === decodeSlug(slug));
  return x ? { title: x.data.title, description: x.data.description, ...sharePreview(x.data.title) } : {};
}

export default async function SeriesPage({ params }: Params) {
  const { slug } = await params;
  const allSeries = getSeries();
  const series = allSeries.find((v) => v.id === decodeSlug(slug));
  if (!series) notFound();
  const d = series.data;
  const notes = series.posts.filter(isNote);
  const published = series.posts.filter((p) => !isNote(p));
  // 장으로 나눈 스터디는 장마다 정리 노트와 그 장에서 나눈 토론을 한자리에 묶습니다.
  const talk = d.thread && d.chapters.length > 0 ? await loadThread(d.thread.file, d.chapters) : undefined;
  const groups = [
    { key: 'posts', eyebrow: 'Posts', title: '블로그에 올린 글', hint: d.kind === 'writing' ? '최근에 쓴 글부터 차례로 놓았습니다.' : undefined, items: published },
    talk
      ? { key: 'notes', eyebrow: 'Notes & Discussion', title: '정리 노트와 토론', hint: d.thread?.note, items: notes }
      : { key: 'notes', eyebrow: 'Notes', title: '정리 노트', hint: '블로그에 올리지 않고 혼자 정리해 둔 글', items: notes },
  ].filter((g) => g.items.length > 0 || (g.key === 'notes' && talk));
  const status = seriesStatus(series);
  const study = d.kind === 'study' ? studyLinks(series.id) : undefined;
  const talks = seriesTalks(d.talks);
  const intro = series.body.trim() ? (await renderMarkdown(series.body, { breaks: true })).html : '';
  return (
    <div>
      <OwnerEdit write={seriesPreset(series)} />
      <header className={clsx('wrap', s.book)}>
        <div className="dance-on-hover" data-reveal="">
          <Volume series={series} number={d.kind === 'study' ? volumeNumber(series, allSeries) : undefined} />
        </div>
        <div className={s.info}>
          <Link href={personalSeries(series) ? '/shelf/#records' : '/shelf/#dev'} className={clsx('eyebrow', s.back)} data-reveal="">
            ← 서재
          </Link>
          <h1 data-page-field="title" className={s.title} data-reveal="" style={vars({ '--d': 1 })}>
            {d.title}
          </h1>
          <p data-page-field="description" className={clsx(s.desc, 'muted')} data-reveal="" style={vars({ '--d': 2 })}>
            <Lines text={d.description} />
          </p>
          <p className={clsx(s.meta, 'mono')} data-reveal="" style={vars({ '--d': 3 })}>
            {status} / {series.posts.length}편
          </p>
          {study && (
            <div className={s.studyLinks} data-reveal="">
              {study.repository && (
                <a href={study.repository.href} target="_blank" rel="noopener noreferrer">
                  <LinkIcon kind="github" size={25} />
                  <span className="sr-only">GitHub </span>{study.repository.label}
                  <span aria-hidden="true">↗</span>
                </a>
              )}
              {/* 활동 페이지의 스크립트를 기다리지 않고 브라우저가 해당 스터디로 바로 이동합니다. */}
              <a href={study.href}>
                <Doodle name={study.art ?? 'books'} weight={STROKE.activity} ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" />
                {study.title}
                <span aria-hidden="true">→</span>
              </a>
            </div>
          )}
          {d.book && (
            <p className={s.textbook} data-reveal="" style={vars({ '--d': 3 })}>
              <span className={clsx(s.textbookLabel, 'mono')}>함께 읽은 책</span>
              {d.book.href ? (
                <a href={d.book.href} target="_blank" rel="noopener noreferrer" data-ph="textbook_open">
                  {d.book.title} <span aria-hidden="true">↗</span>
                </a>
              ) : (
                <strong>{d.book.title}</strong>
              )}
              <span className="faint">{[d.book.author, d.book.publisher].filter(Boolean).join(', ')}</span>
              {d.book.read && <span className={clsx(s.textbookRead, 'mono')}>{d.book.read}</span>}
            </p>
          )}
          {intro && <div data-page-body="" className={clsx('prose', s.intro)} data-reveal="" dangerouslySetInnerHTML={{ __html: intro }} />}
        </div>
      </header>

      {d.maps.length > 0 && (
        <section className={clsx('wrap', s.chapters)}>
          <p className="eyebrow">Maps</p>
          <h2 className={s.groupTitle}>컨셉맵</h2>
          <p className={clsx(s.groupHint, 'faint')}>카드를 움직이고 화살표를 따라가며 개념 사이의 관계를 살펴보세요.</p>
          <div className={s.maps}>
            {d.maps.map((m, i) => <MapPreview key={m.id} {...m} field={'maps.' + i} />)}
          </div>
        </section>
      )}

      {talks.length > 0 && <Talks talks={talks} />}

      {series.posts.length === 0 && !(d.status === 'planned' && intro) ? (
        <section className={clsx('wrap', s.chapters)}>
          <p className="eyebrow">Contents</p>
          <PluckLine tone="play" />
          <p className={clsx(s.empty, 'hand')}>아직 첫 장을 쓰고 있습니다. 곧 이 자리에 차례가 생깁니다.</p>
        </section>
      ) : (
        groups.map((g) => (
          <section key={g.key} id={g.key === 'notes' && talk ? 'discussion' : undefined} className={clsx('wrap', s.chapters, g.key === 'notes' && s.noteGroup)}>
            {g.key === 'notes' && talk ? (
              <div className={s.groupHead}>
                <div>
                  <p className="eyebrow">{g.eyebrow}</p>
                  <h2 className={s.groupTitle}>{g.title}</h2>
                  {g.hint && <p data-page-field="thread.note" className={clsx(s.groupHint, 'faint')}>{lineBreaks(g.hint)}</p>}
                </div>
                <QACount notes={g.items.length} asked={talk.filter((e) => e.kind === 'asked').length} answered={talk.filter((e) => e.kind === 'answered').length} />
              </div>
            ) : (
              <>
                <p className="eyebrow">{g.eyebrow}</p>
                <h2 className={s.groupTitle}>
                  {g.title} <span className={clsx(s.groupCount, 'mono')}>{g.items.length}</span>
                </h2>
                {g.hint && <p className={clsx(s.groupHint, 'faint')}>{lineBreaks(g.hint)}</p>}
              </>
            )}
            <PluckLine tone="play" />
            {g.key === 'posts' && d.kind === 'writing' && !personalSeries(series) ? (
              // 글 탭과 같은 큰 카드입니다. 회고 시리즈만 책꽂이처럼 펼쳐 봅니다
              <div className={s.postCards}>
                {newestFirst(g.items).map((p, i) => (
                  <PostCard key={p.id} post={toSummary(p)} index={i} />
                ))}
              </div>
            ) : g.key === 'posts' && d.kind === 'writing' ? (
              <div className={s.postRail}>
                <JournalRail noun="글" track="series_post_open" entries={newestFirst(g.items).map((p) => ({ ...journalEntry(p), number: chapterNumber(p, series.posts.indexOf(p)) }))} />
              </div>
            ) : g.key === 'posts' ? (
              <PostRows posts={g.items} groups={d.postGroups} />
            ) : (
              <NoteChapters posts={g.items} chapters={d.chapters} parts={d.parts} color={d.color} talk={talk} group={d.thread?.file} />
            )}
          </section>
        ))
      )}

      {d.thread && !talk && (
        <section className={clsx('wrap', s.chapters)}>
          <p className="eyebrow">Discussion</p>
          <QABoard {...d.thread} field="thread" chapters={d.chapters} id="discussion" />
        </section>
      )}
    </div>
  );
}

/**
 * 이 공부를 주제로 한 발표. 활동 페이지의 발표 기록과 같은 줄(이름표, 제목, 슬라이드와 영상, 코드랩, 사진)을 그대로 씁니다.
 * activity.css 의 기록 줄 모양을 쓰려고 구역에 activity 를 붙입니다.
 */
function Talks({ talks }: { talks: ReturnType<typeof seriesTalks> }) {
  return (
    <section id="talks" className={clsx('wrap', s.chapters, 'activity')}>
      <p className="eyebrow">Talk</p>
      <h2 className={s.groupTitle}>
        함께 나눈 발표 <span className={clsx(s.groupCount, 'mono')}>{talks.length}</span>
      </h2>
      <p className={clsx(s.groupHint, 'faint')}>같은 주제로 크루들 앞에서 발표했습니다.</p>
      <PluckLine tone="play" />
      <ul className="records">
        {talks.map((it, k) => {
          const links = it.extra.map((l) =>
            l.embed ? (
              <ViewTrigger key={l.href} uid={it.uid + '-lab'} title={l.label} label={l.label} view={{ type: 'iframe' }} href={l.href} wide />
            ) : (
              <a key={l.href} className="r-extra" href={l.href} {...(l.internal ? {} : { target: '_blank', rel: 'noopener' })}>
                {!l.internal && <LinkIcon href={l.href} />} {l.label} {l.internal ? '→' : '↗'}
              </a>
            ),
          );
          return (
            <li key={it.title} data-reveal="" style={vars({ '--d': k % 4 })}>
              {k > 0 && <PluckLine tone="quiet" />}
              <div className={clsx('record', it.photo && 'with-photo')}>
                <div className="r-text">
                  {it.meta && <span className="r-meta mono">{it.meta}</span>}
                  {it.presentation ? (
                    <Presentation deck={it.presentation} title={it.title} note={it.note}>
                      {links}
                    </Presentation>
                  ) : (
                    <>
                      <p className="r-title">{it.title}</p>
                      {it.note && <p className="r-note">{lineBreaks(it.note)}</p>}
                      {links.length > 0 && <div className="r-actions">{links}</div>}
                    </>
                  )}
                </div>
                {it.photo && (
                  <ViewTrigger uid={it.uid + '-photo'} className="r-photo" view={{ type: 'image', ...it.photo }} eyebrow={it.meta} title={it.title}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.photo.src} width={720} height={540} loading="lazy" decoding="async" alt={it.photo.alt} />
                  </ViewTrigger>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <Link href={talks[0].from.href} className={clsx(s.talkMore, 'faint')}>
        {talks[0].from.label} <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}

type Chapter = { title: string; from?: number; to?: number; orders?: number[]; note?: string; art?: string; part?: number };
type Part = { title: string; note?: string; art?: string };
/** 부 안의 장 하나. 부로 묶을 때만 씁니다. */
type Section = { title: string; items: Post[]; qa: QAItem[] };

/** 부로 묶으면 노트 번호 대신 그 노트가 정리한 장("1장")을 적습니다. */
function chapterLabel(sections: Section[], p: Post) {
  const sec = sections.find((x) => x.items.includes(p));
  return sec ? (chapterName(sec.title) ?? sec.title) : '';
}

const month = (d: Date) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}`;

/**
 * 장마다 카드 한 장을 머리로 두고, 그 아래에 노트를 나열합니다.
 * parts 가 있으면 카드는 부가 되고, 오른쪽에 그 부의 노트를 장 번호("1장")와 함께 차례로 놓습니다.
 */
function NoteChapters({ posts, chapters, parts: books = [], color, talk, group = 'qa' }: { posts: Post[]; chapters: Chapter[]; parts?: Part[]; color?: string; talk?: QAItem[]; group?: string }) {
  const rest = posts.filter((p) => !chapters.some((c) => inChapter(c, p)));
  const talkOf = (i: number) => (talk ?? []).filter((e) => e.chapter === i).sort(byBookOrder);
  const byChapter = chapters.map((c, i) => ({ ...c, field: 'chapters.' + i, items: posts.filter((p) => inChapter(c, p)), qa: talkOf(i) }));
  const inBook = (c: Chapter) => c.part !== undefined && c.part >= 1 && c.part <= books.length;
  const parts: { field?: string; title: string; note?: string; art?: string; items: Post[]; qa: QAItem[]; sections?: Section[] }[] = [
    ...books.map((b, bi) => {
      const sections = byChapter.filter((c) => c.part === bi + 1 && (c.items.length > 0 || c.qa.length > 0));
      return { ...b, field: 'parts.' + bi, items: sections.flatMap((c) => c.items), qa: sections.flatMap((c) => c.qa), sections };
    }),
    ...byChapter.filter((c) => !inBook(c)),
    { title: chapters.length ? (talk ? '그 밖의 기록' : '그 밖의 노트') : '노트', note: undefined, art: 'openbook', items: rest, qa: talkOf(-1) },
  ].filter((c) => c.items.length > 0 || c.qa.length > 0);
  return (
    <div className={s.noteChapters}>
      {parts.map((c, i) => {
        const dates = [...c.items.map((p) => p.data.date.valueOf()), ...c.qa.map((e) => new Date(e.date).valueOf())].sort((x, y) => x - y);
        const first = month(new Date(dates[0]));
        const last = month(new Date(dates[dates.length - 1]));
        return (
          <section key={c.title} id={`part-${i + 1}`} className={s.noteChapter}>
            <header className={clsx(s.chapterCard, 'boil-on-hover')} data-reveal="">
              <p className={s.cardTop}>
                <span className={s.cardKind}>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3.5 1.8h6.2l2.8 2.8v9.6h-9z M9.6 1.8v2.9h2.9 M5.6 8h4.8 M5.6 10.6h3.4" />
                  </svg>
                  Part {String(i + 1).padStart(2, '0')}
                </span>
                <span className="mono">{first === last ? first : `${first} ~ ${last}`}</span>
              </p>
              <div className={s.cardBody}>
                <h3 data-page-field={c.field && c.field + '.title'}>{c.title}</h3>
                {c.note && <p className={s.cardNote} data-page-field={c.field && c.field + '.note'}>{lineBreaks(c.note)}</p>}
                <div className={s.cardFoot}>
                  <span className={s.cardCount}>
                    {c.sections && <span>장 {c.sections.length}개</span>}
                    {c.items.length > 0 && <span>노트 {c.items.length}편</span>}
                    {c.qa.length > 0 && <span>토론 {c.qa.length}개</span>}
                  </span>
                  <span className={s.cardArt}>
                    <ChapterArt name={c.art ?? 'openbook'} color={color} />
                  </span>
                </div>
              </div>
            </header>
            {c.sections ? (
              <div className={s.chapterMain}>
                <ChapterList posts={c.items} label={(p) => chapterLabel(c.sections!, p)} />
                {c.qa.length > 0 && (
                  <div className={clsx(s.chapterBlock, s.talkBlock)} data-reveal="">
                    <p className={s.blockLabel}>
                      토론 <span className="mono">{c.qa.length}</span>
                    </p>
                    <QACards items={c.qa} group={group} section={c.title} />
                  </div>
                )}
              </div>
            ) : talk ? (
              <div className={s.chapterMain}>
                {c.items.length > 0 && (
                  <div className={s.chapterBlock}>
                    <p className={s.blockLabel}>
                      정리 노트 <span className="mono">{c.items.length}</span>
                    </p>
                    <ChapterList posts={c.items} />
                  </div>
                )}
                {c.qa.length > 0 && (
                  <div className={clsx(s.chapterBlock, s.talkBlock)} data-reveal="">
                    <p className={s.blockLabel}>
                      토론 <span className="mono">{c.qa.length}</span>
                    </p>
                    <QACards items={c.qa} group={group} section={c.title} />
                  </div>
                )}
              </div>
            ) : (
              <ChapterList posts={c.items} />
            )}
          </section>
        );
      })}
    </div>
  );
}

/** 새 형식(keywords)을 먼저 보고, 예전 글은 keyword 하나를 씁니다. */
const keywordsOf = (p: Post) => (p.data.keywords.length ? p.data.keywords : p.data.keyword ? [p.data.keyword] : []);

/** 같은 장을 정리한 노트가 이어지면 장 번호는 첫 노트에만 적고, 그 아래로 연필 선을 내려 한 묶음으로 보여 줍니다. */
function ChapterList({ posts, label }: { posts: Post[]; label?: (p: Post) => string }) {
  return (
    <ol>
      {posts.map((p, i) => (
        <li key={p.id} className={clsx(label && posts[i + 1] && label(p) === label(posts[i + 1]) && s.sameChapter)} data-reveal="" style={vars({ '--d': i % 6 })}>
          {label && posts[i + 1] && label(p) === label(posts[i + 1]) && (
            <span className={s.chTie} aria-hidden="true">
              <SketchFrame kind="vline" seed={`chapter:${p.id}`} />
            </span>
          )}
          <Link href={`/posts/${p.id}`} className={s.chapter}>
            <span className={clsx(s.chNum, label && s.chLabel, 'mono')}>{!label ? chapterNumber(p, i) : i > 0 && label(p) === label(posts[i - 1]) ? <span className="sr-only">{label(p)}</span> : label(p)}</span>
            <span className={s.chMain}>
              <span className={s.chTitle}>{p.data.title}</span>
              <HashTags tags={keywordsOf(p)} label="키워드" size="sm" className={s.chKeywords} />
            </span>
            <span className={clsx(s.chMeta, 'faint')}>
              {formatDate(p.data.date, 'short')} / {readingMinutes(p.body)}분
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/**
 * 블로그에 올린 글. 시리즈 머리말의 postGroups 로 묶은 글은 카드 옆에 설명을 붙이고,
 * 휴대폰에서는 설명을 먼저 읽고 카드로 내려가도록 위아래로 쌓습니다. 묶음에 없는 글은 맨 뒤에 카드만 놓습니다.
 */
function PostRows({ posts, groups }: { posts: Post[]; groups: { posts: string[]; label?: string; note: string }[] }) {
  const byId = new Map(posts.map((p) => [p.id, p]));
  const rows = groups
    .map((g, i) => ({ ...g, field: 'postGroups.' + i, items: g.posts.map((id) => byId.get(id)).filter((p): p is Post => Boolean(p)) }))
    .filter((g) => g.items.length > 0);
  const grouped = new Set(rows.flatMap((r) => r.items.map((p) => p.id)));
  const rest = posts.filter((p) => !grouped.has(p.id));
  let index = 0;
  return (
    <div className={s.postRows}>
      {rows.map((r) => {
        const n = Math.min(r.items.length, 3);
        return (
          <div key={r.posts.join('|')} className={clsx(s.postRow, n >= 3 && s.postRowWide)} style={vars({ '--n': n, '--m': Math.max(3 - n, 1) })}>
            <div className={s.postRowCards}>
              {r.items.map((p) => (
                <PostCard key={p.id} post={toSummary(p)} index={index++} showDescription={false} />
              ))}
            </div>
            <div className={s.postRowNote} data-reveal="">
              {r.label && <p className={s.postRowLabel}>{r.label}</p>}
              <p className={s.postRowText} data-page-field={r.field + '.note'}>{lineBreaks(r.note)}</p>
            </div>
          </div>
        );
      })}
      {rest.length > 0 && (
        <div className={s.postCards}>
          {rest.map((p) => (
            <PostCard key={p.id} post={toSummary(p)} index={index++} showDescription={false} />
          ))}
        </div>
      )}
    </div>
  );
}
