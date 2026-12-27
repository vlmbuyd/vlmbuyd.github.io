/**
 * 문제에서 결과까지 생각이 흘러간 순서. 왼쪽 이름표만 훑어도 흐름이 읽히고, 견준 것은 고른 것과 버린 것을 나란히 둡니다.
 * 프로젝트 페이지, 회사별 지원 페이지, 긴 글, PDF 가 함께 씁니다.
 */
import clsx from 'clsx';
import { lineBreaks } from '@/components/Lines';
import type { ProjectPart } from '@/lib/content';
import s from './CaseFlow.module.css';

const PICK = 'M3.4 9.2 C4.8 10.6 5.8 12 6.8 13.6 C8.6 9.6 11 6.2 14.8 3.2';
const DROP = 'M4.2 4.4 C7 7 10 10.2 13.6 13.6 M13.4 4 C10.4 6.8 7.2 10 4 13.8';

function Mark({ mark, step }: { mark?: 'pick' | 'drop'; step: string }) {
  if (!mark) return null;
  const words = step === '가설' ? { pick: '맞은 가설', drop: '틀린 가설' } : { pick: '고른 것', drop: '고르지 않은 것' };
  return (
    <>
      <svg className={s.mark} viewBox="0 0 18 17" aria-hidden="true">
        <path d={mark === 'pick' ? PICK : DROP} />
      </svg>
      <span className="sr-only">{words[mark]}: </span>
    </>
  );
}

/** at 은 순서를 바꾸거나 일부만 보여 줄 때 원래 자리(flow.4)를 알려 줍니다. field 를 주면(예: parts.0) 편집 모드에서 이 자리의 문장을 바로 고칠 수 있습니다. */
export default function CaseFlow({ steps, field, row, spread, className }: { steps: (ProjectPart['flow'][number] & { at?: string })[]; field?: string; /** 옆에 그림이 없을 때, 넓은 화면에서 세 칸으로 나란히 놓습니다. */ row?: boolean; /** 폭을 다 쓰는 자리에서, 견준 방법을 옆으로 나란히 놓습니다. */ spread?: boolean; className?: string }) {
  if (steps.length === 0) return null;
  return (
    <dl className={clsx(s.flow, row && s.row, spread && s.spread, className)}>
      {steps.map((f, k) => {
        const at = field && `${field}.${f.at ?? `flow.${k}`}`;
        return (
          <div key={f.step + k} className={clsx(s.step, ['결과', '결정'].includes(f.step) && s.result)}>
            <dt>{f.step}</dt>
            <dd>
              {f.text && <p data-page-field={at && `${at}.text`}>{lineBreaks(f.text)}</p>}
              {f.options.length > 0 && (
                <ul className={s.options}>
                  {f.options.map((o, j) => (
                    <li key={o.name} data-mark={o.mark}>
                      <strong>
                        <Mark mark={o.mark} step={f.step} />
                        {o.name}
                      </strong>
                      {o.why ? (
                        <span data-page-field={at && `${at}.options.${j}.why`}>{lineBreaks(o.why)}</span>
                      ) : (
                        <span className={s.trade}>
                          <b>장점</b>
                          <span data-page-field={at && `${at}.options.${j}.gain`}>{o.gain}</span>
                          <b>단점</b>
                          <span data-page-field={at && `${at}.options.${j}.cost`}>{o.cost}</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
