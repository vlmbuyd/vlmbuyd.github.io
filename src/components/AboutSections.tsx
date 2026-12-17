import Link from 'next/link';
import ActivityMark from '@/components/ActivityMark';
import Doodle from '@/components/Doodle';
import PluckLine from '@/components/PluckLine';
import { TIMELINE } from '@/data/resume';
import { vars } from '@/lib/css';
import '@/styles/about.css';

const kindLabel = { education: '학력', program: '교육', activity: '활동', work: '경력' } as const;

export function AboutPath() {
  return (
    <div className="about" id="about">
      <section className="wrap block journey">
        <div className="story-art" data-reveal="" style={vars({ '--d': 2 })}>
          <figure className="story-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/photos/yean-and-cat.webp" alt="창가에서 삼색 고양이와 나란히 앉은 김예안" width="960" height="1200" loading="lazy" />
            <figcaption className="hand">김예안, 우아한테크코스에서는 유월</figcaption>
          </figure>
        </div>
        <div>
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
                      <ActivityMark
                        slug={t.slug}
                        motif={{ 'sw-univ': 'bulb', capstone: 'layers', umc: 'bubble' }[t.slug ?? ''] ?? 'compass'}
                        weight={4.4}
                        boil="always"
                      />
                    )}
                  </span>
                </div>
              </li>
            ))}
          </ol>
          <PluckLine tone="quiet" />
        </div>
      </section>
    </div>
  );
}
