import Link from 'next/link';
import Doodle from '@/components/Doodle';
import s from './not-found.module.css';

export const metadata = { title: '페이지를 찾을 수 없습니다' };

export default function NotFound() {
  return (
    <section className={`wrap ${s.nf}`} data-draw>
      <Doodle name="magnifier" ink="var(--graphite)" paper="var(--surface-2)" tint="var(--accent)" draw boil="always" className={s.doodle} />
      <p className={`hand ${s.note}`}>이 페이지는 아직 그리지 않았습니다.</p>
      <h1 className="serif">404</h1>
      <Link href="/" className="arrow-link">
        처음으로 돌아가기 <span className="arrow">→</span>
      </Link>
    </section>
  );
}
