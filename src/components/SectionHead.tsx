/**
 * 페이지 안의 큰 묶음을 여는 머리말. 활동 페이지의 발표 머리말과 같은 모양입니다.
 * 짧은 가로줄과 영문 라벨, 그 아래 큰 세리프 제목, 필요할 때만 짧은 소개, 그리고 연필로 그은 구분선.
 */
import type { ReactNode } from 'react';
import clsx from 'clsx';
import Lines from './Lines';
import s from './SectionHead.module.css';

type Props = {
  eyebrow: string;
  title: string;
  /** 소개 문단. 문자열이면 문장마다 줄을 나눕니다. */
  note?: ReactNode;
  /** 제목 오른쪽에 작게 두는 개수 */
  count?: number;
  id?: string;
  className?: string;
};

export default function SectionHead({ eyebrow, title, note, count, id, className }: Props) {
  return (
    <header className={clsx(s.head, className)} data-reveal="">
      <span className="eyebrow">{eyebrow}</span>
      <div className={s.titleRow}>
        <h2 id={id} className={s.title}>
          {title}
        </h2>
        {count !== undefined && (
          <span className={clsx('mono faint', s.count)} aria-label={`${count}개`}>
            {String(count).padStart(2, '0')}
          </span>
        )}
      </div>
      {note && <p className={clsx('muted', s.note)}>{typeof note === 'string' ? <Lines text={note} /> : note}</p>}
      <hr className={clsx('pencil-divider', s.divider)} />
    </header>
  );
}
