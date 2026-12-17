/**
 * 글과 서재 쪽에서만 보이는 아랫메뉴. "모든 글"과 "서재"를 오가고, 연재한 시리즈로 바로 들어갑니다.
 */
import Link from 'next/link';
import clsx from 'clsx';
import { getSeries } from '@/lib/content';
import s from './SubNav.module.css';

export default function SubNav({ current }: { current: 'posts' | 'shelf' }) {
  const series = getSeries().filter((x) => x.posts.length > 0);
  return (
    <div className={clsx('wrap', s.bar)}>
      <nav className={s.tabs} aria-label="글과 서재">
        <Link href="/posts" className={clsx(s.tab, current === 'posts' && s.on)} aria-current={current === 'posts' ? 'page' : undefined}>
          모든 글
        </Link>
        <Link href="/shelf" className={clsx(s.tab, current === 'shelf' && s.on)} aria-current={current === 'shelf' ? 'page' : undefined}>
          서재
        </Link>
      </nav>
      {series.length > 0 && (
        <ul className={s.series} aria-label="시리즈">
          <li className={s.label}>시리즈</li>
          {series.map((x) => (
            <li key={x.id}>
              <Link href={`/shelf/${x.id}`} className={s.chip} data-ph="series_open" data-ph-series={x.id}>
                {x.data.title}
                <span className="mono">{x.posts.length}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
