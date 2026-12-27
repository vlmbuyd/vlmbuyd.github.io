/** 종이(PDF)에 놓는 조각들. 스크립트 없이 HTML 과 CSS 만으로 그려집니다. */
import clsx from 'clsx';
import { Fragment } from 'react';
import CaseFlow from '@/components/cases/CaseFlow';
import CaseMedia, { isWide } from '@/components/cases/CaseMedia';
import { readCards, type ReadCard } from '@/components/cases/ReadCards';
import { shareNotes, shareTalks } from '@/components/cases/Shares';
import { RECORDS, SECTIONS, SHARE_NOTES } from '@/data/shares';
import BrandIcon from '@/components/BrandIcon';
import Doodle from '@/components/Doodle';
import ProjectVisual from '@/components/ProjectVisual';
import Thumbnail from '@/components/Thumbnail';
import { boldText, lineBreaks } from '@/components/Lines';
import { ME, SITE } from '@/data/site';
import { applicationArt, phrases, type ResolvedCase, type resolveApplication } from '@/lib/applications';
import { vars } from '@/lib/css';
import TalkPictures from '@/components/cases/TalkPictures';
import { talkGroups } from '@/components/cases/Talks';
import type { Application, PartQuestion, Project, ProjectPart, ProjectTalk } from '@/lib/content';
import { photoSize, renderMarkdown } from '@/lib/markdown';
import s from './paper.module.css';

type Resolved = ReturnType<typeof resolveApplication>;

/** 영상은 첫 장면으로 바꾸고, 사례 옆에 이미 놓은 그림(shown)은 다시 싣지 않습니다. */
const stills = (html: string, shown: string[]) =>
  html
    .replace(/<video\b[^>]*>(?:[\s\S]*?<\/video>)?/g, (tag) => {
      const attr = (name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1] ?? '';
      return `<img src="${attr('poster')}" alt="${attr('aria-label')}" width="${attr('width')}" height="${attr('height')}" />`;
    })
    .replace(/<figure\b[^>]*>(?:(?!<\/figure>)[\s\S])*<\/figure>/g, (figure) => (shown.some((x) => figure.includes(x)) ? '' : figure));

export function WebLink({ path, children }: { path: string; children: string }) {
  const url = SITE.url + path;
  return (
    <p className={s.web}>
      <a href={url}>{url.replace('https://', '')}</a>
      <span>{children}</span>
    </p>
  );
}

