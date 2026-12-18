import Link from 'next/link';
import Doodle from '@/components/Doodle';
import s from './not-found.module.css';

export const metadata = { title: '페이지를 찾을 수 없습니다' };

const PLACES = [
  { href: '/projects', label: '만든 서비스' },
  { href: '/posts', label: '글' },
  { href: '/shelf', label: '서재' },
];

export default function NotFound() {
  return (
    <section className={`wrap ${s.nf}`} data-draw>
      <Doodle name="telescope" ink="var(--graphite)" paper="var(--paper-raised)" tint="var(--pencil-ochre)" accent="var(--accent)" draw boil="always" className={s.doodle} />
      <p className={`hand ${s.note}`}>망원경으로 둘러봐도 이 페이지는 보이지 않습니다.</p>
      <h1 className="serif">404</h1>
      <p className={s.desc}>주소가 바뀌었거나 지워진 페이지일 수 있습니다. 아래에서 찾던 곳으로 바로 가 보세요.</p>
      <ul className={s.places}>
        {PLACES.map((p) => (
          <li key={p.href}>
            <Link href={p.href} className="link-line">
              {p.label}
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/" className="arrow-link">
        처음으로 돌아가기 <span className="arrow">→</span>
      </Link>
    </section>
  );
}
