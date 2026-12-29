import clsx from 'clsx';
import type { Draft } from '../lib/store';
import s from '../write.module.css';

/** 발행한 글을 고치다 만 내용이 있을 때, 이어 쓸지 발행된 글로 새로 시작할지 묻습니다. */
export default function ResumeCard({ draft, busy, onContinue, onFresh }: { draft: Draft; busy: boolean; onContinue: () => void; onFresh: () => void }) {
  const at = new Date(draft.updatedAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  return (
    <div className={clsx('wrap', s.resume)}>
      <section id="resume" data-path={draft.path} className={s.resumeCard}>
        <h2>고치던 내용이 있어요</h2>
        <p>
          <b>{draft.title || '제목 없음'}</b>
          <br />
          {at}에 고치다 멈춘 내용이에요. 아직 발행하지 않았어요.
        </p>
        <div className={s.resumeActions}>
          <button type="button" id="resume-continue" className={s.primary} onClick={onContinue}>
            이어 쓰기
          </button>
          <button type="button" id="resume-fresh" className={s.ghost} onClick={onFresh} disabled={busy}>
            {busy ? '불러오는 중' : '발행된 글로 새로 시작'}
          </button>
        </div>
        <p className="faint">새로 시작하면 고치던 내용은 지워져요. 블로그에 올라간 글은 그대로예요.</p>
      </section>
    </div>
  );
}
