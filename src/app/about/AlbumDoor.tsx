/**
 * 사진첩으로 들어가는 문. 몽골에서 찍은 두 장만 앞뒤로 겹쳐 두고, 손을 올리면 불이 꺼지듯 둘레가 어두워지며 사진이 밝아집니다.
 * 두 장은 손을 따라 서로 다른 깊이로 조금씩 움직입니다(Gaze). 낙서는 앞 사진을 겨눈 뷰파인더 모서리와 별 하나뿐입니다.
 */
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { AlbumPhoto, AlbumPlace } from '@/app/album/types';
import { dateMark } from '@/app/album/types';
import { sparkle } from '@/components/sketch/PencilStroke';
import Gaze from './Gaze';
import s from './album-door.module.css';

const [BACK, FRONT] = ['/photos/review/mongolia-camel.webp', '/photos/review/mongolia-hill.webp'];
/** 손으로 그은 듯 끝이 조금 휜 뷰파인더 모서리. 네 귀퉁이에 돌려 가며 씁니다. */
const CORNER = 'M1.6 25C1 17 2.2 9 1.6 2C9 1.2 17 2.4 25 1.6';

export default function AlbumDoor({ title, go, photos, places }: { title: ReactNode; go: ReactNode; photos: readonly AlbumPhoto[]; places: readonly AlbumPlace[] }) {
  const [back, front] = [BACK, FRONT].map((src) => photos.find((p) => p.src === src)!);
  const place = places.find((p) => p.id === back.place);
  return (
    <Gaze className={s.door} label="album-title">
      <div className={s.words}>
        <h2 id="album-title">{title}</h2>
        <Link href="/album" className={s.go} data-ph="about_album">
          {go}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15.5M13.5 5.5 20 12l-6.5 6.5" /></svg>
        </Link>
      </div>
      <Link href="/album" className={s.back} aria-label={back.alt} data-ph="about_album">
        <span className={s.pane}><img src={back.src} width={back.w} height={back.h} alt="" loading="lazy" decoding="async" /></span>
      </Link>
      <Link href="/album" className={s.front} aria-label={front.alt} data-ph="about_album">
        <span className={s.pane}><img src={front.src} width={front.w} height={front.h} alt="" loading="lazy" decoding="async" /></span>
        <span className={s.finder} aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <svg key={i} viewBox="0 0 26 26" style={{ '--i': i } as React.CSSProperties}><path d={CORNER} pathLength={1} /></svg>)}
        </span>
      </Link>
      <p className={s.caption}>
        {place && <span>{place.name}</span>}
        {place && <span className={s.figure}>{`${place.at[0].toFixed(2)}N ${place.at[1].toFixed(2)}E`}</span>}
        {back.date && <span className={s.figure}>{dateMark(back.date)}</span>}
        <span className={s.count}>{`사진 ${photos.filter((p) => !p.sketch).length}장이 있습니다.`}</span>
      </p>
      <svg className={s.star} viewBox="0 0 24 24" aria-hidden="true"><path d={sparkle(12, 12, 10)} /></svg>
    </Gaze>
  );
}
