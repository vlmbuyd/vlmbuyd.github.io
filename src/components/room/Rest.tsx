import type { ReactNode } from 'react';
import Link from 'next/link';
import Room from './Room';
import s from './room.module.css';

/** 소개 페이지의 쉬어 갈 때. 왼쪽에는 짧은 글을, 오른쪽에는 침대 위에서 책, 영화, 기타로 쉬는 나와 고양이를 둡니다. */
export default function Rest({ name, title, go, children }: { name: ReactNode; title: ReactNode; go: ReactNode; children: ReactNode }) {
  return (
    <section className={s.rest} id="rest" aria-labelledby="rest-title">
      <Room />
      <div className={`wrap ${s.words}`}>
        <p className={s.name}>{name}</p>
        <h2 id="rest-title">{title}</h2>
        <p>{children}</p>
        <Link href="/shelf" className="arrow-link" data-ph="about_door" data-ph-to="/shelf">
          {go} <span className="arrow">→</span>
        </Link>
      </div>
    </section>
  );
}
