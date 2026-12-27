'use client';
/**
 * 프로젝트 페이지에서 회사별 포트폴리오 관리 화면으로 가는 단추.
 * GitHub 토큰을 연결한 사이트 주인에게만 보이고, 다른 사람에게는 아무것도 그리지 않습니다.
 */
import Link from 'next/link';
import { useOwner } from '@/app/maps/github';
import PencilUnderline from './PencilUnderline';
import SketchFrame from './sketch/SketchFrame';
import s from './OwnerPortfolios.module.css';

export default function OwnerPortfolios() {
  if (useOwner().status !== 'owner') return null;
  return (
    <Link href="/studio/portfolios/" className={s.door} title="나에게만 보이는 단추예요">
      <SketchFrame seed="owner-portfolios" radius={14} fill className={s.frame} />
      <svg className={s.icon} viewBox="0 0 28 28" aria-hidden="true">
        <path d="M3.8 8.2C3.9 6.9 4.6 6.2 5.8 6.1L10.6 6C11.9 7 12.8 8.1 13.7 9.2L22.4 9.1C23.8 9.2 24.4 10 24.4 11.3L24.1 20.6C24 21.9 23.3 22.6 22 22.6L6 22.8C4.7 22.7 4 22 4 20.7Z" />
        <path className={s.sheet} d="M8.6 14.2C12.2 13.9 15.9 13.9 19.6 14.1M8.7 18C11 17.8 13.4 17.8 15.8 18" />
      </svg>
      <PencilUnderline seed="owner-portfolios">회사별 포트폴리오</PencilUnderline>
    </Link>
  );
}
