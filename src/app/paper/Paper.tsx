/** 종이(PDF)에 놓는 조각들. 스크립트 없이 HTML 과 CSS 만으로 그려집니다. */
import CaseFlow from '@/components/cases/CaseFlow';
import CaseMedia, { isWide } from '@/components/cases/CaseMedia';
import { lineBreaks } from '@/components/Lines';
import { SITE } from '@/data/site';
import type { ResolvedCase, resolveApplication } from '@/lib/applications';
import { talkGroups } from '@/components/cases/Talks';
import { makePostFinder, type Application, type PartQuestion, type Project, type ProjectPart, type ProjectTalk } from '@/lib/content';
import { photoSize, renderMarkdown } from '@/lib/markdown';
import s from './paper.module.css';

type Resolved = ReturnType<typeof resolveApplication>;

/** 영상은 첫 장면으로 바꾸고, 사례 옆에 이미 놓은 그림(shown)은 다시 싣지 않습니다. */
const stills = (html: string, shown?: string) =>
  html
    .replace(/<video\b[^>]*>(?:[\s\S]*?<\/video>)?/g, (tag) => {
      const attr = (name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1] ?? '';
      return `<img src="${attr('poster')}" alt="${attr('aria-label')}" width="${attr('width')}" height="${attr('height')}" />`;
    })
    .replace(/<figure\b[^>]*>(?:(?!<\/figure>)[\s\S])*<\/figure>/g, (figure) => (shown && figure.includes(`src="${shown}"`) ? '' : figure));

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
    ['함께한 사람', d.team],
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
            <strong>{f.title}</strong>
            <p>{lineBreaks(f.body)}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function CaseList({ items }: { items: { no: string; part: ProjectPart }[] }) {
  return (
    <ol className={s.list}>
      {items.map(({ no, part }) => (
        <li key={no}>
          <span className={s.listNo}>{no}</span>
          <a href={`#paper-${no}`}>{part.title}</a>
          {part.numbers[0] && (
            <span className={s.listNumber}>
              <strong>{part.numbers[0].value}</strong> {part.numbers[0].label}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

export async function PaperCase({ project, part, no, angle, deep }: { project: string; part: ProjectPart; no: string; angle?: string; deep: PartQuestion[] }) {
  const postOf = makePostFinder();
  const url = `${SITE.url}/projects/${project}/${part.slug}/`;
  const { media } = part;
  const wide = media && isWide(media);
  const answers = await Promise.all(deep.map(async (q) => ({ ...q, html: stills((await renderMarkdown(q.body, { breaks: true, headingIds: false })).html, media?.src?.replace(/\.mp4$/, '.webp')) })));
  return (
    <section id={`paper-${no}`} className={s.sheet}>
      <div className={s.glance}>
        <p className={s.meta}>
          <strong>{no}</strong> {part.kind}
        </p>
        <h2 className={s.caseTitle}>{part.title}</h2>
        <p className={s.lead}>{lineBreaks(angle ?? part.teaser)}</p>
        {media && wide && <CaseMedia media={media} paper className={s.wide} />}
        <div className={s.cols}>
          <CaseFlow steps={part.flow} className={s.flow} />
          <div className={s.side}>
            {media && !wide && <CaseMedia media={media} paper />}
            <dl className={s.numbers}>
              {part.numbers.map((n) => (
                <div key={n.label}>
                  <dt>{n.label}</dt>
                  <dd>{n.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
      {answers.map((q) => (
        <section key={q.slug} className={s.qa}>
          <h3>{q.title}</h3>
          <div className="prose" dangerouslySetInnerHTML={{ __html: q.html }} />
        </section>
      ))}
      <div className={s.refs}>
        <strong>더 확인하기</strong>
        <a href={url}>이 사례를 처음부터 끝까지 읽기</a>
        {part.reads.map((r) => (
          <a key={r.href} href={/^https?:/.test(r.href) ? r.href : SITE.url + encodeURI(r.href)}>
            {(r.type === 'blog' && postOf(r.href)?.data.title) || r.label}
          </a>
        ))}
      </div>
    </section>
  );
}

/** 논의 기록. 종이에는 견준 것과, 그때 한 말 가운데 하나만 싣습니다. 나머지 대화는 웹에서 펼쳐 봅니다. */
export function PaperTalks({ talks, path }: { talks: ProjectTalk[]; path: string }) {
  if (talks.length === 0) return null;
  return (
    <section className={s.sheet}>
      <h2 className={s.caseTitle}>대안을 견주고 이렇게 정했습니다</h2>
      <WebLink path={path}>웹에서는 주고받은 말을 차례대로 펼쳐 볼 수 있습니다.</WebLink>
      {talkGroups(talks).flatMap((g) =>
        g.items.map((t) => {
          const said = t.said.find((x) => 'quote' in x && x.print);
          return (
            <section key={t.id} className={s.talk}>
              <p className={s.meta}>
                {g.kind} <span className={s.proves}>{t.proves}</span>
              </p>
              <h3>{t.title}</h3>
              <CaseFlow steps={t.flow} className={s.flow} />
              <div className={s.talkEnd}>
                {said && 'quote' in said && (
                  <blockquote className={s.quote}>
                    “{said.quote}”
                    <footer>
                      {t.source.href ? <a href={t.source.href}>{t.source.label}</a> : t.source.label}
                      {said.at && `, ${said.at}`}
                    </footer>
                  </blockquote>
                )}
                <dl className={s.numbers}>
                  {t.numbers.map((n) => (
                    <div key={n.label}>
                      <dt>{n.label}</dt>
                      <dd>{n.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          );
        }),
      )}
    </section>
  );
}

export function ApplicationCover({ app, fit, cases, path }: { app: Application; fit: Resolved['fit']; cases: ResolvedCase[]; path: string }) {
  const d = app.data;
  const { github, linkedin, email } = SITE.links;
  return (
    <header className={s.cover}>
      <p className={s.who}>
        <strong>{SITE.name}</strong> {d.company ? `${d.company} ${d.position ?? ''} 지원` : SITE.role}
      </p>
      <h1 className={s.headline}>{d.headline}</h1>
      <p className={s.contacts}>
        <a href={`mailto:${email}`}>{email}</a>
        <a href={github}>{github.replace('https://', '')}</a>
        <a href={linkedin}>LinkedIn</a>
      </p>
      <WebLink path={path}>이 PDF의 웹 페이지입니다. 화면이 움직이고, 질문을 눌러 더 자세히 볼 수 있습니다.</WebLink>
      <ul className={s.intro}>
        {d.intro.map((x) => (
          <li key={x.title}>
            <strong>{x.title}</strong>
            <p>{x.body}</p>
          </li>
        ))}
      </ul>
      {fit.length > 0 ? (
        <>
          <h2 className={s.h2}>찾으시는 분과 제 경험</h2>
          <dl className={s.fit}>
            {fit.map((f) => (
              <div key={f.want}>
                <dt>{f.want}</dt>
                <dd>
                  {f.answer}
                  <span className={s.fitCases}>
                    {f.cases.map((c) => (
                      <a key={c.ref} href={`#paper-${c.no}`}>
                        사례 {c.no} {c.part.short}
                      </a>
                    ))}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <>
          <h2 className={s.h2}>이런 문제를 풀었습니다</h2>
          <CaseList items={cases} />
        </>
      )}
    </header>
  );
}

export function More({ items }: { items: Resolved['more'] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className={s.h2}>함께 보면 좋은 프로젝트</h2>
      <ul className={s.more}>
        {items.map((m) => {
          const cover = m.project.data.cover?.endsWith('.mp4') ? undefined : m.project.data.cover;
          return (
            <li key={m.ref}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {cover && <img src={cover} alt="" {...photoSize(cover)} />}
              <div>
                <p className={s.moreName}>
                  <a href={`${SITE.url}/projects/${m.ref}/`}>{m.project.data.title}</a>
                </p>
                <h3>{m.title}</h3>
                <ul className={s.plainList}>
                  {m.points.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <dl className={s.numbers}>
                  {m.numbers.map((n) => (
                    <div key={n.label}>
                      <dt>{n.label}</dt>
                      <dd>{n.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Shares({ app }: { app: Application }) {
  if (app.data.shares.length === 0) return null;
  return (
    <section>
      <h2 className={s.h2}>배운 것을 나눈 기록</h2>
      <ul className={s.shares}>
        {app.data.shares.map((x) => (
          <li key={x.title}>
            <strong>{x.title}</strong>
            <p>
              {x.body}{' '}
              {x.links.map((l) => (
                <a key={l.href} href={/^https?:/.test(l.href) ? l.href : SITE.url + encodeURI(l.href)}>
                  {l.label}
                </a>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
