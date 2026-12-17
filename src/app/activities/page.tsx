import type { Metadata } from 'next';
import Link from 'next/link';
import OpenSource from '@/components/OpenSource';
import ActivityMark from '@/components/ActivityMark';
import { KIND_LABEL } from '@/lib/activity';
import { getActivitiesWithProjects } from '@/lib/content';
import { vars } from '@/lib/css';
import '@/styles/acts.css';

export const metadata: Metadata = { title: '활동', description: '교육, 동아리 활동과 오픈소스 기여를 소개합니다.' };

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
          <span className="ko">활동</span>
        </h1>
        <p className="muted lead" data-reveal="" style={vars({ '--d': 2 })}>
          동료들과 함께한 프로젝트와 발표, 스터디를 활동별로 모았습니다.
        </p>
      </header>

      <ol className="wrap list">
        {rows.map(({ activity: a, projects }, i) => (
          <li key={a.id} data-reveal="" style={vars({ '--d': i % 3 })}>
            <Link className="row dance-on-hover" href={`/activities/${a.id}`} data-ph="activity_open" data-ph-activity={a.id}>
              <span className="period mono">{a.data.period}</span>
              <span className="mark" aria-hidden="true">
                <ActivityMark slug={a.id} motif={a.data.motif} className="dancer" />
              </span>
              <span className="text">
                <span className="kind">{KIND_LABEL[a.data.kind]}</span>
                <span className="title">{a.data.title}</span>
                <span className="role">{a.data.role}</span>
                <span className="summary">{a.data.summary}</span>
                {projects.length > 0 && (
                  <span className="made">
                    <span className="made-label">프로젝트</span>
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
      <div className="wrap"><OpenSource /></div>
    </div>
  );
}
