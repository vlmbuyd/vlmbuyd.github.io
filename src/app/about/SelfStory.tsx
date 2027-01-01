'use client';
/**
 * 어떤 사람인지 적은 긴 글과 그 곁의 사진. 읽는 문단이 바뀔 때마다 옆 사진이 다음 장으로 빠르게 바뀝니다.
 * 좁은 화면에는 옆자리가 없으므로 사진을 문단 아래에 하나씩 놓습니다. 사진은 page.tsx 의 SELF 에서 고칩니다.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { vars } from '@/lib/css';
import s from './self.module.css';

export type Shot = { src: string; width: number; height: number; alt: string };
type Paragraph = { key: string; text: ReactNode; photo: Shot };

const TILT = [1.8, -1.4, 2.2, -2, 1.2, -1.6];

export default function SelfStory({ head, paragraphs }: { head: ReactNode; paragraphs: Paragraph[] }) {
  const [at, setAt] = useState(0);
  const text = useRef<HTMLDivElement>(null);

  // 화면 가운데를 지나는 문단을 읽고 있는 문단으로 봅니다.
  useEffect(() => {
    const all = [...text.current!.children];
    const watch = new IntersectionObserver(
      (seen) => seen.forEach((one) => one.isIntersecting && setAt(all.indexOf(one.target))),
      { rootMargin: '-54% 0px -45% 0px' },
    );
    all.forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, []);

  return (
    <div className={s.self}>
      {head}
      <div ref={text} className={s.text}>
        {paragraphs.map(({ key, text: body, photo }, i) => (
          <div key={key} className={s.part} data-reveal="">
            <p>{body}</p>
            <figure className={s.inline} style={vars({ '--tilt': `${TILT[i % TILT.length]}deg` })}>
              <img {...photo} loading="lazy" decoding="async" />
            </figure>
          </div>
        ))}
      </div>
      <div className={s.deck} aria-hidden="true">
        {paragraphs.map(({ key, photo }, i) => (
          <figure key={key} className={s.print} data-place={i === at ? 'on' : i < at ? 'past' : 'next'} style={vars({ '--tilt': `${TILT[i % TILT.length]}deg` })}>
            <img {...photo} alt="" loading="lazy" decoding="async" />
          </figure>
        ))}
      </div>
    </div>
  );
}