export function Facts({ project: { data: d } }: { project: Project }) {
  const rows = [
    ['맡은 일', d.role],
    ['기간', d.period],
    ['팀 구성', d.team],
    ['기술', d.stack.join(', ')],
  ].filter((r): r is [string, string] => !!r[1]);
  return (
    <div className={s.facts}>
      <p>{lineBreaks(d.summary)}</p>
      <dl>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Demos({ project }: { project: Project }) {
  const demos = project.data.features.filter((f) => f.src);
  if (demos.length === 0) return null;
  return (
    <ul className={s.demos}>
      {demos.map((f) => {
        const src = f.src!.replace(/\.mp4$/, '.webp');
        return (
          <li key={f.title}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={f.alt ?? f.title} {...photoSize(src)} />
            <div>
              <strong>{f.title}</strong>
              <p>{lineBreaks(f.body)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CaseList({ items }: { items: { key: string; no?: string; title: string; number?: ProjectPart['numbers'][number] }[] }) {
  return (
    <ol className={s.list}>
      {items.map(({ key, no, title, number }) => (
        <li key={key}>
          <span className={s.listNo}>{no}</span>
          <a href={`#paper-${key}`}>{title}</a>
          {number && (
            <span className={s.listNumber}>
              <strong>{number.value}</strong> {number.label}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

/** 글과 발표로 가는 카드. 종이에서는 낙서와 제목, 한 줄 설명만 두 장씩 놓습니다. */
export function Cards({ cards }: { cards: ReadCard[] }) {
  if (cards.length === 0) return null;
  return (
    <ul className={s.cards}>
      {cards.map((c) => (
        <li key={c.href} style={vars({ '--tint': c.art.bg })}>
          <Doodle name={c.art.motif} tint={c.art.bg} paper="white" weight={5} className={s.cardArt} />
          <div>
            <small>{c.kind}</small>
            <a href={/^https?:/.test(c.href) ? c.href : SITE.url + encodeURI(c.href)}>{c.title}</a>
            {c.desc && <p>{c.desc}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export async function PaperCase({ project, part, no, from, angle, deep }: { project: string; part: ProjectPart; no: string; from?: string; angle?: string; deep: PartQuestion[] }) {
  const url = `${SITE.url}/projects/${project}/${part.slug}/`;
  const wide = part.media[0] && isWide(part.media[0]);
  const side = wide ? part.media.slice(1) : part.media;
  const shown = part.media.flatMap((m) => (m.src ? `src="${m.src.replace(/\.mp4$/, '.webp')}"` : m.spec ? `<figcaption>${m.caption}</figcaption>` : []));
  const answers = await Promise.all(deep.map(async (q) => ({ ...q, html: stills((await renderMarkdown(q.body, { breaks: true, headingIds: false })).html, shown) })));
  return (
    <section id={`paper-${no}`} className={from ? s.follow : s.sheet}>
      <div className={s.glance}>
        <p className={s.meta}>
          <strong>{no}</strong> {part.short}
          {from && <span className={s.from}>{from}</span>}
        </p>
        <h2 className={s.caseTitle}>{part.title}</h2>
        <p className={s.lead}>{lineBreaks(angle ?? part.teaser)}</p>
        {wide && <CaseMedia media={part.media[0]} paper className={s.wide} />}
        <div className={clsx(s.cols, side.length === 0 && s.whole)}>
          <CaseFlow steps={part.flow} className={s.flow} />
          <div className={s.side}>
            {side.map((m) => (
              <CaseMedia key={m.caption} media={m} paper />
            ))}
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
      </div>
      {answers.map((q, k) => (
        <section key={q.slug} className={s.qa}>
          {q.group && q.group !== answers[k - 1]?.group && <p className={s.qaGroup}>{q.group}</p>}
          <h3>{q.title}</h3>
          <div className="prose" dangerouslySetInnerHTML={{ __html: q.html }} />
        </section>
      ))}
      <div className={s.refs}>
        <Cards cards={readCards(part.reads)} />
        <p>
          <a href={url}>웹에서 이 사례 자세히 보기</a>
        </p>
      </div>
    </section>
  );
}

/** 고민하고 결정한 기록. 종이에는 비교한 방법과 결정만 싣습니다. */
export function PaperTalks({ talks, cases, records }: { talks: ProjectTalk[]; cases: { no: string; part: ProjectPart }[]; /** 회사별 문서에서는 발표, 공부와 한 이름으로 묶습니다. */ records?: boolean }) {
  if (talks.length === 0) return null;
  return (
    <section id="paper-talks" className={s.sheet}>
      <h2 className={s.caseTitle}>{records ? RECORDS.title : SECTIONS.talks}</h2>
      {records && <p className={s.lead}>{RECORDS.lead}</p>}
      {talkGroups(talks).flatMap((g) =>
        g.items.map((t) => {
          const see = t.see && cases.find((c) => c.part.slug === t.see);
          return (
            <section key={t.id} id={`paper-talk-${t.id}`} className={s.talk}>
              <p className={s.meta}>
                {g.kind}
                {see && (
                  <a href={`#paper-${see.no}`} className={s.see}>
                    {see.no} {see.part.short}에서 이어집니다
                  </a>
                )}
              </p>
              <h3>{t.title}</h3>
              <p className={s.talkLead}>{t.lead}</p>
              <TalkPictures pictures={t.pictures} paper />
              <CaseFlow steps={t.flow} className={s.flow} />
            </section>
          );
        }),
      )}
    </section>
  );
}

export function ApplicationCover({
  app,
  fit,
  cases,
  contents,
  path,
}: {
  app: Application;
  fit: Resolved['fit'];
  cases: ResolvedCase[];
  contents: Resolved['contents'];
  path: string;
}) {
  const d = app.data;
  const art = applicationArt(app);
  const { github, linkedin, velog, email } = SITE.links;
  const contacts = [
    { id: 'github', href: github, text: github.replace('https://', '') },
    { id: 'velog', href: velog, text: velog.replace('https://', '') },
    { id: 'linkedin', href: linkedin, text: 'LinkedIn' },
    { id: 'email', href: `mailto:${email}`, text: email },
  ] as const;
  return (
    <header className={s.cover}>
      <div className={s.top}>
        <div>
          <p className={s.who}>
            <strong>{SITE.name}</strong> {d.company ? `${d.company} ${d.position ?? ''} 지원` : (d.position ?? SITE.role)}
          </p>
          <h1 className={s.headline}>
            {phrases(d.headline).map((x) => (
              <Fragment key={x}>
                <span>{x}</span>{' '}
              </Fragment>
            ))}
          </h1>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {art ? <Thumbnail art={art} bare shape="square" boil="none" className={s.art} /> : d.logo && <img src={d.logo} alt={d.company ?? ''} className={s.logo} />}
      </div>
      <ul className={s.contacts}>
        {contacts.map((c) => (
          <li key={c.id}>
            <BrandIcon id={c.id} size={17} />
            <a href={c.href}>{c.text}</a>
          </li>
        ))}
      </ul>
      <div className={s.me}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...ME} />
        <ul className={s.intro}>
          {d.intro.map((x) => (
            <li key={x.title}>
              <strong>{x.title}</strong>
              <p>{lineBreaks(x.body)}</p>
              {x.links.length > 0 && (
                <p className={s.proofs}>
                  {x.links.map((l) => {
                    const href = 'case' in l ? `#paper-${cases.find((c) => c.ref === l.case)!.no}` : /^https?:/.test(l.href) ? l.href : SITE.url + encodeURI(l.href);
                    return (
                      <a key={href} href={href}>
                        {l.short ?? l.label}
                      </a>
                    );
                  })}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
      <WebLink path={path}>웹에서 보면 화면이 움직이고, 질문을 눌러 자세한 답을 읽을 수 있습니다.</WebLink>
      <section className={s.keep}>
        <h2 className={s.h2}>목차</h2>
        <CaseList items={contents.map((c) => ({ ...c, key: c.no ?? c.key, number: cases.find((x) => x.ref === c.key)?.part.numbers[0] }))} />
      </section>
      {fit.length > 0 && (
        <section className={s.sheet}>
          <h2 className={s.h2}>저는 이렇게 일해 왔습니다</h2>
          <dl className={s.fit}>
            {fit.map((f) => (
              <div key={f.title}>
                <dt>{f.title}</dt>
                <dd>
                  {f.answer.map(({ text, to }, i) => (to ? <a key={i} href={'href' in to ? (/^https?:/.test(to.href) ? to.href : SITE.url + encodeURI(to.href)) : 'case' in to ? `#paper-${to.case.no}` : 'talk' in to ? `#paper-talk-${to.talk}` : '#paper-notes'}>{text}</a> : text))}
                  <span className={s.fitCases}>
                    {f.cases.map((c) => (
                      <a key={c.key} href={`#paper-${c.no ?? c.key}`}>
                        {c.no && `사례 ${c.no} `}
                        {c.label}
                      </a>
                    ))}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </header>
  );
}

export function More({ items, title, lead }: { items: Resolved['more']; title: string; lead?: string }) {
  if (items.length === 0) return null;
  return (
    <section id="paper-services" className={s.shares}>
      <h2 className={s.h2}>{title}</h2>
      {lead && <p className={s.groupLead}>{lineBreaks(lead)}</p>}
      <ul className={s.more}>
        {items.map((m) => (
          <li key={m.ref}>
            <ProjectVisual project={m.project} eager />
            <div>
              <h3>
                <a href={`${SITE.url}/projects/${m.ref}/`}>{m.project.data.title}</a>
              </h3>
              <p className={s.moreWhat}>{m.what}</p>
              <p className={s.moreDid}>{boldText(m.did)}</p>
              {m.number && (
                <p className={s.moreNumber}>
                  {m.number.label} <strong>{m.number.value}</strong>
                </p>
              )}
              <a href={`${SITE.url}/projects/${m.ref}/`} className={s.moreLink}>
                프로젝트 페이지 보기
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 발표와 공부한 주제. 종이에서는 발표 카드가 웹의 같은 카드(슬라이드, 코드랩)나 영상으로, 주제가 웹의 글과 노트로 이어집니다. */
export function Shares({ app, path }: { app: Application; path: string }) {
  const talks = shareTalks(app.data.shares);
  const notes = shareNotes(app.data.shares);
  const web = (href: string) => SITE.url + encodeURI(href);
  return (
    <>
      {talks.length > 0 && (
        <section id="paper-shares" className={s.shares}>
          <h2 className={s.h2}>{SECTIONS.shares}</h2>
          <ul className={s.shareTalks}>
            {talks.map((t) => (
              <li key={t.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.photo.src} alt="" />
                <small>{t.kind}</small>
                <a href={t.youtube ? `https://www.youtube.com/watch?v=${t.youtube}` : `${SITE.url}${path}#talk-${t.id}`}>{t.title}</a>
                <p>{t.body}</p>
                {t.note && (
                  <a href={web(t.note.href)} className={s.moreLink}>
                    {t.note.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {notes.length > 0 && (
        <section id="paper-notes" className={s.shares}>
          <h2 className={s.h2}>{SECTIONS.notes}</h2>
          <p className={s.groupLead}>{SHARE_NOTES.body}</p>
          <dl className={s.shareNotes}>
            {notes.map((n) => (
              <div key={n.id}>
                <Doodle name={n.motif ?? 'pencil'} tint={n.tint} paper="white" weight={6} className={s.noteArt} />
                <dt>{n.name}</dt>
                <dd className={clsx(n.map && s.mapped)}>
                  <p>{n.line}</p>
                  <p className={s.noteLinks}>
                    {n.post && <a href={web(n.post.href)}>{n.post.label}</a>}
                    <a href={web(n.all)}>노트 전체 보기</a>
                    {n.map && <a href={web(n.map.href)}>컨셉맵 열기</a>}
                  </p>
                  {n.map && (
                    <a href={web(n.map.href)} className={s.map}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={n.map.photo.dark} alt={n.map.alt} width={n.map.photo.width} height={n.map.photo.height} />
                    </a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}
