'use client';
/**
 * 어떤 사람인지 적은 긴 글과 그 곁의 사진. 사진 한 장이 두어 문단을 읽는 동안 머물다가, 눈길을 끌지 않게 천천히 다음 장으로 바뀝니다.
 * 좁은 화면에는 옆자리가 없으므로 사진이 있는 문단 아래에 놓습니다. 사진은 page.tsx 의 SELF 에서 고칩니다.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { vars } from '@/lib/css';
import s from './self.module.css';

export type Shot = { src: string; width: number; height: number; alt: string };
type Paragraph = { key: string; text: ReactNode; photo?: Shot };

const TILT = [1.6, -1.4, 1.8, -1.6];
const lean = (i: number) => vars({ '--tilt': `${TILT[i % TILT.length]}deg` });

export default function SelfStory({ head, paragraphs }: { head: ReactNode; paragraphs: Paragraph[] }) {
  const [read, setRead] = useState(0);
  const text = useRef<HTMLDivElement>(null);
  const shots = paragraphs.flatMap((one, from) => (one.photo ? [{ ...one.photo, from }] : []));
  const at = shots.findLastIndex((one) => one.from <= read);

  // 화면의 위쪽 5분의 2 자리를 지나는 문단을 읽고 있는 문단으로 봅니다.
  useEffect(() => {
    const all = [...text.current!.children];
    const watch = new IntersectionObserver(
      (seen) => seen.forEach((one) => one.isIntersecting && setRead(all.indexOf(one.target))),
      { rootMargin: '-39% 0px -60% 0px' },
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
            {photo && (
              <figure className={s.inline} style={lean(shots.findIndex((one) => one.from === i))}>
                <img {...photo} loading="lazy" decoding="async" />
              </figure>
            )}
          </div>
        ))}
      </div>
      <div className={s.deck} aria-hidden="true">
        {shots.map(({ src, width, height }, i) => (
          <figure key={src} className={s.print} data-place={i === at ? 'on' : i < at ? 'past' : 'next'} style={lean(i)}>
            <img src={src} width={width} height={height} alt="" loading="lazy" decoding="async" />
          </figure>
        ))}
      </div>
    </div>
  );
}
