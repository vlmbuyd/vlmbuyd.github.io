/** 개발자가 아닌 분께 드리는 이력서. 웹 포트폴리오(/portfolio/story/)와 같은 파일(content/profiles/story.md)을 읽습니다. */
import { lineBreaks } from '@/components/Lines';
import { ME, SITE } from '@/data/site';
import { getStory } from '@/lib/content';
import { STORY_PATH, STORY_RESUME } from '@/lib/pdf';
import p from './paper.module.css';
import s from './resume.module.css';

const web = (href: string) => SITE.url + encodeURI(href);

export default function Resume() {
  const d = getStory();
  const { email, github, linkedin } = SITE.links;
  return (
    <article className={`${p.paper} ${s.resume}`} data-paper={STORY_RESUME} data-title={`${SITE.name} 이력서`}>
      <header className={s.head}>
        <div>
          <p className={s.who}>
            <strong>{SITE.name}</strong> {SITE.role}
          </p>
          <h1>{d.headline}</h1>
          <p className={s.lead}>{lineBreaks(d.lead)}</p>
          <ul className={s.contacts}>
            {/* 직접 낼 이력서에만 전화번호를 넣습니다: npm run portfolio:pdf -- --phone 번호. 공개되는 PDF 에서는 빠집니다. */}
            <li data-phone="" hidden />
            <li>
              <a href={`mailto:${email}`}>{email}</a>
            </li>
            <li>
              <a href={web(STORY_PATH)}>웹 포트폴리오</a>
            </li>
            <li>
              <a href={linkedin}>LinkedIn</a>
            </li>
            <li>
              <a href={github}>GitHub</a>
            </li>
          </ul>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...ME} />
      </header>

      <ul className={s.intro}>
        {d.intro.map((x) => (
          <li key={x.title}>
            <strong>{x.title}</strong>
            <p>{x.body}</p>
          </li>
        ))}
      </ul>

      <section>
        <h2>프로젝트</h2>
        {d.works.map((w) => (
          <section key={w.ref} className={s.work}>
            <div className={s.side}>
              <h3>
                <a href={web(`/projects/${w.ref}/`)}>{w.project.data.title}</a>
              </h3>
              <p>{w.project.data.period}</p>
              <p>{w.team}</p>
              {w.numbers.map((n) => (
                <p key={n.label} className={s.number}>
                  <strong>{n.value}</strong> {n.label}
                </p>
              ))}
            </div>
            <div>
              <p className={s.what}>{w.what}</p>
              <p>{w.body}</p>
              <p className={s.role}>
                <strong>맡은 일</strong> {w.role}
              </p>
              <ul className={s.points}>
                {w.points.map((x) => (
                  <li key={x.title}>
                    <strong>{x.title}</strong>
                    <p>{x.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </section>

      <section>
        <h2>팀과 제품의 문제를 푼 일</h2>
        <dl className={s.rows}>
          {d.craft.map((c) => (
            <div key={c.title}>
              <dt>
                <a href={web(c.href)}>{c.title}</a>
                <small>{c.at}</small>
              </dt>
              <dd>
                {c.problem} {c.solve} {c.result}
                <small>개발 용어로는 {c.terms}</small>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>다루는 도구</h2>
        <dl className={s.tools}>
          {d.tools.map((t) => (
            <div key={t.name}>
              <dt>{t.name}</dt>
              <dd>{t.items}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>창업 도전</h2>
        <p className={s.sub}>{d.startup.lead.replace(/\n/g, ' ')}</p>
        <dl className={s.rows}>
          {d.startup.steps.map((x) => (
            <div key={x.title}>
              <dt>
                {x.title}
                <small>{x.period}</small>
              </dt>
              <dd>
                <strong>{x.what}</strong> {x.body}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>그 밖에 만든 것</h2>
        <dl className={s.rows}>
          {d.more.map((m) => (
            <div key={m.ref}>
              <dt>
                <a href={web(`/projects/${m.ref}/`)}>{m.project.data.title}</a>
              </dt>
              <dd>
                <strong>{m.what}</strong> {m.did}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>교육과 활동</h2>
        <dl className={s.rows}>
          {d.path.map((x) => (
            <div key={x.title}>
              <dt>
                {x.title}
                <small>{x.period}</small>
              </dt>
              <dd>
                <strong>{x.note}</strong>
                <br />
                {x.body}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  );
}
