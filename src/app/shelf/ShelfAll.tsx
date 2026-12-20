import { lineBreaks } from '@/components/Lines';
import Link from 'next/link';
import clsx from 'clsx';
import type { ReactNode } from 'react';
import s from './library.module.css';

/** 서재의 전체 목록에서 제목과 돌아가기 링크를 함께 씁니다. */
export default function ShelfAll({ title, intro, count, children }: { title: string; intro: string; count: string; children: ReactNode }) {
  return (
    <div className="wrap">
      <header className={s.allTop}>
        <Link href="/shelf/#dev" className={clsx('eyebrow', s.allBack)}>
          ← 서재
        </Link>
        <h1>
          {title} <small>{count}</small>
        </h1>
        <p data-page-field="소개">{lineBreaks(intro)}</p>
      </header>
      {children}
    </div>
  );
}
