/**
 * 논의 기록의 실제 화면. 글로는 떠오르지 않는 화면만 content/projects 의 talks.pictures 에 적습니다.
 * 두 장이면 나란히 놓고, 프로젝트 페이지, 회사별 페이지, PDF 가 함께 씁니다.
 */
import clsx from 'clsx';
import type { ProjectTalk } from '@/lib/content';
import { photoSize } from '@/lib/markdown';
import s from './TalkPictures.module.css';

export default function TalkPictures({ pictures, paper }: { pictures: ProjectTalk['pictures']; paper?: boolean }) {
  if (pictures.length === 0) return null;
  return (
    <div className={clsx(s.pictures, paper && s.paper)}>
      {pictures.map((p) => (
        <figure key={p.src}>
          <p className={s.title}>{p.title}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.src} alt={p.alt} {...photoSize(p.src)} loading={paper ? 'eager' : 'lazy'} decoding="async" />
          {p.caption && <figcaption>{p.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
