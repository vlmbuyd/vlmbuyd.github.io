/**
 * 소개 내용. 별도의 소개 쪽 없이 첫 화면 아래에 이어 붙입니다.
 * 이야기와 사진, 숫자와 팀원의 한마디, 걸어온 길과 도구를 각각 따로 가져다 놓을 수 있습니다.
 */
import Link from 'next/link';
import ActivityMark from '@/components/ActivityMark';
import BrandIcon from '@/components/BrandIcon';
import Doodle from '@/components/Doodle';
import PluckLine from '@/components/PluckLine';
import { FEEDBACK, INTRO, SKILLS, STATS, TIMELINE } from '@/data/resume';
import { SITE } from '@/data/site';
import { PENCILS } from '@/lib/palette';
import { vars } from '@/lib/css';
import '@/styles/about.css';

const kindLabel = { education: '학력', program: '교육', activity: '활동', work: '경력' } as const;
const NOTE_TINTS = [PENCILS.ochre, PENCILS.sky, PENCILS.sage, PENCILS.rose, PENCILS.lavender, PENCILS.oat];

const LINKS = [
  { id: 'github', label: 'GitHub', href: SITE.links.github },
  { id: 'velog', label: 'velog', href: SITE.links.velog },
  { id: 'linkedin', label: 'LinkedIn', href: SITE.links.linkedin },
  { id: 'email', label: '메일', href: SITE.links.email ? `mailto:${SITE.links.email}` : '' },
] as const;

export function AboutStory() {
  return (
    <div className="about" id="about">
      <section className="wrap story">
        <div className="story-text">
          <span className="eyebrow" data-reveal="">
            About
          </span>
          <h2 className="story-h" data-reveal="" style={vars({ '--d': 1 })}>
            안녕하세요,
            <br />
            <span className="accent">{SITE.name}</span>입니다.
          </h2>
          {INTRO.story.map((p, i) => (
            <p key={i} className="para" data-reveal="" style={vars({ '--d': i + 2 })}>
              {p}
            </p>
          ))}
          <div className="story-links" data-reveal="" style={vars({ '--d': 4 })}>
            {LINKS.filter((l) => l.href).map((l) => (
              <a key={l.id} className="brand" href={l.href} {...(l.id === 'email' ? {} : { target: '_blank', rel: 'noopener me' })} data-ph={`about_${l.id}`}>
                <BrandIcon id={l.id} size={20} />
                {l.label}
              </a>
            ))}
          </div>
        </div>
        <div className="story-art" data-reveal="" style={vars({ '--d': 2 })}>
          <figure className="story-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/photos/me.webp" alt="모자를 쓰고 바위 언덕 위에 서 있는 김예안" loading="lazy" />
          </figure>
        </div>
      </section>
    </div>
  );
}

export function AboutNumbers() {
  return (
    <div className="about">
      <section className="wrap block">
        <div className="block-head" data-reveal="">
          <h2 className="block-title">우아한테크코스에서 남긴 것</h2>
          <Link href="/activities/woowacourse" className="arrow-link">
            활동 자세히 보기 <span className="arrow">→</span>
          </Link>
        </div>
        <dl className="stats">
          {STATS.map((st, i) => (
            <div key={st.label} className="stat" data-reveal="" style={vars({ '--d': i })}>
              <dt className="stat-label">{st.label}</dt>
              <dd className="stat-value">
                <span className="num-big">{st.value}</span>
                <span className="unit">{st.unit}</span>
              </dd>
              <dd className="stat-detail muted">{st.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap block">
        <h2 className="block-title" data-reveal="">
          함께한 팀원이 꼽아 준 강점
        </h2>
        <p className="muted block-lead" data-reveal="">
          knot 팀원 네 명이 레벨3부터 레벨5까지 회고에서 남겨 준 피드백을 한 줄씩 추렸습니다.
        </p>
        <div className="fb-notes">
          {FEEDBACK.map((f, i) => (
            <figure key={f.strength} className="fb-note" data-reveal="" style={vars({ '--d': i % 3, '--tint': NOTE_TINTS[i % NOTE_TINTS.length], '--r': `${((i * 5) % 7) - 3}deg` })}>
              <p className="fb-strength">{f.strength}</p>
              <figcaption className="fb-when">{f.when}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}

export function AboutPath() {
  return (
    <div className="about">
      <section className="wrap block">
        <h2 className="block-title" data-reveal="">
          걸어온 길
        </h2>
        <ol className="timeline" data-draw="">
          <svg className="t-line" viewBox="0 0 14 100" preserveAspectRatio="none" aria-hidden="true">
            <path className="draw" pathLength={1} d="M7 0 C4 18 10 30 7 48 C4 64 10 80 7 100" />
          </svg>
          {TIMELINE.map((t, i) => (
            <li key={t.title} style={vars({ '--d': i })}>
              <span className="t-dot" aria-hidden="true" />
              <PluckLine tone="quiet" />
              <div className="t-row">
                <span className="t-period mono">{t.period}</span>
                <span className="t-kind">{kindLabel[t.kind]}</span>
                <div>
                  {t.slug ? (
                    <Link className="t-title t-link" href={`/activities/${t.slug}`}>
                      {t.title} <span className="arrow">→</span>
                    </Link>
                  ) : (
                    <p className="t-title">{t.title}</p>
                  )}
                  {t.detail && <p className="muted t-detail">{t.detail}</p>}
                </div>
                <span className="t-sticker" aria-hidden="true">
                  {t.kind === 'education' ? (
                    <Doodle name="books" ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" weight={4.4} boil="always" />
                  ) : (
                    <ActivityMark slug={t.slug} motif={{ 'sw-univ': 'bulb', capstone: 'layers', umc: 'bubble' }[t.slug ?? ''] ?? 'compass'} weight={4.4} boil="always" />
                  )}
                </span>
              </div>
            </li>
          ))}
        </ol>
        <PluckLine tone="quiet" />
      </section>

      <section className="wrap block">
        <h2 className="block-title" data-reveal="">
          다루는 도구
        </h2>
        <div className="skills">
          {SKILLS.map((g, i) => (
            <div key={g.group} data-reveal="" style={vars({ '--d': i })}>
              <p className="skill-group">{g.group}</p>
              <ul>
                {g.items.map((s) => (
                  <li key={s} className="chip">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
