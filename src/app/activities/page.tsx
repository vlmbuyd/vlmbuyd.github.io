import type { Metadata } from 'next';
import Link from 'next/link';
import PluckLine from '@/components/PluckLine';
import Doodle from '@/components/Doodle';
import { KIND_LABEL } from '@/lib/activity';
import { getActivitiesWithProjects } from '@/lib/content';
import { vars } from '@/lib/css';
import '@/styles/acts.css';

export const metadata: Metadata = { title: '활동', description: '오래 머물며 배우고 만든 곳들을 모았습니다.' };

export default function ActivitiesPage() {
  const rows = getActivitiesWithProjects();
  return (
    <div className="acts">
      <header className="wrap head">
        <span className="eyebrow" data-reveal="">
          Activities
        </span>
        <h1 data-reveal="" style={vars({ '--d': 1 })}>
          <span className="serif-line">
            Where I <em>grew,</em>
          </span>
          <span className="ko">오래 머물며 배우고 만든 곳들</span>
        </h1>
        <p className="muted lead" data-reveal="" style={vars({ '--d': 2 })}>
          교육 과정과 동아리, 지원 사업에서 무엇을 배우고 누구와 무엇을 만들었는지 정리했습니다. 활동마다 그곳에서 만든 프로젝트와 발표, 스터디 기록을 함께 이어 두었습니다.
        </p>
      </header>

      <ol className="wrap list">
        {rows.map(({ activity: a, projects }, i) => (
          <li key={a.id} data-reveal="" style={vars({ '--d': i % 3 })}>
            <PluckLine tone="quiet" />
            <Link className="row dance-on-hover" href={`/activities/${a.id}`} data-ph="activity_open" data-ph-activity={a.id}>
              <span className="period mono">{a.data.period}</span>
              <span className="mark" aria-hidden="true">
                <Doodle name={a.data.motif ?? 'star'} ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" weight={5} boil="none" className="dancer" />
              </span>
              <span className="text">
                <span className="kind">{KIND_LABEL[a.data.kind]}</span>
                <span className="title">{a.data.title}</span>
                <span className="role">{a.data.role}</span>
                <span className="summary">{a.data.summary}</span>
                {projects.length > 0 && (
                  <span className="made">
                    <span className="made-label">만든 것</span>
                    {projects.map((p) => (
                      <span key={p.id} className="chip">
                        {p.data.title}
                      </span>
                    ))}
                  </span>
                )}
              </span>
              <span className="arrow" aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="wrap">
        <PluckLine tone="quiet" />
      </div>
    </div>
  );
}
