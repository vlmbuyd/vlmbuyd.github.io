import Link from 'next/link';
import copy from '@/data/page-copy.json';
import SketchFrame from './sketch/SketchFrame';
import s from './AboutDoor.module.css';

/** 첫 화면의 이야기 구역에서 소개 페이지로 가는 단추. 감고 있던 눈이 손을 올리면 떠집니다. */
export default function AboutDoor({ className }: { className?: string }) {
  return (
    <Link href="/about" className={`${s.door} ${className ?? ''}`} data-ph="about_open">
      <SketchFrame seed="about-door" radius={16} fill className={s.frame} />
      <svg viewBox="0 0 44 28" className={s.eye} aria-hidden="true">
        <g className={s.open}>
          <path d="M4 15C11 5 31 3 40 14C32 23 13 25 4 15Z" />
          <ellipse cx="24" cy="14" rx="5" ry="6.4" className={s.iris} />
        </g>
        <path d="M4 14C12 22 31 22 40 13M11 19l-3 4M22 21v5M33 18l3 4" className={s.shut} />
      </svg>
      <span data-page-field="소개 단추">{copy['/']['소개 단추']}</span>
      <span className="arrow" aria-hidden="true">→</span>
    </Link>
  );
}
