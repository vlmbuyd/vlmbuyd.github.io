/**
 * 개발자가 아닌 분께 드리는 두 쪽 이력서. 웹 포트폴리오(/portfolio/story/)와 같은 파일(content/profiles/story.md)을 같은 차례로 읽습니다.
 * 첫 쪽은 할 줄 아는 일과 개발로 해결한 문제, 둘째 쪽은 만든 서비스, 창업, 활동과 교육입니다. 배경과 과정(story), 개발 용어(terms)는 웹에만 둡니다.
 */
import { boldText, lineBreaks } from '@/components/Lines';
import { ME, SITE } from '@/data/site';
import { getStory } from '@/lib/content';
import { STORY_PATH, STORY_RESUME } from '@/lib/pdf';
import p from './paper.module.css';
import s from './resume.module.css';

const web = (href: string) => (href.startsWith('/') ? SITE.url + encodeURI(href) : href);

export default function Resume() {
  const d = getStory();
  const { email, github, linkedin } = SITE.links;
  const solo = d.more.filter((m) => m.project.data.type === 'personal');
  return (
    <article className={`${p.paper} ${s.resume}`} data-paper={STORY_RESUME} data-title={`${SITE.name} 이력서`}>
      <header className={s.head}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...ME} />
        <p className={s.who}>
          <strong>{SITE.name}</strong>
          {d.role}
        </p>
        <ul className={s.contacts}>
          <li>
            <a href={web(STORY_PATH)}>웹 포트폴리오</a>
            <a href={web('/')}>블로그</a>
            <a href={linkedin}>LinkedIn</a>
            <a href={github}>GitHub</a>
          </li>
          <li>
            <a href={`mailto:${email}`}>{email}</a>
            {/* 직접 낼 이력서에만 전화번호를 넣습니다: npm run portfolio:pdf -- --phone 번호. 공개되는 PDF 에서는 빠집니다. */}
            <span data-phone="" hidden />
          </li>
        </ul>
      </header>
      <h1>{d.headline}</h1>
      <p className={s.lead}>{lineBreaks(d.lead)}</p>

      <section>
        <h2>할 줄 아는 일</h2>
        <dl className={s.can}>
          {d.can.map((c) => (
            <div key={c.title}>
              <dt>
                <strong>{c.value}</strong>
                {c.label}
              </dt>
              <dd>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>개발로 해결한 문제</h2>
        {d.craft.map((c) => (
          <div key={c.title} className={s.craft}>
            <h3>{c.title}</h3>
            <dl>
              <dt>문제</dt>
              <dd>{c.problem}</dd>
              <dt>해결</dt>
              <dd>{c.solve}</dd>
              <dt>결과</dt>
              <dd>{boldText(c.result)}</dd>
            </dl>
          </div>
        ))}
      </section>

      <section className={s.next}>
        <h2>만든 서비스</h2>
        <dl className={s.rows}>
          {d.works.map((w) => (
            <div key={w.ref}>
              <dt>
                <a href={web(`/projects/${w.ref}/`)}>{w.project.data.title}</a>
                <small>{w.project.data.period}</small>
                {w.numbers.slice(0, 1).map((n) => (
                  <span key={n.label} className={s.number}>
                    <strong>{n.value}</strong> {n.label}
                  </span>
                ))}
              </dt>
              <dd>
                <h3>{w.what}</h3>
                <p>{w.body}</p>
                <p className={s.role}>
                  <span>
                    <strong>맡은 일</strong> {w.role}
                  </span>{' '}
                  <span>
                    <strong>함께한 팀</strong> {w.team}
                  </span>
                </p>
              </dd>
            </div>
          ))}
          <div>
            <dt>혼자 만든 앱</dt>
            <dd>
              {solo.map((m) => (
                <p key={m.ref}>
                  <a href={web(`/projects/${m.ref}/`)}>{m.project.data.title}</a> <strong>{m.what}</strong> {m.did}
                </p>
              ))}
            </dd>
          </div>
        </dl>
      </section>

      <section>
        <h2>창업 도전</h2>
        <dl className={s.rows}>
          {d.startup.steps.map((x) => (
            <div key={x.title}>
              <dt>
                <a href={web(d.startup.href)}>{x.title}</a>
                <small>{x.period}</small>
              </dt>
              <dd>
                <h3>{x.what}</h3>
                <p>{x.body}</p>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>활동, 교육, 도구</h2>
        <dl className={s.rows}>
          {d.path.map((x) => (
            <div key={x.title}>
              <dt>
                {x.title}
                <small>{x.period}</small>
              </dt>
              <dd>
                <p>
                  <strong>{x.note}</strong> {x.body}
                </p>
              </dd>
            </div>
          ))}
          <div>
            <dt>다루는 도구</dt>
            <dd>
              <p>{d.tools.map((t) => t.items).join(', ')}</p>
            </dd>
          </div>
        </dl>
      </section>
    </article>
  );
}
