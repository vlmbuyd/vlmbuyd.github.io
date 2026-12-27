'use client';
/**
 * 글 맨 위 사진 자리에서 영상을 바로 재생합니다. 어떤 글에 붙일지는 src/data/post-videos.ts 에 적습니다.
 * 본문에 있던 사진을 그대로 영상의 표지로 쓰므로 비슷한 그림이 두 번 나오지 않고, 스크립트가 없으면 사진으로 남습니다.
 */
import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { TalkPlayer } from './TalkFeature';

export default function PostVideo({ youtube, title }: { youtube: string; title: string }) {
  const [spot, setSpot] = useState<{ slot: HTMLElement; poster: string }>();

  useLayoutEffect(() => {
    const slot = document.querySelector<HTMLElement>('[data-post-video]');
    const photo = slot?.querySelector('img');
    if (!slot || !photo) return;
    photo.remove();
    setSpot({ slot, poster: photo.src });
    return () => {
      setSpot(undefined);
      slot.prepend(photo);
    };
  }, []);

  return spot && createPortal(<TalkPlayer title={title} youtube={youtube} poster={spot.poster} />, spot.slot);
}
