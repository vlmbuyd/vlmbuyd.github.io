'use client';

import { useState } from 'react';
import s from './design.module.css';

const PAGES = [
  ['/', '첫 화면'],
  ['/posts/', '글 목록'],
  ['/activities/', '활동'],
  ['/studio/design/#frames', '이 페이지의 틀'],
] as const;

/** 실제 페이지를 휴대폰, 태블릿, PC 폭으로 띄워 줄여 봅니다. 누를 때만 불러와 페이지가 무거워지지 않게 합니다. */
export default function Viewports({ widths }: { widths: Record<string, number> }) {
  const [page, setPage] = useState<string | null>(null);
  return (
    <div className={s.viewports}>
      <div className={s.tabs} role="group" aria-label="볼 페이지">
        {PAGES.map(([href, label]) => (
          <button key={href} type="button" aria-pressed={page === href} onClick={() => setPage(href)}>
            {label}
          </button>
        ))}
      </div>
      {page ? (
        <div className={s.frames}>
          {Object.entries(widths).map(([name, w]) => {
            const scale = Math.min(1, 300 / w);
            return (
              <figure key={name} style={{ width: w * scale }}>
                <div className={s.device} style={{ width: w * scale, height: 640 * scale }}>
                  <iframe src={page} title={`${name} ${w}px`} loading="lazy" style={{ width: w, height: 640, transform: `scale(${scale})` }} />
                </div>
                <figcaption>
                  {name} {w}px
                </figcaption>
              </figure>
            );
          })}
        </div>
      ) : (
        <p className={s.muted}>위에서 페이지를 고르면 세 가지 폭으로 띄웁니다.</p>
      )}
    </div>
  );
}
