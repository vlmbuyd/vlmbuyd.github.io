import copy from '@/data/page-copy.json';
import { lineBreaks } from '@/components/Lines';
/**
 * 포트폴리오를 다시 다듬는 동안 배포한 사이트에서 대신 보여 주는 안내.
 * 꼬리표 단 끈이 첫 고리까지만 묶여 있고, 남은 길은 점선으로 남은 낙서와 함께 짧게 알립니다.
 */
import clsx from 'clsx';
import Doodle from '@/components/Doodle';
import { PENCILS } from '@ds/tokens';
import s from './PortfolioSoon.module.css';

export default function PortfolioSoon({ className }: { className?: string }) {
  return (
    <div className={clsx(s.soon, className)} data-draw="" data-reveal="">
      <Doodle name="knotdraft" ink="var(--text-2)" paper="var(--surface-2)" tint={PENCILS.blue} accent={PENCILS.blue} draw className={s.art} />
      <div className={s.text} data-page-copy="/portfolio">
        <p className={clsx(s.title, 'hand')} data-page-field="제목">{lineBreaks(copy['/portfolio']['제목'])}</p>
        <p className={s.body} data-page-field="안내">
          {lineBreaks(copy['/portfolio']['안내'])}
        </p>
      </div>
    </div>
  );
}
