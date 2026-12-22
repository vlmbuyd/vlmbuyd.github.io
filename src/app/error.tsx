'use client';
/** 페이지를 그리다 문제가 생겼을 때 보여 주는 화면. 다시 시도하거나 처음으로 돌아갈 수 있습니다. */
import Doodle from '@/components/Doodle';
import LostActions from '@/components/LostActions';
import s from './not-found.module.css';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className={`wrap ${s.nf}`} data-draw>
      <Doodle name="pencil" ink="var(--graphite)" paper="var(--paper-raised)" tint="var(--accent)" draw boil="always" className={s.doodle} />
      <p className={`hand ${s.note}`}>그리다가 연필심이 부러졌습니다.</p>
      <h1 className={`serif ${s.small}`}>페이지를 보여 드리지 못했습니다</h1>
      <p className={s.desc}>
        잠시 뒤에 다시 시도하면 대부분 괜찮아집니다.
        <br />
        계속 같은 화면이 보이면 처음 화면에서 다시 들어와 주세요.
      </p>
      <LostActions retry={reset} />
    </section>
  );
}
