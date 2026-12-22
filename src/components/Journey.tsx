/**
 * 첫 화면의 걸어온 길. 활동 파일(content/activities)을 그대로 읽어 최근 활동부터 연필 선 하나에 꿰고, 학력과 오픈소스 기여를 끝에 붙입니다.
 * 활동 하나하나의 자세한 기록은 /activities/활동 페이지에 있습니다. 활동만 모은 탭은 따로 두지 않습니다.
 */
import Link from 'next/link';
import copy from '@/data/page-copy.json';
import { EDUCATION } from '@/data/resume';
import { KIND_LABEL } from '@/lib/activity';
import { getActivities } from '@/lib/content';
import { vars } from '@/lib/css';
import ActivityMark from './ActivityMark';
import CosmosBackdrop from './CosmosBackdrop';
import Lines, { lineBreaks } from './Lines';
import OpenSource from './OpenSource';
import PluckLine from './PluckLine';
import s from './Journey.module.css';

export default function Journey() {
  const rows = getActivities();
  return (
    <section className="wrap section" id="path">
      <div className={s.head}>
        <CosmosBackdrop scene="sprout" />
        <span className="eyebrow">Path</span>
        <h2>걸어온 길</h2>
        <p className="selection hand" data-page-field="걸어온 길 소개">{lineBreaks(copy['/']['걸어온 길 소개'])}</p>
      </div>
      <ol className={s.path} data-draw="">
        <svg className={s.line} viewBox="0 0 14 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="draw" pathLength={1} d="M7 0 C4 18 10 30 7 48 C4 64 10 80 7 100" />
        </svg>
        {rows.map(({ id, data: a }, i) => (
          <li key={id} data-reveal="" style={vars({ '--d': i % 3 })}>
            <span className={s.dot} aria-hidden="true" />
            <Link className={`${s.row} dance-on-hover`} href={`/activities/${id}`} data-ph="activity_open" data-ph-activity={id}>
              <span className={`${s.period} mono`}>{a.period}</span>
              <span className={s.mark} aria-hidden="true">
                <ActivityMark slug={id} motif={a.motif} className="dancer" />
              </span>
              <span className={s.text}>
                <span className={s.kind}>{KIND_LABEL[a.kind]}</span>
                <span className={s.title}>
                  {a.title} <span className={s.arrow} aria-hidden="true">→</span>
                </span>
                <span className={s.role}>{lineBreaks(a.role)}</span>
                <span className={s.summary}>
                  <Lines text={a.summary} />
                </span>
              </span>
            </Link>
            <PluckLine tone="quiet" />
          </li>
        ))}
        <li data-reveal="">
          <span className={s.dot} aria-hidden="true" />
          <div className={s.row}>
            <span className={`${s.period} mono`}>{EDUCATION.period}</span>
            <span className={s.mark} aria-hidden="true">
              <ActivityMark slug={EDUCATION.mark} />
            </span>
            <span className={s.text}>
              <span className={s.kind}>학력</span>
              <span className={s.title}>{EDUCATION.title}</span>
              <span className={s.role}>{EDUCATION.detail}</span>
            </span>
          </div>
        </li>
      </ol>
      <OpenSource />
    </section>
  );
}
