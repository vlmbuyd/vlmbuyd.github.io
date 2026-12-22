import Link from 'next/link';
import copy from '@/data/page-copy.json';
import PencilUnderline from './PencilUnderline';
import Sitter from './Sitter';
import SketchFrame from './sketch/SketchFrame';
import s from './AboutDoor.module.css';

/** 첫 화면의 이야기 구역에서 소개 페이지로 부르는 자리. 바닥글에 앉아 있던 작은 사람이 말풍선으로 말을 겁니다. */
export default function AboutDoor({ className }: { className?: string }) {
  return (
    <Link href="/about" className={`${s.door} ${className ?? ''} sitter-host`} data-ph="about_open">
      <Sitter doing="laptop" className={s.sitter} />
      <span className={s.bubble}>
        <SketchFrame seed="about-door" radius={20} fill className={s.frame} />
        <svg viewBox="0 0 26 22" className={s.tail} aria-hidden="true">
          <path d="M25 2C15 4 8 11 2 20C11 19 19 17 25 13" />
        </svg>
        <PencilUnderline seed="about-door" className={s.say}>
          <span data-page-field="소개 단추">{copy['/']['소개 단추']}</span>
        </PencilUnderline>
        <svg viewBox="0 0 40 24" className={s.arrow} aria-hidden="true">
          <path d="M2 14q11-6 34-2M26 4l10 8-12 7" />
        </svg>
      </span>
    </Link>
  );
}
